import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, MapControls } from '@react-three/drei';
import * as THREE from 'three';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import { useStore } from '../store';
import { PLACES, PLACE_BY_ID, ROUTES, type Place } from '../data/places';
import { ERAS, type EraId } from '../data/eras';
import { EVENT_BY_ID } from '../data/events';
import { PERSON_BY_ID } from '../data/people';
import { RIVERS } from '../data/geo';
import { heightAt, project, terrainAt, unproject, WORLD_H, WORLD_W } from '../lib/terrain';
import { Peek } from '../components/Peek';

const MAJOR = new Set(['jerusalem', 'babylon', 'rome', 'egypt', 'nineveh', 'ur', 'athens', 'damascus', 'antioch', 'sinai', 'ephesus', 'susa', 'haran']);
const MID = new Set(['corinth', 'bethlehem', 'nazareth', 'capernaum', 'jericho', 'hebron', 'shechem', 'samaria', 'tyre', 'caesarea', 'tarsus', 'philippi', 'thessalonica', 'malta', 'patmos', 'cyprus', 'ararat', 'kadesh', 'goshen', 'beersheba', 'galilee', 'carmel', 'pisidian-antioch', 'dan']);

/* ---------------- Terrain ---------------- */

function Terrain({ dark }: { dark: boolean }) {
  const geom = useMemo(() => {
    const SX = 420;
    const SZ = Math.round((SX * WORLD_H) / WORLD_W);
    const g = new THREE.PlaneGeometry(WORLD_W, WORLD_H, SX, SZ);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    const sand = new THREE.Color('#dcc596');
    const dry = new THREE.Color('#c4a36f');
    const green = new THREE.Color('#87a564');
    const deep = new THREE.Color('#5e7f45');
    const rock = new THREE.Color('#8c7a63');
    const snow = new THREE.Color('#f3f1ea');
    const seaShallow = new THREE.Color('#7fb6c9');
    const seaDeep = new THREE.Color('#2a5f86');
    for (let i = 0; i < pos.count; i++) {
      const [lon, lat] = unproject(pos.getX(i), pos.getZ(i));
      const t = terrainAt(lon, lat);
      pos.setY(i, t.h);
      if (t.h < 0) {
        c.copy(seaShallow).lerp(seaDeep, Math.min(1, -t.h / 0.3));
      } else {
        c.copy(sand).lerp(dry, Math.min(1, t.h * 1.4));
        c.lerp(green, t.green * 0.85);
        if (t.river > 0.5) c.lerp(deep, (t.river - 0.5) * 1.2);
        if (t.h > 0.55) c.lerp(rock, Math.min(1, (t.h - 0.55) * 2.2));
        if (t.h > 1.05) c.lerp(snow, Math.min(1, (t.h - 1.05) * 3));
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh geometry={geom} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.005}>
        <planeGeometry args={[WORLD_W, WORLD_H]} />
        <meshStandardMaterial color={dark ? '#1b4a6e' : '#3d84ad'} transparent opacity={0.72} roughness={0.25} metalness={0.15} />
      </mesh>
    </>
  );
}

function Rivers() {
  return (
    <>
      {RIVERS.map((r) => (
        <Line key={r.name} points={r.pts.map(([lon, lat]) => { const [x, z] = project(lon, lat); return [x, heightAt(lon, lat) + 0.02, z] as [number, number, number]; })} color="#3a86bd" lineWidth={1.6} transparent opacity={0.9} />
      ))}
    </>
  );
}

/* ---------------- Routes ---------------- */

function RouteLine({ id, active }: { id: string; active: boolean }) {
  const route = ROUTES.find((r) => r.id === id)!;
  const ref = useRef<any>(null);
  const points = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < route.stops.length - 1; i++) {
      const a = PLACE_BY_ID[route.stops[i]];
      const b = PLACE_BY_ID[route.stops[i + 1]];
      const [ax, az] = project(a.lon, a.lat);
      const [bx, bz] = project(b.lon, b.lat);
      const dist = Math.hypot(bx - ax, bz - az);
      const lift = 0.25 + dist * 0.12;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ax, heightAt(a.lon, a.lat) + 0.05, az),
        new THREE.Vector3((ax + bx) / 2, Math.max(heightAt(a.lon, a.lat), heightAt(b.lon, b.lat)) + lift, (az + bz) / 2),
        new THREE.Vector3(bx, heightAt(b.lon, b.lat) + 0.05, bz),
      );
      out.push(...curve.getPoints(32));
    }
    return out;
  }, [route]);
  useFrame((_, dt) => {
    if (ref.current?.material) ref.current.material.dashOffset -= dt * 0.6;
  });
  if (!active) return null;
  return <Line ref={ref} points={points} color={route.color} lineWidth={3} dashed dashSize={0.35} gapSize={0.18} transparent opacity={0.95} />;
}

/* ---------------- Markers ---------------- */

const KIND_COLOR: Record<Place['kind'], string> = { city: '#e4b343', mountain: '#c56a4a', region: '#9b7fd1', water: '#3fa7d6', site: '#e07a9e' };

function Marker({ place, dim, selected, onSelect }: { place: Place; dim: boolean; selected: boolean; onSelect: (p: Place) => void }) {
  const [x, z] = project(place.lon, place.lat);
  const y = heightAt(place.lon, place.lat);
  const head = useRef<THREE.Mesh>(null);
  const label = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);
  const rank = MAJOR.has(place.id) ? 0 : MID.has(place.id) ? 1 : 2;
  const v = useMemo(() => new THREE.Vector3(x, y, z), [x, y, z]);
  useFrame(({ camera, clock }) => {
    const d = camera.position.distanceTo(v);
    const show = selected || hover || rank === 0 || (rank === 1 && d < 9) || d < 4;
    if (label.current) label.current.style.opacity = show ? (dim ? '0.35' : '1') : '0';
    if (head.current) {
      const pulse = selected ? 1 + Math.sin(clock.elapsedTime * 4) * 0.15 : 1;
      const s = (hover ? 1.5 : 1) * pulse * Math.min(1.6, Math.max(0.45, d / 14));
      head.current.scale.setScalar(s);
    }
  });
  const color = KIND_COLOR[place.kind];
  return (
    <group position={[x, y, z]}>
      <mesh position-y={0.11}>
        <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
        <meshBasicMaterial color={color} transparent opacity={dim ? 0.25 : 0.8} />
      </mesh>
      <mesh
        ref={head}
        position-y={0.24}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
        onClick={(e) => { e.stopPropagation(); onSelect(place); }}
      >
        <sphereGeometry args={[0.055, 18, 18]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={selected ? 1.2 : 0.55} transparent opacity={dim ? 0.3 : 1} />
      </mesh>
      <Html position={[0, 0.3, 0]} center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={label} className={`map-label ${rank === 0 ? 'big' : ''}`} style={{ opacity: 0 }}>{place.name}{place.uncertain ? ' ?' : ''}</div>
      </Html>
    </group>
  );
}

/* ---------------- Camera rig ---------------- */

function Rig({ target, controls }: { target: THREE.Vector3 | null; controls: React.MutableRefObject<MapControlsImpl | null> }) {
  const { camera } = useThree();
  const goal = useRef<{ t: THREE.Vector3; p: THREE.Vector3 } | null>(null);
  useEffect(() => {
    if (!target) return;
    const offset = new THREE.Vector3(0, 4.2, 4.2);
    goal.current = { t: target.clone(), p: target.clone().add(offset) };
  }, [target]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!goal.current || !c) return;
    const k = 1 - Math.pow(0.002, dt);
    c.target.lerp(goal.current.t, k);
    camera.position.lerp(goal.current.p, k);
    c.update();
    if (camera.position.distanceTo(goal.current.p) < 0.02) goal.current = null;
  });
  return null;
}

/* ---------------- View ---------------- */

export default function MapView() {
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const [era, setEra] = useState<EraId | 'all'>('all');
  const [routes, setRoutes] = useState(true);
  const controls = useRef<MapControlsImpl | null>(null);
  const dark = document.documentElement.dataset.theme === 'dark';

  const focusPlace = useMemo(() => {
    if (!focus) return null;
    if (focus.kind === 'place') return focus.id;
    if (focus.kind === 'event') return EVENT_BY_ID[focus.id]?.place ?? null;
    if (focus.kind === 'person') return PERSON_BY_ID[focus.id]?.place ?? null;
    return null;
  }, [focus]);

  // If an event or person was focused, adopt its era.
  useEffect(() => {
    if (focus?.kind === 'event') setEra(EVENT_BY_ID[focus.id].era);
    if (focus?.kind === 'person') setEra(PERSON_BY_ID[focus.id].era);
  }, [focus]);

  const target = useMemo(() => {
    if (!focusPlace) return null;
    const p = PLACE_BY_ID[focusPlace];
    const [x, z] = project(p.lon, p.lat);
    return new THREE.Vector3(x, heightAt(p.lon, p.lat), z);
  }, [focusPlace]);

  const [jx, jz] = project(35.2, 31.8);
  const startTarget = new THREE.Vector3(jx - 2.5, 0, jz - 1.5);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        className="map-canvas"
        camera={{ position: [startTarget.x + 2, 11, startTarget.z + 10], fov: 42, near: 0.05, far: 200 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        onPointerMissed={() => peek(null)}
      >
        <fog attach="fog" args={[dark ? '#0f1115' : '#f7f5ef', 22, 60]} />
        <hemisphereLight args={[dark ? '#8fa3c7' : '#fff8e8', dark ? '#1a1712' : '#8a7a5c', dark ? 0.5 : 0.85]} />
        <directionalLight position={[-12, 14, -6]} intensity={dark ? 1.0 : 1.6} color={dark ? '#c9d4ff' : '#fff1d6'} />
        <Terrain dark={dark} />
        <Rivers />
        {ROUTES.map((r) => (
          <RouteLine key={r.id} id={r.id} active={routes && (era === 'all' || r.era === era)} />
        ))}
        {PLACES.map((p) => (
          <Marker key={p.id} place={p} dim={era !== 'all' && !p.eras.includes(era)} selected={focusPlace === p.id} onSelect={(pl) => peek({ kind: 'place', id: pl.id })} />
        ))}
        <MapControls
          ref={controls as any}
          target={startTarget}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.2}
          maxDistance={38}
          maxPolarAngle={1.25}
          screenSpacePanning={false}
        />
        <Rig target={target} controls={controls} />
      </Canvas>

      <div className="vhead">
        <h1>Atlas</h1>
        <span className="sub">Drag to pan · scroll or pinch to zoom · right-drag to tilt · tap a marker</span>
      </div>

      <div className="era-strip glass" style={{ right: focus ? 'min(460px, 40%)' : 22 }}>
        <button className="chip" aria-pressed={era === 'all'} onClick={() => setEra('all')}>All periods</button>
        {ERAS.map((e) => (
          <button key={e.id} className="chip" aria-pressed={era === e.id} onClick={() => setEra(e.id)}>
            <span className="dot" style={{ background: e.color }} />
            {e.name}
          </button>
        ))}
        <span style={{ width: 1, background: 'var(--line-2)', margin: '0 4px', flex: 'none' }} />
        <button className="chip" aria-pressed={routes} onClick={() => setRoutes(!routes)}>Journeys</button>
      </div>
      <Peek view="map" />
    </div>
  );
}
