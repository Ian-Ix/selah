import { useEffect, useMemo, useRef, useState } from 'react';
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, zoomTransform, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useStore } from '../store';
import { PEOPLE, PERSON_BY_ID, RELATIONS, REL_CATEGORY_NAMES, REL_COLORS, REL_TYPES, relLabel, type RelCategory } from '../data/people';
import { ERAS, ERA_BY_ID } from '../data/eras';
import { relationsOf } from '../lib/entities';
import { Peek } from '../components/Peek';
import { IconSearch } from '../components/Icons';
import { EveryoneGraph } from './EveryoneGraph';
import { usePeopleIndex } from '../data/peopleAll';
import { LabelPlacer, SERIF, textWidth } from '../lib/labels';
import { FOCUS_CENTER_NAME, FOCUS_LABEL, FOCUS_LINE, FOCUS_NAME, focusLayout, type FocusLayout } from './people/focusLayout';

interface N extends SimulationNodeDatum { id: string; deg: number; r: number; era: string }
interface L extends SimulationLinkDatum<N> { i: number; cat: RelCategory; label: string }
type Mode = 'web' | 'radial';
type XY = [number, number];

const ERA_INDEX = Object.fromEntries(ERAS.map((e, i) => [e.id, i]));
const PERSON_INDEX = Object.fromEntries(PEOPLE.map((p, i) => [p.id, i]));
const CATS = Object.keys(REL_COLORS) as RelCategory[];
const CENTER = 'jesus';
const shortName = (name: string) => name.replace(' son of Zebedee', '').replace(' the brother of Jesus', ' (brother of Jesus)');

function useLayout() {
  return useMemo(() => {
    // Size by ordinary relationships; counting the links to Christ would make Jesus swallow the map.
    const deg: Record<string, number> = {};
    for (const r of RELATIONS) {
      if (REL_TYPES[r.type].category === 'christ') continue;
      deg[r.from] = (deg[r.from] ?? 0) + 1;
      deg[r.to] = (deg[r.to] ?? 0) + 1;
    }
    // The hand-written people only: everyone else is in the Everyone layout.
    const nodes: N[] = PEOPLE.filter((p) => !p.minor).map((p) => ({ id: p.id, deg: deg[p.id] ?? 0, r: 5 + Math.sqrt(deg[p.id] ?? 0) * 2.6, era: p.era }));
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    const links: L[] = RELATIONS.filter((r) => byId[r.from] && byId[r.to]).map((r, i) => ({
      source: byId[r.from], target: byId[r.to], i, cat: REL_TYPES[r.type].category, label: relLabel(r),
    }));
    // Seed positions chronologically so the layout reads left (Eden) → right (early church).
    nodes.forEach((n, i) => {
      n.x = (ERA_INDEX[n.era] - 4.5) * 190 + ((i * 37) % 60) - 30;
      n.y = ((i * 53) % 200) - 100;
    });
    const sim = forceSimulation(nodes)
      // Links to Christ span all of history; they pull only lightly, so the web stays chronological.
      .force('link', forceLink<N, L>(links).distance((l) => (l.cat === 'family' ? 46 : 70)).strength((l) => (l.cat === 'christ' ? 0.01 : 0.55)))
      .force('charge', forceManyBody().strength(-170))
      .force('collide', forceCollide<N>().radius((n) => n.r + 10))
      .force('x', forceX<N>((n) => (ERA_INDEX[n.era] - 4.5) * 190).strength(0.12))
      .force('y', forceY(0).strength(0.05))
      .stop();
    for (let i = 0; i < 420; i++) sim.tick();
    return { nodes, links, byId, sim };
  }, []);
}

/** The focus view's names, and each relationship's label on its spoke, in the graph's own units. */
function FocusLabels({ f, byId }: { f: { id: string; lay: FocusLayout; links: L[] }; byId: Record<string, N> }) {
  const c = byId[f.id];
  const cx = c.x ?? 0, cy = c.y ?? 0;
  const other = (l: L) => ((l.source as N).id === f.id ? (l.target as N) : (l.source as N));
  return (
    <g className="focus-labels" pointerEvents="none">
      {[...f.lay.items].map(([id, it]) => {
        const n = byId[id], x = n.x ?? 0, y = n.y ?? 0;
        const lx = cx + (x - cx) * it.frac, ly = cy + (y - cy) * it.frac;
        const ls = f.links.filter((l) => other(l).id === id);
        return (
          <g key={id}>
            <rect x={lx - it.w / 2} y={ly - it.h / 2} width={it.w} height={it.h} rx={6} fill="var(--bg)" fillOpacity={0.92} stroke={REL_COLORS[ls[0].cat]} strokeOpacity={0.6} strokeWidth={0.8} />
            {ls.map((l, i) => (
              <text key={l.i} x={lx} y={ly - it.h / 2 + 2 + FOCUS_LINE * i + FOCUS_LABEL * 0.98} textAnchor="middle" fontSize={FOCUS_LABEL} fontWeight={600} fill={`color-mix(in srgb, ${REL_COLORS[l.cat]} 70%, var(--ink))`}>
                {l.label}
              </text>
            ))}
            <text x={x + it.name.dx} y={y + it.name.dy + FOCUS_NAME * 0.36} textAnchor={it.name.anchor} fontSize={FOCUS_NAME} fontWeight={700} fill="var(--ink)" className="glabel">
              {shortName(PERSON_BY_ID[id].name)}
            </text>
          </g>
        );
      })}
      <text x={cx + f.lay.centerName.dx} y={cy + f.lay.centerName.dy + FOCUS_CENTER_NAME * 0.95} textAnchor="middle" fontSize={FOCUS_CENTER_NAME} fontWeight={700} fill="var(--ink)" className="glabel">
        {shortName(PERSON_BY_ID[f.id].name)}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ around Jesus */

interface Radial {
  pos: Map<string, XY>;
  /** Radius of each ring: ring 1 holds everyone linked to Jesus directly, ring 2 those one step further… */
  rings: number[];
  sectors: { era: string; a0: number; a1: number }[];
  outer: number;
}

/**
 * Jesus in the middle; everyone else on rings by how many links away from him they are, and around
 * the circle by period, clockwise from the top (creation) to the early church.
 */
function radialLayout(nodes: N[], links: L[]): Radial {
  const adj = new Map<string, string[]>();
  for (const l of links) {
    const a = (l.source as N).id, b = (l.target as N).id;
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  }
  const hop = new Map<string, number>([[CENTER, 0]]);
  const queue = [CENTER];
  while (queue.length) {
    const id = queue.shift()!;
    for (const o of adj.get(id) ?? []) if (!hop.has(o)) {
      hop.set(o, hop.get(id)! + 1);
      queue.push(o);
    }
  }
  const reached = Math.max(...hop.values());
  const ringOf = (id: string) => hop.get(id) ?? reached + 1;
  const nRings = Math.max(...nodes.map((n) => ringOf(n.id)));

  // SPACE is the arc each person needs; a crowded arc staggers names over two radii, so it needs half.
  const RING0 = 190, RING_GAP = 125, SPACE = 40, GAP = 0.05, TOP_GAP = 0.6;
  const eras = ERAS.map((e) => e.id).filter((e) => nodes.some((n) => n.era === e && n.id !== CENTER));
  const count = (era: string, d: number) => nodes.filter((n) => n.id !== CENTER && n.era === era && ringOf(n.id) === d).length;
  // Each period gets the angle its most crowded ring needs, so names do not pile up.
  const want = eras.map((e) => Math.max(0.15, ...Array.from({ length: nRings }, (_, k) => (count(e, k + 1) * SPACE) / 2 / (RING0 + k * RING_GAP))));
  // A wider gap at the top leaves room for the ring captions.
  const avail = Math.PI * 2 - GAP * (eras.length - 1) - TOP_GAP;
  const total = want.reduce((a, b) => a + b, 0);
  const grow = Math.max(1, total / avail); // spread the rings out if the circle is too small
  const radius = (d: number) => (RING0 + (d - 1) * RING_GAP) * grow;

  const sectors: Radial['sectors'] = [];
  let a = -Math.PI / 2 + TOP_GAP / 2;
  eras.forEach((e, i) => {
    const span = (want[i] / total) * avail;
    sectors.push({ era: e, a0: a, a1: a + span });
    a += span + GAP;
  });

  const pos = new Map<string, XY>([[CENTER, [0, 0]]]);
  const angle = new Map<string, number>();
  for (let d = 1; d <= nRings; d++) {
    for (const s of sectors) {
      const ring = nodes.filter((n) => n.id !== CENTER && n.era === s.era && ringOf(n.id) === d);
      if (!ring.length) continue;
      // Order by where their links in the ring inside sit, so lines cross as little as possible.
      const mid = (s.a0 + s.a1) / 2;
      const key = (n: N) => {
        const inner = (adj.get(n.id) ?? []).filter((o) => angle.has(o) && ringOf(o) === d - 1);
        if (!inner.length) return mid + (PERSON_INDEX[n.id] / PEOPLE.length - 0.5) * 0.001;
        let sx = 0, sy = 0;
        for (const o of inner) {
          sx += Math.cos(angle.get(o)!);
          sy += Math.sin(angle.get(o)!);
        }
        let t = Math.atan2(sy, sx);
        while (t < mid - Math.PI) t += Math.PI * 2;
        while (t > mid + Math.PI) t -= Math.PI * 2;
        return t;
      };
      const keys = new Map(ring.map((n) => [n.id, key(n)]));
      ring.sort((p, q) => keys.get(p.id)! - keys.get(q.id)! || PERSON_INDEX[p.id] - PERSON_INDEX[q.id]);
      const span = s.a1 - s.a0;
      const R = radius(d);
      // Where the arc is still too tight, alternate names between two or three radii.
      const levels = Math.min(3, Math.max(1, Math.ceil(SPACE / ((R * span) / ring.length))));
      ring.forEach((n, i) => {
        const t = s.a0 + ((i + 0.5) / ring.length) * span;
        const r = R + (i % levels) * 38;
        angle.set(n.id, t);
        pos.set(n.id, [Math.cos(t) * r, Math.sin(t) * r]);
      });
    }
  }
  const rings = Array.from({ length: nRings }, (_, k) => radius(k + 1));
  return { pos, rings, sectors, outer: radius(nRings) + 100 };
}

/* ------------------------------------------------------------------ view */

export default function PeopleView() {
  const { nodes, links, byId, sim } = useLayout();
  const radial = useMemo(() => radialLayout(nodes, links), [nodes, links]);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown>>();
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [, force] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [cats, setCats] = useState<Record<RelCategory, boolean>>({ family: true, conflict: true, calling: true, alliance: true, christ: true });
  const [mode, setModeState] = useState<Mode>('web');
  const modeRef = useRef<Mode>('web');
  const webPos = useRef<Map<string, XY> | null>(null);
  const anim = useRef(0);
  const headRef = useRef<HTMLDivElement>(null);
  /** The graph's size, and how far down the header reaches (the graph is laid out below it). */
  const [box, setBox] = useState({ w: 0, h: 0, head: 0 });
  const headH = () => headRef.current?.offsetHeight ?? 0;
  /** The graph's last real size: while Everyone is shown the graph is hidden and measures nothing. */
  const lastSize = useRef({ width: 0, height: 0 });
  const graphSize = () => {
    const r = svgRef.current!.getBoundingClientRect();
    if (r.width && r.height) lastSize.current = { width: r.width, height: r.height };
    return lastSize.current.width ? lastSize.current : { width: window.innerWidth, height: window.innerHeight };
  };
  const [q, setQ] = useState('');
  // Everyone the Bible names, on its own canvas (EveryoneGraph), instead of the hand-written web.
  const [everyone, setEveryone] = useState(false);
  const peopleVersion = usePeopleIndex();
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const selected = focus?.kind === 'person' ? focus.id : null;
  // Someone outside the hand-written web (from a sheet's Network button, or Back) is shown among everyone.
  useEffect(() => {
    if (selected && !byId[selected] && PERSON_BY_ID[selected]?.minor) setEveryone(true);
  }, [selected, peopleVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  /** The person shown in the focus view: their relationships laid out around them. */
  const fid = !everyone && selected && byId[selected] ? selected : null;
  // In the focus view only the chosen person's relationships count; pointing at others changes nothing.
  const active = fid ?? hover ?? selected;
  /** Where everyone was before the focus view moved them, and the zoom, to go back to when it closes. */
  const homeRef = useRef<Map<string, XY> | null>(null);
  const prevZoom = useRef<ZoomTransform | null>(null);
  const [fstate, setFstate] = useState<{ id: string; lay: FocusLayout; links: L[] } | null>(null);
  /** The focus view's names and labels appear once everyone has arrived. */
  const [fReady, setFReady] = useState(false);

  /** Glides the view to a zoom transform. */
  const glide = (goal: ZoomTransform, ms = 650) => {
    const svg = svgRef.current;
    if (!svg || !zoomRef.current) return;
    const start = zoomTransform(svg);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      select(svg).call(zoomRef.current!.transform, zoomIdentity.translate(start.x + (goal.x - start.x) * e, start.y + (goal.y - start.y) * e).scale(start.k + (goal.k - start.k) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const homeView = (m: Mode) => {
    const { width, height } = graphSize();
    // The room left under the header.
    const top = headH(), room = height - top;
    if (m === 'web') {
      // A phone starts at the beginning, close enough to read names, and reads on to the right.
      if (width <= 760) {
        const k = 0.6;
        return zoomIdentity.translate(70 + 855 * k, top + room / 2 + 40 * k).scale(k);
      }
      const k = Math.min(0.62, width / 2000);
      return zoomIdentity.translate(width / 2, top + room / 2 + 60 * k).scale(k);
    }
    const k = Math.min(1, (Math.min(width, room - 40) / 2) / radial.outer);
    return zoomIdentity.translate(width / 2 - (focus && width > 760 ? 180 : 0), top + room / 2).scale(k);
  };

  useEffect(() => {
    const svg = svgRef.current!;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.12, 4])
      // One finger on a person drags them; two fingers zoom wherever they land.
      .filter((e: Event) => e.type === 'wheel' || ((e as TouchEvent).touches?.length ?? 0) > 1 || !(e.target as Element).closest?.('[data-node]'))
      .on('zoom', (e) => setT(e.transform));
    zoomRef.current = z;
    select(svg).call(z).call(z.transform, homeView('web'));
    const measure = () => {
      const r = graphSize();
      setBox({ w: r.width, h: r.height, head: headH() });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    if (headRef.current) ro.observe(headRef.current);
    return () => {
      ro.disconnect();
      select(svg).on('.zoom', null);
    };
  }, []);

  /** Moves everyone smoothly to new places. */
  const moveTo = (to: Map<string, XY>, ms: number, done?: () => void) => {
    const from = new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0] as XY]));
    cancelAnimationFrame(anim.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      for (const n of nodes) {
        const a = from.get(n.id)!, b = to.get(n.id) ?? a;
        n.x = a[0] + (b[0] - a[0]) * e;
        n.y = a[1] + (b[1] - a[1]) * e;
      }
      force((x) => x + 1);
      if (p < 1) anim.current = requestAnimationFrame(step);
      else done?.();
    };
    anim.current = requestAnimationFrame(step);
  };

  /** Switches layout, moving every person smoothly from one place to the other. */
  const setMode = (m: Mode) => {
    if (m === modeRef.current) return;
    if (m === 'radial') webPos.current = homeRef.current ?? new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0]]));
    sim.stop();
    const to = m === 'radial' ? radial.pos : webPos.current!;
    modeRef.current = m;
    setModeState(m);
    // In the focus view the person stays in focus: the layout underneath changes, to return to later.
    if (homeRef.current) {
      homeRef.current = new Map(to);
      prevZoom.current = homeView(m);
      return;
    }
    moveTo(to, 800);
    glide(homeView(m), 800);
  };

  /** The room on screen the focus view can use: under the header, and clear of the person's sheet. */
  const focusRoom = () => {
    const { width, height } = graphSize();
    let x0 = 10, y0 = headH() + 8, x1 = width - 10, y1 = height - 10;
    const pk = document.querySelector<HTMLElement>('.peek.peek-in-people');
    if (pk) {
      if (pk.offsetLeft > width * 0.3) x1 = pk.offsetLeft - 10;
      else y1 = pk.offsetTop - 10;
    }
    return { x0, y0, x1, y1 };
  };

  // The focus view: the chosen person, and everyone they are related to around them, zoomed to fit.
  useEffect(() => {
    if (!fid) {
      setFstate(null);
      setFReady(false);
      if (homeRef.current) {
        moveTo(homeRef.current, 600);
        if (prevZoom.current) glide(prevZoom.current, 600);
        homeRef.current = null;
      }
      return;
    }
    if (!homeRef.current) {
      sim.stop();
      homeRef.current = new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0] as XY]));
      prevZoom.current = svgRef.current ? zoomTransform(svgRef.current) : null;
    }
    const home = homeRef.current;
    const mine = links.filter((l) => cats[l.cat] && ((l.source as N).id === fid || (l.target as N).id === fid));
    const other = (l: L) => ((l.source as N).id === fid ? (l.target as N) : (l.source as N));
    const by = new Map<string, L[]>();
    for (const l of mine) by.set(other(l).id, [...(by.get(other(l).id) ?? []), l]);
    const [cx, cy] = home.get(fid)!;
    const room = focusRoom();
    const W = room.x1 - room.x0, H = room.y1 - room.y0;
    const lay = focusLayout(
      { r: byId[fid].r, name: shortName(PERSON_BY_ID[fid].name) },
      [...by].map(([id, ls]) => {
        const [x, y] = home.get(id)!;
        return { id, r: byId[id].r, name: shortName(PERSON_BY_ID[id].name), lines: ls.map((l) => l.label), angle: Math.atan2(y - cy, x - cx) };
      }),
      W / H,
    );
    const to = new Map(home);
    for (const [id, it] of lay.items) to.set(id, [cx + it.dx, cy + it.dy]);
    setFstate({ id: fid, lay, links: mine });
    setFReady(false);
    moveTo(to, 700, () => setFReady(true));
    const b = lay.bounds;
    const k = Math.min(W / (b.x1 - b.x0), H / (b.y1 - b.y0), 1.4);
    glide(zoomIdentity.translate((room.x0 + room.x1) / 2 - (cx + (b.x0 + b.x1) / 2) * k, (room.y0 + room.y1) / 2 - (cy + (b.y0 + b.y1) / 2) * k).scale(k), 700);
  }, [fid, cats, mode, box.w, box.h, box.head]); // eslint-disable-line react-hooks/exhaustive-deps

  // Dragging a node: in the web the simulation gently follows; around Jesus the node just moves.
  const drag = (id: string) => (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    e.stopPropagation();
    const n = byId[id];
    const startX = e.clientX, startY = e.clientY;
    const ox = n.x ?? 0, oy = n.y ?? 0;
    const free = modeRef.current === 'radial' || !!homeRef.current;
    let moved = false;
    (e.target as Element).setPointerCapture(e.pointerId);
    if (!free) {
      sim.alphaTarget(0.25).restart();
      sim.on('tick', () => force((x) => x + 1));
    }
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 3) moved = true;
      const x = ox + (ev.clientX - startX) / t.k, y = oy + (ev.clientY - startY) / t.k;
      if (free) {
        n.x = x;
        n.y = y;
        force((v) => v + 1);
      } else {
        n.fx = x;
        n.fy = y;
      }
    };
    const up = (ev: PointerEvent) => {
      // A second finger turns the drag into a pinch.
      if (ev.type === 'pointerdown') moved = true;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('pointerdown', up, true);
      if (!free) {
        n.fx = null; n.fy = null;
        sim.alphaTarget(0);
        setTimeout(() => sim.stop(), 1200);
      }
      if (!moved) peek({ kind: 'person', id });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('pointerdown', up, true);
  };

  const neighbors = useMemo(() => {
    if (!active) return null;
    const s = new Set([active]);
    for (const l of links) {
      const a = (l.source as N).id, b = (l.target as N).id;
      if (!cats[l.cat]) continue;
      if (a === active) s.add(b);
      if (b === active) s.add(a);
    }
    return s;
  }, [active, links, cats]);

  const matches = q.trim().length > 1
    ? PEOPLE.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => Number(!!a.minor) - Number(!!b.minor) || (b.n ?? 0) - (a.n ?? 0))
        .slice(0, 8)
    : [];
  /** Opens a person's card; someone outside the hand-written web is shown among everyone. */
  const choose = (id: string) => {
    if (PERSON_BY_ID[id]?.minor) setEveryone(true);
    peek({ kind: 'person', id });
    setQ('');
  };

  /** A link's path: straight in the web; around Jesus, bowed toward the centre so lines bundle. */
  const linkPath = (s: N, d: N) => {
    const sx = s.x ?? 0, sy = s.y ?? 0, dx = d.x ?? 0, dy = d.y ?? 0;
    const curved = mode === 'radial' && !fstate && s.id !== CENTER && d.id !== CENTER;
    const cx = curved ? ((sx + dx) / 2) * 0.55 : (sx + dx) / 2;
    const cy = curved ? ((sy + dy) / 2) * 0.55 : (sy + dy) / 2;
    // End at the target's edge, so arrowheads stay visible.
    const ux = dx - cx, uy = dy - cy, len = Math.hypot(ux, uy) || 1;
    const ex = dx - (ux / len) * (d.r + 3), ey = dy - (uy / len) * (d.r + 3);
    return curved ? `M${sx},${sy} Q${cx},${cy} ${ex},${ey}` : `M${sx},${sy} L${ex},${ey}`;
  };

  // Names and captions, drawn at screen size on top of the graph and placed so that none overlaps
  // another or a dot: the most important first, the rest only where there is room.
  const labels = (() => {
    if (everyone || !box.w || fstate) return null;
    const place = new LabelPlacer({ x0: 2, y0: 0, x1: box.w - 2, y1: box.h });
    const out: JSX.Element[] = [];
    const X = (x: number) => t.x + x * t.k, Y = (y: number) => t.y + y * t.k;
    const grow = Math.min(1.5, Math.max(1, t.k));
    const seen = (x: number, y: number) => x > -80 && x < box.w + 80 && y > box.head - 40 && y < box.h + 40;
    const dotR = (n: N) => (mode === 'radial' && n.id === CENTER ? n.r + 6 : n.r) * t.k;
    // Nothing goes under the header.
    place.add({ x0: -1e4, y0: -1e4, x1: 1e4, y1: box.head });

    const done = new Set<string>();
    const name = (n: N, force: boolean) => {
      if (done.has(n.id)) return;
      done.add(n.id);
      const x = X(n.x ?? 0), y = Y(n.y ?? 0);
      if (!force && !seen(x, y)) return;
      const big = mode === 'radial' && n.id === CENTER;
      const strong = big || n.id === selected || !!neighbors?.has(n.id);
      const size = (big ? 16 : strong ? 13 : 12) * grow, weight = strong ? 700 : 500;
      const text = shortName(PERSON_BY_ID[n.id].name);
      const at = place.place(x, y, dotR(n), textWidth(text, size, weight) + 4, size * 1.25, force);
      if (at) out.push(<text key={n.id} x={at.x} y={at.y} textAnchor="middle" fontSize={size} fontWeight={weight} fill="var(--ink)" className="glabel">{text}</text>);
    };
    const caption = (key: string, text: string, cx: number, top: number, size: number, color: string, serif = false) => {
      const w = textWidth(text, size, 500, serif ? SERIF : undefined) + 6;
      // Around Jesus the periods' names are kept on screen.
      if (mode === 'radial') {
        cx = Math.min(Math.max(cx, w / 2 + 6), box.w - w / 2 - 6);
        top = Math.min(Math.max(top, box.head + 4), box.h - size * 1.2 - 6);
      }
      if (place.placeAt(cx, top, w, size * 1.2)) {
        out.push(<text key={key} x={cx} y={top + size * 0.95} textAnchor="middle" fontSize={size} fill={color} className={`glabel ${serif ? 'serif' : ''}`}>{text}</text>);
      }
    };

    if (mode === 'web') {
      // Period names stay in view under the header as the graph scrolls up.
      ERAS.forEach((e, i) => {
        const size = 15 * grow;
        caption(e.id, e.name, X((i - 4.5) * 190), Math.max(box.head + 4, Y(-330) - size), size, e.color, true);
      });
    } else {
      radial.rings.forEach((r, i) => caption(`ring${i}`, i === 0 ? 'linked to Jesus directly' : `${i + 1} steps from Jesus`, X(0), Y(-r) - 18, 11.5, 'var(--ink-3)'));
      for (const s of radial.sectors) {
        const era = ERA_BY_ID[s.era as keyof typeof ERA_BY_ID];
        const m = (s.a0 + s.a1) / 2, size = 15 * grow;
        const w = textWidth(era.name, size, 500, SERIF);
        const px = X(Math.cos(m) * radial.outer) + Math.cos(m) * 14, py = Y(Math.sin(m) * radial.outer) + Math.sin(m) * 14;
        // Centred on the far side of the circle's edge, so the name reads outward from its period.
        const cx = px + Math.cos(m) * (w / 2), cy = py + Math.sin(m) * (size * 0.7);
        caption(s.era, era.name, cx, cy - size * 0.6, size, era.color, true);
      }
    }

    // Every dot is kept clear of names (period names, placed first, may lie over a dot passing under them).
    for (const n of nodes) if (seen(X(n.x ?? 0), Y(n.y ?? 0))) place.addDot(X(n.x ?? 0), Y(n.y ?? 0), dotR(n) + 1);

    // Whoever is chosen or under the finger, and the people linked to them, come first.
    const first: N[] = [];
    for (const id of [selected, hover]) if (id && byId[id]) first.push(byId[id]);
    if (neighbors) first.push(...nodes.filter((n) => neighbors.has(n.id) && n.id !== selected && n.id !== hover).sort((a, b) => b.deg - a.deg));
    if (mode === 'radial' && !first.includes(byId[CENTER])) first.push(byId[CENTER]);
    first.forEach((n, i) => name(n, i === 0 && n.id === selected));

    if (!neighbors) [...nodes].sort((a, b) => b.deg - a.deg).forEach((n) => name(n, false));
    return <g pointerEvents="none">{out}</g>;
  })();

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="graph">
        {everyone && <EveryoneGraph cats={cats} onHover={setHover} top={box.head} />}
        <svg ref={svgRef} onClick={(e) => e.target === svgRef.current && peek(null)} style={everyone ? { display: 'none' } : undefined}>
          <defs>
            {CATS.map((c) => (
              <marker key={c} id={`arrow-${c}`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={REL_COLORS[c]} />
              </marker>
            ))}
          </defs>
          <g transform={t.toString()}>
            {mode === 'radial' && (
                <g pointerEvents="none">
                  {radial.rings.map((r) => (
                    <circle key={r} r={r} fill="none" stroke="var(--line)" strokeDasharray="3 6" />
                  ))}
                  {radial.sectors.map((s) => {
                    const era = ERA_BY_ID[s.era as keyof typeof ERA_BY_ID];
                    const R = radial.outer;
                    const inner = radial.rings[0] * 0.55;
                    return (
                      <g key={s.era}>
                        <line x1={Math.cos(s.a0) * inner} y1={Math.sin(s.a0) * inner} x2={Math.cos(s.a0) * R} y2={Math.sin(s.a0) * R} stroke={era.color} strokeOpacity={0.25} />
                        <path d={`M${Math.cos(s.a0) * R},${Math.sin(s.a0) * R} A${R},${R} 0 ${s.a1 - s.a0 > Math.PI ? 1 : 0} 1 ${Math.cos(s.a1) * R},${Math.sin(s.a1) * R}`} fill="none" stroke={era.color} strokeWidth={4} strokeOpacity={0.55} strokeLinecap="round" />
                      </g>
                    );
                  })}
                </g>
            )}
            {(fstate ? fstate.links : links).map((l) => {
              if (!cats[l.cat]) return null;
              const s = l.source as N, d = l.target as N;
              const on = active && (s.id === active || d.id === active);
              const dim = active && !on;
              const symmetric = l.label.startsWith('married') || l.label.startsWith('sibling') || l.label.startsWith('twin') || l.label.startsWith('friend') || l.label.startsWith('co-worker');
              return (
                <path
                  key={l.i}
                  d={linkPath(s, d)}
                  fill="none"
                  // Links to Christ cross the whole web, so through time they stay faint until hovered.
                  opacity={dim ? 0.05 : on ? 1 : mode === 'web' && l.cat === 'christ' ? 0.16 : mode === 'radial' ? 0.35 : 0.5}
                  style={{ transition: 'opacity .3s' }}
                  stroke={REL_COLORS[l.cat]}
                  strokeWidth={on ? 2.2 : 1.3}
                  markerEnd={symmetric ? undefined : `url(#arrow-${l.cat})`}
                  strokeDasharray={l.cat === 'conflict' ? '5 4' : l.cat === 'christ' ? '2 3' : undefined}
                />
              );
            })}
            {nodes.map((n) => {
              const p = PERSON_BY_ID[n.id];
              const color = ERA_BY_ID[p.era].color;
              const on = neighbors?.has(n.id);
              const dim = neighbors && !on;
              const gone = !!fstate && !on;
              const isSel = selected === n.id;
              const big = mode === 'radial' && n.id === CENTER;
              const r = big ? n.r + 6 : n.r;
              return (
                <g
                  key={n.id}
                  data-node
                  transform={`translate(${n.x},${n.y})`}
                  style={{ cursor: 'pointer', transition: 'opacity .3s', pointerEvents: gone ? 'none' : undefined }}
                  opacity={gone ? 0 : dim ? 0.15 : 1}
                  onPointerEnter={() => setHover(n.id)}
                  onPointerLeave={() => setHover(null)}
                  onPointerDown={drag(n.id)}
                >
                  {isSel && <circle r={r + 8} fill="none" stroke={color} strokeWidth={2} opacity={0.6}><animate attributeName="r" values={`${r + 5};${r + 11};${r + 5}`} dur="2s" repeatCount="indefinite" /></circle>}
                  <circle r={r} fill={color} stroke="var(--bg)" strokeWidth={2} />
                  {n.id === CENTER && <circle r={r + 3} fill="none" stroke="var(--gold)" strokeWidth={1.5} />}
                </g>
              );
            })}
            {fstate && fReady && <FocusLabels f={fstate} byId={byId} />}
          </g>
          {labels}
        </svg>
      </div>

      {active && !fstate && <RelationCard id={active} cats={cats} />}

      <div className={`vhead people-head ${selected ? 'peeking' : ''}`} ref={headRef}>
        <h1>People</h1>
        <div className="people-find">
          <label className="search">
            <IconSearch />
            <input placeholder="Find a person" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) choose(matches[0].id); }} />
          </label>
          {matches.length > 0 && (
            <div className="glass" style={{ position: 'absolute', top: 46, left: 0, right: 0, padding: 6, zIndex: 10 }}>
              {matches.map((m) => (
                <button key={m.id} className="rel" style={{ width: '100%' }} onClick={() => choose(m.id)}>
                  <span className="dot" style={{ background: ERA_BY_ID[m.era].color }} />{m.name}
                  {m.minor && <span className="ref">{m.refs[0]}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="seg" role="group" aria-label="Layout">
          <button aria-pressed={!everyone && mode === 'web'} onClick={() => { setEveryone(false); setMode('web'); }}>Through time</button>
          <button aria-pressed={!everyone && mode === 'radial'} onClick={() => { setEveryone(false); setMode('radial'); }}>Around Jesus</button>
          <button aria-pressed={everyone} onClick={() => setEveryone(true)}>Everyone</button>
        </div>
        <div className="chip-row" role="group" aria-label="Kinds of relationship">
          {CATS.map((c) => (
            <button key={c} className="chip" aria-pressed={cats[c]} onClick={() => setCats((s) => ({ ...s, [c]: !s[c] }))}>
              <span className="dot" style={{ background: REL_COLORS[c] }} />
              {REL_CATEGORY_NAMES[c]}
            </button>
          ))}
        </div>
        <span className="sub">
          {everyone
            ? `${PEOPLE.length.toLocaleString()} people · ${RELATIONS.length.toLocaleString()} relationships · zoom in to see names`
            : `${nodes.length} key people · ${links.length} relationships · hover to see them, drag to explore`}
        </span>
      </div>
      <Peek view="people" />
    </div>
  );
}

/**
 * The relationships of the person under the pointer, as short sentences grouped by kind: easier to
 * read than labels along the lines, which pile on top of each other around well-connected people.
 */
function RelationCard({ id, cats }: { id: string; cats: Record<RelCategory, boolean> }) {
  const person = PERSON_BY_ID[id];
  const groups = useMemo(() => {
    const out = new Map<string, { dir: 'in' | 'out'; label: string; color: string; cat: RelCategory; names: string[] }>();
    for (const r of relationsOf(id)) {
      if (!cats[r.cat]) continue;
      const k = `${r.dir}|${r.label}`;
      if (!out.has(k)) out.set(k, { dir: r.dir, label: r.label, color: r.color, cat: r.cat, names: [] });
      out.get(k)!.names.push(shortName(PERSON_BY_ID[r.otherId]?.name ?? r.otherId));
    }
    return [...out.values()].sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat));
  }, [id, cats]);
  if (!person) return null;
  const name = shortName(person.name);
  return (
    <div className="rel-card glass" aria-live="polite">
      <div className="rc-head">
        <span className="dot" style={{ background: ERA_BY_ID[person.era].color }} />
        <b>{name}</b>
        <span className="rc-era">{ERA_BY_ID[person.era].name}</span>
      </div>
      {groups.length === 0 ? (
        <div className="rc-none">No relationships shown with the current filters.</div>
      ) : (
        <ul>
          {groups.map((g) => (
            <li key={`${g.dir}|${g.label}`} style={{ ['--rc' as string]: g.color }}>
              {g.dir === 'out' ? (
                <>
                  <span className="rc-label">{g.label}</span> <span className="rc-names">{g.names.join(', ')}</span>
                </>
              ) : (
                <>
                  <span className="rc-names">{g.names.join(', ')}</span> <span className="rc-label">{g.label}</span> {name}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
