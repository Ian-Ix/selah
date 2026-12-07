import { useEffect, useState } from 'react';
import { getPassage, type Verse } from '../lib/api';
import { formatRef, parseRef } from '../lib/refs';
import { useStore } from '../store';
import { TRANSLATIONS } from '../data/sources';
import { BOOK_BY_ID } from '../data/books';
import { IconArrow } from './Icons';

/** Loads and shows a passage in the current translation, with a "Read in context" jump. */
export function Excerpt({ refStr, note, max = 4, jumpLabel = 'Read in context', onJump }: { refStr: string; note?: string; max?: number; jumpLabel?: string; onJump?: () => void }) {
  const translation = useStore((s) => s.translation);
  const keys = useStore((s) => s.keys);
  const openRef = useStore((s) => s.openRef);
  const [verses, setVerses] = useState<Verse[] | null>(null);
  // Which translation actually supplied the text (a failed licensed one falls back to the BSB).
  const [served, setServed] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  const ref = parseRef(refStr);

  // Fall back to BSB if the chosen translation does not cover this testament, or needs a key that isn't set.
  const t = TRANSLATIONS.find((x) => x.id === translation);
  const testament = BOOK_BY_ID[ref.book]?.testament;
  const tr =
    (t?.otOnly && testament === 'NT') || (t?.ntOnly && testament === 'OT') || (t?.provider && !keys[t.provider]) ? 'BSB' : translation;

  useEffect(() => {
    let live = true;
    setVerses(null);
    setErr(false);
    const from = ref.verse ?? 1;
    const to = ref.verseEnd ?? (ref.verse ? ref.verse : 3);
    getPassage(tr, ref.book, ref.chapter, from, to)
      .then((v) => ({ v, by: tr }))
      .catch((e) => (tr !== 'BSB' ? getPassage('BSB', ref.book, ref.chapter, from, to).then((v) => ({ v, by: 'BSB' })) : Promise.reject(e)))
      .then(({ v, by }) => {
        if (!live) return;
        setVerses(v);
        setServed(by);
      })
      .catch(() => live && setErr(true));
    return () => {
      live = false;
    };
  }, [tr, refStr]);

  const shown = verses?.slice(0, max) ?? [];
  return (
    <div className="excerpt">
      {note && <div style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 4 }}>{note}</div>}
      <div className="excerpt-text">
        {err && <span className="muted">Couldn’t load this passage. Check your connection.</span>}
        {!verses && !err && (
          <>
            <div className="skeleton" style={{ width: '92%', marginBottom: 8 }} />
            <div className="skeleton" style={{ width: '70%' }} />
          </>
        )}
        {shown.map((v) => (
          <span key={v.number}>
            {shown.length > 1 && <sup>{v.number}</sup>}
            {v.text}{' '}
          </span>
        ))}
        {verses && verses.length > max && <span className="muted">…</span>}
      </div>
      <div className="excerpt-foot">
        <span className="excerpt-ref">{formatRef(ref)}{t?.provider && served === translation ? ` (${t.short})` : ''}</span>
        <button className="link-btn" onClick={() => { onJump?.(); openRef(ref); }}>
          {jumpLabel} <IconArrow />
        </button>
      </div>
    </div>
  );
}
