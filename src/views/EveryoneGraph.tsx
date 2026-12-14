import { useEffect, useMemo, useRef, useState } from 'react';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useStore } from '../store';
import { PERSON_BY_ID, RELATIONS, REL_COLORS, REL_TYPES, type RelCategory } from '../data/people';
import { ERAS, ERA_BY_ID } from '../data/eras';
import { LAYOUT, loadAllPeople, usePeopleIndex } from '../data/peopleAll';
import { LabelPlacer, SANS, SERIF, textWidth } from '../lib/labels';

const ERA_X = (i: number) => (i - 4.5) * 1400;

/**
 * Everyone the Bible names (some three thousand people) on one canvas, laid out ahead of time by
 * scripts/bake-people.mjs: periods run left to right and families cluster. Drawn on a canvas rather
 * than as SVG so it stays smooth on a phone. Tap a person for their card; hover to light up their links.
 */
/** `top` is how far down the page's header reaches: names are kept below it. */
export function EveryoneGraph({ cats, onHover, top = 0 }: { cats: Record<RelCategory, boolean>; onHover: (id: string | null) => void; top?: number }) {
  const version = usePeopleIndex();
  const canvas = useRef<HTMLCanvasElement>(null);
  const zoomRef = useRef<ZoomBehavior<HTMLCanvasElement, unknown>>();
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [hover, setHover] = useState<string | null>(null);
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const selected = focus?.kind === 'person' ? focus.id : null;
  const active = hover ?? selected;

  useEffect(() => {
    loadAllPeople();
  }, []);

  const data = useMemo(() => {
    const ids = Object.keys(LAYOUT).filter((id) => PERSON_BY_ID[id]);
    const pos = new Map(ids.map((id) => [id, LAYOUT[id]]));
    const links = RELATIONS.filter((r) => pos.has(r.from) && pos.has(r.to)).map((r) => ({ a: r.from, b: r.to, cat: REL_TYPES[r.type].category }));
    const deg = new Map<string, number>();
    for (const l of links) {
      deg.set(l.a, (deg.get(l.a) ?? 0) + 1);
      deg.set(l.b, (deg.get(l.b) ?? 0) + 1);
    }
    let minY = Infinity;
    for (const p of pos.values()) minY = Math.min(minY, p[1]);
    return { ids, pos, links, deg, minY: Number.isFinite(minY) ? minY : 0 };
  }, [version]);

  const radius = (id: string) => {
    const p = PERSON_BY_ID[id];
    return p.minor ? 2.6 + Math.min(4, Math.sqrt(data.deg.get(id) ?? 0)) : 6 + Math.min(6, Math.sqrt(data.deg.get(id) ?? 0) * 1.2);
  };

  // Zoom and pan.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const z = d3zoom<HTMLCanvasElement, unknown>().scaleExtent([0.04, 6]).on('zoom', (e) => setT(e.transform));
    zoomRef.current = z;
    const { width, height } = c.getBoundingClientRect();
    // A phone starts at the beginning, near enough to read the best-known names.
    const start = width <= 760
      ? zoomIdentity.translate(20 + (-ERA_X(0) + 700) * 0.2, (top + height) / 2).scale(0.2)
      : zoomIdentity.translate(width / 2, (top + height) / 2 + 20).scale(Math.min(0.09, width / 15000));
    select(c).call(z).call(z.transform, start);
    return () => { select(c).on('.zoom', null); };
  }, []);

  // Glide to the selected person.
  useEffect(() => {
    const c = canvas.current;
    const p = selected && data.pos.get(selected);
    if (!c || !p || !zoomRef.current) return;
    const { width, height } = c.getBoundingClientRect();
    const k = Math.max(t.k, 1.4);
    // On a phone the person's card covers the lower part: keep them in the room above it.
    const cy = width > 760 ? (top + height) / 2 : Math.max(top + 50, (top + height * 0.38) / 2);
    const goal = zoomIdentity.translate(width / 2 - p[0] * k - (width > 760 ? 180 : 0), cy - p[1] * k).scale(k);
    const start = t;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const q = Math.min(1, (now - t0) / 650);
      const e = 1 - Math.pow(1 - q, 3);
      select(c).call(zoomRef.current!.transform, zoomIdentity.translate(start.x + (goal.x - start.x) * e, start.y + (goal.y - start.y) * e).scale(start.k + (goal.k - start.k) * e));
      if (q < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [selected, data]);

  const neighbors = useMemo(() => {
    if (!active) return null;
    const s = new Set([active]);
    for (const l of data.links) {
      if (!cats[l.cat]) continue;
      if (l.a === active) s.add(l.b);
      if (l.b === active) s.add(l.a);
    }
    return s;
  }, [active, data, cats]);

  // Draw.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = c.getBoundingClientRect();
    if (c.width !== Math.round(width * dpr)) c.width = Math.round(width * dpr);
    if (c.height !== Math.round(height * dpr)) c.height = Math.round(height * dpr);
    const g = c.getContext('2d')!;
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue('--ink').trim() || '#222';
    const bg = css.getPropertyValue('--bg').trim() || '#fff';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, height);
    g.save();
    g.translate(t.x, t.y);
    g.scale(t.k, t.k);
    const view = { x0: -t.x / t.k - 40, y0: -t.y / t.k - 40, x1: (width - t.x) / t.k + 40, y1: (height - t.y) / t.k + 40 };
    const inView = (p: [number, number]) => p[0] > view.x0 && p[0] < view.x1 && p[1] > view.y0 && p[1] < view.y1;

    // Links.
    g.lineWidth = 1 / t.k;
    for (const l of data.links) {
      if (!cats[l.cat]) continue;
      const a = data.pos.get(l.a)!, b = data.pos.get(l.b)!;
      if (!inView(a) && !inView(b)) continue;
      const on = active && (l.a === active || l.b === active);
      g.globalAlpha = active ? (on ? 0.95 : 0.05) : l.cat === 'christ' ? 0.08 : 0.32;
      g.strokeStyle = REL_COLORS[l.cat];
      g.lineWidth = (on ? 2.2 : 1) / t.k;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    }
    g.globalAlpha = 1;

    // People.
    for (const id of data.ids) {
      const p = data.pos.get(id)!;
      if (!inView(p)) continue;
      const person = PERSON_BY_ID[id];
      const dim = neighbors && !neighbors.has(id);
      g.globalAlpha = dim ? 0.15 : 1;
      g.fillStyle = ERA_BY_ID[person.era].color;
      const r = radius(id);
      g.beginPath();
      g.arc(p[0], p[1], r, 0, Math.PI * 2);
      g.fill();
      if (id === selected) {
        g.strokeStyle = ERA_BY_ID[person.era].color;
        g.lineWidth = 2 / t.k;
        g.beginPath();
        g.arc(p[0], p[1], r + 6 / t.k, 0, Math.PI * 2);
        g.stroke();
      }
    }

    g.restore();

    // Names, at screen size: the well-known once a little zoomed in, everyone else when close; each
    // only where it overlaps no other name and no dot. The chosen person and their links come first.
    const place = new LabelPlacer({ x0: 2, y0: 0, x1: width - 2, y1: height });
    place.add({ x0: -1e4, y0: -1e4, x1: 1e4, y1: top });
    const X = (x: number) => t.x + x * t.k, Y = (y: number) => t.y + y * t.k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.textAlign = 'center';
    g.lineJoin = 'round';

    // Period names, above everyone and staying in view under the header; one is left out where it
    // would run into its neighbour.
    const capSize = 15 * Math.min(1.5, Math.max(1, t.k));
    const capTop = Math.max(top + 4, Y(data.minY - 60) - capSize * 1.3);
    g.font = `500 ${capSize}px ${SERIF}`;
    ERAS.forEach((e, i) => {
      const w = textWidth(e.name, capSize, 500, SERIF) + 10;
      const cx = X(ERA_X(i));
      if (cx < -w || cx > width + w || !place.placeAt(cx, capTop, w, capSize * 1.2)) return;
      g.globalAlpha = 0.9;
      g.strokeStyle = bg;
      g.lineWidth = 4;
      g.strokeText(e.name, cx, capTop + capSize * 0.95);
      g.fillStyle = e.color;
      g.fillText(e.name, cx, capTop + capSize * 0.95);
    });
    g.globalAlpha = 1;

    const shown = data.ids.filter((id) => inView(data.pos.get(id)!));
    for (const id of shown) {
      const p = data.pos.get(id)!;
      if (!(neighbors && !neighbors.has(id))) place.addDot(X(p[0]), Y(p[1]), radius(id) * t.k + 1);
    }
    const grow = Math.min(1.5, Math.max(1, t.k));
    const rank = (id: string) => (id === selected ? 0 : id === active ? 1 : neighbors?.has(id) ? 2 : PERSON_BY_ID[id].minor ? 4 : 3);
    const order = shown
      .filter((id) => {
        const person = PERSON_BY_ID[id];
        if (neighbors) return neighbors.has(id);
        return id === selected || !person.minor || t.k > 0.5;
      })
      .sort((a, b) => rank(a) - rank(b) || (data.deg.get(b) ?? 0) - (data.deg.get(a) ?? 0));
    order.forEach((id, i) => {
      const person = PERSON_BY_ID[id];
      const p = data.pos.get(id)!;
      const strong = neighbors?.has(id) || id === selected;
      const size = (strong || !person.minor ? 12.5 : 11) * grow, weight = strong ? 700 : 500;
      const at = place.place(X(p[0]), Y(p[1]), radius(id) * t.k, textWidth(person.name, size, weight) + 4, size * 1.25, i === 0 && id === selected);
      if (!at) return;
      g.font = `${weight} ${size}px ${SANS}`;
      g.globalAlpha = 1;
      g.strokeStyle = bg;
      g.lineWidth = 4;
      g.strokeText(person.name, at.x, at.y);
      g.fillStyle = ink;
      g.fillText(person.name, at.x, at.y);
    });
  }, [t, data, neighbors, selected, cats, top]);

  /** The person under a point on the canvas, if any. */
  const hit = (clientX: number, clientY: number) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    const x = (clientX - r.left - t.x) / t.k, y = (clientY - r.top - t.y) / t.k;
    let best: string | null = null, bestD = Infinity;
    for (const id of data.ids) {
      const p = data.pos.get(id)!;
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < bestD) { bestD = d; best = id; }
    }
    return best && bestD <= radius(best) + 10 / t.k ? best : null;
  };

  const down = useRef<[number, number] | null>(null);
  return (
    <>
      <canvas
        ref={canvas}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none', cursor: hover ? 'pointer' : 'grab' }}
        onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
        onPointerUp={(e) => {
          const d = down.current;
          down.current = null;
          if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 5) return;
          const id = hit(e.clientX, e.clientY);
          peek(id ? { kind: 'person', id } : null);
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || e.buttons) return;
          const id = hit(e.clientX, e.clientY);
          if (id !== hover) {
            setHover(id);
            onHover(id);
          }
        }}
        onPointerLeave={() => {
          setHover(null);
          onHover(null);
        }}
      />
      {!data.ids.length && <div className="graph-loading">Gathering everyone…</div>}
    </>
  );
}
