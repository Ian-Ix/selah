import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Place } from '../../data/places';
import type { Polity } from '../../lib/borders';
import { heightAt, project, terrainVersion } from '../../lib/terrain';

// Pins, place names and polity names are plain DOM elements over the canvas, positioned every frame
// the camera moves. Names are placed greedily by importance: each tries the right, left, top and
// bottom of its pin and is hidden only when all four would overlap a name already placed.

const MAJOR = new Set(['jerusalem', 'babylon', 'rome', 'egypt', 'nineveh', 'ur', 'athens', 'damascus', 'antioch', 'sinai', 'ephesus', 'susa', 'haran']);
const MID = new Set(['corinth', 'bethlehem', 'nazareth', 'capernaum', 'jericho', 'hebron', 'shechem', 'samaria', 'tyre', 'caesarea', 'tarsus', 'philippi', 'thessalonica', 'malta', 'patmos', 'cyprus', 'ararat', 'kadesh', 'goshen', 'beersheba', 'galilee', 'carmel', 'pisidian-antioch', 'dan']);
export const placeRank = (id: string) => (MAJOR.has(id) ? 0 : MID.has(id) ? 1 : 2);

const KIND_COLOR: Record<Place['kind'], string> = { city: '#d9a42c', mountain: '#b85c3c', region: '#7c62c4', water: '#2f8fc4', site: '#cf5f8c' };

interface PlaceEl {
  wrap: HTMLDivElement;
  lwrap: HTMLDivElement;
  label: HTMLButtonElement;
  w: number;
  h: number;
  last: string;
  /** Which side of the pin the name was last put on. */
  side?: number;
}
interface PolityEl {
  el: HTMLButtonElement;
  w: number;
  h: number;
  last: string;
}
export interface OverlayRegistry {
  places: Map<string, PlaceEl>;
  polities: Map<string, PolityEl>;
  compass: HTMLDivElement | null;
  hover: string | null;
  dirty: boolean;
  /** Asks the canvas for a frame (it only draws on demand). */
  invalidate: () => void;
}
export const newRegistry = (): OverlayRegistry => ({ places: new Map(), polities: new Map(), compass: null, hover: null, dirty: true, invalidate: () => {} });

/** A named area on the map: a realm of the current political map, or a tribe of Israel. */
export interface AreaLabel {
  key: string;
  polity: Polity;
  tribe?: boolean;
}

/* ------------------------------------------------------------------ DOM layer */

export function OverlayLayer({
  reg,
  places,
  dimmed,
  selected,
  areas,
  onPlace,
  onArea,
}: {
  reg: OverlayRegistry;
  places: Place[];
  dimmed: (p: Place) => boolean;
  selected: string | null;
  areas: AreaLabel[];
  onPlace: (id: string) => void;
  onArea: (a: AreaLabel) => void;
}) {
  const hover = (id: string | null) => () => {
    if (reg.hover === id) return;
    const mark = (k: string | null, on: boolean) => {
      const e = k ? reg.places.get(k) : null;
      e?.wrap.classList.toggle('hover', on);
      e?.lwrap.classList.toggle('hover', on);
    };
    mark(reg.hover, false);
    reg.hover = id;
    mark(id, true);
    reg.dirty = true;
    reg.invalidate();
  };
  const entry = (id: string) => {
    let e = reg.places.get(id);
    if (!e) reg.places.set(id, (e = { w: 0, h: 0, last: '' } as PlaceEl));
    return e;
  };
  useEffect(() => {
    reg.dirty = true;
    reg.places.forEach((e) => (e.last = ''));
  });
  useEffect(() => {
    // Names are measured once; fonts arriving late change their size.
    document.fonts?.ready.then(() => {
      reg.places.forEach((p) => (p.w = 0));
      reg.dirty = true;
      reg.invalidate();
    });
  }, [reg]);

  const canvasOf = (e: React.SyntheticEvent) => e.currentTarget.parentElement?.querySelector('.map-canvas canvas');
  // A finger that lands on a pin or a name still pans and pinches the map. (The map follows its
  // moves and its lifting on the document, so only the start and a cancel need passing on.)
  const passTouch = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') canvasOf(e)?.dispatchEvent(new PointerEvent(e.type, e.nativeEvent));
  };

  return (
    <div
      className="map-overlay"
      // Zooming must work with the cursor over a pin or a name too.
      onWheel={(e) => canvasOf(e)?.dispatchEvent(new WheelEvent('wheel', e.nativeEvent))}
      onPointerDown={passTouch}
      onPointerCancel={passTouch}
    >
      {areas.map((a) =>
        a.polity.anchor ? (
          <button
            key={a.key}
            className={`polity-label${a.tribe ? ' tribe' : ''}`}
            style={{ ['--pc' as string]: a.polity.color }}
            ref={(el) => {
              if (el) reg.polities.set(a.key, { el, w: 0, h: 0, last: '' });
              else reg.polities.delete(a.key);
            }}
            onClick={() => onArea(a)}
          >
            {a.polity.name}
          </button>
        ) : null,
      )}
      {places.map((p) => {
        const cls = `pin-wrap k-${p.kind}${dimmed(p) ? ' dim' : ''}${selected === p.id ? ' sel' : ''}${placeRank(p.id) === 0 ? ' major' : ''}`;
        return (
          <div
            key={p.id}
            className={cls}
            style={{ ['--pin' as string]: KIND_COLOR[p.kind] }}
            ref={(el) => void (el ? (entry(p.id).wrap = el) : reg.places.delete(p.id))}
            onPointerEnter={hover(p.id)}
            onPointerLeave={hover(null)}
          >
            <button className="pin" aria-label={p.name} onClick={() => onPlace(p.id)}>
              <svg viewBox="0 0 24 32" width="24" height="32" aria-hidden>
                <path d="M12 31C12 31 2 19.5 2 12a10 10 0 0 1 20 0c0 7.5-10 19-10 19z" />
                <circle cx="12" cy="12" r="3.6" />
              </svg>
            </button>
          </div>
        );
      })}
      {/* Names sit in their own layer so no pin is ever drawn over one. */}
      {places.map((p) => (
        <div
          key={p.id}
          className={`pin-wrap k-${p.kind}${dimmed(p) ? ' dim' : ''}${selected === p.id ? ' sel' : ''}${placeRank(p.id) === 0 ? ' major' : ''}`}
          style={{ ['--pin' as string]: KIND_COLOR[p.kind] }}
          ref={(el) => {
            if (!el) return;
            const e = entry(p.id);
            e.lwrap = el;
            e.label = el.firstElementChild as HTMLButtonElement;
          }}
          onPointerEnter={hover(p.id)}
          onPointerLeave={hover(null)}
        >
          <button className="plabel" tabIndex={-1} onClick={() => onPlace(p.id)}>
            {p.name}
            {p.uncertain ? <span className="q"> ?</span> : null}
          </button>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ per-frame layout */

type Rect = [number, number, number, number]; // x0, y0, x1, y1
const hit = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export function OverlaySync({
  reg,
  places,
  dimmed,
  selected,
  areas,
}: {
  reg: OverlayRegistry;
  places: Place[];
  dimmed: (p: Place) => boolean;
  selected: string | null;
  areas: AreaLabel[];
}) {
  const { camera, size, controls, invalidate } = useThree() as unknown as {
    invalidate: () => void;
    camera: THREE.PerspectiveCamera;
    size: { width: number; height: number };
    controls: { target: THREE.Vector3 } | null;
  };
  const lastCam = useRef(new THREE.Matrix4());
  const lastSize = useRef('');
  const world = useRef<{ v: number; places: Place[] | null; pos: Map<string, THREE.Vector3> }>({ v: -1, places: null, pos: new Map() });
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const tmp2 = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    reg.invalidate = invalidate;
    reg.dirty = true;
    invalidate();
  }, [reg, places, selected, areas, dimmed, invalidate]);

  useFrame(() => {
    // The controls have just moved the camera, but three only recomputes its matrices when it
    // renders, after this. Without this the overlay would use the previous frame's view, and after
    // a turn the pins would be left one frame behind, off their places.
    camera.updateMatrixWorld();
    // Compass: the direction of north on screen at the centre of view.
    if (reg.compass && controls) {
      tmp.copy(controls.target).project(camera);
      tmp2.copy(controls.target).add(new THREE.Vector3(0, 0, -1)).project(camera);
      const ang = Math.atan2((tmp2.x - tmp.x) * size.width, (tmp2.y - tmp.y) * size.height);
      reg.compass.style.transform = `rotate(${ang}rad)`;
    }

    const v = terrainVersion();
    const sizeKey = `${size.width}x${size.height}`;
    if (!reg.dirty && v === world.current.v && places === world.current.places && sizeKey === lastSize.current && lastCam.current.equals(camera.matrixWorld)) return;
    reg.dirty = false;
    lastSize.current = sizeKey;
    lastCam.current.copy(camera.matrixWorld);
    if (v !== world.current.v || places !== world.current.places) {
      world.current = { v, places, pos: new Map() };
      for (const p of places) {
        const [x, z] = project(p.lon, p.lat);
        world.current.pos.set(p.id, new THREE.Vector3(x, Math.max(0, heightAt(p.lon, p.lat)), z));
      }
    }

    const W = size.width, H = size.height;
    const toScreen = (w: THREE.Vector3): [number, number] | null => {
      tmp.copy(w).project(camera);
      if (tmp.z > 1 || tmp.x < -1.3 || tmp.x > 1.3 || tmp.y < -1.3 || tmp.y > 1.3) return null;
      return [((tmp.x + 1) / 2) * W, ((1 - tmp.y) / 2) * H];
    };

    // Order of importance: selected, hovered, major, polities, the rest; out-of-period places last.
    type Item = { kind: 'place'; p: Place; pri: number } | { kind: 'polity'; key: string; pl: Polity; pri: number };
    const items: Item[] = [];
    const RANK_PRI = [0, 15, 25];
    for (const p of places) {
      let pri = RANK_PRI[placeRank(p.id)] + (dimmed(p) ? 100 : 0);
      if (p.id === reg.hover) pri = -5;
      if (p.id === selected) pri = -10;
      items.push({ kind: 'place', p, pri });
    }
    for (const a of areas) {
      const pl = a.polity;
      if (pl.anchor) items.push({ kind: 'polity', key: a.key, pl, pri: (a.tribe ? 5 : 6) + 3 / (1 + pl.area / 5000) });
    }
    items.sort((a, b) => a.pri - b.pri);

    // Pins first: crowded lesser pins shrink to dots.
    const screen = new Map<string, [number, number]>();
    const full = new Set<string>();
    const pinRects: Rect[] = [];
    const pinOwner: string[] = [];
    for (const it of items) {
      if (it.kind !== 'place') continue;
      const s = toScreen(world.current.pos.get(it.p.id)!);
      if (!s) continue;
      screen.set(it.p.id, s);
      // Distance, not a box, so turning the map does not change which pins count as crowded.
      const crowded = it.pri > -5 && pinRects.some((r) => Math.hypot((r[0] + r[2]) / 2 - s[0], r[3] - s[1]) < 15);
      if (!crowded) {
        full.add(it.p.id);
        pinRects.push([s[0] - 10, s[1] - 30, s[0] + 10, s[1]]);
        pinOwner.push(it.p.id);
      }
    }

    const labels: Rect[] = [];
    const M = 4;
    // A name may cover another pin if it has to, but never another name.
    const fits = (r: Rect, own: string | null, avoidPins = false) => {
      if (r[0] < M || r[1] < 58 || r[2] > W - M || r[3] > H - M) return false; // keep clear of the title
      for (const l of labels) if (hit(r, l)) return false;
      if (avoidPins) for (let k = 0; k < pinRects.length; k++) if (pinOwner[k] !== own && hit(r, pinRects[k])) return false;
      return true;
    };

    for (const it of items) {
      if (it.kind === 'place') {
        const el = reg.places.get(it.p.id);
        if (!el?.wrap || !el.lwrap) continue;
        const s = screen.get(it.p.id);
        let state = 'off';
        let dx = 0, dy = 0;
        if (s) {
          if (!el.w) {
            el.w = el.label.offsetWidth;
            el.h = el.label.offsetHeight;
          }
          const { w, h } = el;
          const big = full.has(it.p.id);
          const cy = big ? -20 : -11, gap = big ? 12 : 8, top = big ? 31 : 19;
          const cands: [number, number][] = [
            [gap, cy - h / 2],
            [-gap - w, cy - h / 2],
            [-w / 2, -top - h],
            [-w / 2, 3],
          ];
          // A name keeps the side it had while that side stays free, so turning the map does not
          // make names hop around their pins.
          const first = el.side ?? 0;
          for (let c = 0; c < cands.length * 2; c++) {
            const side = (first + c) % cands.length;
            const [ox, oy] = cands[side];
            const r: Rect = [s[0] + ox, s[1] + oy, s[0] + ox + w, s[1] + oy + h];
            if (fits(r, it.p.id, c < cands.length) || it.pri === -10) {
              labels.push(r);
              state = 'on';
              [dx, dy] = [ox, oy];
              el.side = side;
              break;
            }
          }
          state = `${state}${big ? '' : ' small'}`;
        }
        const key = s ? `${s[0].toFixed(1)},${s[1].toFixed(1)},${state},${dx},${dy}` : 'hidden';
        if (key === el.last) continue;
        el.last = key;
        for (const w of [el.wrap, el.lwrap]) {
          if (!s) {
            w.style.visibility = 'hidden';
            continue;
          }
          w.style.visibility = 'visible';
          w.style.transform = `translate3d(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px, 0)`;
          w.classList.toggle('small', state.includes('small'));
          w.classList.toggle('named', state.startsWith('on'));
        }
        if (!s) continue;
        if (state.startsWith('on')) el.label.style.transform = `translate(${dx}px, ${dy}px)`;
      } else {
        const el = reg.polities.get(it.key);
        const pl = it.pl;
        if (!el || !pl.anchor) continue;
        const [x, z] = project(pl.anchor[0], pl.anchor[1]);
        tmp2.set(x, Math.max(0, heightAt(pl.anchor[0], pl.anchor[1])), z);
        const s = toScreen(tmp2);
        let show = false;
        let r: Rect = [0, 0, 0, 0];
        if (s) {
          if (!el.w) {
            el.w = el.el.offsetWidth;
            el.h = el.el.offsetHeight;
          }
          // Only name a polity once it is big enough on screen to hold its name.
          tmp2.x += pl.radius * Math.cos((34 * Math.PI) / 180);
          const e = toScreen(tmp2);
          const rPx = e ? Math.hypot(e[0] - s[0], e[1] - s[1]) : 0;
          r = [s[0] - el.w / 2, s[1] - el.h / 2, s[0] + el.w / 2, s[1] + el.h / 2];
          show = el.w <= rPx * 2.6 + 24 && fits(r, null, true);
          if (show) labels.push(r);
        }
        const key = show ? `${r[0].toFixed(1)},${r[1].toFixed(1)}` : 'hidden';
        if (key === el.last) continue;
        el.last = key;
        el.el.classList.toggle('on', show);
        if (show) el.el.style.transform = `translate3d(${r[0].toFixed(1)}px, ${r[1].toFixed(1)}px, 0)`;
      }
    }
  });
  return null;
}
