import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { getPassage, type Verse } from '../lib/api';
import { formatRef, parseRef } from '../lib/refs';
import { BOOK_BY_ID } from '../data/books';
import { TRANSLATIONS } from '../data/sources';
import { IconArrow } from './Icons';

export interface VerseTipState {
  ref: string;
  rect: DOMRect;
  /** What to call the passage, if not by `ref` alone (a range that runs into the next chapter). */
  title?: string;
  /** One more button, beside the one that opens the chapter. */
  action?: { label: string; run: () => void };
}

/** The text a verse link in a note points to, with a way to read its whole chapter. */
export function VerseTip({ tip, onClose }: { tip: VerseTipState; onClose: () => void }) {
  const r = parseRef(tip.ref);
  const translation = useStore((s) => s.translation);
  const openRef = useStore((s) => s.openRef);
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    const t = TRANSLATIONS.find((x) => x.id === translation);
    const nt = BOOK_BY_ID[r.book]?.testament === 'NT';
    const tr = t?.provider || (t?.otOnly && nt) || (t?.ntOnly && !nt) ? 'BSB' : translation;
    getPassage(tr, r.book, r.chapter, r.verse, r.verseEnd)
      .catch(() => getPassage('BSB', r.book, r.chapter, r.verse, r.verseEnd))
      .then((v) => live && setVerses(v))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [tip.ref, translation]);

  // Closes on a tap or click anywhere else, or Escape.
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest?.('.vlink, .cref')) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const { rect } = tip;
  const W = Math.min(340, window.innerWidth - 24);
  const left = Math.max(12, Math.min(rect.left + rect.width / 2 - W / 2, window.innerWidth - W - 12));
  // On whichever side of the link has more room, counting a phone's keyboard.
  const vv = window.visualViewport;
  const top = vv?.offsetTop ?? 0;
  const below = rect.top - top < top + (vv?.height ?? window.innerHeight) - rect.bottom;
  // A long passage scrolls inside the card, which never runs off the screen.
  const maxHeight = Math.max(170, (below ? top + (vv?.height ?? window.innerHeight) - rect.bottom : rect.top - top) - 20);
  const style = below ? { left, top: rect.bottom + 8, maxHeight } : { left, bottom: document.documentElement.clientHeight - rect.top + 8, maxHeight };
  const text = verses?.map((v) => (verses.length > 1 ? `${v.number} ${v.text}` : v.text)).join(' ') ?? '';
  const chapterName = formatRef({ book: r.book, chapter: r.chapter });

  return createPortal(
    <motion.div
      ref={box}
      className="tip verse-tip"
      style={style}
      initial={{ opacity: 0, y: below ? -6 : 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="tip-kind"><span className="dot" style={{ background: 'var(--accent)' }} />{r.verse ? 'Verse' : 'Chapter'}</div>
      <h4>{tip.title ?? formatRef(r)}</h4>
      {failed ? <p className="muted">Couldn’t load this verse.</p> : verses ? <p>{text.length > 700 ? `${text.slice(0, 700)}…` : text || 'No such verse in this chapter.'}</p> : <div className="skeleton" style={{ height: 40, margin: '8px 0 14px' }} />}
      <div className="tip-actions">
        <button className="btn" onClick={() => { openRef(r); onClose(); }}>Read {chapterName} <IconArrow /></button>
        {tip.action && <button className="btn" onClick={() => { tip.action!.run(); onClose(); }}>{tip.action.label}</button>}
      </div>
    </motion.div>, document.body
  );
}
