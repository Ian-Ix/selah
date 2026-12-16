import { textWidth } from '../../lib/labels';

/**
 * The focus view of the People web: one person in the middle and everyone they are related to around
 * them, each on a spoke that carries the relationship's label. Everything is measured in the graph's own
 * units (names and labels scale with the zoom), and the layout grows until no dot, name or label
 * overlaps another, so that the whole of it can then be zoomed to fit the room on screen.
 */

export const FOCUS_NAME = 12;
export const FOCUS_CENTER_NAME = 15;
export const FOCUS_LABEL = 10.5;
export const FOCUS_LINE = 13;

export interface FocusInput {
  id: string;
  /** The dot's radius. */
  r: number;
  name: string;
  /** The relationship labels for the spoke, one per line. */
  lines: string[];
  /** The direction the person lies in now, from the one in the middle, so the layout keeps to it. */
  angle: number;
}

export interface FocusPlaced {
  /** Where the person goes, from the one in the middle. */
  dx: number;
  dy: number;
  /** Where the name goes, from the person's dot, and which way it reads from there. */
  name: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' };
  /** How far along the spoke the label sits, from the middle (0) to the person (1), and its size. */
  frac: number;
  w: number;
  h: number;
}

export interface FocusLayout {
  items: Map<string, FocusPlaced>;
  /** The centre person's name, from their dot. */
  centerName: { dx: number; dy: number };
  /** The extent of everything, from the person in the middle. */
  bounds: { x0: number; y0: number; x1: number; y1: number };
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const PAD = 3;
const hits = (a: Box, b: Box) => a.x0 < b.x1 + PAD && b.x0 < a.x1 + PAD && a.y0 < b.y1 + PAD && b.y0 < a.y1 + PAD;
const dotBox = (x: number, y: number, r: number): Box => ({ x0: x - r, y0: y - r, x1: x + r, y1: y + r });

/** Evenly spaced directions, turned so that people move as little as they can from where they were. */
function slots(items: FocusInput[]) {
  const n = items.length;
  const order = [...items].sort((a, b) => a.angle - b.angle);
  const step = (2 * Math.PI) / n;
  let best = 0, bestCost = Infinity;
  for (let i = 0; i < n; i++) {
    const off = order[i].angle - i * step;
    let cost = 0;
    order.forEach((it, j) => {
      const d = Math.atan2(Math.sin(it.angle - (off + j * step)), Math.cos(it.angle - (off + j * step)));
      cost += d * d;
    });
    if (cost < bestCost) { bestCost = cost; best = off; }
  }
  return order.map((it, j) => ({ it, a: best + j * step }));
}

function attempt(center: { r: number; name: string }, placed: { it: FocusInput; a: number }[], s: number, rings: number, aspect: number): FocusLayout | null {
  const ax = Math.sqrt(aspect), ay = 1 / ax;
  const boxes: Box[] = [];
  const free = (b: Box) => boxes.every((o) => !hits(o, b));
  const items = new Map<string, FocusPlaced>();

  // The person in the middle, with the name under the dot.
  const cr = center.r + 8;
  // (Each name keeps clear of its own dot by more than the padding, so only others can collide with it.)
  boxes.push(dotBox(0, 0, cr));
  const cw = textWidth(center.name, FOCUS_CENTER_NAME, 700) + 6;
  const centerName = { dx: 0, dy: cr + 4 };
  boxes.push({ x0: -cw / 2, y0: cr + 4, x1: cw / 2, y1: cr + 4 + FOCUS_CENTER_NAME * 1.25 });

  // Every dot and name first: these must all fit.
  const at = placed.map(({ it, a }, j) => {
    const rad = s * (rings === 2 && j % 2 ? 1.5 : 1);
    const x = Math.cos(a) * rad * ax, y = Math.sin(a) * rad * ay;
    return { it, a, x, y };
  });
  for (const { it, x, y } of at) {
    const b = dotBox(x, y, it.r + 1);
    if (!free(b)) return null;
    boxes.push(b);
  }
  for (const p of at) {
    const { it, x, y } = p;
    const len = Math.hypot(x, y) || 1, ux = x / len, uy = y / len;
    const w = textWidth(it.name, FOCUS_NAME, 700) + 4, h = FOCUS_NAME * 1.25;
    let name: FocusPlaced['name'], b: Box;
    if (Math.abs(ux) >= 0.42) {
      const dx = Math.sign(ux) * (it.r + 5);
      name = { dx, dy: 0, anchor: ux > 0 ? 'start' : 'end' };
      b = ux > 0 ? { x0: x + dx, y0: y - h / 2, x1: x + dx + w, y1: y + h / 2 } : { x0: x + dx - w, y0: y - h / 2, x1: x + dx, y1: y + h / 2 };
    } else {
      const dy = Math.sign(uy) * (it.r + 5);
      name = { dx: 0, dy: uy > 0 ? dy + h / 2 : dy - h / 2, anchor: 'middle' };
      b = uy > 0 ? { x0: x - w / 2, y0: y + dy, x1: x + w / 2, y1: y + dy + h } : { x0: x - w / 2, y0: y + dy - h, x1: x + w / 2, y1: y + dy };
    }
    if (!free(b)) return null;
    boxes.push(b);
    items.set(it.id, { dx: x, dy: y, name, frac: 0.5, w: 0, h: 0 });
  }

  // Then each label, somewhere on its spoke between the two dots.
  for (const { it, x, y } of at) {
    const w = Math.max(...it.lines.map((l) => textWidth(l, FOCUS_LABEL, 600))) + 10;
    const h = it.lines.length * FOCUS_LINE + 4;
    const len = Math.hypot(x, y);
    const a0 = (cr + 2) / len, a1 = 1 - (it.r + 2) / len;
    let ok = false;
    for (const f of [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]) {
      const frac = a0 + (a1 - a0) * f;
      const lx = x * frac, ly = y * frac;
      const b = { x0: lx - w / 2, y0: ly - h / 2, x1: lx + w / 2, y1: ly + h / 2 };
      if (free(b)) {
        boxes.push(b);
        Object.assign(items.get(it.id)!, { frac, w, h });
        ok = true;
        break;
      }
    }
    if (!ok) return null;
  }

  const bounds = boxes.reduce((u, b) => ({ x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) }), { x0: 0, y0: 0, x1: 0, y1: 0 });
  return { items, centerName, bounds };
}

/**
 * Lays the people out around the one in the middle, on an oval shaped like the room it will be shown
 * in (`aspect` is that room's width over its height), with a second, wider ring for those with many
 * relationships when that lets the whole be shown larger.
 */
export function focusLayout(center: { r: number; name: string }, list: FocusInput[], aspect: number): FocusLayout {
  const a = Math.min(2.2, Math.max(0.6, aspect));
  if (!list.length) {
    const only = attempt(center, [], 0, 1, a)!;
    return only;
  }
  const placed = slots(list);
  const maxR = Math.max(...list.map((i) => i.r));
  let best: { lay: FocusLayout; score: number } | null = null;
  for (const rings of list.length >= 8 ? [1, 2] : [1]) {
    for (let s = center.r + maxR + 34; s < 6000; s *= 1.04) {
      const lay = attempt(center, placed, s, rings, a);
      if (!lay) continue;
      const { x0, y0, x1, y1 } = lay.bounds;
      // How large the whole can be shown in a room of this shape (bigger is better).
      const score = Math.min(a / (x1 - x0), 1 / (y1 - y0)) * (rings === 1 ? 1.06 : 1);
      if (!best || score > best.score) best = { lay, score };
      break;
    }
  }
  // (Never expected: with nowhere found, show the person alone rather than fail.)
  return best?.lay ?? attempt(center, [], 0, 1, a)!;
}
