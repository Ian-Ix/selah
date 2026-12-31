import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { isRestoringScroll } from '../lib/backForward';
import { BOOK_BY_ID, BOOKS, GENRE_COLORS } from '../data/books';
import { TRANSLATIONS, COMMENTARIES, PERSPECTIVE_COLORS } from '../data/sources';
import { getChapter, getCommentary, type Chapter, type CommentaryChapter } from '../lib/api';
import { annotate, type Target } from '../lib/annotate';
import { isTyping } from '../lib/keys';
import { parseHumanRef, type Ref } from '../lib/refs';
import { EVENTS } from '../data/events';
import { HISTORY_EVENTS } from '../data/historyEvents';
import { PERSON_BY_ID } from '../data/people';
import { usePeopleIndex } from '../data/peopleAll';
import { GROUP_BY_ID } from '../data/groups';
import { PLACE_BY_ID } from '../data/places';
import { ERA_BY_ID } from '../data/eras';
import { formatYear } from '../data/books';
import { EntityTip, type TipState } from '../components/EntityTip';
import { WordPanel, type WordSel } from '../components/WordPanel';
import { alignBsb, getChapterWords, splitWords, type Tok } from '../lib/words';
import { Peek } from '../components/Peek';
import { NotesPanel } from '../components/NotesPanel';
import { ProphecyPanel } from '../components/ProphecyPanel';
import { PROPHECY_VERSES } from '../data/prophecies';
import { dropVerse } from '../lib/notes';
import { useChapterSwipe } from '../lib/chapterSwipe';
import { KeyCard } from '../components/KeyCard';
import { CommentaryText } from '../components/CommentaryText';
import { showVerse } from '../lib/showVerse';
import { KeyError, trackFums } from '../lib/licensed';
import { IconAlefOmega, IconChevronL, IconChevronR, IconClose, IconColumns, IconCompass, IconGlobeFace, IconNotepad, IconProphecy, IconSearch, IconThought } from '../components/Icons';
import type { StudyTab } from '../store';

function useChapter(translation: string, book: string, chapter: number) {
  const [data, setData] = useState<Chapter | null>(null);
  const [error, setError] = useState<unknown>(null);
  const provider = TRANSLATIONS.find((x) => x.id === translation)?.provider;
  const key = useStore((s) => (provider ? s.keys[provider] : ''));
  useEffect(() => {
    let live = true;
    setError(null);
    getChapter(translation, book, chapter)
      .then((c) => live && setData(c))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [translation, book, chapter, key]);
  return { data: data && data.book === book && data.chapter === chapter && data.translation === translation ? data : null, error };
}

/** The chapter's original-language words, loaded only while "Original words" is on. */
function useChapterWords(book: string, chapter: number, on: boolean) {
  const [data, setData] = useState<{ key: string; words: Record<string, Tok[]> } | null>(null);
  const key = `${book} ${chapter}`;
  useEffect(() => {
    if (!on) return;
    let live = true;
    getChapterWords(book, chapter).then((words) => live && setData({ key, words })).catch(() => {});
    return () => {
      live = false;
    };
  }, [key, on]);
  return on && data?.key === key ? data.words : null;
}

function effectiveTranslation(id: string, book: string) {
  const t = TRANSLATIONS.find((x) => x.id === id);
  const nt = BOOK_BY_ID[book]?.testament === 'NT';
  if ((t?.otOnly && nt) || (t?.ntOnly && !nt)) return 'BSB';
  return id;
}

/* ------------------------------------------------------------------ */

function ChapterText({
  translation, book, chapter, onTarget, onLeave, onVerse, opts, wordMode, wordSel, onWord, verseTap, pair, prophecy,
}: {
  translation: string; book: string; chapter: number;
  onTarget: (t: Target, el: HTMLElement, click: boolean) => void;
  onLeave: () => void;
  onVerse: (n: number) => void;
  opts: { entities: boolean };
  wordMode: boolean;
  wordSel: WordSel | null;
  onWord: (s: WordSel) => void;
  /** While the Commentary tab is open, a tap anywhere on a verse opens its commentary. */
  verseTap: boolean;
  /** While the Prophecy tab is open: underline verses tied to a prophecy. */
  prophecy?: boolean;
  /** Comparing on an upright screen: which of the two translations this is (0 or 1). Its verses are
   *  laid out in alternate rows of a shared grid, so each verse of one is followed by the same verse
   *  of the other. */
  pair?: 0 | 1;
}) {
  const tr = effectiveTranslation(translation, book);
  const { data, error } = useChapter(tr, book, chapter);
  const highlight = useStore((s) => s.highlight);
  const selected = useStore((s) => s.selectedVerse);

  useEffect(() => {
    if (!data || !highlight) return;
    const el = document.getElementById(`v-${tr}-${highlight.from}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [data, highlight, tr]);

  useEffect(() => {
    if (data?.fumsToken) trackFums(data.fumsToken);
  }, [data]);

  const words = useChapterWords(book, chapter, wordMode && tr === 'BSB');
  usePeopleIndex(); // link everyone once the full index has loaded
  const [editKey, setEditKey] = useState(false);
  const meta = TRANSLATIONS.find((x) => x.id === tr);

  if (error instanceof KeyError || (editKey && meta?.provider))
    return (
      <KeyCard
        provider={error instanceof KeyError ? error.provider : meta!.provider!}
        translationName={meta?.short ?? tr}
        reason={error instanceof KeyError ? error.reason : undefined}
        message={error instanceof Error ? error.message : undefined}
        onDone={editKey ? () => setEditKey(false) : undefined}
      />
    );
  if (error) return <p className="muted">Couldn’t load this chapter ({String(error)}). Check your connection and try again.</p>;
  if (!data)
    return (
      <div>
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 18, margin: '16px 0', width: `${70 + ((i * 37) % 30)}%` }} />
        ))}
      </div>
    );

  return (
    <div className="text">
      {data.verses.map((v) => {
        const segs = wordMode ? [] : annotate(v.text, book, chapter, opts, v.number);
        const hl = highlight && v.number >= highlight.from && v.number <= highlight.to;
        // Its part in a prophecy, if any: the prophecy itself first, then a fulfillment, then related.
        const pm = prophecy ? PROPHECY_VERSES[`${book} ${chapter}`]?.[v.number] : undefined;
        const role = pm && (['prophecy', 'fulfillment', 'related'] as const).find((r) => pm.some((m) => m.role === r));
        return (
          <span key={v.number} className={pair !== undefined ? `vpair p${pair}` : undefined} style={pair !== undefined ? { gridRow: v.number * 2 + pair } : undefined}>
            {v.heading && pair !== 1 && <h3>{v.heading}</h3>}
            {pair !== undefined && v === data.verses[0] && <span className="tr-tag">{meta?.short ?? tr}</span>}
            <span id={`v-${tr}-${v.number}`} className={`verse ${v.poetry ? 'poetry' : ''} ${hl ? 'hl' : ''} ${selected === v.number ? 'sel' : ''} ${v.jesus ? 'jesus' : ''} ${verseTap ? 'tappable' : ''} ${role ? `proph-v ${role}` : ''}`}
              onClick={verseTap ? (e) => {
                // Buttons inside the verse (its number, footnotes) do their own thing; selecting text is not a tap.
                if ((e.target as HTMLElement).closest('button, a')) return;
                if (window.getSelection()?.toString()) return;
                onVerse(v.number);
              } : undefined}>
              <button className="vnum" onClick={() => onVerse(v.number)} aria-label={`Verse ${v.number}: commentary`}>{v.number}</button>
              {wordMode && <VerseWords text={v.text} verse={v.number} book={book} chapter={chapter} translation={tr} toks={words?.[v.number]} sel={wordSel} onWord={onWord} />}
              {segs.map((s, i) =>
                s.target ? (
                  <span
                    key={i}
                    className={`ent ${s.target.kind}`}
                    onMouseEnter={(e) => onTarget(s.target!, e.currentTarget, false)}
                    onMouseLeave={onLeave}
                    onClick={(e) => onTarget(s.target!, e.currentTarget, true)}
                  >
                    {s.text}
                  </span>
                ) : (
                  <span key={i}>{s.text}</span>
                ),
              )}
              {v.noteIds.map((n) => (
                <sup key={n} className="fn" title={data.footnotes[n]}>†</sup>
              ))}{' '}
            </span>
          </span>
        );
      })}
      {data.partial && (
        <p className="partial-note">
          Crossway’s terms allow up to half of a book of the {meta?.short ?? tr} on a page, so this shows verses 1–{data.partial.shown} of {data.partial.total}.{' '}
          <a href={data.partial.url} target="_blank" rel="noreferrer">Read the whole chapter at esv.org</a>, or switch translation.
        </p>
      )}
      {data.copyright && (
        <p className="copyright-note">
          {data.copyrightUrl ? <a href={data.copyrightUrl} target="_blank" rel="noreferrer">{data.copyright}</a> : data.copyright}
          {meta?.provider && <button className="link-btn" onClick={() => setEditKey(true)}>API key</button>}
        </p>
      )}
    </div>
  );
}

/** A verse with every word selectable. For the BSB, the words that render the chosen Hebrew or
 *  Greek word are lit together (e.g. all of "was the father of"). */
function VerseWords({ text, verse, book, chapter, translation, toks, sel, onWord }: {
  text: string; verse: number; book: string; chapter: number; translation: string;
  toks?: Tok[]; sel: WordSel | null; onWord: (s: WordSel) => void;
}) {
  const pieces = useMemo(() => splitWords(text), [text]);
  const align = useMemo(() => (toks ? alignBsb(text, toks) : null), [text, toks]);
  const count = pieces.filter((p) => p.word !== undefined).length;
  const here = sel && sel.book === book && sel.chapter === chapter && sel.verse === verse && sel.translation === translation ? sel : null;
  const lit = here && align?.[here.index];
  return (
    <>
      {pieces.map((p, i) =>
        p.word === undefined ? (
          <span key={i}>{p.text}</span>
        ) : (
          <span
            key={i}
            className={`w ${here?.index === p.word || (lit && align?.[p.word] === lit) ? 'on' : ''}`}
            onClick={() => onWord({ book, chapter, verse, translation, text, word: p.text, index: p.word!, count })}
          >
            {p.text}
          </span>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */

function BookPicker({ onClose }: { onClose: () => void }) {
  const { book, goChapter } = useStore();
  const openRef = useStore((s) => s.openRef);
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const filtered = BOOKS.filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase().replace(/\d+[:.]?\d*$/, '').trim()));
  const go = () => {
    const r = parseHumanRef(q);
    if (r) {
      openRef(r);
      onClose();
    }
  };
  const chosen = sel ? BOOK_BY_ID[sel] : null;
  return (
    <motion.div className="picker-wrap" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div className="picker glass" initial={{ y: -16, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} onClick={(e) => e.stopPropagation()}>
        <div className="picker-top">
          <label className="search">
            <IconSearch />
            <input placeholder="Type a book or reference — e.g. “Rom 8:28”" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
          </label>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><IconClose /></button>
        </div>
        <div className="picker-body scroll-y">
          {chosen ? (
            <>
              <button className="btn ghost" onClick={() => setSel(null)}><IconChevronL /> All books</button>
              <h2 className="serif" style={{ fontSize: 34, fontWeight: 500, margin: '10px 4px 0' }}>{chosen.name}</h2>
              <div className="muted" style={{ margin: '2px 4px 0', fontSize: 13 }}>{chosen.genre} · {chosen.author}</div>
              <div className="ch-grid">
                {Array.from({ length: chosen.chapters }, (_, i) => (
                  <button key={i} className="ch-btn" onClick={() => { goChapter(chosen.id, i + 1); onClose(); }}>{i + 1}</button>
                ))}
              </div>
            </>
          ) : (
            (['OT', 'NT'] as const).map((t) => (
              <div key={t}>
                <div className="testament">{t === 'OT' ? 'Old Testament' : 'New Testament'}</div>
                <div className="book-grid">
                  {filtered.filter((b) => b.testament === t).map((b) => (
                    <button key={b.id} className={`book-btn ${b.id === book ? 'on' : ''}`} onClick={() => (b.chapters === 1 ? (goChapter(b.id, 1), onClose()) : setSel(b.id))}>
                      <span className="g" style={{ background: GENRE_COLORS[b.genre] }} />
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */

function strip(s: string) {
  return s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim();
}

/** A reference to the open chapter: its text moves to the verse, which glows. */
function openHere(r: Ref): boolean {
  const { book, chapter } = useStore.getState();
  if (r.book !== book || r.chapter !== chapter) return false;
  if (r.verse) return showVerse(r.verse, r.verseEnd);
  document.querySelector('.reader .page')?.scrollTo({ top: 0, behavior: 'smooth' });
  return true;
}

function CommentaryCard({ id, data, verse }: { id: string; data: CommentaryChapter | null | undefined; verse: number | null }) {
  const meta = COMMENTARIES.find((c) => c.id === id)!;
  const { book, chapter, openCommentary } = useStore();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [verse]);
  let text: string | undefined;
  let from: number | undefined;
  if (data) {
    if (verse === null) text = data.intro;
    else {
      const keys = Object.keys(data.verses).map(Number).filter((k) => k <= verse).sort((a, b) => b - a);
      from = keys[0];
      text = from !== undefined ? data.verses[from] : undefined;
    }
  }
  if (data === null || (data && !text)) return null; // commentary does not cover this passage
  const color = PERSPECTIVE_COLORS[meta.perspective];
  return (
    <motion.div className="cm" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="cm-head">
        <div>
          <b>{meta.author}</b>
          <div className="muted" style={{ fontSize: 12 }}>{meta.name}, {meta.year}{from !== undefined && verse !== null && from !== verse ? ` · on v. ${from}ff.` : ''}</div>
        </div>
        <span className="cm-tag" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}>{meta.perspective}</span>
      </div>
      {data === undefined ? (
        <>
          <div className="skeleton" style={{ marginBottom: 8 }} />
          <div className="skeleton" style={{ width: '80%' }} />
        </>
      ) : (
        <>
          <div className={`cm-body ${open ? 'open' : ''}`}><CommentaryText text={strip(text!)} book={book} chapter={chapter} onOpenHere={openHere} /></div>
          <div className="cm-actions">
            {text!.length > 600 && <button className="cm-more" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read more'}</button>}
            <button className="cm-more" onClick={() => openCommentary({ id, book, chapter })}>Whole chapter in {meta.author.split(' (')[0].replace('Jamieson, Fausset & Brown', 'JFB')} →</button>
          </div>
        </>
      )}
    </motion.div>
  );
}

function CommentaryPanel() {
  const { book, chapter, selectedVerse, commentaries, toggleCommentary } = useStore();
  const [data, setData] = useState<Record<string, CommentaryChapter | null>>({});
  useEffect(() => {
    let live = true;
    setData({});
    for (const id of commentaries) {
      getCommentary(id, book, chapter).then((c) => live && setData((d) => ({ ...d, [id]: c })));
    }
    return () => {
      live = false;
    };
  }, [book, chapter, commentaries.join()]);

  const available = Object.entries(data).filter(([, v]) => v).length;
  const loading = commentaries.some((c) => !(c in data));
  return (
    <div>
      <div className="label" style={{ marginBottom: 8 }}>Voices</div>
      <div className="persp">
        {COMMENTARIES.map((c) => (
          <button key={c.id} className="chip" aria-pressed={commentaries.includes(c.id)} onClick={() => toggleCommentary(c.id)} title={`${c.name} (${c.perspective})`}>
            <span className="dot" style={{ background: PERSPECTIVE_COLORS[c.perspective] }} />
            {c.author.split(' (')[0].replace('Jamieson, Fausset & Brown', 'JFB')}
          </button>
        ))}
      </div>
      <div className="serif" style={{ fontSize: 22, margin: '6px 0 12px' }}>
        {selectedVerse === null ? `Introductions to ${BOOK_BY_ID[book].name} ${chapter}` : `On ${BOOK_BY_ID[book].name} ${chapter}:${selectedVerse}`}
      </div>
      {selectedVerse === null && <p className="muted" style={{ marginTop: -6, fontSize: 13 }}>Tap a verse number to read verse-by-verse comment.</p>}
      {commentaries.map((id) => (
        <CommentaryCard key={id} id={id} data={id in data ? data[id] : undefined} verse={selectedVerse} />
      ))}
      {!loading && available === 0 && <div className="side-empty">None of the selected commentaries cover this chapter. Try adding another voice above.</div>}
    </div>
  );
}

function ChapterContext() {
  const { book, chapter } = useStore();
  const peek = useStore((s) => s.peek);
  const showIn = useStore((s) => s.showIn);
  const tr = effectiveTranslation(useStore((s) => s.translation), book);
  const { data } = useChapter(tr, book, chapter);
  const indexVersion = usePeopleIndex();
  const found = useMemo(() => {
    const people = new Set<string>();
    const places = new Set<string>();
    const groups = new Set<string>();
    for (const v of data?.verses ?? []) {
      for (const s of annotate(v.text, book, chapter, { entities: true }, v.number)) {
        if (s.target?.kind === 'person') people.add(s.target.id);
        if (s.target?.kind === 'place') places.add(s.target.id);
        if (s.target?.kind === 'group') groups.add(s.target.id);
      }
    }
    return { people: [...people], places: [...places], groups: [...groups] };
  }, [data, book, chapter, indexVersion]);
  const events = EVENTS.filter((e) => e.ref?.startsWith(`${book} ${chapter}:`));
  // History beyond the Bible that this chapter foretells, mentions or bears on.
  const history = HISTORY_EVENTS.filter((e) => e.scripture?.some((s) => s.ref.startsWith(`${book} ${chapter}:`)));
  return (
    <div>
      {events.length > 0 && (
        <>
          <div className="sec" style={{ marginTop: 0 }}>Events in this chapter</div>
          <div className="rel-list">
            {events.map((e) => (
              <button key={e.id} className="rel" onClick={() => showIn('timeline', { kind: 'event', id: e.id })}>
                <span className="dot" style={{ background: ERA_BY_ID[e.era].color }} />
                <span>{e.title}</span>
                <span className="ref">{e.year === null ? 'undated' : formatYear(e.year)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {history.length > 0 && (
        <>
          <div className="sec" style={events.length ? undefined : { marginTop: 0 }}>History tied to this chapter</div>
          <div className="rel-list">
            {history.map((e) => (
              <button key={e.id} className="rel" onClick={() => showIn('timeline', { kind: 'event', id: e.id })}>
                <span className="dot hollow" style={{ borderColor: ERA_BY_ID[e.era].color }} />
                <span>{e.title}</span>
                <span className="ref">{formatYear(e.year!)}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <div className="sec">People</div>
      {found.people.length ? (
        <div className="refchips">{found.people.map((id) => <button key={id} className="refchip" onClick={() => peek({ kind: 'person', id })}>{PERSON_BY_ID[id].name}</button>)}</div>
      ) : <div className="muted" style={{ fontSize: 13 }}>No catalogued people named here yet.</div>}
      {found.groups.length > 0 && (
        <>
          <div className="sec">Peoples</div>
          <div className="refchips">{found.groups.map((id) => <button key={id} className="refchip" style={{ color: 'var(--group)' }} onClick={() => peek({ kind: 'group', id })}>{GROUP_BY_ID[id].name}</button>)}</div>
        </>
      )}
      <div className="sec">Places</div>
      {found.places.length ? (
        <div className="refchips">{found.places.map((id) => <button key={id} className="refchip" style={{ color: 'var(--place)' }} onClick={() => showIn('map', { kind: 'place', id })}>{PLACE_BY_ID[id].name}</button>)}</div>
      ) : <div className="muted" style={{ fontSize: 13 }}>No catalogued places named here yet.</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ */

/**
 * The bar between the text and the study panel on phones and tablets. Drag it (or use the arrow
 * keys) to give the panel anywhere from a fifth to four fifths of the reader.
 */
function SplitHandle({ container, vertical }: { container: RefObject<HTMLDivElement>; vertical: boolean }) {
  const split = useStore((s) => s.split);
  const setSplit = useStore((s) => s.setSplit);
  const [drag, setDrag] = useState(false);
  // With the panel under the text, an open note keeps its place on screen while the bar moves: going
  // down, the bar covers the lines at the top; going up, it uncovers them. Measured from where the
  // drag began, so dragging back puts everything back.
  const held = useRef<{ top: number; scroll: number } | null>(null);
  const noteBody = () => (vertical ? container.current?.querySelector('.side-body:has(.note-editor)') : null);
  const hold = () => {
    const el = noteBody();
    held.current = el ? { top: el.getBoundingClientRect().top, scroll: el.scrollTop } : null;
  };
  useLayoutEffect(() => {
    const el = noteBody();
    if (el && held.current) el.scrollTop = held.current.scroll + el.getBoundingClientRect().top - held.current.top;
  }, [split]);
  const fromPointer = (e: RPointerEvent) => {
    const r = container.current?.getBoundingClientRect();
    if (!r) return;
    setSplit(vertical ? (r.bottom - e.clientY) / r.height : (r.right - e.clientX) / r.width);
  };
  return (
    <div
      className={`split-handle ${drag ? 'drag' : ''}`}
      role="separator"
      aria-orientation={vertical ? 'horizontal' : 'vertical'}
      aria-label="Resize the study panel"
      aria-valuemin={20}
      aria-valuemax={80}
      aria-valuenow={Math.round(split * 100)}
      tabIndex={0}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        hold();
        setDrag(true);
      }}
      onPointerMove={(e) => drag && fromPointer(e)}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      onKeyDown={(e) => {
        const grow = vertical ? 'ArrowUp' : 'ArrowLeft';
        const shrink = vertical ? 'ArrowDown' : 'ArrowRight';
        if (e.key === grow || e.key === shrink) {
          e.preventDefault();
          e.stopPropagation();
          hold();
          setSplit(split + (e.key === grow ? 0.05 : -0.05));
        }
      }}
    >
      <span className="grip" />
    </div>
  );
}

/* ------------------------------------------------------------------ */

// Each tab shows only its icon until it is open, when its name appears beside it.
const STUDY_TABS: [StudyTab, string, typeof IconThought][] = [
  ['places', 'People & places', IconGlobeFace],
  ['word', 'Languages', IconAlefOmega],
  ['commentary', 'Commentary', IconThought],
  ['prophecy', 'Prophecy', IconProphecy],
  ['notes', 'Notes', IconNotepad],
];

export function Reader() {
  const { book, chapter, translation, compareWith, setTranslation, setCompare, goChapter, selectVerse, keys } = useStore();
  const b = BOOK_BY_ID[book];
  const [picker, setPicker] = useState(false);
  const tab = useStore((s) => s.studyTab);
  const setTab = useStore((s) => s.setStudyTab);
  const [wordSel, setWordSel] = useState<WordSel | null>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  // Shared with the phone bar, whose Context dome above Read opens and closes it.
  const panel = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  // Words in the text are selectable while the Original languages tab is open; otherwise people
  // and places are linked.
  const wordMode = panel && tab === 'word';
  // People and places are linked in the text only while their own tab is open.
  const opts = useMemo(() => ({ entities: panel && tab === 'places' }), [panel, tab]);
  // While the Commentary tab is open a tapped verse opens its commentary; while Notes is open it
  // goes into the note as a link.
  // While Prophecy is open, verses tied to a prophecy are underlined, and a tapped verse shows its prophecies.
  const verseTap = panel && (tab === 'commentary' || tab === 'notes' || tab === 'prophecy');
  const prophecy = panel && tab === 'prophecy';
  useEffect(() => {
    if (!wordMode) setWordSel(null);
  }, [wordMode]);
  const [tip, setTip] = useState<TipState | null>(null);
  const hideTimer = useRef<number>();
  const pageRef = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(() => window.innerWidth <= 1100);
  const [portrait, setPortrait] = useState(() => window.matchMedia('(orientation: portrait)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait)');
    const r = () => {
      setNarrow(window.innerWidth <= 1100);
      setPortrait(mq.matches);
    };
    window.addEventListener('resize', r);
    mq.addEventListener('change', r);
    return () => {
      window.removeEventListener('resize', r);
      mq.removeEventListener('change', r);
    };
  }, []);
  const split = useStore((s) => s.split);
  // On phones and tablets the panel shares the screen with the text: below it when the screen is
  // upright, beside it when it is sideways.
  const splitMode = narrow && panel;

  // The header slides away while reading down the page and comes back on any scroll up.
  const [barHidden, setBarHidden] = useState(false);
  const lastY = useRef(0);
  const barRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  const setChromeHidden = useStore((s) => s.setChromeHidden);
  useEffect(() => setChromeHidden(barHidden), [barHidden, setChromeHidden]);
  useEffect(() => () => setChromeHidden(false), [setChromeHidden]);
  const onPageScroll = () => {
    if (tip) setTip(null);
    const el = pageRef.current;
    if (!el) return;
    const y = el.scrollTop;
    // Back to a chapter part-way down: the header (and Back) stay where they are.
    if (isRestoringScroll()) return void (lastY.current = y);
    const d = y - lastY.current;
    if (y < 48) setBarHidden(false);
    else if (d > 6) setBarHidden(true);
    else if (d < -6) setBarHidden(false);
    if (Math.abs(d) > 6 || y < 48) lastY.current = y;
  };
  // The header floats over the page, so the page starts below it by its height (which changes as
  // the toolbar wraps).
  useEffect(() => {
    const bar = barRef.current, main = mainRef.current;
    if (!bar || !main) return;
    // Its height is kept while it is set aside for writing a note.
    const ro = new ResizeObserver(() => bar.offsetHeight && main.style.setProperty('--bar-h', `${bar.offsetHeight}px`));
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // A new chapter starts at the top, unless a verse in it was opened (search, a reference): the
    // text scrolls to that verse instead.
    if (!useStore.getState().highlight) pageRef.current?.scrollTo({ top: 0 });
    lastY.current = 0;
    setBarHidden(false);
    setTip(null);
  }, [book, chapter]);

  // The chapter before or after this one, across books (Genesis 50 is followed by Exodus 1).
  const neighbour = (dir: 1 | -1): { book: string; chapter: number } | null => {
    const c = chapter + dir;
    if (c >= 1 && c <= b.chapters) return { book, chapter: c };
    const o = BOOKS[BOOKS.findIndex((x) => x.id === book) + dir];
    return o ? { book: o.id, chapter: dir === 1 ? 1 : o.chapters } : null;
  };
  const go = (dir: 1 | -1) => {
    const n = neighbour(dir);
    if (n) goChapter(n.book, n.chapter);
  };
  const prev = () => go(-1);
  const next = () => go(1);

  // Swiping the text sideways turns the chapter, and the new one comes in from the side it was
  // swiped from. Only the chapter that a swipe went to comes in sideways.
  const shiftRef = useRef<HTMLDivElement>(null);
  const [turned, setTurned] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const settle = useChapterSwipe(pageRef, shiftRef, (dir) => !!neighbour(dir), (dir) => {
    const n = neighbour(dir);
    if (!n) return;
    setTurned({ key: `${n.book}-${n.chapter}`, dir });
    goChapter(n.book, n.chapter);
  });
  const enterFrom = turned?.key === `${book}-${chapter}` ? turned.dir : 0;

  const onTarget = (t: Target, el: HTMLElement) => {
    window.clearTimeout(hideTimer.current);
    setTip({ target: t, rect: el.getBoundingClientRect() });
  };
  const scheduleHide = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setTip(null), 260);
  };
  const onWord = (s: WordSel) => {
    setWordSel(s);
    setTab('word');
    setPanel(true);
    setTip(null);
  };
  const closePanel = () => setPanel(false);
  const onVerse = (n: number) => {
    if (panel && tab === 'notes') return dropVerse(`${book} ${chapter}:${n}`, book, chapter);
    if (panel && tab === 'prophecy') return selectVerse(useStore.getState().selectedVerse === n ? null : n);
    selectVerse(useStore.getState().selectedVerse === n ? null : n);
    setTab('commentary');
    setPanel(true);
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (picker && e.key === 'Escape') return setPicker(false);
      if (picker || isTyping(e)) return;
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const trName = (id: string) => TRANSLATIONS.find((t) => t.id === id)?.short ?? id;

  return (
    <div
      ref={readerRef}
      className={`reader ${panel && !narrow ? '' : 'nopanel'} ${splitMode ? `split ${portrait ? 'stack' : 'beside'}` : ''}`}
      style={splitMode ? ({ '--split': `${split * 100}%` } as CSSProperties) : undefined}
    >
      <div className={`reader-main ${barHidden ? 'bar-hidden' : ''}`} ref={mainRef}>
        <div className="toolbar" ref={barRef}>
          {/* The chapter, centred on the screen between its previous and next arrows. */}
          <div className="ch-nav">
            <button className="icon-btn prev-ch" onClick={prev} aria-label="Previous chapter"><IconChevronL /></button>
            <button className={`ref-btn ${`${b.name} ${chapter}`.length > 12 ? 'long' : ''}`} onClick={() => setPicker(true)}>
              {b.name} {chapter} <small>▾</small>
            </button>
            <button className="icon-btn next-ch" onClick={next} aria-label="Next chapter"><IconChevronR /></button>
          </div>
          <button className="chip ctx-btn" aria-pressed={panel} onClick={() => (panel ? closePanel() : setPanel(true))} title="People and places, original languages and commentaries for this chapter">
            <IconCompass /> Context
          </button>
          {/* Translation, the side-by-side toggle, and (when it is on) the second translation, on one line. */}
          <div className={`tr-row ${compareWith ? 'comparing' : ''}`}>
            <select className="select" value={translation} onChange={(e) => setTranslation(e.target.value)} aria-label="Translation">
              {TRANSLATIONS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.short} — {t.name}{t.provider && !keys[t.provider] ? ' (free key needed)' : ''}
                </option>
              ))}
            </select>
            <button
              className="icon-btn"
              aria-pressed={!!compareWith}
              title={compareWith ? 'Stop comparing' : 'Compare with a second translation side by side'}
              aria-label="Compare translations side by side"
              onClick={() => setCompare(compareWith ? null : translation === 'eng_kjv' ? 'BSB' : 'eng_kjv')}
            >
              <IconColumns />
            </button>
            {compareWith && (
              <select className="select" value={compareWith} onChange={(e) => setCompare(e.target.value)} aria-label="Compare with">
                {TRANSLATIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.short} — {t.name}{t.provider && !keys[t.provider] ? ' (free key needed)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
        <div className={`page scroll-y ${compareWith ? 'compare' : ''}`} ref={pageRef} onScroll={onPageScroll}>
          <div ref={shiftRef}>
          <AnimatePresence mode="wait" onExitComplete={settle}>
            <motion.div
              key={`${book}-${chapter}`}
              initial={{ opacity: 0, x: enterFrom * 36, y: enterFrom ? 0 : 14, filter: 'blur(4px)' }}
              animate={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              {!compareWith && (
                <div className="page-inner">
                  <h1 className="chapter-title">{b.name} {b.chapters > 1 ? chapter : ''}</h1>
                  <p className="chapter-sub">{b.genre} · {b.author} · {trName(effectiveTranslation(translation, book))}</p>
                  <ChapterText translation={translation} book={book} chapter={chapter} onTarget={onTarget} onLeave={scheduleHide} onVerse={onVerse} opts={opts} wordMode={wordMode} wordSel={wordSel} onWord={onWord} verseTap={verseTap} prophecy={prophecy} />
                </div>
              )}
              {compareWith && (
                <>
                  <div style={{ maxWidth: 1100, margin: '0 auto' }}>
                    <h1 className="chapter-title">{b.name} {b.chapters > 1 ? chapter : ''}</h1>
                    <p className="chapter-sub">Comparing translations</p>
                  </div>
                  {portrait ? (
                    // Upright: one column, each verse followed by the same verse in the other translation.
                    <div className="page-inner interleave">
                      {[translation, compareWith].map((t, i) => (
                        <ChapterText key={t} pair={i as 0 | 1} translation={t} book={book} chapter={chapter} onTarget={onTarget} onLeave={scheduleHide} onVerse={onVerse} opts={opts} wordMode={wordMode} wordSel={wordSel} onWord={onWord} verseTap={verseTap} prophecy={prophecy} />
                      ))}
                    </div>
                  ) : (
                  <div className="page-inner">
                    {[translation, compareWith].map((t) => (
                      <div key={t}>
                        <div className="col-head">{TRANSLATIONS.find((x) => x.id === effectiveTranslation(t, book))?.name}</div>
                        <ChapterText translation={t} book={book} chapter={chapter} onTarget={onTarget} onLeave={scheduleHide} onVerse={onVerse} opts={opts} wordMode={wordMode} wordSel={wordSel} onWord={onWord} verseTap={verseTap} prophecy={prophecy} />
                      </div>
                    ))}
                  </div>
                  )}
                </>
              )}
              <div className="page-inner" style={{ display: 'block' }}>
                <div className="chap-nav">
                  <button className="btn" onClick={prev}><IconChevronL /> Previous</button>
                  <button className="btn" onClick={next}>Next <IconChevronR /></button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
          </div>
        </div>
      </div>

      {splitMode && <SplitHandle container={readerRef} vertical={portrait} />}
      <AnimatePresence>
        {panel && (
          <motion.aside
            className="side"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="tabs" role="tablist">
              {STUDY_TABS.map(([t, label, Icon]) => (
                <button key={t} role="tab" className="tab" aria-selected={tab === t} aria-label={label} title={tab === t ? undefined : label} onClick={() => setTab(t)}>
                  <Icon aria-hidden />
                  {tab === t && <span className="tab-name">{label}</span>}
                </button>
              ))}
              {narrow && <button className="icon-btn" onClick={closePanel} aria-label="Close panel"><IconClose /></button>}
            </div>
            <div className="side-body scroll-y">
              {tab === 'commentary' && <CommentaryPanel />}
              {tab === 'word' && (wordSel ? <WordPanel sel={wordSel} /> : (
                <div className="side-empty">
                  <span className="serif">Original languages</span>
                  While this tab is open, tap any word in the text to see the Hebrew or Greek behind it.
                </div>
              ))}
              {tab === 'places' && <ChapterContext />}
              {tab === 'prophecy' && <ProphecyPanel />}
              {tab === 'notes' && <NotesPanel />}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>{tip && <EntityTip key={`${tip.target.kind}${tip.target.id}`} tip={tip} onEnter={() => window.clearTimeout(hideTimer.current)} onLeave={scheduleHide} />}</AnimatePresence>
      <AnimatePresence>{picker && <BookPicker onClose={() => setPicker(false)} />}</AnimatePresence>
      <Peek view="read" />
    </div>
  );
}
