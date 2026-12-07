import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import type { Line2 } from 'three-stdlib';
import { PLACE_BY_ID, ROUTES } from '../../data/places';
import { heightAt, project, unproject } from '../../lib/terrain';
import { useTerrainVersion } from './state';

// Journeys as low arcs that hug the ground: a faint solid trail with dashes flowing along it.
// Dash motion is driven by the clock rather than frame deltas, so it stays smooth.

function routePoints(stops: string[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = PLACE_BY_ID[stops[i]], b = PLACE_BY_ID[stops[i + 1]];
    const [ax, az] = project(a.lon, a.lat), [bx, bz] = project(b.lon, b.lat);
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(12, Math.ceil(len / 0.04));
    const lift = Math.min(0.3, 0.03 + len * 0.045);
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      const [lon, lat] = unproject(x, z);
      const ground = Math.max(0, heightAt(lon, lat));
      const ends = Math.max(0, heightAt(a.lon, a.lat)) * (1 - t) + Math.max(0, heightAt(b.lon, b.lat)) * t;
      out.push([x, Math.max(ground + 0.015, ends + 0.015 + lift * 4 * t * (1 - t)), z]);
    }
  }
  return out;
}

function Route({ id, animate }: { id: string; animate: boolean }) {
  const route = ROUTES.find((r) => r.id === id)!;
  const version = useTerrainVersion();
  const points = useMemo(() => routePoints(route.stops), [route, version]);
  const dash = useRef<Line2>(null);
  const invalidate = useThree((s) => s.invalidate);
  useFrame(({ clock }) => {
    if (!animate) return;
    const m = dash.current?.material;
    if (m) m.dashOffset = -clock.elapsedTime * 0.35;
    invalidate(); // the map only redraws on demand; flowing dashes keep asking
  });
  return (
    <group>
      <Line points={points} color={route.color} lineWidth={2.2} transparent opacity={0.38} depthWrite={false} />
      <Line ref={dash} points={points} color={route.color} lineWidth={3} dashed dashSize={0.16} gapSize={0.11} transparent opacity={0.95} depthWrite={false} />
    </group>
  );
}

export function Routes({ ids, animate = true }: { ids: string[]; animate?: boolean }) {
  return (
    <>
      {ids.map((id) => (
        <Route key={id} id={id} animate={animate} />
      ))}
    </>
  );
}
