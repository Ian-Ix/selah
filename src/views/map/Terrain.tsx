import { useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildGeometry, loadIndex, loadTier, setWorldExtent, textureUrl, type Tier, type TierMeta } from '../../lib/terrain';
import { borderUniforms, patchTerrainMaterial } from '../../lib/borders';

// Three nested terrain tiers (world → biblical lands → Israel), each with its own elevation grid
// and baked colour texture. A coarser tier leaves a hole where the next one takes over; the finer
// tier fades into its parent at the seam, and the world tier fades into a haze that runs on forever.

const HOLE_INSET = 0.3; // degrees of overlap kept under each finer tier's edge
const DARK_DIM = 0.62; // night mode darkens the land and the haze alike, so the seam stays invisible

const textures = new Map<string, Promise<THREE.Texture>>();
function loadTexture(meta: TierMeta, anisotropy: number) {
  let p = textures.get(meta.id);
  if (!p) {
    p = new THREE.TextureLoader().loadAsync(textureUrl(meta)).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = anisotropy;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      return t;
    });
    textures.set(meta.id, p);
  }
  return p;
}

const geoms = new Map<string, THREE.BufferGeometry>();
function geometryFor(tier: Tier, child: TierMeta | null) {
  const key = `${tier.meta.id}:${child?.id ?? '-'}`;
  let g = geoms.get(key);
  if (!g) {
    const hole = child && {
      lonMin: child.lonMin + HOLE_INSET,
      lonMax: child.lonMax - HOLE_INSET,
      latMin: child.latMin + HOLE_INSET,
      latMax: child.latMax - HOLE_INSET,
    };
    g = buildGeometry(tier, hole);
    geoms.set(key, g);
  }
  return g;
}

interface Layer {
  id: string;
  level: number;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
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

export function Terrain({ onLoaded }: { onLoaded?: (level: number) => void }) {
  const gl = useThree((s) => s.gl);
  const [layers, setLayers] = useState<Layer[]>([]);

  useEffect(() => {
    let alive = true;
    const materials: THREE.MeshBasicMaterial[] = [];
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    (async () => {
      const index = await loadIndex();
      setWorldExtent(index.tiers[0]);
      const ready: { tier: Tier; tex: THREE.Texture }[] = [];
      for (let i = 0; i < index.tiers.length; i++) {
        const meta = index.tiers[i];
        const [tier, tex] = await Promise.all([loadTier(meta), loadTexture(meta, aniso)]);
        if (!alive) return;
        ready.push({ tier, tex });
        materials.push(makeMaterial(tex, i));
        // Each loaded tier is cut away only under the next tier that has also arrived.
        setLayers(
          ready.map((r, k) => ({
            id: r.tier.meta.id,
            level: k,
            geometry: geometryFor(r.tier, ready[k + 1]?.tier.meta ?? null),
            material: materials[k],
          })),
        );
        onLoaded?.(i);
      }
    })();
    return () => {
      alive = false;
      materials.forEach((m) => m.dispose());
    };
  }, [gl, onLoaded]);

  return (
    <>
      {layers.map((l) => (
        <mesh key={l.id} geometry={l.geometry} material={l.material} renderOrder={l.level} frustumCulled={false} dispose={null} />
      ))}
    </>
  );
}

/** Background, haze floor and distance fog, all in the colour the world tier fades into. */
export function Atmosphere({ dark }: { dark: boolean }) {
  const scene = useThree((s) => s.scene);
  const haze = useMemo(() => {
    const c = new THREE.Color('#e7e2d4');
    return c.multiplyScalar(dark ? DARK_DIM : 1);
  }, [dark]);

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
