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
  extent: { lonMin: number; lonMax: number; latMin: number; latMax: number };
  width: number;
  height: number;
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
const fills = new Map<string, Promise<THREE.Texture>>();

export const loadBorderIndex = () => (indexP ??= fetch(`${base}index.json`).then((r) => r.json()));

export function loadSnapshot(id: string) {
  let p = snaps.get(id);
  if (!p) snaps.set(id, (p = fetch(`${base}${id}.json`).then((r) => r.json())));
  return p;
}

/** The fill image as a texture, decoded without premultiplying so colours under alpha 0 survive. */
export function loadFill(id: string) {
  let p = fills.get(id);
  if (!p) {
    p = (async () => {
      const blob = await (await fetch(`${base}${id}.png`)).blob();
      const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      const tex = new THREE.Texture(bmp);
      tex.flipY = false; // ImageBitmaps can't be flipped on upload; the shader flips v instead
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    })();
    fills.set(id, p);
  }
  return p;
}

/** Shared uniforms injected into every terrain material. */
export const borderUniforms = {
  uFill0: { value: null as THREE.Texture | null },
  uFill1: { value: null as THREE.Texture | null },
  uFillMix: { value: 0 },
  uFillAmt: { value: 0 },
  uDim: { value: 1 },
};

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
uniform sampler2D uFill0;
uniform sampler2D uFill1;
uniform float uFillMix;
uniform float uFillAmt;
uniform float uDim;
varying vec2 vUvW;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
if (uFillAmt > 0.001) {
  vec2 fuv = vec2(vUvW.x, 1.0 - vUvW.y);
  vec4 f = mix(texture2D(uFill0, fuv), texture2D(uFill1, fuv), uFillMix);
  // Keep water clear: the terrain texture is far sharper at the coast than the fill.
  float wet = smoothstep(0.035, 0.11, diffuseColor.b - diffuseColor.r);
  float a = f.a * (1.0 - wet) * uFillAmt;
  diffuseColor.rgb = mix(diffuseColor.rgb, f.rgb, a * 0.42);
}
diffuseColor.rgb *= uDim;`,
      );
  };
  m.customProgramCacheKey = () => 'terrain-borders';
}
