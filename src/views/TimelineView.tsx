import { useEffect, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useStore } from '../store';
import { BOOKS, BOOK_BY_ID, GENRE_COLORS, formatYear, type Book } from '../data/books';
import { EVENTS, EVENT_BY_ID } from '../data/events';
import { ERAS, ERA_BY_ID } from '../data/eras';
import { PERSON_BY_ID } from '../data/people';
import { Peek } from '../components/Peek';

const DOMAIN: [number, number] = [-2250, 130];
const ROW = 17;
const PAD_L = 16;

function useSize(ref: React.RefObject<HTMLElement>) {
  const [s, setS] = useState({ w: 1000, h: 700 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setS({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return s;
}

/** Greedy interval packing into rows; returns row index per item (or -1 if over maxRows). */
function pack<T>(items: T[], extent: (t: T) => [number, number], maxRows = 99): number[] {
  const ends: number[] = [];
  return items.map((it) => {
    const [a, b] = extent(it);
    for (let r = 0; r < ends.length; r++) {
      if (a > ends[r] + 3) {
        ends[r] = b;
        return r;
      }
    }
    if (ends.length >= maxRows) return -1;
    ends.push(b);
    return ends.length - 1;
  });
}

function niceTicks(a: number, b: number, px: number) {
  const span = b - a;
  const target = px / 110;
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
  const step = steps.find((s) => span / s <= target) ?? 1000;
  const out: number[] = [];
  for (let y = Math.ceil(a / step) * step; y <= b; y += step) out.push(y === 0 ? 1 : y);
  return out;
}

export default function TimelineView() {
  const wrap = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown>>();
  const { w, h } = useSize(wrap);
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [mode, setMode] = useState<'trad' | 'crit'>('trad');
  const [hoverBook, setHoverBook] = useState<string | null>(null);
  const [lanes, setLanes] = useState({ events: true, span: true, written: true });
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);

  const base = useMemo(() => scaleLinear().domain(DOMAIN).range([PAD_L, Math.max(400, w) - PAD_L]), [w]);
  const x = useMemo(() => t.rescaleX(base), [t, base]);

  useEffect(() => {
    if (!svgRef.current) return;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 120])
      .translateExtent([[0, 0], [Math.max(400, w), h]])
      .extent([[0, 0], [Math.max(400, w), h]])
      .filter((e) => !(e.type === 'dblclick'))
      .on('zoom', (e) => setT(e.transform));
    zoomRef.current = z;
    select(svgRef.current).call(z);
    return () => {
      select(svgRef.current!).on('.zoom', null);
    };
  }, [w, h]);

  // Smoothly zoom to a year range.
  const zoomTo = (a: number, b: number) => {
    if (!svgRef.current || !zoomRef.current) return;
    const W = Math.max(400, w);
    const k = Math.min(120, Math.max(1, (W - 2 * PAD_L) / Math.abs(base(b) - base(a)) / 1.6));
    const mid = base((a + b) / 2);
    const goal = zoomIdentity.translate(W / 2 - mid * k, 0).scale(k);
    const start = t;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 700);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = zoomIdentity.translate(start.x + (goal.x - start.x) * e, 0).scale(start.k + (goal.k - start.k) * e);
      select(svgRef.current!).call(zoomRef.current!.transform, cur);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  useEffect(() => {
    if (!focus) return;
    if (focus.kind === 'event') {
      const e = EVENT_BY_ID[focus.id];
      if (e.year !== null) zoomTo(e.year - 60, e.year + 60);
    } else if (focus.kind === 'book') {
      const b = BOOK_BY_ID[focus.id];
      const r = b.span ? [Math.min(b.span[0], b[mode][0]), Math.max(b.span[1], b[mode][1])] : b[mode];
      zoomTo(r[0] - 20, r[1] + 20);
    } else if (focus.kind === 'person') {
      const era = ERA_BY_ID[PERSON_BY_ID[focus.id].era];
      if (era.range) zoomTo(era.range[0], era.range[1]);
    }
  }, [focus?.kind, focus?.id, w]);

  const dated = EVENTS.filter((e) => e.year !== null).sort((a, b) => a.year! - b.year!);
  const undated = EVENTS.filter((e) => e.year === null);
  const personEvents = focus?.kind === 'person' ? new Set(dated.filter((e) => e.people.includes(focus.id)).map((e) => e.id)) : null;

  // Event label packing
  const evRows = pack(dated, (e) => { const px = x(e.year!); return [px - 4, px + 12 + e.title.length * 6.4]; }, 6);
  const evRowCount = Math.max(1, Math.max(...evRows) + 1);

  const spanBooks = BOOKS.filter((b) => b.span).sort((a, b) => a.span![0] - b.span![0]);
  const spanRows = pack(spanBooks, (b) => [x(b.span![0]), Math.max(x(b.span![1]), x(b.span![0]) + 4)]);
  const wrBooks = [...BOOKS].sort((a, b) => a[mode][0] - b[mode][0]);
  const wrRows = pack(wrBooks, (b) => [x(b[mode][0]), Math.max(x(b[mode][1]), x(b[mode][0]) + 4)]);

  const TOP = w < 900 ? 190 : 150;
  const evH = lanes.events ? evRowCount * 24 + 36 : 0;
  const spanY = TOP + evH + 34;
  const spanH = lanes.span ? (Math.max(...spanRows) + 1) * ROW : 0;
  const wrY = spanY + spanH + (lanes.span ? 58 : 0);
  const wrH = lanes.written ? (Math.max(...wrRows) + 1) * ROW : 0;
  const totalH = Math.max(h, wrY + wrH + 110);

  const ticks = niceTicks(x.invert(0), x.invert(w), w);
  const activeBook = hoverBook ?? (focus?.kind === 'book' ? focus.id : null);

  const bookBar = (b: Book, row: number, y0: number, range: [number, number], kind: 'span' | 'written') => {
    const x0 = x(range[0]);
    const x1 = Math.max(x(range[1]), x0 + 4);
    if (x1 < -50 || x0 > w + 50) return null;
    const on = activeBook === b.id;
    const dim = activeBook && !on;
    const label = b.name;
    const fits = x1 - x0 > label.length * 6.3 + 12;
    return (
      <g
        key={`${kind}-${b.id}`}
        transform={`translate(0, ${y0 + row * ROW})`}
        style={{ cursor: 'pointer', transition: 'opacity .25s' }}
        opacity={dim ? 0.28 : 1}
        onMouseEnter={() => setHoverBook(b.id)}
        onMouseLeave={() => setHoverBook(null)}
        onClick={() => peek({ kind: 'book', id: b.id })}
      >
        <rect x={x0} y={0} width={x1 - x0} height={ROW - 4} rx={(ROW - 4) / 2} fill={GENRE_COLORS[b.genre]} opacity={kind === 'span' ? 0.55 : 0.9} stroke={on ? 'var(--ink)' : 'none'} strokeWidth={1.2} />
        {fits ? (
          <text x={x0 + 8} y={ROW - 8} fontSize={10.5} fontWeight={600} fill="#fff">{label}</text>
        ) : on ? (
          <text x={x1 + 6} y={ROW - 8} fontSize={11} fontWeight={600} fill="var(--ink)">{label}</text>
        ) : null}
        <title>{`${b.name} — ${kind === 'span' ? 'describes' : 'written'} ${formatYear(range[0])}${range[0] !== range[1] ? ' – ' + formatYear(range[1]) : ''}`}</title>
      </g>
    );
  };

  // Connector between narrated span and writing date for the active book
  let connector: JSX.Element | null = null;
  if (activeBook && lanes.span && lanes.written) {
    const b = BOOK_BY_ID[activeBook];
    const si = spanBooks.findIndex((s) => s.id === activeBook);
    const wi = wrBooks.findIndex((s) => s.id === activeBook);
    if (b.span && si >= 0 && wi >= 0) {
      const ya = spanY + spanRows[si] * ROW + ROW - 4;
      const yb = wrY + wrRows[wi] * ROW;
      const a0 = x(b.span[0]), a1 = Math.max(x(b.span[1]), a0 + 4);
      const b0 = x(b[mode][0]), b1 = Math.max(x(b[mode][1]), b0 + 4);
      const my = (ya + yb) / 2;
      const gap = b[mode][0] - b.span[1];
      connector = (
        <g pointerEvents="none">
          <path d={`M${a0},${ya} C${a0},${my} ${b0},${my} ${b0},${yb} L${b1},${yb} C${b1},${my} ${a1},${my} ${a1},${ya} Z`} fill={GENRE_COLORS[b.genre]} opacity={0.16} />
          {gap > 0 && (
            <text x={(a1 + b0) / 2} y={my} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="var(--ink-2)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
              written ~{gap} years after the events
            </text>
          )}
        </g>
      );
    }
  }

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
    <div className="tl scroll-y" ref={wrap} style={{ overflowX: 'hidden' }}>
      <svg ref={svgRef} style={{ height: totalH }} onClick={(e) => e.target === svgRef.current && peek(null)}>
        {/* era bands */}
        {[...ERAS.filter((e) => e.range), { id: 'between', name: 'Between the Testaments (no canonical narrative)', range: [-400, -6] as [number, number], color: '#9a8f7a' }].map((e) => {
          const a = x(e.range![0]), b = x(e.range![1]);
          if (b < 0 || a > w) return null;
          return (
            <g key={e.id}>
              <rect x={a} y={TOP - 26} width={Math.max(1, b - a)} height={totalH} fill={e.color} opacity={0.07} />
              <rect x={a} y={TOP - 26} width={Math.max(1, b - a)} height={3} fill={e.color} opacity={0.8} />
              {b - a > e.name.length * 6.5 && (
                <text x={Math.max(a, 0) + 6} y={TOP - 10} fontSize={11.5} fontWeight={600} fill={e.color}>{e.name}</text>
              )}
            </g>
          );
        })}
        {/* axis */}
        <g className="axis">
          {ticks.map((y) => (
            <g key={y} transform={`translate(${x(y)},0)`}>
              <line y1={TOP - 34} y2={totalH} stroke="var(--line)" />
              <text y={TOP - 40} textAnchor="middle">{formatYear(y)}</text>
            </g>
          ))}
        </g>

        {connector}

        {/* events */}
        {lanes.events && (
          <g>
            <text className="lane-label" x={14} y={TOP + 10}>Events</text>
            {dated.map((e, i) => {
              const px = x(e.year!);
              if (px < -200 || px > w + 50) return null;
              const row = evRows[i];
              const on = focus?.kind === 'event' && focus.id === e.id;
              const pdim = personEvents && !personEvents.has(e.id);
              const color = ERA_BY_ID[e.era].color;
              const y = TOP + 26 + Math.max(row, 0) * 24;
              return (
                <g key={e.id} style={{ cursor: 'pointer' }} opacity={pdim ? 0.25 : 1} onClick={() => peek({ kind: 'event', id: e.id })}>
                  {row >= 0 && <line x1={px} x2={px} y1={TOP + 22} y2={y} stroke={color} opacity={0.5} />}
                  <circle cx={px} cy={row >= 0 ? y : TOP + 22} r={on ? 7 : 5} fill={color} stroke="var(--bg)" strokeWidth={2} />
                  {row >= 0 && (
                    <text x={px + 10} y={y + 4} fontSize={12} fontWeight={on ? 700 : 500} fill="var(--ink)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3 }}>
                      {e.title}
                    </text>
                  )}
                  <title>{`${e.title} — c. ${formatYear(e.year!)}${e.dateNote ? ` (${e.dateNote})` : ''}`}</title>
                </g>
              );
            })}
          </g>
        )}

        {/* narrated span */}
        {lanes.span && (
          <g>
            <text className="lane-label" x={14} y={spanY - 10}>What each book describes</text>
            {spanBooks.map((b, i) => bookBar(b, spanRows[i], spanY, b.span!, 'span'))}
          </g>
        )}

        {/* written */}
        {lanes.written && (
          <g>
            <text className="lane-label" x={14} y={wrY - 10}>When each book was written · {mode === 'trad' ? 'traditional dating' : 'critical scholarship'}</text>
            {wrBooks.map((b, i) => bookBar(b, wrRows[i], wrY, b[mode], 'written'))}
          </g>
        )}
      </svg>
    </div>

      <div className="vhead" style={{ background: 'linear-gradient(var(--bg) 60%, transparent)' }}>
        <h1>Timeline</h1>
        <button className="chip" aria-pressed={lanes.events} onClick={() => setLanes((l) => ({ ...l, events: !l.events }))}>Events</button>
        <button className="chip" aria-pressed={lanes.span} onClick={() => setLanes((l) => ({ ...l, span: !l.span }))}>Narrated period</button>
        <button className="chip" aria-pressed={lanes.written} onClick={() => setLanes((l) => ({ ...l, written: !l.written }))}>Authorship</button>
        <span style={{ width: 8 }} />
        <button className="chip" aria-pressed={mode === 'trad'} onClick={() => setMode('trad')}>Traditional dates</button>
        <button className="chip" aria-pressed={mode === 'crit'} onClick={() => setMode('crit')}>Critical dates</button>
        <span style={{ width: 8 }} />
        <span className="sub">Undated:</span>
        {undated.map((e) => (
          <button key={e.id} className="chip" onClick={() => peek({ kind: 'event', id: e.id })}>{e.title}</button>
        ))}
        <button className="btn ghost" onClick={() => zoomTo(DOMAIN[0] + 60, DOMAIN[1] - 20)}>Reset view</button>
      </div>
      <Peek view="timeline" />
    </div>
  );
}
