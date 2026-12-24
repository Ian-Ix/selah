import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import {
  DEBATE_LABEL, GOSPELS, GOSPEL_NAME, GOSPEL_SHORT, HARMONY, HARMONY_EVENTS, HARMONY_SOURCE,
  type Gospel, type HarmonyEvent,
} from '../data/harmony';
import { getPassage, type Verse } from '../lib/api';
import { parseRef, type Ref } from '../lib/refs';
import { TRANSLATIONS } from '../data/sources';
import { IconArrow } from '../components/Icons';

/**
 * The gospel harmony: Jesus' life in the order it happened, one row per event. Down the right side run
 * four lanes, one per Gospel, with a dot where that Gospel tells the event, so the whole story can be
 * scanned for who tells what. Tapping an event opens the four accounts side by side (stacked on a
 * phone), with a plain note where a Gospel doesn't tell it and the scholarly question where the
 * order or the match between accounts is debated.
 */

const DEBATED = HARMONY_EVENTS.filter((e) => e.debate).length;
// Event numbers, counted through the whole harmony.
const NUMBER: Record<string, number> = Object.fromEntries(HARMONY_EVENTS.map((e, i) => [e.id, i + 1]));
/** Verses shown before "Show all" in a Gospel's account. */
const PREVIEW = 6;
/** The sticky bar's bottom edge below the top of the scroller, where a section counts as reached. */
const barBottom = (bar: HTMLElement | null) => (bar ? (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight : 0);

/** "5:1–48" (chapter and verses, without the book) for a canonical ref. */
function shortRef(r: Ref) {
  const v = r.verse === undefined ? '' : r.verseEnd && r.verseEnd !== r.verse ? `:${r.verse}–${r.verseEnd}` : `:${r.verse}`;
  return `${r.chapter}${v}`;
}

export default function GospelsView() {
  const stored = useStore((s) => s.gospelEvent);
  const setStored = useStore((s) => s.setGospelEvent);
  const [open, setOpen] = useState<Set<string>>(() => new Set(stored ? [stored] : []));
  const [debatedOnly, setDebatedOnly] = useState(false);
  const [about, setAbout] = useState(false);
  const [period, setPeriod] = useState(HARMONY[0].id);
  const scroller = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  /** The event this view itself last opened (so opening one doesn't scroll the page to it). */
  const mine = useRef<string | null>(null);

  const periods = useMemo(
    () => HARMONY.map((p) => ({ ...p, events: debatedOnly ? p.events.filter((e) => e.debate) : p.events })).filter((p) => p.events.length),
    [debatedOnly],
  );

  const toggle = (id: string) => {
    const next = new Set(open);
    if (next.has(id)) {
      next.delete(id);
      if (stored === id) setStored(null);
    } else {
      next.add(id);
      mine.current = id;
      setStored(id);
    }
    setOpen(next);
  };

  // Coming back (from the reader, or with Back): the event you had open is in view again.
  useLayoutEffect(() => {
    if (!stored || stored === mine.current) return;
    const el = document.getElementById(`hx-${stored}`);
    const sc = scroller.current;
    if (el && sc) sc.scrollTop = el.offsetTop - barBottom(bar.current) - 8;
    // Back may also bring a different event than the ones open here.
    setOpen((o) => (o.has(stored) ? o : new Set([...o, stored])));
  }, [stored]);

  // Which period you are in, for the bar; its chip is kept in view.
  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    const onScroll = () => {
      const edge = sc.scrollTop + barBottom(bar.current) + 24;
      let cur = periods[0]?.id;
      for (const p of periods) {
        const el = document.getElementById(`hp-${p.id}`);
        if (el && el.offsetTop <= edge) cur = p.id;
      }
      if (cur) setPeriod(cur);
    };
    onScroll();
    sc.addEventListener('scroll', onScroll, { passive: true });
    return () => sc.removeEventListener('scroll', onScroll);
  }, [periods]);
  useEffect(() => {
    const chip = chips.current?.querySelector<HTMLElement>(`[data-period="${period}"]`);
    const row = chips.current;
    if (!chip || !row) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    row.scrollTo({ left, behavior: 'smooth' });
  }, [period]);

  const goPeriod = (id: string) => {
    const el = document.getElementById(`hp-${id}`);
    const sc = scroller.current;
    if (el && sc) sc.scrollTo({ top: el.offsetTop - barBottom(bar.current) + 1, behavior: 'smooth' });
  };

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* Text scrolling up fades out under the corner buttons instead of running behind them. */}
      <div className="harmony-fade" aria-hidden />
      <div className="harmony scroll-y" ref={scroller}>
        <div className="topics-inner harmony-inner">
          <h1 className="topics-title">Gospel harmony</h1>
          <p className="topics-lead">Jesus’ life in the order it happened, with what Matthew, Mark, Luke and John each tell at every step.</p>

          <div className="hx-about">
            <p>
              <b>The order is a reconstruction.</b> The Gospels were not written as day-by-day records, and how their accounts line up is
              not fully settled in scholarship. Where the order, the timing, or whether two Gospels tell the same event is debated,
              the event carries a gold tag, such as <span className="hx-flag">Same event?</span>, and the main views are given when you open it.
            </p>
            <AnimatePresence initial={false}>
              {about && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                  <p>
                    The order and divisions follow {HARMONY_SOURCE} Some of its sections are joined or split here. Dates assume a
                    ministry of about three years ending with the crucifixion in AD 30; AD 33 is also widely held.
                  </p>
                  <p>
                    Matthew, Mark and Luke share much of their material and order, so they line up closely; John mostly tells other
                    events, and his visits to Jerusalem give the frame of years. The order of Luke’s long journey to Jerusalem
                    (chapters 9–19) is the least certain part.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            <div className="hx-about-foot">
              <button className="link-btn" onClick={() => setAbout(!about)}>{about ? 'Less' : 'How this order was made'}</button>
              <button className="chip" aria-pressed={debatedOnly} onClick={() => setDebatedOnly(!debatedOnly)}>
                Only debated events ({DEBATED})
              </button>
            </div>
          </div>

          <div className="hx-bar" ref={bar}>
            <div className="hx-periods" ref={chips}>
              {periods.map((p) => (
                <button key={p.id} data-period={p.id} className="hx-pchip" aria-current={period === p.id ? 'true' : undefined} onClick={() => goPeriod(p.id)}>
                  {p.short}
                </button>
              ))}
            </div>
            <div className="hx-lanes hx-lane-head" aria-hidden>
              {GOSPELS.map((g) => (
                <span key={g} className={`hx-lane g-${g}`}><b>{GOSPEL_SHORT[g]}</b></span>
              ))}
            </div>
          </div>

          {periods.map((p) => (
            <section key={p.id} className="hx-period">
              <div className="hx-phead" id={`hp-${p.id}`}>
                <div className="hx-ptext">
                  <span className="hx-when">{p.when}</span>
                  <h2>{p.title}</h2>
                  <p>{p.summary}</p>
                </div>
                <Lanes />
              </div>
              {p.events.map((e) => (
                <EventRow key={e.id} e={e} open={open.has(e.id)} onToggle={() => toggle(e.id)} />
              ))}
            </section>
          ))}
          <p className="muted hx-end">
            Tap a reference to read it in context; Back brings you here again.
          </p>
        </div>
      </div>
    </div>
  );
}

/** The four lanes alongside a row; a dot where that Gospel tells the event. */
function Lanes({ e }: { e?: HarmonyEvent }) {
  return (
    <span className="hx-lanes" aria-hidden>
      {GOSPELS.map((g) => (
        <span key={g} className={`hx-lane g-${g}`}>{e && <i className={e.refs[g] ? 'has' : 'not'} />}</span>
      ))}
    </span>
  );
}

function EventRow({ e, open, onToggle }: { e: HarmonyEvent; open: boolean; onToggle: () => void }) {
  const tellers = GOSPELS.filter((g) => e.refs[g]);
  const label = `${e.title}. Told by ${tellers.map((g) => GOSPEL_NAME[g]).join(', ')}.${e.debate ? ' Debated.' : ''}`;
  return (
    <div className={`hx-event ${open ? 'open' : ''}`} id={`hx-${e.id}`}>
      <button className="hx-head" aria-expanded={open} aria-label={label} onClick={onToggle}>
        <span className="hx-num">{NUMBER[e.id]}</span>
        <span className="hx-main">
          <span className="hx-title">{e.title}</span>
          <span className="hx-sub">
            {e.place && <span>{e.place}</span>}
            {e.debate && <span className="hx-flag">{DEBATE_LABEL[e.debate.kind]}</span>}
          </span>
        </span>
        <Lanes e={e} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="hx-open"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hx-open-inner">
              {e.debate && (
                <div className="hx-debate">
                  <div className="hx-debate-q"><span className="hx-flag">{DEBATE_LABEL[e.debate.kind]}</span> {e.debate.q}</div>
                  <p>{e.debate.text}</p>
                </div>
              )}
              <div className="hx-cols">
                {GOSPELS.map((g) => (e.refs[g] ? <Account key={g} g={g} e={e} /> : <Missing key={g} g={g} note={e.notes?.[g]} />))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Missing({ g, note }: { g: Gospel; note?: string }) {
  return (
    <div className={`hx-acc missing g-${g}`}>
      <div className="hx-acc-head"><b>{GOSPEL_NAME[g]}</b><span>Does not record this</span></div>
      {note && <p className="hx-acc-note">{note}</p>}
    </div>
  );
}

/** One Gospel's account of an event: its references (each opens the reader) and its text. */
function Account({ g, e }: { g: Gospel; e: HarmonyEvent }) {
  const openRef = useStore((s) => s.openRef);
  const refs = (e.refs[g] ?? []).map(parseRef);
  const { parts, err } = usePassages(refs);
  const [all, setAll] = useState(false);
  const total = parts?.reduce((n, p) => n + p.verses.length, 0) ?? 0;
  let budget = all ? Infinity : PREVIEW;
  return (
    <div className={`hx-acc g-${g}`}>
      <div className="hx-acc-head">
        <b>{GOSPEL_NAME[g]}</b>
        <span className="hx-refs">
          {refs.map((r, i) => (
            <button key={i} className="hx-ref" onClick={() => openRef(r)} title={`Read ${GOSPEL_NAME[g]} ${shortRef(r)} in context`}>
              {shortRef(r)}
            </button>
          ))}
        </span>
      </div>
      {e.notes?.[g] && <p className="hx-acc-note">{e.notes[g]}</p>}
      <div className="hx-text">
        {err && <span className="muted">Couldn’t load this passage. Check your connection.</span>}
        {!parts && !err && (
          <>
            <div className="skeleton" style={{ width: '94%', marginBottom: 8 }} />
            <div className="skeleton" style={{ width: '72%' }} />
          </>
        )}
        {parts?.map((p, i) => {
          if (budget <= 0) return null;
          const shown = p.verses.slice(0, budget);
          budget -= shown.length;
          return (
            <span key={i}>
              {shown.map((v, j) => (
                <span key={v.number} className={v.jesus ? 'jesus' : undefined}>
                  <sup>{(i > 0 || refs.length > 1) && j === 0 ? `${p.ref.chapter}:${v.number}` : v.number}</sup>
                  {v.text}{' '}
                </span>
              ))}
            </span>
          );
        })}
        {parts && total > PREVIEW && !all && <span className="muted">…</span>}
      </div>
      <div className="hx-acc-foot">
        {parts && total > PREVIEW && (
          <button className="link-btn" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${total} verses`}</button>
        )}
        <button className="link-btn" onClick={() => openRef(refs[0])}>
          Read in context <IconArrow />
        </button>
      </div>
    </div>
  );
}

/** Loads several passages in the reader's translation (or the BSB where that one can't supply them). */
function usePassages(refs: Ref[]) {
  const translation = useStore((s) => s.translation);
  const keys = useStore((s) => s.keys);
  const [parts, setParts] = useState<{ ref: Ref; verses: Verse[] }[] | null>(null);
  const [err, setErr] = useState(false);
  const t = TRANSLATIONS.find((x) => x.id === translation);
  // The Gospels are New Testament: an Old-Testament-only translation, or one whose key isn't set, falls back.
  const tr = t?.otOnly || (t?.provider && !keys[t.provider]) ? 'BSB' : translation;
  const sig = refs.map((r) => `${r.book} ${r.chapter}:${r.verse}-${r.verseEnd}`).join(',');
  useEffect(() => {
    let live = true;
    setParts(null);
    setErr(false);
    const one = (r: Ref, by: string) => getPassage(by, r.book, r.chapter, r.verse, r.verseEnd);
    Promise.all(refs.map((r) => one(r, tr).catch((e) => (tr !== 'BSB' ? one(r, 'BSB') : Promise.reject(e)))))
      .then((vs) => live && setParts(vs.map((verses, i) => ({ ref: refs[i], verses }))))
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [tr, sig]);
  return { parts, err };
}
