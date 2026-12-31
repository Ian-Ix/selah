import { memo, useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import { findRefs, type FoundRef } from '../lib/commentaryRefs';
import { formatRef, type Ref } from '../lib/refs';
import { BOOK_BY_ID } from '../data/books';
import { VerseTip, type VerseTipState } from './VerseTip';

const refString = (r: Ref) => `${r.book} ${r.chapter}${r.verse ? `:${r.verse}${r.verseEnd && r.verseEnd !== r.verse ? `-${r.verseEnd}` : ''}` : ''}`;
const titleOf = (f: FoundRef) => (f.through ? `${BOOK_BY_ID[f.ref.book].name} ${f.ref.chapter}:${f.ref.verse}–${f.through.chapter}:${f.through.verse}` : formatRef(f.ref));

// Several commentaries can be on the page at once, but only one card.
let closeOpenCard: (() => void) | null = null;

/**
 * A commentary's words, with every Bible reference in them live. Tapping one shows the verse in a
 * small card, unless `onOpenHere` takes it (the reader does, for the chapter it has open).
 */
export const CommentaryText = memo(function CommentaryText({ text, book, chapter, onOpenHere, tipAction }: {
  text: string;
  book: string;
  /** The chapter being commented on (none for a book's introduction), which "verse 5" belongs to. */
  chapter?: number;
  /** Shows a reference where it stands instead. False if it can't, and the card opens after all. */
  onOpenHere?: (ref: Ref) => boolean;
  /** One more thing the card can offer for a reference. */
  tipAction?: (ref: Ref) => VerseTipState['action'];
}) {
  const found = useMemo(() => findRefs(text, { book, chapter }), [text, book, chapter]);
  const [tip, setTip] = useState<(VerseTipState & { at: number; el: HTMLElement }) | null>(null);
  useEffect(() => setTip(null), [text]);

  // The card stands beside the reference, so it goes when the text moves under it.
  useEffect(() => {
    if (!tip) return;
    const close = () => setTip(null);
    closeOpenCard = close;
    const scroll = () => {
      if (Math.abs(tip.el.getBoundingClientRect().top - tip.rect.top) > 8) close();
    };
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', close);
      if (closeOpenCard === close) closeOpenCard = null;
    };
  }, [tip]);

  const open = (el: HTMLElement) => {
    const i = Number(el.dataset.cref);
    const f = found[i];
    if (!f) return;
    const same = tip?.at === i;
    closeOpenCard?.();
    if (same || onOpenHere?.(f.ref)) return;
    setTip({ at: i, el, ref: refString(f.ref), rect: el.getBoundingClientRect(), title: titleOf(f), action: tipAction?.(f.ref) });
  };
  const target = (e: { target: EventTarget }) => (e.target as HTMLElement).closest<HTMLElement>('[data-cref]');
  const onClick = (e: MouseEvent) => {
    const el = target(e);
    if (el) open(el);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const el = target(e);
    if (!el || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    open(el);
  };

  const parts: ReactNode[] = [];
  let at = 0;
  found.forEach((f, i) => {
    if (f.start > at) parts.push(text.slice(at, f.start));
    parts.push(
      <span key={i} className={`cref ${tip?.at === i ? 'on' : ''}`} role="button" tabIndex={0} data-cref={i} aria-label={titleOf(f)}>
        {text.slice(f.start, f.end)}
      </span>,
    );
    at = f.end;
  });
  parts.push(text.slice(at));

  return (
    <span onClick={onClick} onKeyDown={onKeyDown}>
      {parts}
      <AnimatePresence>{tip && <VerseTip key={tip.at} tip={tip} onClose={() => setTip(null)} />}</AnimatePresence>
    </span>
  );
});
