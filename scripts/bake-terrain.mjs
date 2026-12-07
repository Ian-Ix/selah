// Bakes the atlas terrain from real elevation data into textures shipped in public/terrain/.
//
//   node scripts/bake-terrain.mjs
//
// Sources (downloaded once into .cache/, not committed):
//   • Elevation: Mapzen/AWS "Terrain Tiles" (terrarium PNG) — SRTM, GMTED2010, ETOPO1 and others.
//     https://registry.opendata.aws/terrain-tiles/
//   • Lakes and rivers: Natural Earth 1:10m (public domain). https://www.naturalearthdata.com/
//
// Output, per detail tier (A = whole world view, B = Bible lands, C = Israel/Sinai/Jordan):
//   <tier>.jpg  colour: hypsometric + vegetation tints, hill-shading, water depth, rivers
//   <tier>.png  vertex heights: R,G = metres + 1000 (16-bit), B = water (255 sea, 128 lake)
//   tiers.json  extents and grid sizes
// Finer tiers fade into their parent at the edges so the meshes join seamlessly.

import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const CACHE = path.join(ROOT, '.cache', 'bake');
const OUT = path.join(ROOT, 'public', 'terrain');
fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

// B and C are also baked as tiles: each tile has a few levels of detail (the finest is
// `topCpp` degrees per pixel; each coarser level halves it), and the atlas loads only what the
// view needs. Tile edges follow the tier's vertex grid (`tileSteps` grid cells per tile).
const TIERS = [
  { id: 'A', lonMin: -16, lonMax: 78, latMin: 4, latMax: 62, cpp: 0.0367, vstep: 0.15, z: 6, zf: 9, edgeFade: 9, quality: 82 },
  { id: 'B', lonMin: 8, lonMax: 55, latMin: 21, latMax: 47, cpp: 0.0115, vstep: 0.06, z: 7, zf: 5, blend: 1.6, quality: 80,
    tiled: true, tileSteps: [98, 109], topCpp: 0.0029, levels: 3, tileZ: 9, tileZf: 3.2 },
  { id: 'C', lonMin: 33.4, lonMax: 37.6, latMin: 28.8, latMax: 34.2, cpp: 0.0026, vstep: 0.0125, z: 9, zf: 2.4, blend: 0.45, quality: 82,
    tiled: true, tileSteps: [168, 216], topCpp: 0.0013, levels: 2, tileZ: 10, tileZf: 2 },
];
// ONLY=B41,C10 re-bakes just those detail tiles (to check a fix) and leaves every index as it is.
const ONLY = process.env.ONLY?.split(',');
const TILE_PAD = 64; // pixels baked around each tile so blurs and floods match across seams

/** Crops a padded tile bake and writes its levels of detail. */
function writeTile(t, rgba, water, W, H) {
  const pad = t.pad, w = W - 2 * pad, h = H - 2 * pad;
  let img = Buffer.alloc(w * h * 4);
  const mask = new Uint8Array(w * h);
  let sea = 0;
  for (let y = 0; y < h; y++) {
    rgba.copy(img, y * w * 4, ((y + pad) * W + pad) * 4, ((y + pad) * W + pad + w) * 4);
    for (let x = 0; x < w; x++) {
      const v = water[(y + pad) * W + pad + x];
      mask[y * w + x] = v;
      if (v === 1) sea++;
    }
  }
  // Open sea looks the same at any resolution: such tiles ship only their coarsest level.
  const seaOnly = sea / (w * h) > 0.985;
  const levels = [];
  let lw = w, lh = h;
  for (let L = t.levels - 1; L >= 0; L--) {
    if (!seaOnly || L === 0) {
      const file = `tiles/${t.id}-${L}.jpg`;
      fs.writeFileSync(path.join(OUT, file), jpeg.encode({ data: img, width: lw, height: lh }, t.quality).data);
      levels[L] = { file, w: lw, h: lh };
    }
    if (L === 0) break;
    const nw = lw >> 1, nh = lh >> 1, half = Buffer.alloc(nw * nh * 4);
    for (let y = 0; y < nh; y++)
      for (let x = 0; x < nw; x++)
        for (let k = 0; k < 4; k++) {
          const a = ((2 * y) * lw + 2 * x) * 4 + k, b = a + lw * 4;
          half[(y * nw + x) * 4 + k] = (img[a] + img[a + 4] + img[b] + img[b + 4] + 2) >> 2;
        }
    img = half;
    lw = nw;
    lh = nh;
  }
  return { levels: levels.filter(Boolean).length === t.levels ? levels : [levels[0]], mask, w, h };
}

/* ------------------------------------------------------------------ utilities */

const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct = 4) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += amp * vnoise(x * f, y * f); f *= 2.03; amp *= 0.5; }
  return s / (1 - Math.pow(0.5, oct));
}

async function cached(url, file) {
  const p = path.join(CACHE, file);
  if (fs.existsSync(p)) return fs.readFileSync(p);
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.writeFileSync(p, buf);
      return buf;
    } catch (e) {
      if (attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); }));
}

/* ------------------------------------------------------------------ elevation tiles */

const tiles = new Map(); // "z/x/y" -> Float32Array(65536)
const mercX = (lon, z) => ((lon + 180) / 360) * 2 ** z * 256;
const mercY = (lat, z) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * 2 ** z * 256;

async function loadTiles(t) {
  const x0 = Math.floor(mercX(t.lonMin, t.z) / 256) - 1, x1 = Math.floor(mercX(t.lonMax, t.z) / 256) + 1;
  const y0 = Math.floor(mercY(t.latMax, t.z) / 256) - 1, y1 = Math.floor(mercY(t.latMin, t.z) / 256) + 1;
  const list = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) list.push([x, y]);
  let done = 0;
  const fresh = [];
  await pool(list, 12, async ([x, y]) => {
    if (tiles.has(`${t.z}/${x}/${y}`)) return;
    await loadTile(t.z, x, y);
    fresh.push([x, y]);
    if (++done % 40 === 0) process.stdout.write(`  tiles ${done}/${list.length}\r`);
  });
  const patched = await patchHoles(t.z, fresh);
  console.log(`  ${list.length} tiles at z${t.z}${patched ? `, ${patched} px of holes filled from coarser zooms` : ''}            `);
}

async function loadTile(z, x, y) {
  const key = `${z}/${x}/${y}`;
  if (tiles.has(key)) return tiles.get(key);
  const buf = await cached(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${key}.png`, `terrarium/${key}.png`);
  const png = PNG.sync.read(buf);
  const e = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) e[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] + png.data[i * 4 + 2] / 256 - 32768;
  tiles.set(key, e);
  return e;
}

/**
 * The tile set has holes at some zooms: patches filled with exactly 0 m where coarser zooms have real
 * ground or sea floor (around Antioch at z9 the Gulf of Iskenderun comes out as dry land, for one).
 * Fill every such pixel from the nearest coarser zoom that has data there.
 */
async function patchHoles(z, list) {
  if (z < 8) return 0;
  const zooms = [z - 1, z - 2];
  for (const pz of zooms) {
    const k = 2 ** (z - pz);
    const parents = [...new Set(list.map(([x, y]) => `${Math.floor(x / k)}/${Math.floor(y / k)}`))].map((s) => s.split('/').map(Number));
    await pool(parents, 12, async ([x, y]) => {
      try { await loadTile(pz, x, y); } catch { /* no parent: leave the tile as it is */ }
    });
  }
  const ancestorAt = (pz, gx, gy) => {
    // gx, gy: pixel coordinates at zoom z; bilinear at zoom pz.
    const k = 2 ** (z - pz);
    const px = (gx + 0.5) / k - 0.5, py = (gy + 0.5) / k - 0.5;
    const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
    const g = (i, j) => tiles.get(`${pz}/${i >> 8}/${j >> 8}`)?.[(j & 255) * 256 + (i & 255)];
    const a = g(ix, iy), b = g(ix + 1, iy), c = g(ix, iy + 1), d = g(ix + 1, iy + 1);
    if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  };
  let patched = 0;
  for (const [x, y] of list) {
    const e = tiles.get(`${z}/${x}/${y}`);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        if (Math.abs(e[j * 256 + i]) > 0.05) continue;
        for (const pz of zooms) {
          const v = ancestorAt(pz, x * 256 + i, y * 256 + j);
          if (v !== null && Math.abs(v) > 3) {
            e[j * 256 + i] = v;
            patched++;
            break;
          }
        }
      }
  }
  return patched;
}

function elevation(lon, lat, z) {
  const px = mercX(lon, z) - 0.5, py = mercY(lat, z) - 0.5;
  const ix = Math.floor(px), iy = Math.floor(py);
  const fx = px - ix, fy = py - iy;
  const g = (i, j) => {
    const t = tiles.get(`${z}/${i >> 8}/${j >> 8}`);
    return t ? t[(j & 255) * 256 + (i & 255)] : 0;
  };
  return lerp(lerp(g(ix, iy), g(ix + 1, iy), fx), lerp(g(ix, iy + 1), g(ix + 1, iy + 1), fx), fy);
}

/* ------------------------------------------------------------------ vector data (lakes, rivers) */

async function naturalEarth(name) {
  const buf = await cached(`https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/${name}.geojson`, `ne/${name}.geojson`);
  return JSON.parse(buf.toString('utf8'));
}

const LAKE_SURFACE = [
  [/caspian/i, -28], [/dead sea/i, -400], [/tiberias|galilee|kinneret/i, -210], [/huleh/i, 70], [/\bvan\b/i, 1640],
  [/urmia|orumiyeh/i, 1270], [/\btuz\b/i, 905], [/aral/i, 53], [/sevan/i, 1900], [/tana/i, 1788], [/qarun|moeris/i, -43],
];
const MANUAL_LAKES = [
  // Historic extents where the modern shoreline differs.
  { name: 'Dead Sea', ring: [[35.39, 31.78], [35.47, 31.79], [35.53, 31.76], [35.58, 31.70], [35.58, 31.50], [35.55, 31.37], [35.57, 31.25], [35.53, 31.12], [35.45, 31.05], [35.39, 31.10], [35.37, 31.30], [35.39, 31.50], [35.37, 31.65]] },
  { name: 'Huleh', ring: [[35.58, 33.10], [35.625, 33.10], [35.64, 33.065], [35.625, 33.03], [35.59, 33.04]] },
  { name: 'Aral', ring: [[58.2, 46.6], [59.5, 46.65], [61.0, 46.4], [61.6, 45.6], [61.25, 44.5], [60.0, 43.7], [58.9, 43.6], [58.3, 44.2], [58.4, 45.3]] },
];
const RIVER_NAMES = /^(Jordan|Orontes|Litani|Yarmuk|Euphrates|Tigris|Nile|Karun|Kura|Aras|Halys|K[ıi]z[ıi]l[ıi]rmak|Sakarya|Menderes|B[üu]y[üu]k Menderes|Gediz|Habur|Khabur|Balikh|Zab|Diyala|Karkheh|Indus|Amu Darya|Syr Darya|Danube|Don|Volga|Dnieper|Seyhan|Ceyhan|Kishon)\b/i;

/* ------------------------------------------------------------------ rasterising */

// Even-odd scanline fill of polygons (rings of [lon,lat]) into a grid.
function fillRings(grid, W, H, ext, rings, value) {
  const { lonMin, lonMax, latMin, latMax } = ext;
  const sx = W / (lonMax - lonMin), sy = H / (latMax - latMin);
  let yMin = Infinity, yMax = -Infinity;
  const edges = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const ax = (a[0] - lonMin) * sx, ay = (latMax - a[1]) * sy;
      const bx = (b[0] - lonMin) * sx, by = (latMax - b[1]) * sy;
      if (ay === by) continue;
      edges.push(ay < by ? [ax, ay, bx, by] : [bx, by, ax, ay]);
      yMin = Math.min(yMin, ay, by);
      yMax = Math.max(yMax, ay, by);
    }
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

// Draws polylines with a soft edge; keeps the maximum coverage per pixel.
function strokeLine(grid, W, H, ext, pts, widthPx) {
  const { lonMin, lonMax, latMin, latMax } = ext;
  const sx = W / (lonMax - lonMin), sy = H / (latMax - latMin);
  const r = widthPx / 2 + 0.75;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ax = (pts[i][0] - lonMin) * sx, ay = (latMax - pts[i][1]) * sy;
    const bx = (pts[i + 1][0] - lonMin) * sx, by = (latMax - pts[i + 1][1]) * sy;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + r));
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
        const d = Math.hypot(ax + t * dx - px, ay + t * dy - py);
        const cov = Math.max(0, Math.min(1, widthPx / 2 + 0.5 - d)) * Math.min(1, widthPx);
        if (cov > grid[y * W + x]) grid[y * W + x] = cov;
      }
  }
}

function boxBlur(src, W, H, r, passes = 3) {
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < H; y++) {
      let s = 0;
      const row = y * W;
      for (let x = -r; x <= r; x++) s += a[row + Math.min(W - 1, Math.max(0, x))];
      for (let x = 0; x < W; x++) {
        b[row + x] = s / n;
        s += a[row + Math.min(W - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x];
      for (let y = 0; y < H; y++) {
        a[y * W + x] = s / n;
        s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x];
      }
    }
  }
  return a;
}

/* ------------------------------------------------------------------ climate & colour */

const ell = (lon, lat, cx, cy, rx, ry) => smooth(1.15, 0.3, Math.hypot((lon - cx) / rx, (lat - cy) / ry));
const rect = (lon, lat, x0, x1, y0, y1, f) => smooth(x0 - f, x0 + f, lon) * smooth(x1 + f, x1 - f, lon) * smooth(y0 - f, y0 + f, lat) * smooth(y1 + f, y1 - f, lat);
const piecewise = (pts) => (x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]));
  return pts[pts.length - 1][1];
};

// Northern edge of the great desert belt (Sahara → Sinai → Negev → Syrian desert → Arabia → Persia → Thar).
const DESERT_NORTH = piecewise([
  [-20, 27.5], [-10, 29.5], [-5, 31.6], [0, 33.0], [5, 33.6], [8, 33.8], [10, 33.6], [10.8, 32.6], [12, 32.5], [15, 31.3], [18, 30.8],
  [20.3, 31.4], [21.5, 32.1], [22.8, 31.9], [24, 31.4], [26, 31.1], [28.5, 30.9], [29.8, 30.6], [31.2, 30.4], [32.4, 30.7], [33.6, 30.9],
  [34.4, 31.05], [34.9, 31.25], [35.35, 31.2], [35.75, 30.7], [36.1, 31.2], [36.45, 32.0], [36.9, 32.7], [37.6, 33.5], [38.5, 34.3],
  [39.5, 34.9], [40.5, 35.3], [41.5, 35.4], [42.5, 34.9], [43.5, 34.0], [44.5, 33.1], [45.5, 32.5], [46.5, 31.7], [47.5, 31.0],
  [48.5, 30.4], [49.5, 30.0], [52, 29.6], [55, 29.0], [58, 28.6], [62, 29.2], [66, 28.2], [68.5, 27.0], [70, 28.8], [72, 30.0],
  [74, 29.6], [76, 28.0], [78, 26.0],
]);
// Southern edge (Sahel in Africa; the Thar's southern margin in India).
const DESERT_SOUTH = piecewise([[-20, 16], [10, 15.5], [30, 15.0], [36, 15.5], [38, 14.5], [40, 8], [60, 8], [66, 23.5], [78, 25.5]]);

function warp(lon, lat) {
  return [(fbm(lon * 0.45 + 7, lat * 0.45 - 3, 3) - 0.5) * 2.6, (fbm(lon * 0.45 - 11, lat * 0.45 + 5, 3) - 0.5) * 1.6];
}

function aridity(lon, lat) {
  const [wx, wy] = warp(lon, lat);
  const lw = lat + wy * 0.45, xw = lon + wx, yw = lat + wy;
  const belt = smooth(DESERT_NORTH(lon) + 0.9, DESERT_NORTH(lon) - 0.7, lw) * smooth(DESERT_SOUTH(lon) - 2.2, DESERT_SOUTH(lon) + 1.4, lw);
  return Math.min(1, Math.max(
    belt,
    ell(xw, yw, 56.5, 32.8, 6.2, 4.6) * 0.9, // Dasht-e Kavir & Lut
    ell(xw, yw, 61, 41.2, 7.2, 4.2) * 0.85, // Karakum & Kyzylkum
    ell(xw, yw, 33.4, 38.7, 3.6, 1.3) * 0.36, // central Anatolian steppe
    ell(xw, yw, 47.0, 46.2, 4.5, 2.3) * 0.3, // Caspian lowland steppe
    ell(lon, lat, 35.36, 31.58, 0.2, 0.42) * 0.72, // Judean desert (rain shadow)
    ell(lon, lat, 35.52, 32.0, 0.13, 0.35) * 0.45, // lower Jordan valley
  ));
}

function vegetation(lon, lat, e, irr) {
  const arid = aridity(lon, lat);
  const base = lat >= 30 ? 0.55 + 0.28 * smooth(34, 46, lat) : 0.47 + 0.3 * smooth(14, 6, lat);
  let v = base * (1 - arid);
  const [wx, wy] = warp(lon, lat);
  v += ell(lon + wx * 0.5, lat, 36.5, 41.2, 6, 0.7) * 0.22 + ell(lon, lat, 42.3, 42.2, 1.6, 0.9) * 0.3 + ell(lon, lat, 35.6, 33.6, 0.8, 1.7) * 0.1;
  v += ell(lon + wx * 0.4, lat + wy * 0.2, 51.5, 37.0, 3.6, 0.7) * 0.45 * smooth(1600, 900, e);
  v += 0.3 * smooth(800, 2200, e) * (1 - 0.75 * arid);
  if (lat < 20) v += 0.5 * smooth(1400, 2400, e);
  // River lowlands: the Nile delta and Faiyum, and the Mesopotamian alluvium.
  v = Math.max(v, rect(lon, lat, 29.8, 32.4, 30.0, 31.55, 0.12) * smooth(22, 6, e) * 0.7);
  v = Math.max(v, ell(lon, lat, 30.75, 29.35, 0.42, 0.3) * smooth(70, 0, e) * 0.6);
  v = Math.max(v, rect(lon, lat, 43.8, 47.6, 30.6, 33.4, 0.4) * smooth(60, 15, e) * 0.32);
  v += (fbm(lon * 1.3 + 4, lat * 1.3 - 2, 3) - 0.5) * 0.16;
  v = Math.max(v, irr * 0.9 * smooth(1300, 500, e));
  return Math.max(0, Math.min(1, v));
}

const C = {
  sandS: hex('#e4c48c'), sandA: hex('#dcb27a'), rockDesert: hex('#b1946f'), steppe: hex('#cbbd88'), grass: hex('#93a965'),
  forest: hex('#5f8a4c'), rock: hex('#9a8d7c'), snow: hex('#f5f5f2'),
  shallow: hex('#93cfd6'), mid: hex('#4f95bd'), deep: hex('#2a5d8b'), lake: hex('#5aa2c2'), deadSea: hex('#62acb6'), river: hex('#4d95c2'),
  haze: hex('#e7e2d4'),
};

function landColour(lon, lat, e, v) {
  let c = mix3(C.sandA, C.sandS, smooth(36, 30, lon));
  c = mix3(c, C.rockDesert, smooth(300, 1600, e) * 0.75);
  c = mix3(c, C.steppe, smooth(0.04, 0.34, v));
  c = mix3(c, C.grass, smooth(0.34, 0.64, v));
  c = mix3(c, C.forest, smooth(0.64, 0.95, v));
  c = mix3(c, C.rock, smooth(1900, 3400, e) * 0.85);
  const snowline = Math.max(2900, Math.min(5200, 4700 - 85 * (lat - 28)));
  c = mix3(c, C.snow, smooth(snowline, snowline + 700, e));
  const n = 0.94 + 0.12 * fbm(lon * 9 + 11, lat * 9 - 5, 3) + 0.04 * (fbm(lon * 60, lat * 60, 2) - 0.5);
  return [c[0] * n, c[1] * n, c[2] * n];
}

function waterColour(depth, lakeName) {
  if (lakeName) return /dead sea/i.test(lakeName) ? C.deadSea : C.lake;
  return mix3(mix3(C.shallow, C.mid, smooth(0, 80, depth)), C.deep, smooth(80, 2600, depth));
}

/* ------------------------------------------------------------------ baking one tier */

const INLAND_SEAS = [{ name: 'Caspian Sea', seed: [51, 41.5], below: -26.5, level: -28, box: [45.5, 56, 36, 48] }];

const OCEAN_SEEDS = [
  [18, 35], [5, 38], [28, 34], [33.5, 33.5], [25, 38], [15, 43], [34, 43], [36.5, 46], [38, 20], [35.5, 26], [34.65, 28.55],
  [32.9, 28.9], [51, 27], [62, 18], [48, 12.5], [-14, 30], [-14, 45], [58.5, 24.5], [28, 40.75], [70, 8], [60, 10],
];

async function bakeTier(t, parent, vectors) {
  const t0 = Date.now();
  if (!t.tile) console.log(`\nTier ${t.id}: lon ${t.lonMin}–${t.lonMax}, lat ${t.latMin}–${t.latMax}`);
  await loadTiles(t);
  const W = t.W ?? Math.round((t.lonMax - t.lonMin) / t.cpp), H = t.H ?? Math.round((t.latMax - t.latMin) / t.cpp);
  const dLon = (t.lonMax - t.lonMin) / W, dLat = (t.latMax - t.latMin) / H;
  const lonAt = (x) => t.lonMin + (x + 0.5) * dLon, latAt = (y) => t.latMax - (y + 0.5) * dLat;
  const N = W * H;
  if (!t.tile) console.log(`  colour ${W}×${H}`);

  // 1. Elevation at colour resolution.
  const dem = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dem[y * W + x] = elevation(lonAt(x), latAt(y), t.z);

  // 2. Lakes.
  const lakeId = new Uint16Array(N);
  const lakes = [null];
  for (const lk of vectors.lakes) {
    lakes.push(lk);
    fillRings(lakeId, W, H, t, lk.rings, lakes.length - 1);
  }
  const lakeLevel = lakes.map((lk, i) => {
    if (!lk) return 0;
    const known = LAKE_SURFACE.find(([re]) => re.test(lk.name));
    if (known) return known[1];
    const vals = [];
    for (let p = 0; p < N; p += 3) if (lakeId[p] === i) vals.push(dem[p]);
    vals.sort((a, b) => a - b);
    return vals.length ? vals[Math.floor(vals.length * 0.9)] : 0;
  });

  // 3. Sea: flood fill below sea level from ocean seeds (inland depressions stay land).
  const water = new Uint8Array(N); // 0 land, 1 sea, 2 lake
  const stack = new Int32Array(N);
  let sp = 0;
  const push = (p) => { if (water[p] === 0 && dem[p] < 0 && !lakeId[p]) { water[p] = 1; stack[sp++] = p; } };
  if (!parent) {
    for (const [lon, lat] of OCEAN_SEEDS) {
      const x = Math.floor((lon - t.lonMin) / dLon), y = Math.floor((t.latMax - lat) / dLat);
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      if (dem[y * W + x] >= 0) console.warn(`  ! seed ${lon},${lat} is not below sea level (${dem[y * W + x].toFixed(0)} m)`);
      push(y * W + x);
    }
  } else {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        if (dem[p] < -5 && parent.waterAt(lonAt(x), latAt(y)) === 1) push(p);
      }
  }
  while (sp) {
    const p = stack[--sp];
    const x = p % W, y = (p / W) | 0;
    if (x > 0) push(p - 1);
    if (x < W - 1) push(p + 1);
    if (y > 0) push(p - W);
    if (y < H - 1) push(p + W);
  }
  // Inland seas without a Natural Earth outline: flood from a seed below their surface level.
  for (const sea of INLAND_SEAS) {
    const x = Math.floor((sea.seed[0] - t.lonMin) / dLon), y = Math.floor((t.latMax - sea.seed[1]) / dLat);
    const st = [];
    if (x >= 0 && y >= 0 && x < W && y < H) st.push(y * W + x);
    // A tile may hold part of the sea without its seed: start from wherever the parent has it.
    // Only inside the sea's own box: other lakes (the Dead Sea, Galilee) also lie below its level.
    const [bx0, bx1, by0, by1] = sea.box;
    const inBox = (p) => { const lon = lonAt(p % W), lat = latAt((p / W) | 0); return lon > bx0 && lon < bx1 && lat > by0 && lat < by1; };
    if (t.tile && parent) for (let p = 0; p < N; p += 7) if (dem[p] < sea.below && !lakeId[p] && inBox(p) && parent.waterAt(lonAt(p % W), latAt((p / W) | 0)) === 2) st.push(p);
    if (!st.length) continue;
    lakes.push({ name: sea.name, rings: [] });
    const id = lakes.length - 1;
    lakeLevel[id] = sea.level;
    let s = 0;
    while (st.length) {
      const p = st.pop();
      if (lakeId[p] || water[p] || dem[p] >= sea.below || !inBox(p)) continue;
      lakeId[p] = id;
      s++;
      const px = p % W, py = (p / W) | 0;
      if (px > 0) st.push(p - 1);
      if (px < W - 1) st.push(p + 1);
      if (py > 0) st.push(p - W);
      if (py < H - 1) st.push(p + W);
    }
    if (!t.tile) console.log(`  ${sea.name}: ${s} px`);
  }
  for (let p = 0; p < N; p++) if (lakeId[p]) water[p] = 2;

  // Smoothed sea depth (the bathymetry is coarser than the land data) and smoothed relief for shading.
  const seaW = new Float32Array(N), seaD = new Float32Array(N);
  for (let p = 0; p < N; p++) if (water[p] === 1) { seaW[p] = 1; seaD[p] = Math.max(0, -dem[p]); }
  const rD = Math.max(1, Math.round(3 / (t.cpp * 111)));
  const bW = boxBlur(seaW, W, H, rD, 2), bD = boxBlur(seaD, W, H, rD, 2);
  const shadeDem = boxBlur(dem, W, H, 1, 1);

  // 4. Rivers and the green ribbons they water.
  const pxKm = t.cpp * 111;
  const river = new Float32Array(N);
  const irrSrc = new Float32Array(N);
  for (const rv of vectors.rivers) {
    const wKm = rv.rank <= 3 ? 1.6 : rv.rank <= 5 ? 1.0 : 0.6;
    for (const line of rv.lines) {
      strokeLine(river, W, H, t, line, Math.max(0.9, wKm / pxKm));
      if (rv.irrigates) strokeLine(irrSrc, W, H, t, line, Math.max(1, 5 / pxKm));
    }
  }
  const irr = boxBlur(irrSrc, W, H, Math.max(1, Math.round(5 / pxKm)), 3);

  // 5. Colour.
  const rgb = new Float32Array(N * 3);
  const dxm = (y) => dLon * 111320 * Math.cos((latAt(y) * Math.PI) / 180), dym = dLat * 111320;
  const alt = (40 * Math.PI) / 180, az = (315 * Math.PI) / 180;
  const L = [Math.sin(az) * Math.cos(alt), Math.cos(az) * Math.cos(alt), Math.sin(alt)];
  for (let y = 0; y < H; y++) {
    const lat = latAt(y), dx = dxm(y);
    for (let x = 0; x < W; x++) {
      const p = y * W + x, lon = lonAt(x);
      let c;
      if (water[p]) {
        const depth = water[p] === 1 && bW[p] > 0 ? bD[p] / bW[p] : Math.max(0, -dem[p]);
        c = waterColour(depth, water[p] === 2 ? lakes[lakeId[p]].name : null);
      } else {
        const e = dem[p];
        c = landColour(lon, lat, e, vegetation(lon, lat, e, smooth(0.04, 0.5, irr[p])));
        const xl = x > 0 ? p - 1 : p, xr = x < W - 1 ? p + 1 : p, yu = y > 0 ? p - W : p, yd = y < H - 1 ? p + W : p;
        const sd = shadeDem;
        const gx = ((sd[xr] - sd[xl]) / ((xr - xl) * dx)) * t.zf, gy = ((sd[yu] - sd[yd]) / (((yd - yu) / W) * dym)) * t.zf;
        const inv = 1 / Math.hypot(gx, gy, 1);
        const lam = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) * inv);
        const shade = Math.max(0.42, Math.min(1.32, 1 + 1.15 * (lam - L[2])));
        c = [c[0] * shade, c[1] * shade, c[2] * shade];
        if (water[xl] || water[xr] || water[yu] || water[yd]) c = [c[0] * 0.86, c[1] * 0.86, c[2] * 0.86];
      }
      if (river[p] > 0 && !water[p]) c = mix3(c, C.river, river[p] * 0.95);
      if (water[p] === 1) {
        const nb = (x > 0 && !water[p - 1]) || (x < W - 1 && !water[p + 1]) || (y > 0 && !water[p - W]) || (y < H - 1 && !water[p + W]);
        if (nb) c = mix3(c, [1, 1, 1], 0.12);
      }
      rgb[p * 3] = c[0]; rgb[p * 3 + 1] = c[1]; rgb[p * 3 + 2] = c[2];
    }
  }

  // 6. Fade into the parent tier (or into haze at the world's edge).
  const fe = t.fadeExt ?? t; // tiles fade by their tier's edges, not their own
  const edgeDist = (lon, lat) => Math.min(lon - fe.lonMin, fe.lonMax - lon, lat - fe.latMin, fe.latMax - lat);
  const fadeAt = (lon, lat) => (parent ? smooth(0, t.blend, edgeDist(lon, lat)) : smooth(0, t.edgeFade, edgeDist(lon, lat)));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const lon = lonAt(x), lat = latAt(y), f = fadeAt(lon, lat);
      if (f >= 1) continue;
      const p = y * W + x;
      const other = parent ? parent.colourAt(lon, lat) : C.haze;
      for (let k = 0; k < 3; k++) rgb[p * 3 + k] = lerp(other[k], rgb[p * 3 + k], f);
    }

  const rgba = Buffer.alloc(N * 4);
  for (let p = 0; p < N; p++) {
    rgba[p * 4] = Math.max(0, Math.min(255, Math.round(rgb[p * 3] * 255)));
    rgba[p * 4 + 1] = Math.max(0, Math.min(255, Math.round(rgb[p * 3 + 1] * 255)));
    rgba[p * 4 + 2] = Math.max(0, Math.min(255, Math.round(rgb[p * 3 + 2] * 255)));
    rgba[p * 4 + 3] = 255;
  }
  if (t.tile) return writeTile(t, rgba, water, W, H);
  if (!t.tiled) fs.writeFileSync(path.join(OUT, `${t.id}.jpg`), jpeg.encode({ data: rgba, width: W, height: H }, t.quality).data);

  // 7. Vertex heights.
  const cols = Math.round((t.lonMax - t.lonMin) / t.vstep) + 1, rows = Math.round((t.latMax - t.latMin) / t.vstep) + 1;
  const heights = new Float32Array(cols * rows);
  const wflag = new Uint8Array(cols * rows);
  const r = Math.max(1, Math.round(t.vstep / t.cpp / 2));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const lon = t.lonMin + (i * (t.lonMax - t.lonMin)) / (cols - 1), lat = t.latMax - (j * (t.latMax - t.latMin)) / (rows - 1);
      const cx = Math.round((lon - t.lonMin) / dLon - 0.5), cy = Math.round((t.latMax - lat) / dLat - 0.5);
      let land = 0, landSum = 0, sea = 0, lake = 0, lakeH = 0;
      for (let yy = cy - r; yy <= cy + r; yy++)
        for (let xx = cx - r; xx <= cx + r; xx++) {
          const p = Math.min(H - 1, Math.max(0, yy)) * W + Math.min(W - 1, Math.max(0, xx));
          if (water[p] === 0) { land++; landSum += dem[p]; }
          else if (water[p] === 1) sea++;
          else { lake++; lakeH += lakeLevel[lakeId[p]]; }
        }
      let h, f = 0;
      if (land >= sea + lake) h = landSum / land;
      else if (sea >= lake) { h = 0; f = 255; }
      else { h = lakeH / lake; f = 128; }
      const k = j * cols + i;
      const fd = fadeAt(lon, lat);
      if (fd < 1) h = lerp(parent ? parent.heightAt(lon, lat) : 0, h, fd);
      heights[k] = h;
      wflag[k] = f;
    }
  const png = new PNG({ width: cols, height: rows });
  for (let k = 0; k < cols * rows; k++) {
    const v = Math.max(0, Math.min(65535, Math.round(heights[k] + 1000)));
    png.data[k * 4] = v >> 8;
    png.data[k * 4 + 1] = v & 255;
    png.data[k * 4 + 2] = wflag[k];
    png.data[k * 4 + 3] = 255;
  }
  fs.writeFileSync(path.join(OUT, `${t.id}.png`), PNG.sync.write(png));
  console.log(`  heights ${cols}×${rows} · ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  const sampleRgb = (lon, lat) => {
    const fx = Math.min(W - 1.001, Math.max(0, (lon - t.lonMin) / dLon - 0.5)), fy = Math.min(H - 1.001, Math.max(0, (t.latMax - lat) / dLat - 0.5));
    const x = Math.floor(fx), y = Math.floor(fy), ax = fx - x, ay = fy - y;
    const g = (xx, yy, k) => rgb[(yy * W + xx) * 3 + k];
    return [0, 1, 2].map((k) => lerp(lerp(g(x, y, k), g(x + 1, y, k), ax), lerp(g(x, y + 1, k), g(x + 1, y + 1, k), ax), ay));
  };
  const sampleH = (lon, lat) => {
    const fx = Math.min(cols - 1.001, Math.max(0, ((lon - t.lonMin) / (t.lonMax - t.lonMin)) * (cols - 1)));
    const fy = Math.min(rows - 1.001, Math.max(0, ((t.latMax - lat) / (t.latMax - t.latMin)) * (rows - 1)));
    const x = Math.floor(fx), y = Math.floor(fy), ax = fx - x, ay = fy - y;
    const g = (xx, yy) => heights[yy * cols + xx];
    return lerp(lerp(g(x, y), g(x + 1, y), ax), lerp(g(x, y + 1), g(x + 1, y + 1), ax), ay);
  };
  return {
    meta: { id: t.id, lonMin: t.lonMin, lonMax: t.lonMax, latMin: t.latMin, latMax: t.latMax, cols, rows, width: W, height: H },
    colourAt: sampleRgb,
    heightAt: sampleH,
    waterAt: (lon, lat) => {
      const x = Math.min(W - 1, Math.max(0, Math.floor((lon - t.lonMin) / dLon))), y = Math.min(H - 1, Math.max(0, Math.floor((t.latMax - lat) / dLat)));
      return water[y * W + x];
    },
    mask: { water, W, H },
  };
}

/* ------------------------------------------------------------------ main */

const world = TIERS[0];
const inWorld = (pts) => pts.some(([x, y]) => x >= world.lonMin - 2 && x <= world.lonMax + 2 && y >= world.latMin - 2 && y <= world.latMax + 2);

console.log('Loading Natural Earth lakes and rivers…');
const neLakes = await naturalEarth('ne_10m_lakes');
const neRivers = await naturalEarth('ne_10m_rivers_lake_centerlines');

const lakes = [];
for (const f of neLakes.features) {
  const cls = f.properties.featurecla ?? '';
  const name = f.properties.name ?? f.properties.name_en ?? '';
  if (/reservoir/i.test(cls)) continue;
  if (/dead sea|huleh|aral/i.test(name)) continue; // replaced by historic outlines below
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const p of polys) if (inWorld(p[0])) lakes.push({ name, rings: p });
}
for (const m of MANUAL_LAKES) lakes.push({ name: m.name, rings: [m.ring] });
console.log(`  ${lakes.length} lakes (Caspian: ${lakes.some((l) => /caspian/i.test(l.name)) ? 'yes' : 'NO'})`);

const rivers = [];
for (const f of neRivers.features) {
  const pr = f.properties;
  if (/lake centerline/i.test(pr.featurecla ?? '')) continue;
  const name = pr.name ?? pr.name_en ?? '';
  const rank = pr.scalerank ?? 10;
  const named = RIVER_NAMES.test(name);
  if (rank > 6 && !named) continue;
  const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const kept = lines.filter(inWorld);
  if (kept.length) rivers.push({ name, rank: named ? Math.min(rank, 5) : rank, lines: kept, irrigates: named || rank <= 4 });
}
console.log(`  ${rivers.length} rivers`);

const vectors = { lakes, rivers };
const baked = [];
for (const t of TIERS) baked.push(await bakeTier(t, baked[baked.length - 1] ?? null, vectors));

// Detail tiles for the tiled tiers. Each tile fades into the coarser tier at its tier's edge, just
// like the tier itself, and seeds its sea from the tier's own (coarser) water mask.
fs.rmSync(path.join(OUT, 'tiles'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'tiles'), { recursive: true });
fs.mkdirSync(path.join(CACHE, 'masks'), { recursive: true });
const tileIndex = [];
const maskIndex = [];
for (let k = 0; k < TIERS.length; k++) {
  const T = TIERS[k];
  if (!T.tiled) continue;
  const base = baked[k], meta = base.meta, up = baked[k - 1];
  const parent = { waterAt: base.waterAt, colourAt: up.colourAt, heightAt: base.heightAt };
  const sLon = (T.lonMax - T.lonMin) / (meta.cols - 1), sLat = (T.latMax - T.latMin) / (meta.rows - 1);
  const [tx, ty] = T.tileSteps;
  const m = 2 ** (T.levels - 1);
  console.log(`\nTiles for ${T.id} (finest ${T.topCpp}°/px, z${T.tileZ})`);
  for (let j0 = 0; j0 < meta.rows - 1; j0 += ty)
    for (let i0 = 0; i0 < meta.cols - 1; i0 += tx) {
      const t0 = Date.now();
      const i1 = Math.min(meta.cols - 1, i0 + tx), j1 = Math.min(meta.rows - 1, j0 + ty);
      const ext = { lonMin: T.lonMin + i0 * sLon, lonMax: T.lonMin + i1 * sLon, latMax: T.latMax - j0 * sLat, latMin: T.latMax - j1 * sLat };
      const w = m * Math.max(1, Math.round((ext.lonMax - ext.lonMin) / T.topCpp / m));
      const h = m * Math.max(1, Math.round((ext.latMax - ext.latMin) / T.topCpp / m));
      const dx = (ext.lonMax - ext.lonMin) / w, dy = (ext.latMax - ext.latMin) / h;
      const id = `${T.id}${(i0 / tx) | 0}${(j0 / ty) | 0}`;
      if (ONLY && !ONLY.includes(id)) continue;
      tiles.clear(); // elevation tiles for one detail tile at a time keeps memory flat
      const res = await bakeTier(
        {
          id, tile: true, pad: TILE_PAD, levels: T.levels, quality: 80, z: T.tileZ, zf: T.tileZf, blend: T.blend, fadeExt: T,
          cpp: dx, W: w + 2 * TILE_PAD, H: h + 2 * TILE_PAD,
          lonMin: ext.lonMin - TILE_PAD * dx, lonMax: ext.lonMax + TILE_PAD * dx, latMin: ext.latMin - TILE_PAD * dy, latMax: ext.latMax + TILE_PAD * dy,
        },
        parent,
        vectors,
      );
      tileIndex.push({ id, tier: T.id, i0, i1, j0, j1, ...ext, levels: res.levels });
      fs.writeFileSync(path.join(CACHE, 'masks', `${id}.bin`), Buffer.from(res.mask.buffer));
      maskIndex.push({ id, ...ext, W: res.w, H: res.h });
      console.log(`  ${id}: ${res.w}×${res.h}, ${res.levels.length} level(s) · ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    }
}
if (ONLY) {
  console.log('\nONLY set: wrote those tiles, left the indexes alone.');
  process.exit(0);
}
fs.writeFileSync(path.join(CACHE, 'masks', 'index.json'), JSON.stringify(maskIndex));
tiles.clear();

// Land mask of the world tier, for the borders bake.
const m = baked[0].mask;
fs.writeFileSync(path.join(CACHE, 'mask-A.bin'), Buffer.from(m.water.buffer));
fs.writeFileSync(path.join(CACHE, 'mask-A.json'), JSON.stringify({ ...baked[0].meta, W: m.W, H: m.H }));

fs.writeFileSync(
  path.join(OUT, 'tiers.json'),
  JSON.stringify({
    attribution: 'Elevation: Mapzen Terrain Tiles on AWS (SRTM, GMTED2010, ETOPO1 and others). Lakes & rivers: Natural Earth.',
    haze: '#e7e2d4',
    tiers: baked.map((b, k) => ({ ...b.meta, color: TIERS[k].tiled ? null : `${b.meta.id}.jpg`, heights: `${b.meta.id}.png` })),
    tiles: tileIndex,
  }, null, 1),
);
console.log('\nDone →', path.relative(ROOT, OUT));
