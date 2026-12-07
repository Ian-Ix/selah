import * as THREE from 'three';
import type { EraId } from '../data/eras';

// Political maps baked by scripts/bake-borders.mjs from scripts/borders-src.mjs.

export interface SnapshotMeta {
  id: string;
  year: number;
  label: string;
  title: string;
}
export interface BorderIndex {
  snapshots: SnapshotMeta[];
  eras: Partial<Record<EraId, string>>;
  note: string;
}
export interface Polity {
  key: string;
  name: string;
  color: string;
  note: string | null;
  vassalOf: string | null;
  group: string | null;
  anchor: [number, number] | null;
  /** Radius of the largest circle inside the polity, in degrees. */
  radius: number;
  area: number;
  /** The outline as drawn (rings of [lon, lat]); later polities paint over earlier ones. */
  polys: [number, number][][];
}
export interface BorderLine {
  a: number;
  b: number;
  kind: 'border' | 'province' | 'vassal';
  /** Flat [lon, lat, lon, lat, …]. */
  pts: number[];
}
export interface Snapshot extends SnapshotMeta {
  note: string | null;
  polities: Polity[];
  lines: BorderLine[];
}

const base = `${import.meta.env.BASE_URL}borders/`;
let indexP: Promise<BorderIndex> | null = null;
const snaps = new Map<string, Promise<Snapshot>>();

export const loadBorderIndex = (): Promise<BorderIndex> => (indexP ??= fetch(`${base}index.json`).then((r) => r.json()));

export function loadSnapshot(id: string): Promise<Snapshot> {
  let p = snaps.get(id);
  if (!p) snaps.set(id, (p = fetch(`${base}${id}.json`).then((r) => r.json())));
  return p;
}

/* ------------------------------------------------------------------ fill */

type Extent = { lonMin: number; lonMax: number; latMin: number; latMax: number };

/**
 * Where the fill is drawn, and how finely (degrees per pixel): the whole world coarsely, the Bible
 * lands and Israel more sharply. The shader uses the finest one that covers each point.
 */
export interface FillLayout {
  world: Extent;
  detail: Extent;
  fine: Extent;
  scale: number; // 1 normally; less on weak devices
}
export interface Fill {
  world: THREE.Texture;
  detail: THREE.Texture;
  fine: THREE.Texture;
}

function paint(snap: { polities: Polity[] }, e: Extent, degPerPx: number) {
  const w = Math.min(4096, Math.round((e.lonMax - e.lonMin) / degPerPx));
  const h = Math.min(4096, Math.round((e.latMax - e.latMin) / degPerPx));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const sx = w / (e.lonMax - e.lonMin), sy = h / (e.latMax - e.latMin);
  // Painter order, as on the hand-drawn map: later polities cover earlier ones.
  for (const p of snap.polities) {
    g.fillStyle = p.color;
    g.beginPath();
    for (const ring of p.polys) {
      ring.forEach(([lon, lat], i) => (i ? g.lineTo : g.moveTo).call(g, (lon - e.lonMin) * sx, (e.latMax - lat) * sy));
      g.closePath();
    }
    g.fill('nonzero');
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = true; // the canvas is premultiplied; keeping it so stops dark fringes at edges
  t.anisotropy = 4;
  return t;
}

export function makeFill(snap: Snapshot, L: FillLayout): Fill {
  return {
    world: paint(snap, L.world, 0.06 / L.scale),
    detail: paint(snap, L.detail, 0.016 / L.scale),
    fine: paint(snap, L.fine, 0.0035 / L.scale),
  };
}
export const disposeFill = (f: Fill) => [f.world, f.detail, f.fine].forEach((t) => t.dispose());

/** The tribal allotments, painted over the Israel extent only (they all lie inside it). */
export const makeTribeFill = (tribes: Polity[], L: FillLayout) => paint({ polities: tribes }, L.fine, 0.0035 / L.scale);

/* ------------------------------------------------------------------ shader */

/** Shared uniforms injected into every terrain material. Extents are in world-tier UV space. */
export const borderUniforms = {
  uW0: { value: null as THREE.Texture | null },
  uW1: { value: null as THREE.Texture | null },
  uD0: { value: null as THREE.Texture | null },
  uD1: { value: null as THREE.Texture | null },
  uF0: { value: null as THREE.Texture | null },
  uF1: { value: null as THREE.Texture | null },
  uExtW: { value: new THREE.Vector4(0, 0, 1, 1) },
  uExtD: { value: new THREE.Vector4(0, 0, 1, 1) },
  uExtF: { value: new THREE.Vector4(0, 0, 1, 1) },
  uFillMix: { value: 0 },
  uFillAmt: { value: 0 },
  /** Tribal allotments over the Israel extent, and how strongly they show. */
  uTr: { value: null as THREE.Texture | null },
  uTrAmt: { value: 0 },
  uDim: { value: 1 },
};

/** Sets the fill extents, given the world tier's extent (which the terrain's uvW attribute spans). */
export function setFillExtents(world: Extent, L: FillLayout) {
  const uv = (e: Extent) =>
    new THREE.Vector4(
      (e.lonMin - world.lonMin) / (world.lonMax - world.lonMin),
      (e.latMin - world.latMin) / (world.latMax - world.latMin),
      (e.lonMax - world.lonMin) / (world.lonMax - world.lonMin),
      (e.latMax - world.latMin) / (world.latMax - world.latMin),
    );
  borderUniforms.uExtW.value = uv(L.world);
  borderUniforms.uExtD.value = uv(L.detail);
  borderUniforms.uExtF.value = uv(L.fine);
}

/** Adds the political-map overlay (and dark-mode dimming) to a terrain material. */
export function patchTerrainMaterial(m: THREE.MeshBasicMaterial) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, borderUniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvW;\nvarying vec2 vUvW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUvW = uvW;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform sampler2D uW0, uW1, uD0, uD1, uF0, uF1, uTr;
uniform vec4 uExtW, uExtD, uExtF;
uniform float uFillMix;
uniform float uFillAmt;
uniform float uTrAmt;
uniform float uDim;
varying vec2 vUvW;
vec2 inExt(vec4 e) { return (vUvW - e.xy) / (e.zw - e.xy); }
bool inside(vec2 p) { return p.x > 0.001 && p.y > 0.001 && p.x < 0.999 && p.y < 0.999; }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
// Keep water clear: the terrain texture knows the coast far better than the outlines do.
float wet = smoothstep(0.035, 0.11, diffuseColor.b - diffuseColor.r);
// Where a tribe is shown, its colour takes the place of the realm's.
vec4 tr = vec4(0.0);
if (uTrAmt > 0.001) {
  vec2 pt = inExt(uExtF);
  if (inside(pt)) tr = texture2D(uTr, pt);
}
if (uFillAmt > 0.001) {
  // The fill is premultiplied; take the finest layer that covers this point.
  vec4 f;
  vec2 pf = inExt(uExtF), pd = inExt(uExtD);
  if (inside(pf)) f = mix(texture2D(uF0, pf), texture2D(uF1, pf), uFillMix);
  else if (inside(pd)) f = mix(texture2D(uD0, pd), texture2D(uD1, pd), uFillMix);
  else { vec2 pw = inExt(uExtW); f = mix(texture2D(uW0, pw), texture2D(uW1, pw), uFillMix); }
  float k = 0.42 * (1.0 - wet) * uFillAmt * (1.0 - tr.a * uTrAmt);
  diffuseColor.rgb = diffuseColor.rgb * (1.0 - f.a * k) + f.rgb * k;
}
if (tr.a > 0.0) {
  float k = 0.46 * (1.0 - wet) * uTrAmt;
  diffuseColor.rgb = diffuseColor.rgb * (1.0 - tr.a * k) + tr.rgb * k;
}
diffuseColor.rgb *= uDim;`,
      );
  };
  m.customProgramCacheKey = () => 'terrain-borders-v3';
}
