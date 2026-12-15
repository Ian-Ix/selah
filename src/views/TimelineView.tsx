import { useEffect, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { zoom as d3zoom, zoomIdentity, zoomTransform, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { useStore, TL_SCALES } from '../store';
import { EVENT_ICONS } from '../data/eventIcons';
import { BOOKS, BOOK_BY_ID, GENRE_COLORS, formatYear, type Book } from '../data/books';
import { EVENTS, EVENT_BY_ID } from '../data/events';
import { HISTORY_EVENTS } from '../data/historyEvents';
import { ERAS, ERA_BY_ID, EXTRA_ERAS } from '../data/eras';
import { PERSON_BY_ID } from '../data/people';
import { Peek } from '../components/Peek';
import { textWidth } from '../lib/labels';

const DOMAIN: [number, number] = [-2250, 480];
const PAD_L = 16;
const MAX_K = 120;
/** Room kept beyond the first and last thing on the timeline, in pixels. */
const EDGE = 24;
/** How long names take to slide to new rows as the zoom changes. */
const SLIDE = 'transform .35s cubic-bezier(.2,.7,.2,1)';
/** The space between sections. */
const GAP = 20;
/** Where the open sections, the dating and the years in view are remembered. */
const LANES_KEY = 'selah.tl.lanes';
const MODE_KEY = 'selah.tl.mode';
const VIEW_KEY = 'selah.tl.view';
/** The periods, in order, with the years between the Testaments as one of them; with history beyond the
    Bible shown, the church fathers too. */
const band = (e: (typeof ERAS)[number]) => ({ id: e.id as string, name: e.name, color: e.color, range: e.range! });
const BIBLE_BANDS = [...ERAS.filter((e) => e.range), EXTRA_ERAS[0]].map(band).sort((a, b) => a.range[0] - b.range[0]);
const HISTORY_BANDS = [...BIBLE_BANDS, ...EXTRA_ERAS.slice(1).map(band)];
/** Shorter names for the period button, where the full one would be cut off on a phone. */
const SHORT: Record<string, string> = { return: 'Return', between: 'Between Testaments', exodus: 'Exodus & conquest' };
/** The three sections, each with its own accent so they read apart at a glance. */
const SECTIONS = {
  events: { title: 'Events', sub: 'what happened, and when', color: '#b0702a' },
  span: { title: 'Narrated period', sub: 'the years each book describes', color: '#3f7cc0' },
  written: { title: 'Authorship', sub: 'when each book was written', color: '#7a58b0' },
} as const;

/** A rectangle with only its top corners rounded. */
const topRounded = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;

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
function pack<T>(items: T[], extent: (t: T, i: number) => [number, number], maxRows = 99): number[] {
  // Each row keeps every span placed in it, so an item fits anywhere it overlaps nothing (names that
  // reach left of their dot would otherwise be missed).
  const rows: [number, number][][] = [];
  return items.map((it, i) => {
    const [a, b] = extent(it, i);
    for (let r = 0; r < rows.length; r++) {
      if (rows[r].every(([c, d]) => a > d + 3 || b < c - 3)) {
        rows[r].push([a, b]);
        return r;
      }
    }
    if (rows.length >= maxRows) return -1;
    rows.push([[a, b]]);
    return rows.length - 1;
  });
}

/**
 * Rows for event names hanging from a line: each takes the first row where its name and dot overlap
 * no other. -1 means no room. (Stems may pass behind names: names are drawn on a backing.)
 */
function packEvents(items: { at: number; span: [number, number] | number[] }[], maxRows: number): number[] {
  const rows: [number, number][][] = Array.from({ length: maxRows }, () => []);
  const clear = (r: number, a: number, b: number) => rows[r].every(([c, d]) => a > d + 3 || b < c - 3);
  return items.map(({ span: [a, b] }) => {
    for (let r = 0; r < maxRows; r++) {
      if (!clear(r, a, b)) continue;
      rows[r].push([a, b]);
      return r;
    }
    return -1;
  });
}

const baseFor = (W: number) => scaleLinear().domain(DOMAIN).range([PAD_L, W - PAD_L]);
/** The years to show for a period: the period with a little to either side. */
const eraView = (r: [number, number]): [number, number] => {
  // More room after the period than before it, for the names of its last events.
  const len = r[1] - r[0];
  return [r[0] - Math.max(6, len * 0.06), r[1] + Math.max(12, len * 0.3)];
};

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
  // The timeline's own text size scales its names, and the rows and strips that hold them.
  const sc = TL_SCALES[useStore((s) => s.tlTextSize)] ?? 1;
  const ROW = Math.round(17 * sc), HEAD = Math.round(28 * sc), RULER = Math.round(46 + 16 * (sc - 1));
  const EV_FONT = 12 * sc, EV_ROW0 = Math.round(18 * sc);
  // Pictures for event bullets (turned on in the Show menu), and the bullet's size either way.
  const R = Math.round(10.5 * sc); // each event's dot carries a small drawing of it
  const LINE = Math.max(Math.round(24 * sc), 2 * R + 4); // the least distance between rows of names
  const wrap = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown>>();
  const { w, h } = useSize(wrap);
  const [t, setT] = useState<ZoomTransform>(zoomIdentity);
  const [mode, setMode] = useState<'trad' | 'crit'>(() => (localStorage.getItem(MODE_KEY) === 'crit' ? 'crit' : 'trad'));
  const [hoverBook, setHoverBook] = useState<string | null>(null);
  // Events alone to begin with; the other sections are turned on from the Show menu, and remembered.
  const [lanes, setLanes] = useState(() => {
    try {
      return { events: true, extra: false, span: false, written: false, ...JSON.parse(localStorage.getItem(LANES_KEY) ?? '{}') };
    } catch {
      return { events: true, extra: false, span: false, written: false };
    }
  });
  // History beyond the Bible: shown with the events when turned on.
  const extra = lanes.events && lanes.extra;
  const BANDS = extra ? HISTORY_BANDS : BIBLE_BANDS;
  const [menu, setMenu] = useState<'era' | 'show' | null>(null);
  /** The period last picked from the period button or its steps. */
  const chosenEra = useRef<string | null>(null);
  /** The book bar last tapped, so opening it shows that bar (its narrated period or its writing). */
  const tapped = useRef<{ id: string; kind: 'span' | 'written' } | null>(null);
  useEffect(() => localStorage.setItem(LANES_KEY, JSON.stringify(lanes)), [lanes]);
  useEffect(() => localStorage.setItem(MODE_KEY, mode), [mode]);
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  // How far down the header reaches: the ruler sits under it, and the sections under that.
  const headRef = useRef<HTMLDivElement>(null);
  const [head, setHead] = useState(150);
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHead(el.offsetHeight));
    ro.observe(el);
    setHead(el.offsetHeight);
    return () => ro.disconnect();
  }, []);

  const base = useMemo(() => baseFor(Math.max(400, w)), [w]);
  // The years in view: where the timeline was left, or else the time of the patriarchs.
  const view = useRef<[number, number]>(
    (() => {
      try {
        const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? 'null');
        if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[1] > v[0]) return v as [number, number];
      } catch {}
      return eraView(BANDS[0].range);
    })(),
  );
  const saveT = useRef(0);
  const x = useMemo(() => t.rescaleX(base), [t, base]);

  // How far the timeline goes: from the first to the last period, event or book among the sections
  // shown, and no further.
  const [lo, hi] = useMemo(() => {
    const ys: number[] = BANDS.flatMap((e) => e.range);
    if (lanes.events || (!lanes.span && !lanes.written)) EVENTS.forEach((e) => e.year !== null && ys.push(e.year));
    if (extra) HISTORY_EVENTS.forEach((e) => ys.push(e.year!));
    if (lanes.span) BOOKS.forEach((b) => b.span && ys.push(...b.span));
    if (lanes.written) BOOKS.forEach((b) => ys.push(...b[mode]));
    return [Math.min(...ys), Math.max(...ys)];
  }, [lanes.events, lanes.span, lanes.written, mode, extra, BANDS]);
  const kMin = (W: number) => Math.min(MAX_K, (W - 2 * EDGE) / (baseFor(W)(hi) - baseFor(W)(lo)));
  /** Keeps a view within the timeline's ends (and the zoom within its limits). */
  const clampT = (tr: ZoomTransform) => {
    const W = Math.max(400, w), b = baseFor(W);
    const k = Math.min(MAX_K, Math.max(kMin(W), tr.k));
    const tx = Math.min(EDGE - b(lo) * k, Math.max(W - EDGE - b(hi) * k, tr.x));
    return zoomIdentity.translate(tx, 0).scale(k);
  };
  const clampRef = useRef(clampT);
  clampRef.current = clampT;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const z = d3zoom<SVGSVGElement, unknown>()
      .scaleExtent([kMin(Math.max(400, w)), MAX_K])
      .extent([[0, 0], [Math.max(400, w), h]])
      .constrain((tr) => clampRef.current(tr))
      // Dragging pans; the wheel moves through time (below). A trackpad pinch arrives as a wheel
      // event with ctrlKey set, and still zooms.
      // Touch is handled below, so a finger can also scroll the sections up and down.
      .filter((e) => e.type !== 'dblclick' && !e.type.startsWith('touch') && (e.type !== 'wheel' || e.ctrlKey))
      .on('zoom', (e) => {
        setT(e.transform);
        const tr = e.transform as ZoomTransform;
        const W = Math.max(400, w);
        view.current = [baseFor(W).invert(-tr.x / tr.k), baseFor(W).invert((W - tr.x) / tr.k)];
        clearTimeout(saveT.current);
        saveT.current = window.setTimeout(() => localStorage.setItem(VIEW_KEY, JSON.stringify(view.current)), 400);
      });
    zoomRef.current = z;
    select(svg).call(z);
    // The same years stay in view through a resize or a turn of the phone.
    {
      const W = Math.max(400, w), b = baseFor(W);
      const [a, c] = view.current;
      const k = Math.min(MAX_K, Math.max(1, W / (b(c) - b(a))));
      select(svg).call(z.transform, clampT(zoomIdentity.translate(-b(a) * k, 0).scale(k)));
    }

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1;
      // Shift + wheel scrolls the lanes up and down when they do not fit.
      if (e.shiftKey && wrap.current) {
        wrap.current.scrollTop += (e.deltaY || e.deltaX) * unit;
        return;
      }
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      // Down (or right) moves forward in time.
      z.translateBy(select(svg), -d / zoomTransform(svg).k, 0);
    };
    svg.addEventListener('wheel', onWheel, { passive: false });

    // Touch: one finger moves through time (sideways) and scrolls the sections (up and down), with a
    // glide after a flick; two fingers pinch to zoom about the point between them.
    const fingers = new Map<number, { x: number; y: number }>();
    let pinch: { d: number; k: number; year: number } | null = null;
    let last = { x: 0, y: 0, t: 0 }, vel = { x: 0, y: 0 }, moved = false, glide = 0;
    const move = (dx: number, dy: number) => {
      if (dx) z.translateBy(select(svg), dx / zoomTransform(svg).k, 0);
      if (dy && wrap.current) wrap.current.scrollTop -= dy;
    };
    const two = () => {
      const [a, b] = [...fingers.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 };
    };
    const left = () => svg.getBoundingClientRect().left;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      cancelAnimationFrame(glide);
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 1) {
        moved = false;
        last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
        vel = { x: 0, y: 0 };
      } else if (fingers.size === 2) {
        const { d, mx } = two();
        const cur = zoomTransform(svg);
        pinch = { d, k: cur.k, year: (mx - left() - cur.x) / cur.k };
        moved = true;
      }
    };
    const drag = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      f.x = e.clientX;
      f.y = e.clientY;
      if (fingers.size >= 2 && pinch) {
        const { d, mx } = two();
        const k = Math.min(MAX_K, Math.max(kMin(Math.max(400, w)), (pinch.k * d) / pinch.d));
        select(svg).call(z.transform, clampRef.current(zoomIdentity.translate(mx - left() - pinch.year * k, 0).scale(k)));
        return;
      }
      if (fingers.size !== 1) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y, dt = Math.max(1, e.timeStamp - last.t);
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      // Mostly sideways or mostly up and down: follow the main direction only, so a scroll doesn't drift in time.
      const sideways = Math.abs(dx) > Math.abs(dy);
      move(sideways ? dx : dx * 0.2, sideways ? dy * 0.2 : dy);
      vel = { x: (dx / dt) * 16, y: (dy / dt) * 16 };
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      if (fingers.size === 1) {
        // From a pinch back to one finger: carry on dragging from where it is.
        const [f] = [...fingers.values()];
        last = { x: f.x, y: f.y, t: e.timeStamp };
        vel = { x: 0, y: 0 };
        pinch = null;
        return;
      }
      pinch = null;
      if (fingers.size || e.timeStamp - last.t > 80) return;
      let v = { ...vel };
      const step = () => {
        v = { x: v.x * 0.94, y: v.y * 0.94 };
        if (Math.abs(v.x) < 0.3 && Math.abs(v.y) < 0.3) return;
        move(Math.abs(v.x) > Math.abs(v.y) ? v.x : 0, Math.abs(v.y) >= Math.abs(v.x) ? v.y : 0);
        glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    };
    // A drag is not a tap: it doesn't open the event or book under the finger.
    const click = (e: MouseEvent) => {
      if (moved) {
        e.stopPropagation();
        moved = false;
      }
    };
    svg.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', drag);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    svg.addEventListener('click', click, true);
    return () => {
      cancelAnimationFrame(glide);
      svg.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', drag);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      svg.removeEventListener('click', click, true);
      svg.removeEventListener('wheel', onWheel);
      select(svg).on('.zoom', null);
    };
  }, [w, h, lo, hi]);

  /** Glides the view to a transform. */
  const animateTo = (to: ZoomTransform) => {
    const svg = svgRef.current;
    if (!svg || !zoomRef.current) return;
    const goal = clampT(to);
    const start = zoomTransform(svg);
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 600);
      const e = 1 - Math.pow(1 - p, 3);
      const cur = zoomIdentity.translate(start.x + (goal.x - start.x) * e, 0).scale(start.k + (goal.k - start.k) * e);
      select(svg).call(zoomRef.current!.transform, cur);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // Smoothly zoom to a year range.
  const zoomTo = (a: number, b: number, room = 1.6, l = 0, r = Math.max(400, w)) => {
    const k = Math.min(MAX_K, Math.max(1, (r - l - 2 * PAD_L) / Math.abs(base(b) - base(a)) / room));
    const mid = base((a + b) / 2);
    animateTo(zoomIdentity.translate((l + r) / 2 - mid * k, 0).scale(k));
  };

  /** Zooms in (f > 1) or out about the middle of the view, keeping the year there in place. */
  const zoomBy = (f: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const cur = zoomTransform(svg);
    const k = Math.min(MAX_K, Math.max(kMin(Math.max(400, w)), cur.k * f));
    const cx = Math.max(400, w) / 2;
    animateTo(zoomIdentity.translate(cx - ((cx - cur.x) * k) / cur.k, 0).scale(k));
  };

  /** The part of the timeline not covered by the header, the ruler or the open sheet. */
  const clearArea = () => {
    const box = wrap.current!.getBoundingClientRect();
    const sheet = document.querySelector('.peek')?.getBoundingClientRect();
    const area = { left: 0, right: w, top: (headRef.current?.offsetHeight ?? head) + RULER, bottom: h };
    if (sheet && sheet.width > 0) {
      // A sheet along the bottom (a phone held upright) or down the side.
      if (sheet.width > box.width * 0.8) area.bottom = sheet.top - box.top;
      else area.right = sheet.left - box.left;
    }
    return area;
  };

  // On opening an event or book, the timeline moves so it sits in the part of the screen the sheet leaves
  // clear: across to it (zooming in), then up or down to its row.
  useEffect(() => {
    if (!focus || !wrap.current) return;
    const area = clearArea();
    let key = '';
    if (focus.kind === 'event') {
      const e = EVENT_BY_ID[focus.id];
      if (e.year === null) return;
      if (!lanes.events || (e.extra && !lanes.extra)) setLanes((l: typeof lanes) => ({ ...l, events: true, extra: l.extra || !!e.extra }));
      zoomTo(e.year - 60, e.year + 60, 1.6, area.left, area.right);
      key = `event-${e.id}`;
    } else if (focus.kind === 'book') {
      const b = BOOK_BY_ID[focus.id];
      // The bar that was tapped; opened from elsewhere, its writing (or its narrated period if only that is shown).
      const kind = tapped.current?.id === b.id ? tapped.current.kind : lanes.span && b.span && !lanes.written ? 'span' : 'written';
      tapped.current = null;
      if (kind === 'written' && !lanes.written) setLanes((l: typeof lanes) => ({ ...l, written: true }));
      const r: [number, number] = kind === 'span' ? b.span! : b[mode];
      zoomTo(r[0] - 20, r[1] + 20, 1.3, area.left, area.right);
      key = `${kind}-${b.id}`;
    } else if (focus.kind === 'person') {
      const era = ERA_BY_ID[PERSON_BY_ID[focus.id].era];
      if (era.range) zoomTo(era.range[0], era.range[1], 1.6, area.left, area.right);
      return;
    } else return;
    // Once the zoom has settled (and names have slid to their rows), bring its row into the clear part.
    const reveal = () => {
      const el = svgRef.current?.querySelector(`[data-key="${key}"]`);
      const box = wrap.current?.getBoundingClientRect();
      if (!el || !box || !wrap.current) return;
      const r = el.getBoundingClientRect();
      const a = clearArea();
      const top = r.top - box.top, bottom = r.bottom - box.top;
      if (top >= a.top + 8 && bottom <= a.bottom - 8) return;
      wrap.current.scrollTo({ top: wrap.current.scrollTop + (top + bottom) / 2 - (a.top + a.bottom) / 2, behavior: 'smooth' });
    };
    const t1 = setTimeout(reveal, 650), t2 = setTimeout(reveal, 1100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [focus?.kind, focus?.id, w]); // eslint-disable-line react-hooks/exhaustive-deps

  const dated = [...EVENTS, ...(extra ? HISTORY_EVENTS : [])].filter((e) => e.year !== null).sort((a, b) => a.year! - b.year!);
  const undated = EVENTS.filter((e) => e.year === null);
  const personEvents = focus?.kind === 'person' ? new Set(dated.filter((e) => e.people.includes(focus.id)).map((e) => e.id)) : null;

  const spanBooks = BOOKS.filter((b) => b.span).sort((a, b) => a.span![0] - b.span![0]);
  // Rows are worked out at the zoom rounded to a step, and without regard to where the view is, so names
  // and bars keep their rows while the timeline moves and change them only at the steps (sliding there).
  const kq = Math.pow(2, Math.round(Math.log2(t.k) * 3) / 3);
  // Packed as if at the least zoom that rounds to this step, so names that clear each other there still
  // clear each other at every zoom within it.
  const xq = (y: number) => base(y) * kq * Math.pow(2, -1 / 6);
  const spanRows = pack(spanBooks, (b) => [xq(b.span![0]), Math.max(xq(b.span![1]), xq(b.span![0]) + 4)]);
  const wrBooks = [...BOOKS].sort((a, b) => a[mode][0] - b[mode][0]);
  const wrRows = pack(wrBooks, (b) => [xq(b[mode][0]), Math.max(xq(b[mode][1]), xq(b[mode][0]) + 4)]);
  const spanN = Math.max(...spanRows) + 1, wrN = Math.max(...wrRows) + 1;

  // The sections stack top to bottom, each a panel with a title strip over its content, and together
  // they fill the screen: events take whatever height the books leave, and with events off the book
  // rows grow a little.
  const TOP = head + RULER + 12;
  // On an upright phone the round Read button rises above the tab bar: keep the last row clear of it.
  const bottom = h - (h > w ? 40 : 10);
  const bookRows = (lanes.span ? spanN : 0) + (lanes.written ? wrN : 0);
  const bookFixed = (lanes.span ? HEAD + 12 + GAP : 0) + (lanes.written ? HEAD + 12 + GAP : 0);
  const EV_MIN = HEAD + 10 + EV_ROW0 + 5 * LINE + 12;
  const spare = bottom - TOP - bookFixed - bookRows * ROW - (lanes.events ? EV_MIN : -GAP);
  const rh = !lanes.events && bookRows && spare > 0 ? Math.min(26 * sc, ROW + spare / bookRows) : ROW;
  let evSec = lanes.events ? EV_MIN + Math.max(0, spare) : 0;
  let evInner = evSec - HEAD - 10 - EV_ROW0 - 12; // from the first row of names to the last

  // Each event's name goes right of its dot, or left of it near the end of the timeline; names are
  // packed into rows so that none overlaps another. Every event gets a row: when there are more rows than
  // the screen holds (large text, close-up), the panel grows and the timeline scrolls up and down.
  const evW = dated.map((e) => textWidth(e.title, EV_FONT, 700));
  const evLeft = dated.map((e, i) => xq(e.year!) + R + 9 + evW[i] > xq(hi) + EDGE);
  const evRows = packEvents(dated.map((e, i) => {
    const px = xq(e.year!), tw = evW[i];
    return { at: px, span: evLeft[i] ? [px - R - 9 - tw, px + R + 1] : [px - R - 1, px + R + 9 + tw] };
  }), 99);
  // Spacing follows the rows used near the view (a view's width either side), so it changes seldom, and
  // smoothly, as the view moves on.
  const inReach = dated.map((e) => x(e.year!) > -w && x(e.year!) < 2 * w);
  const evRowCount = Math.max(1, Math.max(0, ...evRows.filter((_, i) => inReach[i])) + 1);
  if (lanes.events && (evRowCount - 1) * LINE > evInner) {
    evInner = (evRowCount - 1) * LINE;
    evSec = evInner + HEAD + 10 + EV_ROW0 + 12;
  }
  // The rows spread down the panel rather than bunching at its top.
  const pitch = evRowCount > 1 ? Math.min(Math.max(64, LINE * 1.6), evInner / (evRowCount - 1)) : LINE;

  const evTop = TOP;
  const evBase = evTop + HEAD + 10; // the line the event dots hang from
  const evEnd = lanes.events ? evTop + evSec : evTop - GAP;
  const spanTop = evEnd + GAP;
  const spanY = spanTop + HEAD + 8;
  const spanEnd = lanes.span ? spanY + spanN * rh + 4 : spanTop - GAP;
  const wrTop = spanEnd + GAP;
  const wrY = wrTop + HEAD + 8;
  const wrEnd = wrY + wrN * rh + 4;
  // With a sheet open there is room to scroll anything up above it.
  const totalH = Math.max(h, (lanes.written ? wrEnd : wrTop - GAP) + h - bottom) + (focus ? Math.round(h * 0.55) : 0);
  const W = Math.max(400, w);
  const barH = Math.min(18 * sc, rh - 4);

  const section = (key: keyof typeof SECTIONS, y0: number, y1: number, sub: string = SECTIONS[key].sub, short = '') => {
    const s = SECTIONS[key];
    // Where the line would run past the panel, a shorter one (or none).
    const room = W - 12 - 28 - textWidth(s.title, 13 * sc, 700) - 10;
    if (textWidth(sub, 13 * sc, 500) > room) sub = textWidth(short, 13 * sc, 500) <= room ? short : '';
    return (
      <g key={`sec-${key}`} pointerEvents="none">
        <rect x={6} y={y0} width={W - 12} height={y1 - y0} rx={12} fill="var(--panel-solid)" fillOpacity={0.5} stroke={s.color} strokeOpacity={0.4} />
        <path d={topRounded(6.5, y0 + 0.5, W - 13, HEAD, 11.5)} fill={s.color} fillOpacity={0.14} />
        <line x1={6.5} x2={W - 6.5} y1={y0 + HEAD} y2={y0 + HEAD} stroke={s.color} strokeOpacity={0.35} />
        <text x={20} y={y0 + HEAD * 0.68} fontSize={13 * sc} style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3, strokeOpacity: 0.6 }}>
          <tspan fontWeight={700} fill={s.color}>{s.title}</tspan>
          <tspan dx={10} fontWeight={500} fill="var(--ink-3)">{sub}</tspan>
        </text>
      </g>
    );
  };

  const ticks = niceTicks(x.invert(0), x.invert(w), w);
  const bands = BANDS;
  // The period in view (the one nearest the middle), and the ones either side of it.
  const c = x.invert(W / 2), seen = x.invert(W) - x.invert(0);
  const whole = seen > 1500;
  // A period chosen (by its button or the steps) stays the one named while it fills the left half of the
  // view, since its view leaves room on the right for names; otherwise it's the one nearest the middle.
  const chosen = BANDS.find((e) => e.id === chosenEra.current);
  const lHalf = [x.invert(W * 0.1), x.invert(W * 0.5)];
  const near =
    chosen && chosen.range[0] <= lHalf[1] && chosen.range[1] >= lHalf[0]
      ? chosen
      : BANDS.reduce((best, e) => {
          const d = c < e.range[0] ? e.range[0] - c : c > e.range[1] ? c - e.range[1] : 0;
          return d < best.d ? { e, d } : best;
        }, { e: BANDS[0], d: Infinity }).e;
  const at = BANDS.indexOf(near);
  const prev = whole ? undefined : BANDS[at - 1];
  const next = whole ? undefined : BANDS[at + 1];
  /** A period's view, wide enough on the right that the names of its last events fit on the screen. */
  const eraFit = (r: [number, number]): [number, number] => {
    let [a, b] = eraView(r);
    for (const e of dated) {
      if (e.year! < r[0] || e.year! > r[1] + 1) continue;
      const f = Math.min(0.7, (textWidth(e.title, EV_FONT, 700) + R + 24) / W);
      b = Math.max(b, a + (e.year! - a) / (1 - f));
    }
    return [a, b];
  };
  const goEra = (r: [number, number]) => {
    chosenEra.current = BANDS.find((e) => e.range === r)?.id ?? null;
    const [a, b] = eraFit(r);
    zoomTo(a, b, (W - 2 * PAD_L) / W);
    setMenu(null);
  };
  const activeBook = hoverBook ?? (focus?.kind === 'book' ? focus.id : null);

  const bookBar = (b: Book, row: number, y0: number, range: [number, number], kind: 'span' | 'written') => {
    const x0 = x(range[0]);
    const x1 = Math.max(x(range[1]), x0 + 4);
    if (x1 < -50 || x0 > w + 50) return null;
    const on = activeBook === b.id;
    const dim = activeBook && !on;
    const label = b.name;
    const fits = x1 - x0 > textWidth(label, 10.5 * sc, 600) + 14;
    return (
      <g
        key={`${kind}-${b.id}`}
        data-key={`${kind}-${b.id}`}
        style={{ cursor: 'pointer', transform: `translateY(${y0 + row * rh}px)`, transition: `opacity .25s, ${SLIDE}` }}
        opacity={dim ? 0.28 : 1}
        onMouseEnter={() => setHoverBook(b.id)}
        onMouseLeave={() => setHoverBook(null)}
        onClick={() => {
          tapped.current = { id: b.id, kind };
          peek({ kind: 'book', id: b.id });
        }}
      >
        {/* Narrated periods are tinted outlines, writing dates solid bars, so the two never look alike. */}
        <rect
          x={x0}
          y={0}
          width={x1 - x0}
          height={barH}
          rx={barH / 2}
          fill={GENRE_COLORS[b.genre]}
          fillOpacity={kind === 'span' ? 0.2 : 0.9}
          stroke={on ? 'var(--ink)' : kind === 'span' ? GENRE_COLORS[b.genre] : 'none'}
          strokeWidth={on ? 1.4 : 1.2}
        />
        {fits ? (
          <text x={x0 + 8} y={barH / 2 + 3.8 * sc} fontSize={10.5 * sc} fontWeight={600} fill={kind === 'span' ? 'var(--ink)' : '#fff'}>{label}</text>
        ) : on ? (
          <text x={x1 + 6 + textWidth(label, 11 * sc, 600) > w - 6 ? x0 - 6 : x1 + 6} textAnchor={x1 + 6 + textWidth(label, 11 * sc, 600) > w - 6 ? 'end' : 'start'} y={barH / 2 + 3.8 * sc} fontSize={11 * sc} fontWeight={600} fill="var(--ink)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3 }}>{label}</text>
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
      const ya = spanY + spanRows[si] * rh + barH;
      const yb = wrY + wrRows[wi] * rh;
      const a0 = x(b.span[0]), a1 = Math.max(x(b.span[1]), a0 + 4);
      const b0 = x(b[mode][0]), b1 = Math.max(x(b[mode][1]), b0 + 4);
      const my = (ya + yb) / 2;
      const gap = b[mode][0] - b.span[1];
      connector = (
        <g pointerEvents="none">
          <path d={`M${a0},${ya} C${a0},${my} ${b0},${my} ${b0},${yb} L${b1},${yb} C${b1},${my} ${a1},${my} ${a1},${ya} Z`} fill={GENRE_COLORS[b.genre]} opacity={0.16} />
          {gap > 0 && (
            <text x={(a1 + b0) / 2} y={my} textAnchor="middle" fontSize={11.5 * sc} fontWeight={600} fill="var(--ink-2)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 4 }}>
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
        {bands.map((e) => {
          const a = x(e.range[0]), b = x(e.range[1]);
          if (b < 0 || a > w) return null;
          return <rect key={e.id} x={a} y={0} width={Math.max(1, b - a)} height={totalH} fill={e.color} opacity={0.07} />;
        })}
        {/* section panels, under the axis lines and the content */}
        {lanes.events && section('events', evTop, evEnd)}
        {lanes.span && section('span', spanTop, spanEnd)}
        {lanes.written && section('written', wrTop, wrEnd, `${SECTIONS.written.sub} · ${mode === 'trad' ? 'traditional dating' : 'critical scholarship'}`, mode === 'trad' ? 'traditional dating' : 'critical scholarship')}
        {/* axis */}
        <g className="axis">
          {ticks.map((y) => <line key={y} x1={x(y)} x2={x(y)} y1={0} y2={totalH} stroke="var(--line)" />)}
        </g>

        {connector}

        {/* events */}
        {lanes.events && (
          <g>
            <line x1={6} x2={W - 6} y1={evBase} y2={evBase} stroke={SECTIONS.events.color} strokeOpacity={0.25} />
            {/* Stems first, so every name and dot is drawn over them. Each hangs from the line and
                stretches (or a name slides) to its row, so a change of row glides rather than jumps. */}
            {dated.map((e, i) => {
              const px = x(e.year!), row = evRows[i];
              if (row < 0 || px < -10 || px > w + 10) return null;
              const pdim = personEvents && !personEvents.has(e.id);
              return (
                <g key={e.id} transform={`translate(${px},${evBase})`} pointerEvents="none">
                  <line y1={0} y2={1} vectorEffect="non-scaling-stroke" stroke={ERA_BY_ID[e.era].color} opacity={pdim ? 0.12 : 0.5} strokeDasharray={e.extra ? '3 3' : undefined} style={{ transform: `scaleY(${EV_ROW0 + row * pitch})`, transition: SLIDE }} />
                </g>
              );
            })}
            {dated.map((e, i) => {
              const px = x(e.year!);
              const row = evRows[i];
              const on = focus?.kind === 'event' && focus.id === e.id;
              const tw = textWidth(e.title, EV_FONT, on ? 700 : 500);
              const tx = evLeft[i] ? -R - 5 - tw : R + 5;
              if (px + Math.min(tx, -8) > w + 4 || px + Math.max(tx + tw, 8) < -4) return null;
              const pdim = personEvents && !personEvents.has(e.id);
              const color = ERA_BY_ID[e.era].color;
              const dy = row >= 0 ? EV_ROW0 + row * pitch : 0;
              return (
                <g key={e.id} transform={`translate(${px},${evBase})`} style={{ cursor: 'pointer' }} opacity={pdim ? 0.25 : 1} onClick={() => peek({ kind: 'event', id: e.id })}>
                  <g data-key={`event-${e.id}`} style={{ transform: `translateY(${dy}px)`, transition: SLIDE }}>
                    {/* History beyond the Bible: an open ring, its picture in the period's colour. */}
                    {e.extra ? (
                      <circle r={on ? R + 1 : R - 1} fill="var(--bg)" stroke={on ? 'var(--ink)' : color} strokeWidth={2} />
                    ) : (
                      <circle r={on ? R + 2 : R} fill={color} stroke={on ? 'var(--ink)' : 'var(--bg)'} strokeWidth={2} />
                    )}
                    {EVENT_ICONS[e.id] && (
                      <path
                        d={EVENT_ICONS[e.id]}
                        transform={`scale(${(R * 1.3) / 24}) translate(-12,-12)`}
                        fill="none"
                        stroke={e.extra ? color : '#fff'}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        pointerEvents="none"
                      />
                    )}
                    {row >= 0 && (
                      <>
                        <rect x={tx - 3} y={-8 * sc} width={tw + 6} height={16 * sc} rx={4} fill="var(--bg)" opacity={0.85} />
                        <text x={tx} y={4 * sc} fontSize={EV_FONT} fontWeight={on ? 700 : 500} fill={e.extra ? 'var(--ink-2)' : 'var(--ink)'} fontStyle={e.extra ? 'italic' : undefined}>
                          {e.title}
                        </text>
                      </>
                    )}
                  </g>
                  <title>{`${e.title} — c. ${formatYear(e.year!)}${e.dateNote ? ` (${e.dateNote})` : ''}`}</title>
                </g>
              );
            })}
          </g>
        )}

        {/* narrated span */}
        {lanes.span && <g>{spanBooks.map((b, i) => bookBar(b, spanRows[i], spanY, b.span!, 'span'))}</g>}

        {/* written */}
        {lanes.written && <g>{wrBooks.map((b, i) => bookBar(b, wrRows[i], wrY, b[mode], 'written'))}</g>}
      </svg>
    </div>

      {/* The ruler: period names and years, always in view under the header. */}
      <svg className="tl-ruler" style={{ top: head, height: RULER }} aria-hidden="true">
        <rect x={0} y={0} width={W} height={RULER} fill="var(--bg)" />
        {(() => {
          // A period's name keeps to the visible part of its band, and is left out where it doesn't fit.
          let lastEnd = -Infinity;
          return bands.map((e) => {
            const a = x(e.range[0]), b = x(e.range[1]);
            if (b < 0 || a > w) return null;
            const tw = textWidth(e.name, 11.5 * sc, 600);
            const lx = Math.min(Math.max(a, 0) + 6, b - tw - 6);
            const show = lx >= Math.max(a, 0) + 2 - 0.5 && lx > lastEnd + 8 && lx + tw < w;
            if (show) lastEnd = lx + tw;
            return (
              <g key={e.id}>
                <rect x={a} y={0} width={Math.max(1, b - a)} height={RULER} fill={e.color} opacity={0.07} />
                <rect x={a} y={RULER * 0.43} width={Math.max(1, b - a)} height={3} fill={e.color} opacity={0.8} />
                {show && <text x={lx} y={RULER * 0.3} fontSize={11.5 * sc} fontWeight={600} fill={e.color}>{e.name}</text>}
              </g>
            );
          });
        })()}
        {ticks.map((y) => (
          <g key={y} transform={`translate(${x(y)},0)`}>
            <line y1={RULER * 0.56} y2={RULER} stroke="var(--line)" />
            <text y={RULER * 0.83} dx={4} fontSize={11 * sc} fill="var(--ink-3)">{formatYear(y)}</text>
          </g>
        ))}
        <line x1={0} x2={W} y1={RULER - 0.5} y2={RULER - 0.5} stroke="var(--line)" />
      </svg>

      <div className={`vhead tl-head ${focus ? 'peeking' : ''}`} ref={headRef}>
        <h1>Timeline</h1>
        <div className="tl-bar">
          {menu && <div className="tl-scrim" onClick={() => setMenu(null)} />}
          <div className="tl-era">
            <button className="tl-step" disabled={!prev} onClick={() => prev && goEra(prev.range)} aria-label={prev ? `Earlier: ${prev.name}` : 'Earlier'}>‹</button>
            <button className="tl-era-name" aria-expanded={menu === 'era'} onClick={() => setMenu((m) => (m === 'era' ? null : 'era'))}>
              <i style={{ background: whole ? 'var(--ink-3)' : near.color }} />
              <span>{whole ? 'Whole timeline' : SHORT[near.id] ?? near.name}</span>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
            <button className="tl-step" disabled={!next} onClick={() => next && goEra(next.range)} aria-label={next ? `Later: ${next.name}` : 'Later'}>›</button>
          </div>
          <button className="tl-show" aria-expanded={menu === 'show'} onClick={() => setMenu((m) => (m === 'show' ? null : 'show'))}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M4.5 8h7M7 12h2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            Show
          </button>
          <div className="tl-zoom" role="group" aria-label="Zoom">
            <button onClick={() => zoomBy(1 / 1.8)} aria-label="Zoom out" title="Zoom out">−</button>
            <button onClick={() => zoomBy(1.8)} aria-label="Zoom in" title="Zoom in">+</button>
          </div>

          {menu === 'era' && (
            <div className="tl-menu tl-menu-era" role="menu">
              {BANDS.map((e) => (
                <button key={e.id} role="menuitem" className={!whole && e.id === near.id ? 'on' : ''} onClick={() => goEra(e.range)}>
                  <i style={{ background: e.color }} />
                  <span>{e.name}</span>
                  <small>{formatYear(e.range[0])} – {formatYear(e.range[1])}</small>
                </button>
              ))}
              <button role="menuitem" className={whole ? 'on' : ''} onClick={() => { zoomTo(lo, hi, (W - 2 * PAD_L) / W); setMenu(null); }}>
                <i style={{ background: 'var(--ink-3)' }} />
                <span>Whole timeline</span>
              </button>
            </div>
          )}
          {menu === 'show' && (
            <div className="tl-menu tl-menu-show">
              {(Object.keys(SECTIONS) as (keyof typeof SECTIONS)[]).map((k) => (
                <label key={k} className="tl-opt">
                  <input type="checkbox" checked={lanes[k]} onChange={() => setLanes((l: typeof lanes) => ({ ...l, [k]: !l[k] }))} />
                  <i style={{ background: SECTIONS[k].color }} />
                  <span>
                    <b>{SECTIONS[k].title}</b>
                    <small>{SECTIONS[k].sub}</small>
                  </span>
                </label>
              )).flatMap((el, i) => (i === 0 && lanes.events ? [el, (
                <label key="extra" className="tl-opt tl-opt-sub">
                  <input type="checkbox" checked={lanes.extra} onChange={() => setLanes((l: typeof lanes) => ({ ...l, extra: !l.extra }))} />
                  <i className="hollow" style={{ borderColor: SECTIONS.events.color }} />
                  <span>
                    <b>Beyond the Bible</b>
                    <small>history between the Testaments and of the early church, to AD 451</small>
                  </span>
                </label>
              )] : [el]))}
              <div className={`tl-menu-row ${lanes.written ? '' : 'off'}`}>
                <span>Writing dates</span>
                <div className="seg" role="group" aria-label="Dating">
                  <button aria-pressed={mode === 'trad'} onClick={() => setMode('trad')}>Traditional</button>
                  <button aria-pressed={mode === 'crit'} onClick={() => setMode('crit')}>Critical</button>
                </div>
              </div>
              <div className="tl-menu-sec">Primeval history · undated</div>
              <div className="tl-undated">
                {undated.map((e) => (
                  <button key={e.id} className="chip" onClick={() => { setMenu(null); peek({ kind: 'event', id: e.id }); }}>{e.title}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Peek view="timeline" />
    </div>
  );
}
