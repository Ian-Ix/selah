import { BOUNDS, ISLANDS, RIDGES, RIFT, RIVERS, WATER } from '../data/geo';

// Projection: 1 unit = 1° latitude; longitude scaled by cos(34°).
export const LAT0 = 34;
const KX = Math.cos((LAT0 * Math.PI) / 180);
export const LON_C = (BOUNDS.lonMin + BOUNDS.lonMax) / 2;
export const LAT_C = (BOUNDS.latMin + BOUNDS.latMax) / 2;
export const WORLD_W = (BOUNDS.lonMax - BOUNDS.lonMin) * KX;
export const WORLD_H = BOUNDS.latMax - BOUNDS.latMin;
export const VERT = 0.9; // vertical exaggeration

export function project(lon: number, lat: number): [number, number] {
  return [(lon - LON_C) * KX, -(lat - LAT_C)];
}
export function unproject(x: number, z: number): [number, number] {
  return [x / KX + LON_C, -z + LAT_C];
}

const PX = 40; // mask pixels per degree
const MW = Math.round((BOUNDS.lonMax - BOUNDS.lonMin) * PX);
const MH = Math.round((BOUNDS.latMax - BOUNDS.latMin) * PX);

let mask: Uint8ClampedArray | null = null;
let soft: Uint8ClampedArray | null = null;

function buildMasks() {
  const make = (blur: number) => {
    const c = document.createElement('canvas');
    c.width = MW;
    c.height = MH;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    if (blur) g.filter = `blur(${blur}px)`;
    g.fillStyle = '#fff';
    g.fillRect(-20, -20, MW + 40, MH + 40);
    const path = (poly: [number, number][]) => {
      g.beginPath();
      poly.forEach(([lon, lat], i) => {
        const x = (lon - BOUNDS.lonMin) * PX;
        const y = (BOUNDS.latMax - lat) * PX;
        // push polygons that touch the map edge slightly outward so blur doesn't fade them
        const ex = lon <= BOUNDS.lonMin ? -30 : lon >= BOUNDS.lonMax ? MW + 30 : x;
        const ey = lat >= BOUNDS.latMax ? -30 : lat <= BOUNDS.latMin ? MH + 30 : y;
        if (i === 0) g.moveTo(ex, ey);
        else g.lineTo(ex, ey);
      });
      g.closePath();
      g.fill();
    };
    g.fillStyle = '#000';
    WATER.forEach(path);
    g.fillStyle = '#fff';
    ISLANDS.forEach(path);
    return g.getImageData(0, 0, MW, MH).data;
  };
  mask = make(0);
  soft = make(10);
}

function sample(data: Uint8ClampedArray, lon: number, lat: number): number {
  const x = Math.min(MW - 1, Math.max(0, Math.round((lon - BOUNDS.lonMin) * PX)));
  const y = Math.min(MH - 1, Math.max(0, Math.round((BOUNDS.latMax - lat) * PX)));
  return data[(y * MW + x) * 4] / 255;
}

function distToPolyline(lon: number, lat: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((lon - ax) * dx + (lat - ay) * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + t * dx - lon;
    const py = ay + t * dy - lat;
    best = Math.min(best, px * px + py * py);
  }
  return Math.sqrt(best);
}

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 5; i++) {
    s += amp * vnoise(x * f, y * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export interface TerrainSample {
  h: number;
  land: number;
  green: number;
  river: number;
}

export function terrainAt(lon: number, lat: number): TerrainSample {
  if (!mask) buildMasks();
  const land = sample(mask!, lon, lat);
  const s = sample(soft!, lon, lat);
  let ridge = 0;
  for (const r of RIDGES) {
    const d = distToPolyline(lon, lat, r.pts);
    if (d < r.w * 3) ridge += r.h * Math.exp(-((d / r.w) ** 2));
  }
  const n = fbm(lon * 0.9, lat * 0.9);
  const detail = fbm(lon * 4.1 + 13, lat * 4.1 - 7);
  let h: number;
  if (land > 0.5) {
    const coast = smooth(0.45, 0.98, s);
    h = (0.05 + ridge * (0.55 + 0.6 * n) + n * 0.12 + detail * 0.05 * (0.4 + ridge)) * coast;
    const rd = distToPolyline(lon, lat, RIFT);
    h -= 0.22 * Math.exp(-((rd / 0.13) ** 2)) * coast;
    h = Math.max(h, 0.01);
  } else {
    h = -0.012 - 0.3 * smooth(0.5, 0.02, s) - n * 0.03 * (1 - s);
  }
  let river = 0;
  for (const rv of RIVERS) river = Math.max(river, Math.exp(-((distToPolyline(lon, lat, rv.pts) / 0.35) ** 2)));
  // Aridity: deserts south of ~31.5°N and across the Syrian–Arabian steppe.
  const desertSouth = smooth(32.5, 30.5, lat);
  const syrian = smooth(37, 39, lon) * smooth(36, 34.5, lat) * smooth(30, 31.5, lat);
  const persia = smooth(48, 51, lon) * smooth(36, 33, lat);
  const arid = Math.min(1, desertSouth + syrian * 0.85 + persia * 0.6);
  const green = Math.max(0, Math.min(1, 1 - arid + river * 0.9 + (n - 0.5) * 0.3));
  return { h: h * VERT, land, green, river };
}

export function heightAt(lon: number, lat: number) {
  const t = terrainAt(lon, lat);
  return Math.max(t.h, 0);
}
