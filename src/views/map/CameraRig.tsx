import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MapControls } from '@react-three/drei';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import { project, ROI } from '../../lib/terrain';

// Camera controls for the atlas: pan on the ground, scroll zooms toward the cursor, right-drag (or
// two fingers) rotates and tilts. The focus point is kept inside the region of interest, so the
// wider world shows at the edges but the map can't be dragged away.

const [X0, Z1] = project(ROI.lonMin, ROI.latMin);
const [X1, Z0] = project(ROI.lonMax, ROI.latMax);
export const START_TARGET = new THREE.Vector3(...((): [number, number, number] => { const [x, z] = project(35.6, 32.6); return [x, 0, z]; })());
export const START_CAMERA = START_TARGET.clone().add(new THREE.Vector3(0, 10.5, 8.2));

export function Controls() {
  const ref = useRef<MapControlsImpl>(null);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const clamp = () => {
      const t = c.target;
      const x = Math.min(X1, Math.max(X0, t.x)), z = Math.min(Z1, Math.max(Z0, t.z));
      if (x === t.x && z === t.z && t.y === 0) return;
      const d = new THREE.Vector3(x - t.x, -t.y, z - t.z);
      t.add(d);
      camera.position.add(d);
    };
    c.addEventListener('change', clamp);
    return () => c.removeEventListener('change', clamp);
  }, [camera]);
  return (
    <MapControls
      ref={ref}
      makeDefault
      target={START_TARGET}
      enableDamping
      dampingFactor={0.14}
      zoomSpeed={2.4}
      rotateSpeed={0.6}
      panSpeed={1}
      zoomToCursor
      minDistance={0.9}
      maxDistance={26}
      maxPolarAngle={1.18}
      screenSpacePanning={false}
    />
  );
}

/**
 * Flies to a point when `target` changes, and swings the view back to north-up whenever
 * `northSignal` changes. Any drag by the user cancels a flight in progress.
 */
export function Director({ target, northSignal }: { target: THREE.Vector3 | null; northSignal: number }) {
  const { camera, controls, invalidate } = useThree() as unknown as { camera: THREE.PerspectiveCamera; controls: MapControlsImpl | null; invalidate: () => void };
  const fly = useRef<{ t: THREE.Vector3; p: THREE.Vector3 } | null>(null);
  const turn = useRef<{ from: number; to: number; start: number } | null>(null);

  useEffect(() => {
    if (!controls) return;
    const cancel = () => {
      fly.current = null;
      turn.current = null;
    };
    controls.addEventListener('start', cancel);
    return () => controls.removeEventListener('start', cancel);
  }, [controls]);

  useEffect(() => {
    if (!target || !controls) return;
    // Keep the current heading and tilt; come in closer if we're far out.
    const off = camera.position.clone().sub(controls.target);
    const dist = Math.min(off.length(), 5.5);
    fly.current = { t: target.clone(), p: target.clone().add(off.setLength(dist)) };
    invalidate();
  }, [target, controls, camera, invalidate]);

  useEffect(() => {
    if (!northSignal || !controls) return;
    const off = camera.position.clone().sub(controls.target);
    const az = Math.atan2(off.x, off.z);
    if (Math.abs(az) < 1e-3) return;
    fly.current = null;
    turn.current = { from: az, to: 0, start: performance.now() };
    invalidate();
  }, [northSignal, controls, camera, invalidate]);

  useFrame((_, dt) => {
    if (!controls) return;
    if (fly.current || turn.current) invalidate();
    if (fly.current) {
      const k = 1 - Math.pow(0.0025, dt);
      controls.target.lerp(fly.current.t, k);
      camera.position.lerp(fly.current.p, k);
      controls.update();
      if (camera.position.distanceTo(fly.current.p) < 0.01) fly.current = null;
    }
    if (turn.current) {
      const { from, to, start } = turn.current;
      const u = Math.min(1, (performance.now() - start) / 650);
      const e = 1 - Math.pow(1 - u, 3);
      const off = camera.position.clone().sub(controls.target);
      const s = new THREE.Spherical().setFromVector3(off);
      s.theta = from + (to - from) * e;
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(s));
      camera.lookAt(controls.target);
      controls.update();
      if (u >= 1) turn.current = null;
    }
  });
  return null;
}
