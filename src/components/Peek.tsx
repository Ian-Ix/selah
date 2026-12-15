import { AnimatePresence, motion } from 'framer-motion';
import { useStore, type Focus } from '../store';
import { PERSON_BY_ID } from '../data/people';
import { PLACE_BY_ID } from '../data/places';
import { EVENT_BY_ID } from '../data/events';
import { GROUP_BY_ID } from '../data/groups';
import { groupOnMap, groupPlace } from '../lib/groupMap';
import { BOOK_BY_ID, GENRE_COLORS, formatRange, formatYear } from '../data/books';
import { ERA_BY_ID } from '../data/eras';
import { LEX_BY_ID } from '../data/lexicon';
import { PROPHECIES, STATUS_COLOR, STATUS_LABEL } from '../data/prophecies';
import { eventsAtPlace, eventsWithPerson, peopleAtPlace, personTime, placeName, relationsOf } from '../lib/entities';
import { Excerpt } from './Excerpt';
import { VerseRef } from './VerseRef';
import { WordStudy } from './WordStudy';
import { IconClose, IconMap, IconPeople, IconRead, IconTimeline } from './Icons';

function Jump({ f, except }: { f: Focus; except?: string }) {
  const showIn = useStore((s) => s.showIn);
  const goChapter = useStore((s) => s.goChapter);
  const setView = useStore((s) => s.setView);
  const hasMap = (f.kind === 'group' && groupOnMap(f.id)) || (f.kind === 'place' && !PLACE_BY_ID[f.id]?.unlocated) || (f.kind === 'event' && EVENT_BY_ID[f.id]?.place) || (f.kind === 'person' && PERSON_BY_ID[f.id]?.place);
  const hasTimeline = f.kind === 'event' || f.kind === 'book' || f.kind === 'person';
  return (
    <div className="tip-actions" style={{ marginTop: 12 }}>
      {hasMap && except !== 'map' && (
        <button className="btn" onClick={() => {
          const g = f.kind === 'group' ? GROUP_BY_ID[f.id] : null;
          const pl = g && groupPlace(g);
          showIn('map', pl ? { kind: 'place', id: pl } : f);
        }}>
          <IconMap /> Map
        </button>
      )}
      {hasTimeline && except !== 'timeline' && (
        <button className="btn" onClick={() => showIn('timeline', f)}>
          <IconTimeline /> Timeline
        </button>
      )}
      {f.kind === 'person' && except !== 'people' && (
        <button className="btn" onClick={() => showIn('people', f)}>
          <IconPeople /> Connections
        </button>
      )}
      {f.kind === 'book' && (
        <button className="btn primary" onClick={() => { goChapter(f.id, 1); setView('read'); }}>
          <IconRead /> Read {BOOK_BY_ID[f.id].name}
        </button>
      )}
    </div>
  );
}

function PersonBody({ id, view }: { id: string; view: string }) {
  const p = PERSON_BY_ID[id];
  const peek = useStore((s) => s.peek);
  const rels = relationsOf(id);
  const evs = eventsWithPerson(id);
  return (
    <>
      <p className="lead">{p.summary}</p>
      <dl className="facts">
        <dt>When</dt><dd>{personTime(id)}</dd>
        {p.place && (<><dt>Associated with</dt><dd>{placeName(p.place)}</dd></>)}
        {p.aliases && (<><dt>Also called</dt><dd>{p.aliases.join(', ')}</dd></>)}
        {((p.names?.length ?? 0) > 1 || p.alt) && (
          <><dt>Spellings</dt><dd className="spellings">
            {p.names && p.names.length > 1 && <span>{p.names.join(', ')} <i>BSB</i></span>}
            {p.alt?.map(([w, trs]) => <span key={w}>{w} <i>{trs.split(' ').join(', ')}</i></span>)}
          </dd></>
        )}
        {p.group && (<><dt>Tribe</dt><dd>{p.group.replace(/^Tribe of /, '')}</dd></>)}
        {p.minor && p.refs.length > 0 && (
          <><dt>Named in</dt><dd className="refs-inline">{p.refs.map((r) => <VerseRef key={r} refStr={r} />)}{(p.n ?? 0) > p.refs.length && <span className="muted"> and {(p.n ?? 0) - p.refs.length} more</span>}</dd></>
        )}
      </dl>
      <Jump f={{ kind: 'person', id }} except={view} />
      {rels.length > 0 && (
        <>
          <div className="sec">Relationships</div>
          <div className="rel-list">
            {rels.map((r, i) => (
              // Only the other person's name opens them; the citation opens the passage.
              <div key={i} className="rel static">
                <span className="dot" style={{ background: r.color }} />
                {(() => {
                  const other = (
                    <button className="rel-name" onClick={() => peek({ kind: 'person', id: r.otherId })}>
                      {PERSON_BY_ID[r.otherId]?.name}
                    </button>
                  );
                  return r.dir === 'out' ? (
                    <span><em>{r.label}</em> {other}</span>
                  ) : (
                    <span>{other} <em>{r.label} {p.name.split(' ')[0]}</em></span>
                  );
                })()}
                {r.ref && <VerseRef refStr={r.ref} />}
              </div>
            ))}
          </div>
        </>
      )}
      {p.minor && <p className="source-note">From Theographic Bible Metadata (CC BY-SA) and Easton’s Bible Dictionary.</p>}
      {evs.length > 0 && (
        <>
          <div className="sec">Events</div>
          <div className="rel-list">
            {evs.map((e) => (
              <button key={e.id} className="rel" onClick={() => peek({ kind: 'event', id: e.id })}>
                <span className="dot" style={{ background: ERA_BY_ID[e.era].color }} />
                <span>{e.title}</span>
                <span className="ref">{e.year === null ? 'undated' : formatYear(e.year)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="sec">In Scripture</div>
      {p.refs.map((r) => (
        <div className="ref-card" key={r}><Excerpt refStr={r} max={3} /></div>
      ))}
    </>
  );
}

function PlaceBody({ id, view }: { id: string; view: string }) {
  const pl = PLACE_BY_ID[id];
  const peek = useStore((s) => s.peek);
  const evs = eventsAtPlace(id);
  const ppl = peopleAtPlace(id);
  return (
    <>
      <p className="lead">{pl.summary}</p>
      <dl className="facts">
        <dt>Today</dt><dd>{pl.modern ?? '—'}</dd>
        <dt>Coordinates</dt><dd>{pl.unlocated ? 'Unknown' : `${pl.lat.toFixed(2)}°N, ${pl.lon.toFixed(2)}°E${pl.uncertain ? ' (location debated)' : ''}`}</dd>
        <dt>Periods</dt><dd>{pl.eras.map((e) => ERA_BY_ID[e].name).join(' · ')}</dd>
      </dl>
      <Jump f={{ kind: 'place', id }} except={view} />
      {evs.length > 0 && (
        <>
          <div className="sec">What happened here</div>
          <div className="rel-list">
            {evs.map((e) => (
              <button key={e.id} className="rel" onClick={() => peek({ kind: 'event', id: e.id })}>
                <span className="dot" style={{ background: ERA_BY_ID[e.era].color }} />
                <span>{e.title}</span>
                <span className="ref">{e.year === null ? 'undated' : formatYear(e.year)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {ppl.length > 0 && (
        <>
          <div className="sec">People associated</div>
          <div className="refchips">
            {ppl.map((p) => (
              <button key={p.id} className="refchip" onClick={() => peek({ kind: 'person', id: p.id })}>{p.name}</button>
            ))}
          </div>
        </>
      )}
      <div className="sec">In Scripture</div>
      {pl.refs.map((r) => (
        <div className="ref-card" key={r}><Excerpt refStr={r} max={3} /></div>
      ))}
    </>
  );
}

function GroupBody({ id, view }: { id: string; view: string }) {
  const g = GROUP_BY_ID[id];
  const m = g.map;
  return (
    <>
      <p className="lead">{g.summary}</p>
      <dl className="facts">
        <dt>Period</dt><dd>{ERA_BY_ID[g.era].name}</dd>
        {g.forms.length > 1 && (<><dt>In the text</dt><dd>{g.forms.join(', ')}</dd></>)}
        {m && !('place' in m) && (<><dt>On the map</dt><dd>{'tribe' in m ? 'Its tribal allotment (Joshua 13–19)' : 'Its realm on the political map'}</dd></>)}
      </dl>
      <Jump f={{ kind: 'group', id }} except={view} />
      <div className="sec">In Scripture</div>
      {g.refs.map((r) => (
        <div className="ref-card" key={r}><Excerpt refStr={r} max={3} /></div>
      ))}
    </>
  );
}

function EventBody({ id, view }: { id: string; view: string }) {
  const e = EVENT_BY_ID[id];
  const peek = useStore((s) => s.peek);
  return (
    <>
      <p className="lead">{e.summary}</p>
      <dl className="facts">
        <dt>When</dt><dd>{e.year === null ? 'Undated (primeval history)' : `c. ${formatYear(e.year)}`}{e.dateNote ? ` — ${e.dateNote}` : ''}</dd>
        <dt>Period</dt><dd>{ERA_BY_ID[e.era].name}{e.extra ? ' · beyond the Bible' : ''}</dd>
        {e.place && (<><dt>Where</dt><dd><button className="link-btn" onClick={() => peek({ kind: 'place', id: e.place! })}>{placeName(e.place)}</button></dd></>)}
      </dl>
      {e.people.length > 0 && (
        <div className="refchips" style={{ marginBottom: 6 }}>
          {e.people.map((p) => (
            <button key={p} className="refchip" onClick={() => peek({ kind: 'person', id: p })}>{PERSON_BY_ID[p]?.name}</button>
          ))}
        </div>
      )}
      <Jump f={{ kind: 'event', id }} except={view} />
      {e.ref && (
        <>
          <div className="sec">The text</div>
          <div className="ref-card"><Excerpt refStr={e.ref} max={8} /></div>
        </>
      )}
      {e.extra && <HistoryLinks id={id} />}
    </>
  );
}

/** For an event from outside the Bible: where it is known from, the prophecies tied to it, and the passages. */
function HistoryLinks({ id }: { id: string }) {
  const e = EVENT_BY_ID[id];
  const proph = PROPHECIES.filter((p) => p.events?.includes(id));
  return (
    <>
      {e.source && <p className="hist-source"><b>Known from</b> {e.source}</p>}
      {proph.length > 0 && (
        <>
          <div className="sec">Prophecy</div>
          {proph.map((p) => (
            <div className="hist-proph" key={p.id} style={{ borderColor: STATUS_COLOR[p.status] }}>
              <div className="hist-proph-head">
                <span className="proph-status" style={{ background: STATUS_COLOR[p.status] }}>{STATUS_LABEL[p.status]}</span>
                <b>{p.title}</b>
              </div>
              <p>{p.statusNote}</p>
              {p.tension && <p className="hist-tension"><b>Where readers differ.</b> {p.tension}</p>}
              <div className="refchips">{p.prophecy.map((r) => <VerseRef key={r} refStr={r} />)}</div>
            </div>
          ))}
        </>
      )}
      {e.scripture && e.scripture.length > 0 && (
        <>
          <div className="sec">In Scripture</div>
          {e.scripture.map((s) => (
            <div className="ref-card" key={s.ref}><Excerpt refStr={s.ref} note={s.note} max={4} /></div>
          ))}
        </>
      )}
    </>
  );
}

function BookBody({ id }: { id: string }) {
  const b = BOOK_BY_ID[id];
  return (
    <>
      <dl className="facts" style={{ marginTop: 4 }}>
        <dt>Author</dt><dd>{b.author}</dd>
        <dt>Written (traditional)</dt><dd>{formatRange(b.trad)}</dd>
        <dt>Written (critical)</dt><dd>{formatRange(b.crit)}</dd>
        {b.span && (<><dt>Describes</dt><dd>{formatRange(b.span)}</dd></>)}
        <dt>Chapters</dt><dd>{b.chapters}</dd>
      </dl>
      {b.note && <p className="lead" style={{ fontSize: 16 }}>{b.note}</p>}
      <Jump f={{ kind: 'book', id }} except="timeline" />
      <div className="sec">Opening</div>
      <div className="ref-card"><Excerpt refStr={`${id} 1:1-3`} /></div>
    </>
  );
}

const KIND_LABEL: Record<Focus['kind'], string> = { person: 'Person', place: 'Place', group: 'People group', event: 'Event', book: 'Book', word: 'Word study' };

export function Peek({ view }: { view: string }) {
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const title = !focus
    ? ''
    : focus.kind === 'person' ? PERSON_BY_ID[focus.id]?.name
    : focus.kind === 'place' ? PLACE_BY_ID[focus.id]?.name
    : focus.kind === 'group' ? GROUP_BY_ID[focus.id]?.name
    : focus.kind === 'event' ? EVENT_BY_ID[focus.id]?.title
    : focus.kind === 'book' ? BOOK_BY_ID[focus.id]?.name
    : LEX_BY_ID[focus.id]?.translit;
  const color =
    focus?.kind === 'book' ? GENRE_COLORS[BOOK_BY_ID[focus.id].genre]
    : focus?.kind === 'event' ? ERA_BY_ID[EVENT_BY_ID[focus.id].era].color
    : focus?.kind === 'place' ? 'var(--place)'
    : focus?.kind === 'group' ? 'var(--group)'
    : focus?.kind === 'word' ? 'var(--word)'
    : 'var(--person)';

  return (
    <AnimatePresence>
      {focus && (
        <motion.aside
          key={`${focus.kind}-${focus.id}`}
          className={`peek glass peek-in-${view}`}
          initial={{ opacity: 0, x: 40, scale: 0.98 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 30, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        >
          <div className="peek-head">
            <div className="tip-kind"><span className="dot" style={{ background: color }} />{KIND_LABEL[focus.kind]}</div>
            {focus.kind !== 'word' && <h2>{title}</h2>}
            <button className="icon-btn peek-close" aria-label="Close" onClick={() => peek(null)}><IconClose /></button>
          </div>
          <div className="peek-body scroll-y">
            {focus.kind === 'person' && <PersonBody id={focus.id} view={view} />}
            {focus.kind === 'place' && <PlaceBody id={focus.id} view={view} />}
            {focus.kind === 'event' && <EventBody id={focus.id} view={view} />}
            {focus.kind === 'group' && <GroupBody id={focus.id} view={view} />}
            {focus.kind === 'book' && <BookBody id={focus.id} />}
            {focus.kind === 'word' && <WordStudy id={focus.id} compact />}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
