import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import type { Line2, LineSegments2 } from 'three-stdlib';
import { borderUniforms, loadBorderIndex, loadFill, loadSnapshot, type Snapshot } from '../../lib/borders';
import { heightAt, project } from '../../lib/terrain';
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
export function BorderFill() {
  const on = useMap((s) => s.borders);
  const snapshots = useMap((s) => s.snapshots);
  const ready = useRef(new Map<string, import('three').Texture>());
  const [, bump] = useState(0);

  useEffect(() => {
    if (!on || !snapshots.length) return;
    // All fills are small; fetch them together so scrubbing never waits.
    for (const s of snapshots)
      if (!ready.current.has(s.id)) loadFill(s.id).then((t) => { ready.current.set(s.id, t); bump((n) => n + 1); });
  }, [on, snapshots]);

  useFrame((_, dt) => {
    const st = useMap.getState();
    // Glide the timeline toward a requested stop.
    if (st.goal !== null) {
      const d = st.goal - st.pos;
      const next = Math.abs(d) < 0.004 ? st.goal : st.pos + d * (1 - Math.pow(0.0008, dt));
      useMap.setState({ pos: next, goal: next === st.goal ? null : st.goal });
    }
    const pos = useMap.getState().pos;
    const n = snapshots.length;
    const lo = Math.max(0, Math.min(n - 1, Math.floor(pos))), hi = Math.min(n - 1, lo + 1);
    const t0 = n ? ready.current.get(snapshots[lo].id) : undefined;
    const t1 = n ? ready.current.get(snapshots[hi].id) : undefined;
    const u = borderUniforms;
    u.uFill0.value = t0 ?? t1 ?? null;
    u.uFill1.value = t1 ?? t0 ?? null;
    u.uFillMix.value = Math.min(1, Math.max(0, pos - lo));
    const want = on && (t0 || t1) ? 1 : 0;
    u.uFillAmt.value += (want - u.uFillAmt.value) * (1 - Math.pow(0.002, dt));
    if (!on && u.uFillAmt.value < 0.002) u.uFillAmt.value = 0;
  });
  return null;
}

const STYLE = {
  border: { color: '#2a2116', width: 1.7, opacity: 0.72 },
  vassal: { color: '#2a2116', width: 1.2, opacity: 0.5 },
  province: { color: '#5a4a3a', width: 1, opacity: 0.4 },
} as const;

/** Border polylines draped over the terrain, batched into one draw per line style. */
export function BorderLines({ snap }: { snap: Snapshot | null }) {
  const version = useTerrainVersion();
  const batches = useMemo(() => {
    if (!snap) return null;
    const out: Record<keyof typeof STYLE, [number, number, number][]> = { border: [], vassal: [], province: [] };
    const STEP = 0.04;
    for (const l of snap.lines) {
      const segs = out[l.kind];
      let prev: [number, number, number] | null = null;
      for (let i = 0; i + 1 < l.pts.length; i += 2) {
        const lon = l.pts[i], lat = l.pts[i + 1];
        if (prev && i >= 2) {
          // Densify so long straight runs follow the ground instead of cutting through hills.
          const plon = l.pts[i - 2], plat = l.pts[i - 1];
          const n = Math.max(1, Math.ceil(Math.hypot(lon - plon, lat - plat) / STEP));
          for (let k = 1; k <= n; k++) {
            const a = plon + ((lon - plon) * k) / n, b = plat + ((lat - plat) * k) / n;
            const [x, z] = project(a, b);
            const p: [number, number, number] = [x, Math.max(0, heightAt(a, b)) + 0.012, z];
            segs.push(prev, p);
            prev = p;
          }
        } else {
          const [x, z] = project(lon, lat);
          prev = [x, Math.max(0, heightAt(lon, lat)) + 0.012, z];
        }
      }
    }
    return out;
  }, [snap, version]);

  const refs = useRef<(Line2 | LineSegments2 | null)[]>([]);
  const fade = useRef(0);
  useEffect(() => {
    fade.current = 0;
  }, [batches]);
  useFrame((_, dt) => {
    fade.current = Math.min(1, fade.current + dt * 4);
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
