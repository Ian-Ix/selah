import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import type { Line2, LineSegments2 } from 'three-stdlib';
import type * as THREE from 'three';
import { borderUniforms, disposeFill, loadBorderIndex, loadSnapshot, makeFill, makeTribeFill, setFillExtents, type Fill, type FillLayout, type Snapshot } from '../../lib/borders';
import { TRIBES, TRIBE_EDGES } from '../../data/tribes';
import { heightAt, loadIndex, project } from '../../lib/terrain';
import { useMap, useTerrainVersion } from './state';

// The political overlay. The fill colours live in the terrain shader (two snapshots blended by the
// timeline position, so scrubbing morphs one map into the next); the border lines and polity
// labels follow whichever snapshot is nearest.

/** Loads the snapshot list once, and the snapshot nearest the timeline position on demand. */
export function useBorderSnapshot(): Snapshot | null {
  const on = useMap((s) => s.borders);
  const snapshots = useMap((s) => s.snapshots);
  const i = useMap((s) => Math.round(s.pos));
  const setSnapshots = useMap((s) => s.setSnapshots);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  useEffect(() => {
    if (!snapshots.length) loadBorderIndex().then((ix) => setSnapshots(ix.snapshots));
  }, [snapshots.length, setSnapshots]);
  const id = snapshots[Math.max(0, Math.min(snapshots.length - 1, i))]?.id;
  useEffect(() => {
    if (!on || !id) return;
    let alive = true;
    loadSnapshot(id).then((s) => alive && setSnap(s));
    return () => {
      alive = false;
    };
  }, [on, id]);
  return on ? snap : null;
}

/** Drives the fill uniforms: fades the overlay in and out and blends neighbouring snapshots. */
export function BorderFill({ scale = 1 }: { scale?: number }) {
  const on = useMap((s) => s.borders);
  const snapshots = useMap((s) => s.snapshots);
  const invalidate = useThree((s) => s.invalidate);
  const fills = useRef(new Map<string, { fill: Fill | null; used: number }>());
  const layout = useRef<FillLayout | null>(null);

  useEffect(() => {
    loadIndex().then((ix) => {
      const [w, d, f] = ix.tiers;
      layout.current = { world: w, detail: d, fine: f, scale };
      setFillExtents(w, layout.current);
    });
    const cache = fills.current;
    return () => {
      cache.forEach((c) => c.fill && disposeFill(c.fill));
      cache.clear();
    };
  }, [scale]);

  // Redraw when the timeline moves or the overlay is switched.
  useEffect(() => useMap.subscribe(() => invalidate()), [invalidate]);

  /** The fill for snapshot i, painting it on first use (and keeping only the last few). */
  const fillFor = (i: number): Fill | null => {
    const s = snapshots[i];
    if (!s || !layout.current) return null;
    let c = fills.current.get(s.id);
    if (!c) {
      const entry = { fill: null as Fill | null, used: performance.now() };
      fills.current.set(s.id, (c = entry));
      const L = layout.current;
      loadSnapshot(s.id).then((snap) => {
        if (fills.current.get(s.id) !== entry) return;
        entry.fill = makeFill(snap, L);
        invalidate();
      });
      // Least recently used fills go first; three is enough to scrub between neighbours.
      if (fills.current.size > 3) {
        const [oldId, old] = [...fills.current.entries()].sort((a, b) => a[1].used - b[1].used)[0];
        if (old.fill) disposeFill(old.fill);
        fills.current.delete(oldId);
      }
    }
    c.used = performance.now();
    return c.fill;
  };

  useFrame((_, dt) => {
    const st = useMap.getState();
    let busy = false;
    // Glide the timeline toward a requested stop.
    if (st.goal !== null) {
      const d = st.goal - st.pos;
      const next = Math.abs(d) < 0.004 ? st.goal : st.pos + d * (1 - Math.pow(0.0008, dt));
      useMap.setState({ pos: next, goal: next === st.goal ? null : st.goal });
      busy = true;
    }
    const u = borderUniforms;
    const pos = useMap.getState().pos;
    const n = snapshots.length;
    let f0: Fill | null = null, f1: Fill | null = null;
    if (on && n) {
      const lo = Math.max(0, Math.min(n - 1, Math.floor(pos))), hi = Math.min(n - 1, lo + 1);
      f0 = fillFor(lo);
      f1 = hi === lo ? f0 : fillFor(hi);
      u.uFillMix.value = Math.min(1, Math.max(0, pos - lo));
    }
    const a = f0 ?? f1, b = f1 ?? f0;
    if (a && b) {
      u.uW0.value = a.world; u.uW1.value = b.world;
      u.uD0.value = a.detail; u.uD1.value = b.detail;
      u.uF0.value = a.fine; u.uF1.value = b.fine;
    }
    const want = on && a ? 1 : 0;
    const before = u.uFillAmt.value;
    u.uFillAmt.value += (want - before) * (1 - Math.pow(0.002, dt));
    if (Math.abs(want - u.uFillAmt.value) < 0.002) u.uFillAmt.value = want;
    if (busy || u.uFillAmt.value !== before) invalidate();
  });
  return null;
}

/** Spacing for draping a border over the ground: about one terrain grid cell. */
function drapeStep(lon: number, lat: number) {
  if (lon > 33.4 && lon < 37.6 && lat > 28.8 && lat < 34.2) return 0.012;
  if (lon > 8 && lon < 55 && lat > 21 && lat < 47) return 0.03;
  return 0.08;
}
const STYLE = {
  border: { color: '#2a2116', width: 1.7, opacity: 0.72 },
  vassal: { color: '#2a2116', width: 1.2, opacity: 0.5 },
  province: { color: '#5a4a3a', width: 1, opacity: 0.4 },
} as const;

type P3 = [number, number, number];

/** Appends a polyline ([lon, lat, lon, lat, …]) to `segs` as segments draped over the ground. */
function drape(pts: number[], segs: P3[], lift = 0.006) {
  let prev: P3 | null = null;
  for (let i = 0; i + 1 < pts.length; i += 2) {
    const lon = pts[i], lat = pts[i + 1];
    if (prev && i >= 2) {
      // Densify so long straight runs follow the ground instead of cutting through hills.
      const plon = pts[i - 2], plat = pts[i - 1];
      const n = Math.max(1, Math.ceil(Math.hypot(lon - plon, lat - plat) / drapeStep(lon, lat)));
      for (let k = 1; k <= n; k++) {
        const a = plon + ((lon - plon) * k) / n, b = plat + ((lat - plat) * k) / n;
        const [x, z] = project(a, b);
        const p: P3 = [x, Math.max(0, heightAt(a, b)) + lift, z];
        segs.push(prev, p);
        prev = p;
      }
    } else {
      const [x, z] = project(lon, lat);
      prev = [x, Math.max(0, heightAt(lon, lat)) + lift, z];
    }
  }
}

/**
 * The tribal allotments of Israel: their colours go into the terrain shader (over the political
 * fill) and their borders are dashed lines draped over the ground.
 */
export function TribeLayer({ scale = 1 }: { scale?: number }) {
  const on = useMap((s) => s.borders && s.tribes);
  const version = useTerrainVersion();
  const invalidate = useThree((s) => s.invalidate);
  const tex = useRef<THREE.Texture | null>(null);

  useEffect(() => {
    if (!on || tex.current) return;
    loadIndex().then((ix) => {
      const [w, d, f] = ix.tiers;
      tex.current = makeTribeFill(TRIBES, { world: w, detail: d, fine: f, scale });
      borderUniforms.uTr.value = tex.current;
      invalidate();
    });
  }, [on, scale, invalidate]);
  useEffect(
    () => () => {
      tex.current?.dispose();
      tex.current = null;
      borderUniforms.uTr.value = null;
      borderUniforms.uTrAmt.value = 0;
    },
    [],
  );

  const segs = useMemo(() => {
    const out: P3[] = [];
    for (const [a, b] of TRIBE_EDGES) drape([a[0], a[1], b[0], b[1]], out, 0.007);
    return out;
  }, [version]);

  const line = useRef<Line2 | LineSegments2 | null>(null);
  useFrame((_, dt) => {
    const u = borderUniforms.uTrAmt;
    const want = on && tex.current ? 1 : 0;
    const before = u.value;
    u.value += (want - before) * (1 - Math.pow(0.002, dt));
    if (Math.abs(want - u.value) < 0.002) u.value = want;
    const m = line.current?.material;
    if (m) {
      m.opacity = 0.75 * u.value;
      m.visible = u.value > 0.01;
    }
    if (u.value !== before) invalidate();
  });

  return (
    <Line
      ref={(el) => void (line.current = el as Line2 | null)}
      points={segs}
      segments
      color="#3b2a17"
      lineWidth={1.5}
      dashed
      dashSize={0.018}
      gapSize={0.012}
      transparent
      opacity={0}
      depthWrite={false}
    />
  );
}

/** Border polylines draped over the terrain, batched into one draw per line style. */
export function BorderLines({ snap }: { snap: Snapshot | null }) {
  const version = useTerrainVersion();
  const batches = useMemo(() => {
    if (!snap) return null;
    const out: Record<keyof typeof STYLE, P3[]> = { border: [], vassal: [], province: [] };
    for (const l of snap.lines) drape(l.pts, out[l.kind]);
    return out;
  }, [snap, version]);

  const refs = useRef<(Line2 | LineSegments2 | null)[]>([]);
  const fade = useRef(0);
  useEffect(() => {
    fade.current = 0;
  }, [batches]);
  const invalidate = useThree((s) => s.invalidate);
  useFrame((_, dt) => {
    if (fade.current < 1) invalidate();
    fade.current = Math.min(1, fade.current + Math.min(dt, 0.05) * 4);
    (Object.keys(STYLE) as (keyof typeof STYLE)[]).forEach((k, i) => {
      const m = refs.current[i]?.material;
      if (m) m.opacity = STYLE[k].opacity * fade.current;
    });
  });

  if (!batches) return null;
  return (
    <>
      {(Object.keys(STYLE) as (keyof typeof STYLE)[]).map((k, i) =>
        batches[k].length ? (
          <Line
            key={`${snap!.id}-${k}`}
            ref={(el) => void (refs.current[i] = el as Line2 | null)}
            points={batches[k]}
            segments
            color={STYLE[k].color}
            lineWidth={STYLE[k].width}
            transparent
            opacity={0}
            depthWrite={false}
          />
        ) : null,
      )}
    </>
  );
}
