import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { assetUrl, buildGeometry, loadIndex, loadTier, project, setWorldExtent, VSCALE, type Tier, type TierMeta, type TileMeta } from '../../lib/terrain';
import { borderUniforms, patchTerrainMaterial } from '../../lib/borders';

// Three nested terrain tiers (world → biblical lands → Israel). The world tier is one mesh with one
// texture; the finer tiers are cut into tiles, each with a few levels of detail, and every tile
// shows the level its size on screen calls for. A coarser tier leaves a hole where the next one
// takes over; finer tiers fade into their parent at the seam, and the world fades into haze.

const HOLE_INSET = 0.3; // degrees of overlap kept under each finer tier's edge
const DARK_DIM = 0.62; // night mode darkens the land and the haze alike, so the seam stays invisible
const KX = Math.cos((34 * Math.PI) / 180);

type Rect = { lonMin: number; lonMax: number; latMin: number; latMax: number };
const inset = (m: Rect): Rect => ({ lonMin: m.lonMin + HOLE_INSET, lonMax: m.lonMax - HOLE_INSET, latMin: m.latMin + HOLE_INSET, latMax: m.latMax - HOLE_INSET });

/* ------------------------------------------------------------------ texture cache */

interface CachedTex {
  tex: THREE.Texture | null;
  p: Promise<THREE.Texture>;
  used: number;
}
const texCache = new Map<string, CachedTex>();
let anisotropy = 4;
function texture(file: string): CachedTex {
  let c = texCache.get(file);
  if (!c) {
    const entry: CachedTex = { tex: null, used: performance.now(), p: null! };
    entry.p = new THREE.TextureLoader().loadAsync(assetUrl(file)).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = anisotropy;
      entry.tex = t;
      return t;
    });
    texCache.set(file, (c = entry));
  }
  c.used = performance.now();
  return c;
}

const geoms = new Map<string, THREE.BufferGeometry>();
function geometryFor(key: string, tier: Tier, hole: Rect | null, block?: TileMeta) {
  let g = geoms.get(key);
  if (!g) geoms.set(key, (g = buildGeometry(tier, hole, block)));
  return g;
}

function makeMaterial(tex: THREE.Texture, level: number) {
  const m = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  if (level > 0) {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -level;
    m.polygonOffsetUnits = -4 * level;
  }
  patchTerrainMaterial(m);
  return m;
}

/* ------------------------------------------------------------------ terrain */

interface Layer {
  key: string;
  level: number;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
}
interface LiveTile {
  meta: TileMeta;
  material: THREE.MeshBasicMaterial;
  box: THREE.Box3;
  /** Level of detail now on screen. */
  shown: number;
}

export function Terrain({ onLoaded, maxDetail = 9 }: { onLoaded?: (level: number) => void; maxDetail?: number }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const [layers, setLayers] = useState<Layer[]>([]);
  const live = useRef<LiveTile[]>([]);

  useEffect(() => {
    let alive = true;
    const materials: THREE.MeshBasicMaterial[] = [];
    anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    (async () => {
      const index = await loadIndex();
      setWorldExtent(index.tiers[0]);
      const tiers: Tier[] = [];
      const parts: { level: number; build: (child: TierMeta | null) => Layer[] }[] = [];
      const publish = () => {
        const out: Layer[] = [];
        parts.forEach((part, k) => out.push(...part.build(index.tiers[k + 1] && tiers[k + 1] ? index.tiers[k + 1] : null)));
        live.current = live.current.filter((t) => out.some((l) => l.material === t.material));
        setLayers(out);
        invalidate();
      };
      for (let k = 0; k < index.tiers.length; k++) {
        const meta = index.tiers[k];
        const tiles = index.tiles.filter((t) => t.tier === meta.id);
        // The tier appears only once its grid and the coarse level of every tile have arrived.
        const [tier] = await Promise.all([loadTier(meta), ...(meta.color ? [texture(meta.color).p] : tiles.map((t) => texture(t.levels[0].file).p))]);
        if (!alive) return;
        tiers[k] = tier;
        if (meta.color) {
          const mat = makeMaterial(texture(meta.color).tex!, k);
          materials.push(mat);
          parts.push({
            level: k,
            build: (child) => [{ key: `${meta.id}:${child ? 'cut' : 'all'}`, level: k, geometry: geometryFor(`${meta.id}:${child?.id}`, tier, child && inset(child)), material: mat }],
          });
        } else {
          const lt: LiveTile[] = tiles.map((t) => {
            const mat = makeMaterial(texture(t.levels[0].file).tex!, k);
            materials.push(mat);
            const [x0, z0] = project(t.lonMin, t.latMax), [x1, z1] = project(t.lonMax, t.latMin);
            return { meta: t, material: mat, box: new THREE.Box3(new THREE.Vector3(x0, -500 * VSCALE, z0), new THREE.Vector3(x1, 4000 * VSCALE, z1)), shown: 0 };
          });
          live.current.push(...lt);
          parts.push({
            level: k,
            build: (child) =>
              lt.map((t) => ({
                key: `${t.meta.id}:${child ? 'cut' : 'all'}`,
                level: k,
                geometry: geometryFor(`${t.meta.id}:${child?.id}`, tier, child && inset(child), t.meta),
                material: t.material,
              })),
          });
        }
        publish();
        onLoaded?.(k);
      }
    })();
    return () => {
      alive = false;
      materials.forEach((m) => m.dispose());
      live.current = [];
    };
  }, [gl, onLoaded, invalidate]);

  // Level of detail: every few frames, give each tile in view the level its on-screen size needs.
  const frustum = useMemo(() => new THREE.Frustum(), []);
  const mat4 = useMemo(() => new THREE.Matrix4(), []);
  const last = useRef(0);
  const recheck = useRef(0);
  useFrame(({ camera, size, viewport }) => {
    const now = performance.now();
    if (!live.current.length) return;
    if (now - last.current < 150) {
      // The view may have just stopped moving: look again once the pause is over.
      clearTimeout(recheck.current);
      recheck.current = window.setTimeout(invalidate, 170);
      return;
    }
    last.current = now;
    const cam = camera as THREE.PerspectiveCamera;
    frustum.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const pxPerUnitAt1 = (size.height * viewport.dpr) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    let pending = 0;
    for (const t of live.current) {
      const lv = t.meta.levels;
      let want = 0;
      if (frustum.intersectsBox(t.box)) {
        const need = pxPerUnitAt1 / Math.max(0.05, t.box.distanceToPoint(cam.position));
        const unitsWide = (t.meta.lonMax - t.meta.lonMin) * KX;
        while (want < lv.length - 1 && want < maxDetail && lv[want].w / unitsWide < need * 0.8) want++;
      }
      // Show the wanted level if it's ready, otherwise the best level below it that is. A level just
      // above the wanted one stays up while it's on screen, so tiles don't flicker at a threshold.
      if (t.shown === want + 1 && texture(lv[t.shown].file).tex) want = t.shown;
      let show = 0;
      for (let L = want; L >= 0; L--) {
        const c = L === 0 || texCache.has(lv[L].file) ? texture(lv[L].file) : null;
        if (c?.tex) {
          show = L;
          break;
        }
      }
      if (want > show && pending < 4) {
        pending++;
        texture(lv[want].file).p.then(() => invalidate());
      }
      if (t.shown !== show || t.material.map !== texture(lv[show].file).tex) {
        t.material.map = texture(lv[show].file).tex;
        t.shown = show;
        invalidate();
      }
    }
    // Forget fine textures nobody has shown for a while.
    for (const [file, c] of texCache)
      if (c.tex && now - c.used > 15000 && !/-0\.jpg$/.test(file) && !live.current.some((t) => t.material.map === c.tex)) {
        c.tex.dispose();
        texCache.delete(file);
      }
  });

  return (
    <>
      {layers.map((l) => (
        <mesh key={l.key} geometry={l.geometry} material={l.material} renderOrder={l.level} frustumCulled={false} dispose={null} />
      ))}
    </>
  );
}

/** Background, haze floor and distance fog, all in the colour the world tier fades into. */
export function Atmosphere({ dark }: { dark: boolean }) {
  const scene = useThree((s) => s.scene);
  const haze = useMemo(() => new THREE.Color('#e7e2d4').multiplyScalar(dark ? DARK_DIM : 1), [dark]);

  useEffect(() => {
    borderUniforms.uDim.value = dark ? DARK_DIM : 1;
    scene.background = haze;
    scene.fog = new THREE.Fog(haze, 30, 90);
    return () => {
      scene.fog = null;
      scene.background = null;
    };
  }, [scene, haze, dark]);

  // Fog follows the zoom: close in, it stays off the land in view; zoomed out, it swallows the horizon.
  useFrame(({ camera, controls }) => {
    const fog = scene.fog as THREE.Fog | null;
    const target = (controls as unknown as { target?: THREE.Vector3 } | null)?.target;
    if (!fog || !target) return;
    const d = camera.position.distanceTo(target);
    fog.near = d * 1.25 + 2;
    fog.far = d * 3.4 + 12;
  });

  return (
    // Below the lowest ground (the Dead Sea, ~430 m under sea level); it only shows past the world's edge.
    <mesh rotation-x={-Math.PI / 2} position-y={-0.15} renderOrder={-1}>
      <planeGeometry args={[800, 800]} />
      <meshBasicMaterial color={haze} toneMapped={false} />
    </mesh>
  );
}
