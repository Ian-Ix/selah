/**
 * Places names on a graph so none overlaps another name or a person's dot. Labels are offered in
 * order of importance, and each one takes the first free spot around its dot (below, above, right,
 * left), or is left out. Everything is in screen pixels.
 */

export interface Box { x0: number; y0: number; x1: number; y1: number }

const CELL = 64;

export class LabelPlacer {
  private grid = new Map<number, Box[]>();
  private placed: Box[] = [];
  /** Names must lie wholly inside this box (the screen), if given. */
  constructor(private bounds?: Box) {}

  private *cells(b: Box) {
    for (let i = Math.floor(b.x0 / CELL); i <= Math.floor(b.x1 / CELL); i++)
      for (let j = Math.floor(b.y0 / CELL); j <= Math.floor(b.y1 / CELL); j++) yield i * 100003 + j;
  }

  /** Whether a box is clear of everything placed so far. */
  free(b: Box) {
    for (const k of this.cells(b))
      for (const o of this.grid.get(k) ?? []) if (b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0) return false;
    return true;
  }

  add(b: Box) {
    this.placed.push(b);
    for (const k of this.cells(b)) {
      const l = this.grid.get(k);
      if (l) l.push(b);
      else this.grid.set(k, [b]);
    }
  }

  /** Marks a dot as taken. */
  addDot(x: number, y: number, r: number) {
    this.add({ x0: x - r - 1, y0: y - r - 1, x1: x + r + 1, y1: y + r + 1 });
  }

  /**
   * Finds a spot for a name of width w and height h by a dot at (x, y) of radius r. Returns where to
   * draw its centre baseline (text-anchor middle), or null when every spot is taken. With `force`
   * the name goes below its dot even if that overlaps.
   */
  place(x: number, y: number, r: number, w: number, h: number, force = false): { x: number; y: number } | null {
    const pad = 2;
    const below = { x0: x - w / 2, y0: y + r + pad, x1: x + w / 2, y1: y + r + pad + h };
    const spots: Box[] = [
      below,
      { x0: x - w / 2, y0: y - r - pad - h, x1: x + w / 2, y1: y - r - pad },
      { x0: x + r + 4, y0: y - h / 2, x1: x + r + 4 + w, y1: y + h / 2 },
      { x0: x - r - 4 - w, y0: y - h / 2, x1: x - r - 4, y1: y + h / 2 },
    ];
    const inside = (s: Box) => !this.bounds || (s.x0 >= this.bounds.x0 && s.x1 <= this.bounds.x1 && s.y0 >= this.bounds.y0 && s.y1 <= this.bounds.y1);
    let spot = spots.find((s) => inside(s) && this.free(s));
    if (!spot && force) spot = below;
    if (!spot) return null;
    this.add(spot);
    // The baseline sits about a fifth of the line height above the box's bottom.
    return { x: (spot.x0 + spot.x1) / 2, y: spot.y1 - h * 0.22 };
  }

  /** A caption at a fixed spot (centre x, top y): placed only if clear. */
  placeAt(cx: number, top: number, w: number, h: number, force = false) {
    const b = { x0: cx - w / 2, y0: top, x1: cx + w / 2, y1: top + h };
    if (!force && !this.free(b)) return false;
    this.add(b);
    return true;
  }
}

// Text widths, measured once per font and text. Cleared when web fonts finish loading.
let measureCtx: CanvasRenderingContext2D | null = null;
const widths = new Map<string, number>();
if (typeof document !== 'undefined' && document.fonts) {
  document.fonts.addEventListener?.('loadingdone', () => widths.clear());
}

export const SANS = '"Inter Variable", Inter, system-ui, -apple-system, sans-serif';
export const SERIF = '"EB Garamond", Georgia, serif';

export function textWidth(text: string, size: number, weight = 500, family = SANS) {
  const font = `${weight} ${size}px ${family}`;
  const key = `${font}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    measureCtx ??= document.createElement('canvas').getContext('2d');
    if (measureCtx) {
      measureCtx.font = font;
      w = measureCtx.measureText(text).width;
    } else w = text.length * size * 0.58;
    widths.set(key, w);
  }
  return w;
}
