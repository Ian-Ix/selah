import { motion } from 'framer-motion';
import { PERSON_BY_ID } from '../data/people';
import { PLACE_BY_ID } from '../data/places';
import { ERA_BY_ID } from '../data/eras';
import { GROUP_BY_ID } from '../data/groups';
import { groupOnMap, groupPlace } from '../lib/groupMap';
import { eventsAtPlace, personTime, placeName, relationsOf } from '../lib/entities';
import type { Target } from '../lib/annotate';
import { useStore } from '../store';
import { IconMap, IconPeople, IconTimeline } from './Icons';

export interface TipState {
  target: Target;
  rect: DOMRect;
}

export function EntityTip({ tip, onEnter, onLeave }: { tip: TipState; onEnter: () => void; onLeave: () => void }) {
  const showIn = useStore((s) => s.showIn);
  const peek = useStore((s) => s.peek);
  const { target, rect } = tip;

  const W = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left + rect.width / 2 - W / 2, window.innerWidth - W - 12));
  const below = rect.top < 300;
  const style = below ? { left, top: rect.bottom + 10 } : { left, bottom: window.innerHeight - rect.top + 10 };

  let body: JSX.Element | null = null;

  if (target.kind === 'person') {
    const p = PERSON_BY_ID[target.id];
    const rels = relationsOf(p.id);
    body = (
      <>
        <div className="tip-kind"><span className="dot" style={{ background: 'var(--person)' }} />Person · {ERA_BY_ID[p.era].name}</div>
        <h4>{p.name}</h4>
        <dl className="tip-meta">
          <dt>Time</dt><dd>{personTime(p.id)}</dd>
          {p.place && (<><dt>Place</dt><dd>{placeName(p.place)}</dd></>)}
          {rels.length > 0 && (<><dt>Links</dt><dd>{rels.length} recorded relationships</dd></>)}
        </dl>
        <p>{p.summary}</p>
        <div className="tip-actions">
          <button className="btn primary" onClick={() => peek({ kind: 'person', id: p.id })}>Details</button>
          <button className="btn" onClick={() => showIn('people', { kind: 'person', id: p.id })}><IconPeople />Network</button>
          <button className="btn" onClick={() => showIn('timeline', { kind: 'person', id: p.id })}><IconTimeline />Timeline</button>
        </div>
      </>
    );
  } else if (target.kind === 'group') {
    const g = GROUP_BY_ID[target.id];
    const pl = groupPlace(g);
    body = (
      <>
        <div className="tip-kind"><span className="dot" style={{ background: 'var(--group)' }} />People group · {ERA_BY_ID[g.era].name}</div>
        <h4>{g.name}</h4>
        <p>{g.summary}</p>
        <div className="tip-actions">
          {groupOnMap(g.id) && <button className="btn primary" onClick={() => showIn('map', pl ? { kind: 'place', id: pl } : { kind: 'group', id: g.id })}><IconMap />Show on map</button>}
          <button className={groupOnMap(g.id) ? 'btn' : 'btn primary'} onClick={() => peek({ kind: 'group', id: g.id })}>Details</button>
        </div>
      </>
    );
  } else {
    const pl = PLACE_BY_ID[target.id];
    const evs = eventsAtPlace(pl.id);
    body = (
      <>
        <div className="tip-kind"><span className="dot" style={{ background: 'var(--place)' }} />Place{pl.uncertain ? ' · location debated' : ''}</div>
        <h4>{pl.name}</h4>
        <dl className="tip-meta">
          <dt>Today</dt><dd>{pl.modern ?? '—'}</dd>
          <dt>Periods</dt><dd>{pl.eras.map((e) => ERA_BY_ID[e].name).join(', ')}</dd>
          {evs.length > 0 && (<><dt>Events</dt><dd>{evs.slice(0, 3).map((e) => e.title).join(' · ')}</dd></>)}
        </dl>
        <p>{pl.summary}</p>
        <div className="tip-actions">
          {!pl.unlocated && <button className="btn primary" onClick={() => showIn('map', { kind: 'place', id: pl.id })}><IconMap />Show on map</button>}
          <button className={pl.unlocated ? 'btn primary' : 'btn'} onClick={() => peek({ kind: 'place', id: pl.id })}>Details</button>
        </div>
      </>
    );
  }

  return (
    <motion.div
      className="tip"
      style={style}
      initial={{ opacity: 0, y: below ? -6 : 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      {body}
    </motion.div>
  );
}
