// Bakes the hand-drawn political maps in borders-src.mjs into what the atlas draws:
//   public/borders/<id>.png   fill colours over the world-tier extent (alpha = claimed land)
//   public/borders/<id>.json  polities with label anchors, and smoothed border polylines
//   public/borders/index.json the snapshot list, extent and era → snapshot map
// Polities are clipped to land using the world tier's water mask, so run bake-terrain.mjs first.
//
//   node scripts/bake-borders.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { SNAPSHOTS, ERA_SNAPSHOT } from './borders-src.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache', 'bake');
const OUT = path.join(ROOT, 'public', 'borders');
fs.mkdirSync(OUT, { recursive: true });

const meta = JSON.parse(fs.readFileSync(path.join(CACHE, 'mask-A.json'), 'utf8'));
const water = new Uint8Array(fs.readFileSync(path.join(CACHE, 'mask-A.bin')));
const { W, H } = meta;
const ext = { lonMin: meta.lonMin, lonMax: meta.lonMax, latMin: meta.latMin, latMax: meta.latMax };
const dLon = (ext.lonMax - ext.lonMin) / W, dLat = (ext.latMax - ext.latMin) / H;
const N = W * H;
const ROI = { lonMin: 8, lonMax: 54, latMin: 22, latMax: 46 }; // labels prefer to sit here

// Even-odd scanline fill (same as bake-terrain.mjs).
function fillRings(grid, rings, value) {
  const sx = W / (ext.lonMax - ext.lonMin), sy = H / (ext.latMax - ext.latMin);
  let yMin = Infinity, yMax = -Infinity;
  const edges = [];
  for (const ring of rings)
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const ax = (a[0] - ext.lonMin) * sx, ay = (ext.latMax - a[1]) * sy;
      const bx = (b[0] - ext.lonMin) * sx, by = (ext.latMax - b[1]) * sy;
      if (ay === by) continue;
      edges.push(ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay]);
      yMin = Math.min(yMin, ay, by);
      yMax = Math.max(yMax, ay, by);
    }
  const y0 = Math.max(0, Math.floor(yMin)), y1 = Math.min(H - 1, Math.ceil(yMax));
  const xs = [];
  for (let y = y0; y <= y1; y++) {
    const cy = y + 0.5;
    xs.length = 0;
    for (const [ax, ay, bx, by] of edges) if (cy >= ay && cy < by) xs.push(ax + ((cy - ay) / (by - ay)) * (bx - ax));
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.ceil(xs[k] - 0.5)), xb = Math.min(W - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = xa; x <= xb; x++) grid[y * W + x] = value;
    }
  }
}

const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Connected components of land pixels sharing the same id; calls fn(pixels, id) for each.
function components(id, fn) {
  const seen = new Uint8Array(N);
  const stack = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (seen[s] || water[s]) continue;
    const v = id[s];
    let sp = 0, n = 0;
    const px = [];
    stack[sp++] = s;
    seen[s] = 1;
    while (sp) {
      const p = stack[--sp];
      px.push(p);
      n++;
      const x = p % W, y = (p / W) | 0;
      for (const [dx, dy] of NB4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (!seen[q] && !water[q] && id[q] === v) { seen[q] = 1; stack[sp++] = q; }
      }
    }
    fn(px, v);
  }
}

// Reassigns specks and slivers to the most common neighbouring id.
function despeckle(id) {
  let changed = 0;
  components(id, (px, v) => {
    const limit = v === 0 ? 80 : 6; // unclaimed slivers between neighbours; stray polity pixels
    if (px.length > limit) return;
    const votes = new Map();
    for (const p of px) {
      const x = p % W, y = (p / W) | 0;
      for (const [dx, dy] of NB4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (water[q] || id[q] === v) continue;
        votes.set(id[q], (votes.get(id[q]) ?? 0) + 1);
      }
    }
    let best = -1, bestN = 0;
    for (const [k, n] of votes) if (n > bestN && (v !== 0 || k !== 0)) { best = k; bestN = n; }
    if (best < 0) return;
    // An unclaimed area is only a sliver if it is mostly enclosed by claimed land.
    if (v === 0 && bestN < px.length * 0.3) return;
    for (const p of px) id[p] = best;
    changed += px.length;
  });
  return changed;
}

// Chamfer (3-4) distance to the nearest pixel of another id or water, in pixels.
function distanceField(id) {
  const d = new Float32Array(N);
  for (let p = 0; p < N; p++) {
    if (water[p] || id[p] === 0) { d[p] = 0; continue; }
    const x = p % W, y = (p / W) | 0;
    let edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    if (!edge) for (const [dx, dy] of NB4) { const q = (y + dy) * W + x + dx; if (water[q] || id[q] !== id[p]) { edge = true; break; } }
    d[p] = edge ? 0 : 1e9;
  }
  for (let y = 1; y < H; y++)
    for (let x = 1; x < W - 1; x++) {
      const p = y * W + x;
      if (!d[p]) continue;
      d[p] = Math.min(d[p], d[p - 1] + 3, d[p - W] + 3, d[p - W - 1] + 4, d[p - W + 1] + 4);
    }
  for (let y = H - 2; y >= 0; y--)
    for (let x = W - 2; x >= 1; x--) {
      const p = y * W + x;
      if (!d[p]) continue;
      d[p] = Math.min(d[p], d[p + 1] + 3, d[p + W] + 3, d[p + W + 1] + 4, d[p + W - 1] + 4);
    }
  for (let p = 0; p < N; p++) d[p] /= 3;
  return d;
}

// Border segments along pixel edges where two land pixels belong to different polities,
// chained into polylines per pair of polities. Vertices are pixel corners.
function borderLines(id) {
  const byPair = new Map();
  const add = (a, b, v0, v1) => {
    const k = a < b ? a * 256 + b : b * 256 + a;
    let L = byPair.get(k);
    if (!L) byPair.set(k, (L = []));
    L.push(v0, v1);
  };
  const W1 = W + 1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      if (water[p]) continue;
      if (x + 1 < W && !water[p + 1] && id[p + 1] !== id[p]) add(id[p], id[p + 1], y * W1 + x + 1, (y + 1) * W1 + x + 1);
      if (y + 1 < H && !water[p + W] && id[p + W] !== id[p]) add(id[p], id[p + W], (y + 1) * W1 + x, (y + 1) * W1 + x + 1);
    }
  const out = [];
  for (const [k, segs] of byPair) {
    const a = (k / 256) | 0, b = k % 256;
    const adj = new Map();
    const nSeg = segs.length / 2;
    for (let i = 0; i < nSeg; i++)
      for (const v of [segs[2 * i], segs[2 * i + 1]]) {
        let l = adj.get(v);
        if (!l) adj.set(v, (l = []));
        l.push(i);
      }
    const used = new Uint8Array(nSeg);
    const walk = (start) => {
      const chain = [start];
      let v = start;
      for (;;) {
        const next = adj.get(v).find((i) => !used[i]);
        if (next === undefined) break;
        used[next] = 1;
        v = segs[2 * next] === v ? segs[2 * next + 1] : segs[2 * next];
        chain.push(v);
      }
      return chain;
    };
    // Open chains start at loose ends; whatever remains is closed loops.
    for (const [v, l] of adj) if (l.length % 2 === 1 && l.some((i) => !used[i])) out.push({ a, b, chain: walk(v) });
    for (let i = 0; i < nSeg; i++) if (!used[i]) out.push({ a, b, chain: walk(segs[2 * i]) });
  }
  return out.map(({ a, b, chain }) => ({ a, b, pts: chain.map((v) => [v % W1, (v / W1) | 0]) }));
}

function chaikin(pts, iterations) {
  const closed = pts.length > 3 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1];
  for (let it = 0; it < iterations; it++) {
    const next = closed ? [] : [pts[0]];
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      next.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1], [0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
    }
    if (closed) next.push(next[0]);
    else next.push(pts[n]);
    pts = next;
  }
  return pts;
}

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop();
    const [ax, ay] = pts[i0], [bx, by] = pts[i1];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    let best = -1, bestD = eps;
    for (let i = i0 + 1; i < i1; i++) {
      const [px, py] = pts[i];
      const d = L ? Math.abs(dx * (ay - py) - dy * (ax - px)) / L : Math.hypot(px - ax, py - ay);
      if (d > bestD) { bestD = d; best = i; }
    }
    if (best >= 0) { keep[best] = 1; stack.push([i0, best], [best, i1]); }
  }
  return pts.filter((_, i) => keep[i]);
}

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const r3 = (v) => Math.round(v * 1000) / 1000;
const toLon = (x) => ext.lonMin + x * dLon, toLat = (y) => ext.latMax - y * dLat;

const index = [];
for (const snap of SNAPSHOTS) {
  const t0 = Date.now();
  const pols = snap.polities;
  if (pols.length > 254) throw new Error('too many polities');
  const keys = new Set();
  for (const pl of pols) {
    if (!pl) throw new Error(`${snap.id}: missing polity`);
    if (!pl.color) throw new Error(`${snap.id}/${pl.key}: no colour`);
    if (keys.has(pl.key) && !pl.group) console.warn(`  ${snap.id}: duplicate key ${pl.key}`);
    keys.add(pl.key);
  }

  // 1. Rasterise in painter order, clip to land, tidy.
  const id = new Uint8Array(N);
  pols.forEach((pl, i) => { for (const poly of pl.polys) fillRings(id, [poly], i + 1); });
  for (let p = 0; p < N; p++) if (water[p]) id[p] = 0;
  despeckle(id);

  // 2. Fill image: claimed land is opaque; colour bleeds 3 px over water (the runtime masks real
  //    water by the terrain colour, which is sharper than this grid) and then everywhere at alpha 0,
  //    so texture filtering never pulls in black.
  const src = new Int32Array(N).fill(-1); // index of the pixel whose colour this one takes
  const alpha = new Uint8Array(N);
  const depth = new Uint8Array(N);
  let queue = [];
  for (let p = 0; p < N; p++) if (id[p]) { src[p] = p; alpha[p] = 255; queue.push(p); }
  for (let pass = 0; queue.length; pass++) {
    const next = [];
    for (const p of queue) {
      const x = p % W, y = (p / W) | 0;
      for (const [dx, dy] of NB4) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (src[q] >= 0) continue;
        src[q] = src[p];
        depth[q] = Math.min(255, depth[p] + 1);
        if (water[q] && alpha[p] && depth[q] <= 3) alpha[q] = 255;
        next.push(q);
      }
    }
    queue = next;
  }
  const colours = pols.map((pl) => hex(pl.color));
  const png = new PNG({ width: W, height: H });
  for (let p = 0; p < N; p++) {
    const c = src[p] >= 0 ? colours[id[src[p]] - 1] : [128, 128, 128];
    png.data[p * 4] = c[0];
    png.data[p * 4 + 1] = c[1];
    png.data[p * 4 + 2] = c[2];
    png.data[p * 4 + 3] = alpha[p];
  }
  fs.writeFileSync(path.join(OUT, `${snap.id}.png`), PNG.sync.write(png, { colorType: 6, deflateLevel: 9 }));

  // 3. Label anchors: the most interior point, preferring the core map area.
  const dist = distanceField(id);
  const best = pols.map(() => ({ score: 0, p: -1, d: 0, area: 0 }));
  for (let p = 0; p < N; p++) {
    const v = id[p];
    if (!v) continue;
    const b = best[v - 1];
    b.area++;
    const lon = toLon((p % W) + 0.5), lat = toLat(((p / W) | 0) + 0.5);
    const inRoi = lon > ROI.lonMin && lon < ROI.lonMax && lat > ROI.latMin && lat < ROI.latMax;
    const score = dist[p] * (inRoi ? 1 : 0.3);
    if (score > b.score) { b.score = score; b.p = p; b.d = dist[p]; }
  }

  // 4. Border lines between polities (and between a polity and unclaimed land).
  const raw = borderLines(id);
  const lines = [];
  for (const { a, b, pts } of raw) {
    if (pts.length < 3) continue;
    const A = pols[a - 1], B = pols[b - 1];
    let kind = 'border';
    if (A && B && A.group && A.group === B.group) kind = 'province';
    else if (A && B && (A.vassalOf === B.key || B.vassalOf === A.key)) kind = 'vassal';
    const smooth = rdp(chaikin(pts, 3), 0.22);
    lines.push({ a: a - 1, b: b - 1, kind, pts: smooth.flatMap(([x, y]) => [r3(toLon(x)), r3(toLat(y))]) });
  }

  const out = {
    id: snap.id, year: snap.year, label: snap.label, title: snap.title, note: snap.note ?? null,
    polities: pols.map((pl, i) => {
      const b = best[i];
      const anchor = b.p >= 0 ? [r3(toLon((b.p % W) + 0.5)), r3(toLat(((b.p / W) | 0) + 0.5))] : null;
      return {
        key: pl.key, name: pl.name, color: pl.color, note: pl.note ?? null, vassalOf: pl.vassalOf ?? null, group: pl.group ?? null,
        anchor, radius: r3(b.d * dLon), area: b.area,
      };
    }),
    lines,
  };
  fs.writeFileSync(path.join(OUT, `${snap.id}.json`), JSON.stringify(out));
  const missing = out.polities.filter((p) => !p.anchor).map((p) => p.key);
  console.log(`${snap.id}: ${pols.length} polities, ${lines.length} lines, ${lines.reduce((s, l) => s + l.pts.length / 2, 0)} pts${missing.length ? `, NO LAND: ${missing.join(',')}` : ''} (${Date.now() - t0} ms)`);
  index.push({ id: snap.id, year: snap.year, label: snap.label, title: snap.title });
}

fs.writeFileSync(
  path.join(OUT, 'index.json'),
  JSON.stringify({ extent: ext, width: W, height: H, snapshots: index, eras: ERA_SNAPSHOT, note: 'Hand-drawn and approximate; many borders were fluid or disputed.' }, null, 1),
);
console.log('Done →', path.relative(ROOT, OUT));
