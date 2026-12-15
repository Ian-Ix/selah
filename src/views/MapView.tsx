import { useCallback, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { PLACES, PLACE_BY_ID, ROUTES, type Place } from '../data/places';
import { ERAS, type EraId } from '../data/eras';
import { EVENT_BY_ID } from '../data/events';
import { PERSON_BY_ID } from '../data/people';
import { GROUP_BY_ID } from '../data/groups';
import { heightAt, project } from '../lib/terrain';
import { loadBorderIndex } from '../lib/borders';
import { softwareRendering } from '../lib/gpu';
import { Peek } from '../components/Peek';
import { Atmosphere, Terrain } from './map/Terrain';
import { Controls, Director, START_CAMERA, ViewShift } from './map/CameraRig';
import { Routes } from './map/Routes';
import { BorderFill, BorderLines, TribeLayer, useBorderSnapshot } from './map/Borders';
import { newRegistry, OverlayLayer, OverlaySync, type AreaLabel } from './map/Overlay';
import { TRIBES, TRIBES_PERIOD } from '../data/tribes';
import { BorderTimeline } from './map/Timeline';
import { useMap } from './map/state';

// Which era a political map belongs to (for maps between eras, none: show all places).
const SNAPSHOT_ERA: Record<string, EraId | 'all'> = {
  bc2000: 'patriarchs', bc1450: 'exodus', bc1150: 'judges', bc970: 'kingdom', bc850: 'divided', bc700: 'divided',
  bc580: 'exile', bc500: 'return', bc100: 'all', ad30: 'gospels', ad60: 'church',
};

export default function MapView() {
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  useStore((s) => s.theme); // re-render when the theme changes
  const dark = document.documentElement.dataset.theme === 'dark';
  const [era, setEra] = useState<EraId | 'all'>('all');
  const [journeys, setJourneys] = useState(true);
  const [loading, setLoading] = useState(true);
  const [north, setNorth] = useState(0);
  const reg = useMemo(newRegistry, []);
  const slow = useMemo(softwareRendering, []);
  const [hintGone, setHintGone] = useState(() => localStorage.getItem('selah.gpuHint') === 'off');
  const dismissHint = () => {
    localStorage.setItem('selah.gpuHint', 'off');
    setHintGone(true);
  };

  const borders = useMap((s) => s.borders);
  const setBorders = useMap((s) => s.setBorders);
  const glideTo = useMap((s) => s.glideTo);
  const polity = useMap((s) => s.polity);
  const showPolity = useMap((s) => s.showPolity);
  const snap = useBorderSnapshot();

  const focusPlace = useMemo(() => {
    if (!focus) return null;
    if (focus.kind === 'place') return focus.id;
    if (focus.kind === 'event') return EVENT_BY_ID[focus.id]?.place ?? null;
    if (focus.kind === 'person') return PERSON_BY_ID[focus.id]?.place ?? null;
    return null;
  }, [focus]);

  // Choosing a period also moves the border timeline to that period's map.
  const chooseEra = useCallback(
    async (e: EraId | 'all') => {
      setEra(e);
      if (e === 'all') return;
      const ix = await loadBorderIndex();
      const id = ix.eras[e];
      const i = ix.snapshots.findIndex((s: { id: string }) => s.id === id);
      if (i >= 0) glideTo(i);
    },
    [glideTo],
  );

  // A people group tied to a realm: show the borders at that period, or the tribal allotments.
  const groupMap = focus?.kind === 'group' ? GROUP_BY_ID[focus.id]?.map ?? null : null;
  const setTribesOn = useMap((s) => s.setTribes);
  const tribesOn = useMap((s) => s.tribes);
  useEffect(() => {
    if (!groupMap || 'place' in groupMap) return;
    setBorders(true);
    if ('tribe' in groupMap) {
      setTribesOn(true);
      const t = TRIBES.find((x) => x.key === `tribe:${groupMap.tribe}`);
      if (t) showPolity({ ...t, period: TRIBES_PERIOD });
      return;
    }
    loadBorderIndex().then((ix) => {
      const i = ix.snapshots.findIndex((s: { id: string }) => s.id === groupMap.snap);
      if (i >= 0) glideTo(i);
    });
  }, [groupMap, setBorders, setTribesOn, glideTo, showPolity]);
  // Once that period's map has loaded, outline the realm.
  useEffect(() => {
    if (!groupMap || !('snap' in groupMap) || snap?.id !== groupMap.snap) return;
    const p = snap.polities.find((x) => x.key === groupMap.key);
    if (p) showPolity({ ...p, period: `${snap.label} · ${snap.title}` });
  }, [groupMap, snap, showPolity]);

  // If an event or person was focused, adopt its era.
  useEffect(() => {
    if (focus?.kind === 'event') chooseEra(EVENT_BY_ID[focus.id].era);
    if (focus?.kind === 'person') chooseEra(PERSON_BY_ID[focus.id].era);
  }, [focus, chooseEra]);

  const target = useMemo(() => {
    if (polity?.anchor && focus?.kind === 'group') {
      const [x, z] = project(polity.anchor[0], polity.anchor[1]);
      return new THREE.Vector3(x, Math.max(0, heightAt(polity.anchor[0], polity.anchor[1])), z);
    }
    if (!focusPlace) return null;
    const p = PLACE_BY_ID[focusPlace];
    if (!p || p.unlocated) return null;
    const [x, z] = project(p.lon, p.lat);
    return new THREE.Vector3(x, Math.max(0, heightAt(p.lon, p.lat)), z);
  }, [focusPlace, polity, focus]);

  const dimmed = useCallback((p: Place) => era !== 'all' && !p.eras.includes(era), [era]);
  // A chosen period shows only its own places (and whichever one is open).
  // Places from the full gazetteer appear only when opened, so the map is not buried in names.
  const shown = useMemo(
    () => PLACES.filter((p) => !p.unlocated && (p.id === focusPlace || (!p.minor && !dimmed(p)))),
    [dimmed, focusPlace],
  );
  const routeIds = useMemo(() => (journeys ? ROUTES.filter((r) => era === 'all' || r.era === era).map((r) => r.id) : []), [journeys, era]);
  const onLoaded = useCallback(() => setLoading(false), []);
  const snapshots = useMap((s) => s.snapshots);
  const onSettle = useCallback((i: number) => setEra(SNAPSHOT_ERA[snapshots[i]?.id] ?? 'all'), [snapshots]);
  // Named areas: the realms of the political map, and the tribes of Israel when they are on.
  const tribes = useMap((s) => s.borders && s.tribes);
  const areas = useMemo<AreaLabel[]>(() => {
    const out: AreaLabel[] = snap ? snap.polities.map((polity, i) => ({ key: `${snap.id}:${i}`, polity })) : [];
    if (tribes) for (const t of TRIBES) out.push({ key: t.key, polity: t, tribe: true });
    return out;
  }, [snap, tribes]);
  const onArea = useCallback(
    (a: AreaLabel) => showPolity({ ...a.polity, period: a.tribe ? TRIBES_PERIOD : snap ? `${snap.label} · ${snap.title}` : '' }),
    [snap, showPolity],
  );
  const toggleBorders = () => {
    const on = !borders;
    setBorders(on);
    if (on && era !== 'all') chooseEra(era);
  };
  // With a sheet open the compass and bottom controls keep to its left (on a phone on its side the sheet
  // runs down the right; upright it is along the bottom, and they stay where they are).
  const sideways = window.matchMedia('(max-width: 760px) and (orientation: landscape)').matches;
  const upright = window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
  const right = focus && !upright ? (sideways ? 'calc(min(360px, 52%) + 16px)' : 'min(460px, 40%)') : '22px';

  // With a sheet open, the chosen place is shown in the middle of the map the sheet leaves clear (above
  // a sheet along the bottom, left of one down the side), so the pin is never hidden under it.
  const [shift, setShift] = useState({ x: 0, y: 0 });
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      const view = document.querySelector('.map-view')?.getBoundingClientRect();
      const sheet = document.querySelector('.map-view .peek')?.getBoundingClientRect();
      const head = document.querySelector('.map-view .vhead')?.getBoundingClientRect();
      if (!view || !sheet || !focus) return setShift({ x: 0, y: 0 });
      const top = head ? head.bottom - view.top : 0;
      if (sheet.width > view.width * 0.8) {
        // Along the bottom: centre between the header and the sheet's top.
        const clear = (top + sheet.top - view.top) / 2;
        setShift({ x: 0, y: Math.max(0, view.height / 2 - clear) });
      } else {
        const clear = (sheet.left - view.left) / 2;
        setShift({ x: Math.max(0, view.width / 2 - clear), y: 0 });
      }
    };
    // After the sheet has appeared (and again once its entrance has settled).
    raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    const t = setTimeout(measure, 450);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener('resize', measure);
    };
  }, [focus]);

  return (
    <div className="map-view" style={{ position: 'absolute', inset: 0 }}>
      <Canvas
        className="map-canvas"
        camera={{ position: START_CAMERA.toArray(), fov: 40, near: 0.05, far: 400 }}
        // Draw only when something moves; a still map costs nothing.
        frameloop="demand"
        dpr={slow ? 1 : [1, 2]}
        gl={{ antialias: !slow, powerPreference: 'high-performance' }}
        onPointerMissed={() => {
          peek(null);
          showPolity(null);
        }}
      >
        <Atmosphere dark={dark} />
        <Terrain onLoaded={onLoaded} maxDetail={slow ? 0 : 9} />
        <BorderFill scale={slow ? 0.5 : 1} />
        <BorderLines snap={snap} />
        <TribeLayer scale={slow ? 0.5 : 1} />
        <Routes ids={routeIds} animate={!slow} />
        <Controls />
        <Director target={target} northSignal={north} />
        <ViewShift shift={shift} />
        <OverlaySync reg={reg} places={shown} dimmed={dimmed} selected={focusPlace} areas={areas} />
      </Canvas>

      <OverlayLayer
        reg={reg}
        places={shown}
        dimmed={dimmed}
        selected={focusPlace}
        areas={areas}
        onPlace={(id) => {
          showPolity(null);
          peek({ kind: 'place', id });
        }}
        onArea={onArea}
      />

      {loading && <div className="map-loading glass">Loading terrain…</div>}

      {slow && !hintGone && (
        <div className="map-hint glass" role="status">
          <button className="btl-x" onClick={dismissHint} aria-label="Dismiss">×</button>
          <b>The map is running without your graphics card.</b> Your browser has hardware acceleration turned off,
          so the map is drawn in reduced detail. To fix it in Chrome or Edge, open Settings → System, turn on
          <i> Use graphics acceleration when available</i>, and relaunch the browser.
        </div>
      )}

      <div className="vhead">
        <h1>Atlas</h1>
        <span className="sub">Drag to pan · scroll or pinch to zoom · right-drag or two fingers to rotate and tilt · tap a pin or name</span>
      </div>

      <button className="compass glass" style={{ right }} onClick={() => setNorth((n) => n + 1)} title="Turn north up" aria-label="Compass: turn the map north up">
        <div className="compass-rose" ref={(el) => void (reg.compass = el)}>
          <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden>
            <path className="n" d="M20 4 L25 20 L15 20 Z" />
            <path className="s" d="M20 36 L15 20 L25 20 Z" />
            <text x="20" y="3" textAnchor="middle" dominantBaseline="hanging">N</text>
          </svg>
        </div>
      </button>

      {polity && (
        <div className="polity-card glass" style={{ ['--pc' as string]: polity.color }}>
          <button className="btl-x" onClick={() => showPolity(null)} aria-label="Close">×</button>
          <div className="label">{polity.period}</div>
          <h3>{polity.name}</h3>
          {polity.note && <p>{polity.note}</p>}
          <p className="muted small">Borders are approximate; many were fluid or disputed.</p>
        </div>
      )}

      <div className="map-bottom" style={{ right }}>
        {borders && <BorderTimeline onSettle={onSettle} onClose={() => setBorders(false)} />}
        <div className="map-row">
        {/* With the borders timeline open it picks the period, so the period strip steps aside. */}
        {!borders && (
        <div className="era-strip glass">
          <button className="chip" aria-pressed={era === 'all'} onClick={() => chooseEra('all')}>All periods</button>
          {ERAS.map((e) => (
            <button key={e.id} className="chip" aria-pressed={era === e.id} onClick={() => chooseEra(e.id)}>
              <span className="dot" style={{ background: e.color }} />
              {e.name}
            </button>
          ))}
        </div>
        )}
        {/* The layers sit apart from the periods, so they are always in view without scrolling to them. */}
        <div className="map-layers glass" role="group" aria-label="Layers">
          <button className="chip" aria-pressed={journeys} onClick={() => setJourneys(!journeys)}>Journeys</button>
          <button className="chip" aria-pressed={borders} onClick={toggleBorders}>Borders</button>
          <button
            className="chip"
            aria-pressed={borders && tribesOn}
            title="The tribal allotments of Joshua 13–19"
            onClick={() => {
              if (borders && tribesOn) return setTribesOn(false);
              if (!borders) toggleBorders();
              setTribesOn(true);
            }}
          >
            Tribes
          </button>
        </div>
        </div>
      </div>
      <div className="map-attrib">Elevation © Mapzen/AWS terrain tiles · Natural Earth · borders approximate</div>
      <Peek view="map" />
    </div>
  );
}
