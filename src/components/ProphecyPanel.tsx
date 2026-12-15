import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store';
import { formatRef, parseRef } from '../lib/refs';
import { PROPHECIES, PROPHECY_BY_ID, PROPHECY_VERSES, STATUS_COLOR, STATUS_LABEL, type Prophecy, type ProphecyStatus } from '../data/prophecies';
import { Excerpt } from './Excerpt';
import { EVENT_BY_ID } from '../data/events';
import { ERA_BY_ID } from '../data/eras';
import { formatYear } from '../data/books';
import { VerseRef } from './VerseRef';

/**
 * The reader's Prophecy tab. While it is open, verses that make a prophecy or record its fulfillment
 * are underlined in the text; tapping one shows the prophecies it belongs to here, with the linked
 * passages, whether each is fulfilled, and where readers differ.
 */
export function ProphecyPanel() {
  const { book, chapter } = useStore();
  const selected = useStore((s) => s.selectedVerse);
  const selectVerse = useStore((s) => s.selectVerse);
  const marks = PROPHECY_VERSES[`${book} ${chapter}`] ?? {};
  // The prophecies this chapter takes part in, in the order their verses come.
  const here = useMemo(() => {
    const ids: string[] = [];
    Object.keys(marks).map(Number).sort((a, b) => a - b).forEach((v) => marks[v].forEach((m) => !ids.includes(m.id) && ids.push(m.id)));
    return ids.map((id) => PROPHECY_BY_ID[id]);
  }, [marks]);
  const atVerse = selected ? [...new Set((marks[selected] ?? []).map((m) => m.id))].map((id) => PROPHECY_BY_ID[id]) : [];
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setOpen(null), [book, chapter]);

  if (atVerse.length) {
    return (
      <div className="proph">
        <button className="proph-back" onClick={() => selectVerse(null)}>
          ← All in {formatRef({ book, chapter })}
        </button>
        <div className="proph-where">Verse {selected}</div>
        {atVerse.map((p) => <ProphecyCard key={p.id} p={p} expanded />)}
      </div>
    );
  }

  if (!here.length) return <Browse chapterName={formatRef({ book, chapter })} />;

  return (
    <div className="proph">
      <Legend />
      <p className="proph-intro">
        {here.length === 1 ? 'One prophecy touches' : `${here.length} prophecies touch`} this chapter. Tap an underlined verse, or one below.
      </p>
      {here.map((p) => (
        <ProphecyCard key={p.id} p={p} expanded={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
      ))}
    </div>
  );
}

function Legend() {
  return (
    <div className="proph-legend">
      <span><i className="proph-u prophecy" />Prophecy</span>
      <span><i className="proph-u fulfillment" />Fulfillment</span>
      <span><i className="proph-u related" />Related</span>
    </div>
  );
}

/** With nothing marked in this chapter: every prophecy, by where it stands. */
function Browse({ chapterName }: { chapterName: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const groups: ProphecyStatus[] = ['fulfilled', 'partial', 'debated', 'awaited'];
  return (
    <div className="proph">
      <div className="side-empty" style={{ padding: '18px 8px 8px' }}>
        <span className="serif">Prophecy</span>
        No prophecies are marked in {chapterName}. While this tab is open, prophecies and their fulfillments are underlined in the text.
      </div>
      <Legend />
      {groups.map((g) => (
        <section key={g}>
          <div className="sec" style={{ color: STATUS_COLOR[g] }}>{STATUS_LABEL[g]}</div>
          {PROPHECIES.filter((p) => p.status === g).map((p) => (
            <ProphecyCard key={p.id} p={p} expanded={open === p.id} onToggle={() => setOpen(open === p.id ? null : p.id)} />
          ))}
        </section>
      ))}
    </div>
  );
}

const FULFILLED_HEAD: Record<ProphecyStatus, string> = {
  fulfilled: 'Fulfilled in',
  partial: 'Fulfilled so far in',
  debated: 'Read as fulfilled in',
  awaited: 'Looked for in',
};

function ProphecyCard({ p, expanded, onToggle }: { p: Prophecy; expanded: boolean; onToggle?: () => void }) {
  const { book, chapter } = useStore();
  const showIn = useStore((s) => s.showIn);
  const first = p.prophecy[0] ?? p.fulfillment[0];
  return (
    <article className={`proph-card ${expanded ? 'open' : ''}`}>
      <button className="proph-head" onClick={onToggle} disabled={!onToggle} aria-expanded={expanded}>
        <span className="proph-status" style={{ background: STATUS_COLOR[p.status] }}>{STATUS_LABEL[p.status]}</span>
        <span className="proph-title">{p.title}</span>
        <span className="proph-ref">{formatRef(first)}</span>
      </button>
      {expanded && (
        <div className="proph-body">
          <p className="proph-summary">{p.summary}</p>
          <div className="proph-note" style={{ borderColor: STATUS_COLOR[p.status] }}>
            <b style={{ color: STATUS_COLOR[p.status] }}>{STATUS_LABEL[p.status]}.</b> {p.statusNote}
          </div>
          {p.tension && (
            <div className="proph-tension">
              <b>Where readers differ</b>
              {p.tension}
            </div>
          )}
          <Passages title="Foretold" refs={p.prophecy} book={book} chapter={chapter} />
          <Passages title={FULFILLED_HEAD[p.status]} refs={p.fulfillment} book={book} chapter={chapter} />
          {p.related && <Passages title="See also" refs={p.related} book={book} chapter={chapter} chips />}
          {p.events && p.events.length > 0 && (
            <div className="proph-passages">
              <div className="sec">In history</div>
              <div className="rel-list">
                {p.events.map((id) => {
                  const e = EVENT_BY_ID[id];
                  return (
                    <button key={id} className="rel" onClick={() => showIn('timeline', { kind: 'event', id })}>
                      <span className="dot hollow" style={{ borderColor: ERA_BY_ID[e.era].color }} />
                      <span>{e.title}</span>
                      <span className="ref">{formatYear(e.year!)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** A set of linked passages: the first two in full (those in another chapter), the rest as references. */
function Passages({ title, refs, book, chapter, chips }: { title: string; refs: string[]; book: string; chapter: number; chips?: boolean }) {
  if (!refs.length) return null;
  const inThis = (r: string) => {
    const x = parseRef(r);
    return x.book === book && x.chapter === chapter;
  };
  const shown = chips ? [] : refs.filter((r) => !inThis(r)).slice(0, 2);
  const rest = refs.filter((r) => !shown.includes(r));
  return (
    <div className="proph-passages">
      <div className="sec">{title}</div>
      {shown.map((r) => (
        <div className="ref-card" key={r}>
          <div className="proph-pref">{formatRef(r)}</div>
          <Excerpt refStr={r} max={5} />
        </div>
      ))}
      {rest.length > 0 && (
        <div className="refchips">
          {rest.map((r) => (inThis(r) ? <span key={r} className="refchip here">{formatRef(r)} · this chapter</span> : <VerseRef key={r} refStr={r} />))}
        </div>
      )}
    </div>
  );
}
