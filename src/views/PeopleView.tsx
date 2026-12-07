import { useEffect, useMemo, useRef, useState } from 'react';
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useStore } from '../store';
import { PEOPLE, PERSON_BY_ID, RELATIONS, REL_COLORS, REL_TYPES, relLabel, type RelCategory } from '../data/people';
import { ERAS, ERA_BY_ID } from '../data/eras';
import { Peek } from '../components/Peek';
import { IconSearch } from '../components/Icons';

interface N extends SimulationNodeDatum { id: string; deg: number; r: number; era: string }
interface L extends SimulationLinkDatum<N> { i: number; cat: RelCategory; label: string }

const ERA_INDEX = Object.fromEntries(ERAS.map((e, i) => [e.id, i]));

function useLayout() {
  return useMemo(() => {
    const deg: Record<string, number> = {};
    for (const r of RELATIONS) {
      deg[r.from] = (deg[r.from] ?? 0) + 1;
      deg[r.to] = (deg[r.to] ?? 0) + 1;
    }
    const nodes: N[] = PEOPLE.map((p) => ({ id: p.id, deg: deg[p.id] ?? 0, r: 5 + Math.sqrt(deg[p.id] ?? 0) * 2.6, era: p.era }));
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
      .force('link', forceLink<N, L>(links).distance((l) => (l.cat === 'family' ? 46 : 70)).strength(0.55))
      .force('charge', forceManyBody().strength(-170))
      .force('collide', forceCollide<N>().radius((n) => n.r + 10))
      .force('x', forceX<N>((n) => (ERA_INDEX[n.era] - 4.5) * 190).strength(0.12))
      .force('y', forceY(0).strength(0.05))
      .stop();
    for (let i = 0; i < 420; i++) sim.tick();
    return { nodes, links, byId, sim };
  }, []);
}

export default function PeopleView() {
  const { nodes, links, byId, sim } = useLayout();
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown>>();
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [, force] = useState(0);
  const [hover, setHover] = useState<string | null>(null);
  const [cats, setCats] = useState<Record<RelCategory, boolean>>({ family: true, conflict: true, calling: true, alliance: true });
  const [q, setQ] = useState('');
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const selected = focus?.kind === 'person' ? focus.id : null;
  const active = hover ?? selected;

  useEffect(() => {
    const svg = svgRef.current!;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 4])
      .filter((e: Event) => e.type === 'wheel' || !(e.target as Element).closest?.('[data-node]'))
      .on('zoom', (e) => setT(e.transform));
    zoomRef.current = z;
    const { width, height } = svg.getBoundingClientRect();
    select(svg).call(z).call(z.transform, zoomIdentity.translate(width / 2, height / 2 + 30).scale(Math.min(0.62, width / 2000)));
    return () => { select(svg).on('.zoom', null); };
  }, []);

  const centerOn = (id: string) => {
    const n = byId[id];
    const svg = svgRef.current;
    if (!n || !svg || !zoomRef.current) return;
    const { width, height } = svg.getBoundingClientRect();
    const k = Math.max(t.k, 1.1);
    const goal = zoomIdentity.translate(width / 2 - (n.x ?? 0) * k - (focus ? 180 : 0), height / 2 - (n.y ?? 0) * k).scale(k);
    const start = t;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 650);
      const e = 1 - Math.pow(1 - p, 3);
      select(svg).call(zoomRef.current!.transform, zoomIdentity.translate(start.x + (goal.x - start.x) * e, start.y + (goal.y - start.y) * e).scale(start.k + (goal.k - start.k) * e));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  useEffect(() => {
    if (selected) centerOn(selected);
  }, [selected]);

  // Dragging a node gently re-runs the simulation.
  const drag = (id: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    const n = byId[id];
    const startX = e.clientX, startY = e.clientY;
    const ox = n.x ?? 0, oy = n.y ?? 0;
    let moved = false;
    (e.target as Element).setPointerCapture(e.pointerId);
    sim.alphaTarget(0.25).restart();
    sim.on('tick', () => force((x) => x + 1));
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 3) moved = true;
      n.fx = ox + (ev.clientX - startX) / t.k;
      n.fy = oy + (ev.clientY - startY) / t.k;
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      n.fx = null; n.fy = null;
      sim.alphaTarget(0);
      setTimeout(() => sim.stop(), 1200);
      if (!moved) peek({ kind: 'person', id });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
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

  const matches = q.trim().length > 1 ? PEOPLE.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="graph">
        <svg ref={svgRef} onClick={(e) => e.target === svgRef.current && peek(null)}>
          <defs>
            {(Object.keys(REL_COLORS) as RelCategory[]).map((c) => (
              <marker key={c} id={`arrow-${c}`} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill={REL_COLORS[c]} />
              </marker>
            ))}
          </defs>
          <g transform={t.toString()}>
            {/* era captions */}
            {ERAS.map((e, i) => (
              <text key={e.id} x={(i - 4.5) * 190} y={-330} textAnchor="middle" fontSize={22} fontFamily="var(--serif)" fill={e.color} opacity={0.75} style={{ fontFamily: 'var(--serif)' }}>
                {e.name}
              </text>
            ))}
            {links.map((l) => {
              if (!cats[l.cat]) return null;
              const s = l.source as N, d = l.target as N;
              const on = active && (s.id === active || d.id === active);
              const dim = active && !on;
              const dx = (d.x ?? 0) - (s.x ?? 0), dy = (d.y ?? 0) - (s.y ?? 0);
              const len = Math.hypot(dx, dy) || 1;
              const x2 = (d.x ?? 0) - (dx / len) * (d.r + 3), y2 = (d.y ?? 0) - (dy / len) * (d.r + 3);
              const symmetric = l.label.startsWith('married') || l.label.startsWith('sibling') || l.label.startsWith('twin') || l.label.startsWith('friend') || l.label.startsWith('co-worker');
              return (
                <g key={l.i} opacity={dim ? 0.06 : on ? 1 : 0.5} style={{ transition: 'opacity .3s' }}>
                  <line x1={s.x} y1={s.y} x2={x2} y2={y2} stroke={REL_COLORS[l.cat]} strokeWidth={on ? 2.2 : 1.3} markerEnd={symmetric ? undefined : `url(#arrow-${l.cat})`} strokeDasharray={l.cat === 'conflict' ? '5 4' : undefined} />
                  {on && (neighbors?.size ?? 0) <= 12 && (
                    <text x={((s.x ?? 0) + (d.x ?? 0)) / 2} y={((s.y ?? 0) + (d.y ?? 0)) / 2 - 4} textAnchor="middle" fontSize={10.5} fontWeight={600} fill={REL_COLORS[l.cat]} style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
                      {l.label}
                    </text>
                  )}
                </g>
              );
            })}
            {nodes.map((n) => {
              const p = PERSON_BY_ID[n.id];
              const color = ERA_BY_ID[p.era].color;
              const on = neighbors?.has(n.id);
              const dim = neighbors && !on;
              const showLabel = on || n.deg >= 4 || t.k > 0.95;
              const isSel = selected === n.id;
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
                  {isSel && <circle r={n.r + 8} fill="none" stroke={color} strokeWidth={2} opacity={0.6}><animate attributeName="r" values={`${n.r + 5};${n.r + 11};${n.r + 5}`} dur="2s" repeatCount="indefinite" /></circle>}
                  <circle r={n.r} fill={color} stroke="var(--bg)" strokeWidth={2} />
                  {n.id === 'jesus' && <circle r={n.r + 3} fill="none" stroke="var(--gold)" strokeWidth={1.5} />}
                  {showLabel && (
                    <text y={n.r + 13} textAnchor="middle" fontSize={on || isSel ? 13 : 11.5} fontWeight={on || isSel ? 700 : 500} fill="var(--ink)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
                      {p.name.replace(' son of Zebedee', '').replace(' the brother of Jesus', ' (brother of Jesus)')}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="vhead">
        <h1>People</h1>
        <div style={{ position: 'relative' }}>
          <label className="search" style={{ width: 230 }}>
            <IconSearch />
            <input placeholder="Find a person" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && matches[0]) { peek({ kind: 'person', id: matches[0].id }); setQ(''); } }} />
          </label>
          {matches.length > 0 && (
            <div className="glass" style={{ position: 'absolute', top: 46, left: 0, right: 0, padding: 6, zIndex: 10 }}>
              {matches.map((m) => (
                <button key={m.id} className="rel" style={{ width: '100%' }} onClick={() => { peek({ kind: 'person', id: m.id }); setQ(''); }}>
                  <span className="dot" style={{ background: ERA_BY_ID[m.era].color }} />{m.name}
                </button>
              ))}
            </div>
          )}
        </div>
        {(Object.keys(REL_COLORS) as RelCategory[]).map((c) => (
          <button key={c} className="chip" aria-pressed={cats[c]} onClick={() => setCats((s) => ({ ...s, [c]: !s[c] }))}>
            <span className="dot" style={{ background: REL_COLORS[c] }} />
            {c === 'family' ? 'Family' : c === 'conflict' ? 'Conflict' : c === 'calling' ? 'Calling & succession' : 'Allies & help'}
          </button>
        ))}
        <span className="sub">{PEOPLE.length} people · {RELATIONS.length} relationships · drag to explore</span>
      </div>
      <Peek view="people" />
    </div>
  );
}
