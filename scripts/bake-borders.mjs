// Bakes the hand-drawn political maps in borders-src.mjs into what the atlas draws:
//   public/borders/<id>.json  polities (outlines for the fill, label anchors) and border lines
//   public/borders/index.json the snapshot list and era → snapshot map
// Border lines keep the straight edges of the drawn outlines: each polity's visible area is
// worked out with polygon boolean operations (later polities cover earlier ones), and its edges
// are kept where they cross land, cut at the coast using the terrain bake's water masks.
// Run bake-terrain.mjs first.
//
//   node scripts/bake-borders.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pc from 'polygon-clipping';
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

const r3 = (v) => Math.round(v * 1000) / 1000;
const r4 = (v) => Math.round(v * 10000) / 10000;
const toLon = (x) => ext.lonMin + x * dLon, toLat = (y) => ext.latMax - y * dLat;

/* ------------------------------------------------------------------ land test */

// The terrain bake's water masks, finest first: Israel tiles (~140 m), Bible-lands tiles (~300 m),
// then the world (~4 km). Lines are cut where the drawn coast is, so they meet it exactly.
const fine = JSON.parse(fs.readFileSync(path.join(CACHE, 'masks', 'index.json'), 'utf8'))
  .map((m) => ({ ...m, data: new Uint8Array(fs.readFileSync(path.join(CACHE, 'masks', `${m.id}.bin`))) }))
  .sort((a, b) => (a.lonMax - a.lonMin) / a.W - (b.lonMax - b.lonMin) / b.W);
function landAt(lon, lat) {
  for (const m of fine)
    if (lon >= m.lonMin && lon < m.lonMax && lat > m.latMin && lat <= m.latMax) {
      const x = Math.floor(((lon - m.lonMin) / (m.lonMax - m.lonMin)) * m.W), y = Math.floor(((m.latMax - lat) / (m.latMax - m.latMin)) * m.H);
      return m.data[Math.min(m.H - 1, y) * m.W + Math.min(m.W - 1, x)] === 0;
    }
  const x = Math.floor((lon - ext.lonMin) / dLon), y = Math.floor((ext.latMax - lat) / dLat);
  if (x < 0 || y < 0 || x >= W || y >= H) return false;
  return water[y * W + x] === 0;
}
/** Sampling step along a border (degrees): finer where the coast is known more finely. */
function stepAt(lon, lat) {
  for (const m of fine) if (lon >= m.lonMin && lon < m.lonMax && lat > m.latMin && lat <= m.latMax) return ((m.lonMax - m.lonMin) / m.W) * 0.75;
  return dLon * 0.5;
}

/* ------------------------------------------------------------------ vector borders */

const closeRing = (r) => (r[0][0] === r.at(-1)[0] && r[0][1] === r.at(-1)[1] ? r : [...r, r[0]]);

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inMulti = (x, y, mp) => mp.some((poly) => inRing(x, y, poly[0]) && !poly.slice(1).some((h) => inRing(x, y, h)));

/**
 * Border polylines for one snapshot. Each polity's visible area is its outline minus everything
 * painted after it; every edge of that area is walked in small steps and kept where it runs over
 * land. A shared edge is emitted once, by the polity painted later, and tagged with the pair.
 */
function vectorLines(pols) {
  const shapes = pols.map((pl) => pc.union(...pl.polys.map((r) => [closeRing(r)])));
  const bbox = shapes.map((mp) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const poly of mp) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return [x0, x1, y0, y1];
  });
  const topAt = (x, y) => {
    for (let j = shapes.length - 1; j >= 0; j--) {
      const b = bbox[j];
      if (x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3] && inMulti(x, y, shapes[j])) return j;
    }
    return -1;
  };
  const kindOf = (a, b) => {
    const A = pols[a], B = pols[b];
    if (A && B && A.group && A.group === B.group) return 'province';
    if (A && B && (A.vassalOf === B.key || B.vassalOf === A.key)) return 'vassal';
    return 'border';
  };

  const out = [];
  shapes.forEach((shape, i) => {
    const later = shapes.slice(i + 1).filter((s) => s.length);
    const visible = later.length ? pc.difference(shape, ...later) : shape;
    for (const poly of visible)
      for (const ring of poly) {
        let cur = null; // the polyline being built: { other, pts }
        const flush = () => {
          if (cur && cur.len > 0.02) {
            const pts = rdp(cur.pts, 1e-6);
            out.push({ a: i, b: cur.other, kind: kindOf(i, cur.other), pts: pts.flatMap(([x, y]) => [r4(x), r4(y)]) });
          }
          cur = null;
        };
        for (let e = 0; e + 1 < ring.length; e++) {
          const [ax, ay] = ring[e], [bx, by] = ring[e + 1];
          const L = Math.hypot(bx - ax, by - ay);
          if (!L) continue;
          const n = Math.max(1, Math.ceil(L / stepAt((ax + bx) / 2, (ay + by) / 2)));
          const nx = -(by - ay) / L, ny = (bx - ax) / L, eps = 0.0008;
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n, mx = ax + (bx - ax) * t, my = ay + (by - ay) * t;
            const l = topAt(mx + nx * eps, my + ny * eps), r = topAt(mx - nx * eps, my - ny * eps);
            const other = l === i ? r : r === i ? l : null;
            const keep = other !== null && other < i && landAt(mx, my);
            if (!keep) { flush(); continue; }
            const p0 = [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n], p1 = [ax + ((bx - ax) * (k + 1)) / n, ay + ((by - ay) * (k + 1)) / n];
            if (cur && cur.other !== other) flush();
            if (!cur) cur = { other, pts: [p0], len: 0 };
            cur.pts.push(p1);
            cur.len += L / n;
          }
        }
        flush();
      }
  });
  // Unclaimed land is index -1 in the JSON.
  return out.map((l) => ({ ...l, b: l.b < 0 ? -1 : l.b }));
}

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

  // 4. Border lines, from the outlines themselves.
  const lines = vectorLines(pols);

  const out = {
    id: snap.id, year: snap.year, label: snap.label, title: snap.title, note: snap.note ?? null,
    polities: pols.map((pl, i) => {
      const b = best[i];
      const anchor = b.p >= 0 ? [r3(toLon((b.p % W) + 0.5)), r3(toLat(((b.p / W) | 0) + 0.5))] : null;
      return {
        key: pl.key, name: pl.name, color: pl.color, note: pl.note ?? null, vassalOf: pl.vassalOf ?? null, group: pl.group ?? null,
        anchor, radius: r3(b.d * dLon), area: b.area,
        polys: pl.polys.map((ring) => ring.map(([x, y]) => [r3(x), r3(y)])),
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
  JSON.stringify({ snapshots: index, eras: ERA_SNAPSHOT, note: 'Hand-drawn and approximate; many borders were fluid or disputed.' }, null, 1),
);
console.log('Done →', path.relative(ROOT, OUT));
