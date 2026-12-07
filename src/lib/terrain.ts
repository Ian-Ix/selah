import * as THREE from 'three';

// World units: 1 unit = 1° of latitude; longitude is scaled by cos(34°). Heights are exaggerated.
const KX = Math.cos((34 * Math.PI) / 180);
export const LON_C = 31;
export const LAT_C = 34.25;
/** The region the atlas is about. The camera's focus point is kept inside it. */
export const ROI = { lonMin: 10, lonMax: 52, latMin: 24, latMax: 44.5 };
/** World units per metre of elevation (12× exaggerated). */
export const VSCALE = 12 / 111_320;

export function project(lon: number, lat: number): [number, number] {
  return [(lon - LON_C) * KX, -(lat - LAT_C)];
}
export function unproject(x: number, z: number): [number, number] {
  return [x / KX + LON_C, -z + LAT_C];
}

export interface TierMeta {
  id: string;
  lonMin: number;
  lonMax: number;
  latMin: number;
  latMax: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  /** Colour texture, or null when the tier is drawn as tiles. */
  color: string | null;
  heights: string;
}
export interface TileLevel {
  file: string;
  w: number;
  h: number;
}
/** A detail tile: a block of its tier's vertex grid with its own textures, coarsest first. */
export interface TileMeta {
  id: string;
  tier: string;
  i0: number;
  i1: number;
  j0: number;
  j1: number;
  lonMin: number;
  lonMax: number;
  latMin: number;
  latMax: number;
  levels: TileLevel[];
}
export interface TerrainIndex {
  attribution: string;
  haze: string;
  tiers: TierMeta[];
  tiles: TileMeta[];
}
export interface Tier {
  meta: TierMeta;
  /** Elevation in metres, row-major from the north-west corner. */
  heights: Float32Array;
  /** 0 land, 128 lake, 255 sea. */
  water: Uint8Array;
}

const base = `${import.meta.env.BASE_URL}terrain/`;
const loaded: Tier[] = []; // coarsest first
let version = 0;
const listeners = new Set<() => void>();

/** Bumped whenever a finer tier arrives, so cached heights can be refreshed. */
export const terrainVersion = () => version;
export function onTerrainChange(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

let indexP: Promise<TerrainIndex> | null = null;
export const loadIndex = (): Promise<TerrainIndex> => (indexP ??= fetch(`${base}tiers.json`).then((r) => r.json()));

const tierP = new Map<string, Promise<Tier>>();
/** Loads a tier's height grid once; later calls share the result. */
export function loadTier(meta: TierMeta): Promise<Tier> {
  let p = tierP.get(meta.id);
  if (!p) tierP.set(meta.id, (p = fetchTier(meta)));
  return p;
}

/** Decodes a PNG without colour management or premultiplication, so its bytes arrive intact. */
export async function decodePng(url: string) {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const c = document.createElement('canvas');
  c.width = bmp.width;
  c.height = bmp.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  bmp.close();
  return g.getImageData(0, 0, c.width, c.height);
}

async function fetchTier(meta: TierMeta): Promise<Tier> {
  const img = await decodePng(base + meta.heights);
  const n = meta.cols * meta.rows;
  const heights = new Float32Array(n);
  const water = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    heights[k] = img.data[k * 4] * 256 + img.data[k * 4 + 1] - 1000;
    water[k] = img.data[k * 4 + 2];
  }
  const tier = { meta, heights, water };
  loaded.push(tier);
  loaded.sort((a, b) => (b.meta.lonMax - b.meta.lonMin) - (a.meta.lonMax - a.meta.lonMin));
  version++;
  listeners.forEach((fn) => fn());
  return tier;
}

export const assetUrl = (file: string) => base + file;

function sampleTier(t: Tier, lon: number, lat: number) {
  const m = t.meta;
  const fx = Math.min(m.cols - 1.0001, Math.max(0, ((lon - m.lonMin) / (m.lonMax - m.lonMin)) * (m.cols - 1)));
  const fy = Math.min(m.rows - 1.0001, Math.max(0, ((m.latMax - lat) / (m.latMax - m.latMin)) * (m.rows - 1)));
  const x = Math.floor(fx), y = Math.floor(fy), ax = fx - x, ay = fy - y;
  const h = (i: number, j: number) => vertexY(t, j * m.cols + i);
  const top = h(x, y) + (h(x + 1, y) - h(x, y)) * ax;
  const bot = h(x, y + 1) + (h(x + 1, y + 1) - h(x, y + 1)) * ax;
  return top + (bot - top) * ay;
}

/** Mesh height of a grid vertex: the sea is flat, lakes sit at their surface. */
function vertexY(t: Tier, k: number) {
  return t.water[k] === 255 ? 0 : t.heights[k] * VSCALE;
}

/** Ground height in world units at a point, from the finest tier loaded there. */
export function heightAt(lon: number, lat: number): number {
  for (let i = loaded.length - 1; i >= 0; i--) {
    const m = loaded[i].meta;
    if (lon >= m.lonMin && lon <= m.lonMax && lat >= m.latMin && lat <= m.latMax) return sampleTier(loaded[i], lon, lat);
  }
  return 0;
}

/** Extent of the world tier, used for the border overlay's texture coordinates. */
let worldExtent: { lonMin: number; lonMax: number; latMin: number; latMax: number } | null = null;
export const setWorldExtent = (e: typeof worldExtent) => void (worldExtent = e);

/**
 * Builds a terrain mesh for a tier. Triangles lying wholly inside `hole` (where a finer tier
 * takes over) are left out, so the tiers never fight over the same ground.
 */
export function buildGeometry(
  t: Tier,
  hole: { lonMin: number; lonMax: number; latMin: number; latMax: number } | null,
  block?: { i0: number; i1: number; j0: number; j1: number },
) {
  const { lonMin, lonMax, latMin, latMax } = t.meta;
  const tc = t.meta.cols, tr = t.meta.rows;
  // A block of the grid (a tile) or all of it; texture coordinates span the block.
  const { i0, i1, j0, j1 } = block ?? { i0: 0, i1: tc - 1, j0: 0, j1: tr - 1 };
  const cols = i1 - i0 + 1, rows = j1 - j0 + 1;
  const n = cols * rows;
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const uvW = new Float32Array(n * 2);
  const inHole = new Uint8Array(n);
  const W = worldExtent ?? t.meta;
  for (let j = 0; j < rows; j++) {
    const lat = latMax - ((j + j0) * (latMax - latMin)) / (tr - 1);
    for (let i = 0; i < cols; i++) {
      const lon = lonMin + ((i + i0) * (lonMax - lonMin)) / (tc - 1);
      const k = j * cols + i;
      const [x, z] = project(lon, lat);
      pos[k * 3] = x;
      pos[k * 3 + 1] = vertexY(t, (j + j0) * tc + i + i0);
      pos[k * 3 + 2] = z;
      uv[k * 2] = i / (cols - 1);
      uv[k * 2 + 1] = 1 - j / (rows - 1);
      uvW[k * 2] = (lon - W.lonMin) / (W.lonMax - W.lonMin);
      uvW[k * 2 + 1] = (lat - W.latMin) / (W.latMax - W.latMin);
      if (hole && lon > hole.lonMin && lon < hole.lonMax && lat > hole.latMin && lat < hole.latMax) inHole[k] = 1;
    }
  }
  const idx: number[] = [];
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1;
      if (!(inHole[a] && inHole[b] && inHole[c])) idx.push(a, c, b);
      if (!(inHole[b] && inHole[c] && inHole[d])) idx.push(b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('uvW', new THREE.BufferAttribute(uvW, 2));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  g.computeBoundingSphere();
  return g;
}
