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
  const [q, setQ] = useState('');
  // Everyone the Bible names, on its own canvas (EveryoneGraph), instead of the hand-written web.
  const [everyone, setEveryone] = useState(false);
  usePeopleIndex();
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const selected = focus?.kind === 'person' ? focus.id : null;
  const active = hover ?? selected;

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
    const svg = svgRef.current!;
    const { width, height } = svg.getBoundingClientRect();
    if (m === 'web') return zoomIdentity.translate(width / 2, height / 2 + 30).scale(Math.min(0.62, width / 2000));
    const k = Math.min(1, (Math.min(width, height - 120) / 2) / radial.outer);
    return zoomIdentity.translate(width / 2 - (focus ? 180 : 0), height / 2 + 40).scale(k);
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
    return () => { select(svg).on('.zoom', null); };
  }, []);

  /** Switches layout, moving every person smoothly from one place to the other. */
  const setMode = (m: Mode) => {
    if (m === modeRef.current) return;
    if (m === 'radial') webPos.current = new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0]]));
    sim.stop();
    const from = new Map(nodes.map((n) => [n.id, [n.x ?? 0, n.y ?? 0] as XY]));
    const to = m === 'radial' ? radial.pos : webPos.current!;
    cancelAnimationFrame(anim.current);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 800);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      for (const n of nodes) {
        const a = from.get(n.id)!, b = to.get(n.id) ?? a;
        n.x = a[0] + (b[0] - a[0]) * e;
        n.y = a[1] + (b[1] - a[1]) * e;
      }
      force((x) => x + 1);
      if (p < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
    modeRef.current = m;
    setModeState(m);
    glide(homeView(m), 800);
  };

  const centerOn = (id: string) => {
    const n = byId[id];
    const svg = svgRef.current;
    if (!n || !svg || !zoomRef.current) return;
    const { width, height } = svg.getBoundingClientRect();
    const k = Math.max(t.k, 1.1);
    glide(zoomIdentity.translate(width / 2 - (n.x ?? 0) * k - (focus ? 180 : 0), height / 2 - (n.y ?? 0) * k).scale(k));
  };

  useEffect(() => {
    if (selected) centerOn(selected);
  }, [selected]);

  // Dragging a node: in the web the simulation gently follows; around Jesus the node just moves.
  const drag = (id: string) => (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    e.stopPropagation();
    const n = byId[id];
    const startX = e.clientX, startY = e.clientY;
    const ox = n.x ?? 0, oy = n.y ?? 0;
    const free = modeRef.current === 'radial';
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
    const curved = mode === 'radial' && s.id !== CENTER && d.id !== CENTER;
    const cx = curved ? ((sx + dx) / 2) * 0.55 : (sx + dx) / 2;
    const cy = curved ? ((sy + dy) / 2) * 0.55 : (sy + dy) / 2;
    // End at the target's edge, so arrowheads stay visible.
    const ux = dx - cx, uy = dy - cy, len = Math.hypot(ux, uy) || 1;
    const ex = dx - (ux / len) * (d.r + 3), ey = dy - (uy / len) * (d.r + 3);
    return curved ? `M${sx},${sy} Q${cx},${cy} ${ex},${ey}` : `M${sx},${sy} L${ex},${ey}`;
  };

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="graph">
        {everyone && <EveryoneGraph cats={cats} onHover={setHover} />}
        <svg ref={svgRef} onClick={(e) => e.target === svgRef.current && peek(null)} style={everyone ? { display: 'none' } : undefined}>
          <defs>
            {CATS.map((c) => (
              <marker key={c} id={`arrow-${c}`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={REL_COLORS[c]} />
              </marker>
            ))}
          </defs>
          <g transform={t.toString()}>
            {mode === 'web'
              ? ERAS.map((e, i) => (
                  <text key={e.id} x={(i - 4.5) * 190} y={-330} textAnchor="middle" fontSize={22} fill={e.color} opacity={0.75} style={{ fontFamily: 'var(--serif)' }}>
                    {e.name}
                  </text>
                ))
              : (
                <g pointerEvents="none">
                  {radial.rings.map((r, i) => (
                    <g key={r}>
                      <circle r={r} fill="none" stroke="var(--line)" strokeDasharray="3 6" />
                      <text y={-r - 8} textAnchor="middle" fontSize={12} fill="var(--ink-3)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
                        {i === 0 ? 'linked to Jesus directly' : `${i + 1} steps from Jesus`}
                      </text>
                    </g>
                  ))}
                  {radial.sectors.map((s) => {
                    const era = ERA_BY_ID[s.era as keyof typeof ERA_BY_ID];
                    const m = (s.a0 + s.a1) / 2;
                    const R = radial.outer;
                    const inner = radial.rings[0] * 0.55;
                    return (
                      <g key={s.era}>
                        <line x1={Math.cos(s.a0) * inner} y1={Math.sin(s.a0) * inner} x2={Math.cos(s.a0) * R} y2={Math.sin(s.a0) * R} stroke={era.color} strokeOpacity={0.25} />
                        <path d={`M${Math.cos(s.a0) * R},${Math.sin(s.a0) * R} A${R},${R} 0 ${s.a1 - s.a0 > Math.PI ? 1 : 0} 1 ${Math.cos(s.a1) * R},${Math.sin(s.a1) * R}`} fill="none" stroke={era.color} strokeWidth={4} strokeOpacity={0.55} strokeLinecap="round" />
                        <text x={Math.cos(m) * (R + 30)} y={Math.sin(m) * (R + 30) + 7} textAnchor={Math.abs(Math.cos(m)) < 0.3 ? 'middle' : Math.cos(m) > 0 ? 'start' : 'end'} fontSize={22} fill={era.color} style={{ fontFamily: 'var(--serif)' }}>
                          {era.name}
                        </text>
                      </g>
                    );
                  })}
                </g>
              )}
            {links.map((l) => {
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
              const showLabel = on || n.id === CENTER || (mode === 'radial' ? n.deg >= 3 || t.k > 0.75 : n.deg >= 4 || t.k > 0.95);
              const isSel = selected === n.id;
              const big = mode === 'radial' && n.id === CENTER;
              const r = big ? n.r + 6 : n.r;
              return (
                <g
                  key={n.id}
                  data-node
                  transform={`translate(${n.x},${n.y})`}
                  style={{ cursor: 'pointer', transition: 'opacity .3s' }}
                  opacity={dim ? 0.15 : 1}
                  onPointerEnter={() => setHover(n.id)}
                  onPointerLeave={() => setHover(null)}
                  onPointerDown={drag(n.id)}
                >
                  {isSel && <circle r={r + 8} fill="none" stroke={color} strokeWidth={2} opacity={0.6}><animate attributeName="r" values={`${r + 5};${r + 11};${r + 5}`} dur="2s" repeatCount="indefinite" /></circle>}
                  <circle r={r} fill={color} stroke="var(--bg)" strokeWidth={2} />
                  {n.id === CENTER && <circle r={r + 3} fill="none" stroke="var(--gold)" strokeWidth={1.5} />}
                  {showLabel && (
                    <text y={r + 13} textAnchor="middle" fontSize={big ? 16 : on || isSel ? 13 : 11.5} fontWeight={on || isSel || big ? 700 : 500} fill="var(--ink)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
                      {shortName(p.name)}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {active && <RelationCard id={active} cats={cats} />}

      <div className="vhead">
        <h1>People</h1>
        <div style={{ position: 'relative' }}>
          <label className="search" style={{ width: 230 }}>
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
        {CATS.map((c) => (
          <button key={c} className="chip" aria-pressed={cats[c]} onClick={() => setCats((s) => ({ ...s, [c]: !s[c] }))}>
            <span className="dot" style={{ background: REL_COLORS[c] }} />
            {REL_CATEGORY_NAMES[c]}
          </button>
        ))}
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
