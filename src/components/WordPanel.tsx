import { useEffect, useMemo, useState } from 'react';
import { BOOK_BY_ID } from '../data/books';
import { alignBsb, getChapterWords, getEntry, getParsing, matchByLexicon, matchWord, type LexEntry, type Tok } from '../lib/words';
import { WordStudy } from './WordStudy';
import { IconChevronL } from './Icons';

/** A word chosen in the reader's "Original words" mode. */
export interface WordSel {
  book: string;
  chapter: number;
  verse: number;
  translation: string;
  /** The verse as shown, the word clicked, and its place among the verse's words. */
  text: string;
  word: string;
  index: number;
  count: number;
}

/** The tokens behind a chosen word, or null when the English has no single counterpart. */
export async function tokensFor(sel: WordSel, toks: Tok[]): Promise<number[] | null> {
  if (sel.translation === 'BSB') return alignBsb(sel.text, toks)[sel.index] ?? null;
  const direct = matchWord(sel.word, sel.index, sel.count, toks);
  if (direct) return direct;
  const ids = [...new Set(toks.map((t) => t[1]).filter(Boolean))];
  const entries: Record<string, LexEntry | null> = {};
  await Promise.all(ids.map((id) => getEntry(id).then((e) => (entries[id] = e)).catch(() => (entries[id] = null))));
  return matchByLexicon(sel.word, sel.index, sel.count, toks, entries);
}

const shownEnglish = (e: string) => (e === '-' ? '—' : e === 'vvv' ? '→' : /^[.\s]+$/.test(e) ? '…' : e.replace(/[,;:.!?—–]+$/, ''));

/** The verse word by word in the original language, with the chosen word's lexicon entry below. */
export function WordPanel({ sel }: { sel: WordSel }) {
  const [toks, setToks] = useState<Tok[] | null | undefined>(undefined);
  const [parsing, setParsing] = useState<[string, string][]>([]);
  const [chosen, setChosen] = useState<number[] | null>(null);
  const [stack, setStack] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    setToks(undefined);
    Promise.all([getChapterWords(sel.book, sel.chapter), getParsing()])
      .then(async ([ch, p]) => {
        const t = ch[sel.verse] ?? null;
        const c = t ? await tokensFor(sel, t) : null;
        if (!live) return;
        setToks(t);
        setParsing(p);
        setChosen(c);
        setStack([]);
      })
      .catch(() => live && setToks(null));
    return () => {
      live = false;
    };
  }, [sel]);

  const order = useMemo(() => (toks ? toks.map((t, i) => [t, i] as const).sort((a, b) => a[0][5] - b[0][5]) : []), [toks]);
  const ot = BOOK_BY_ID[sel.book]?.testament === 'OT';
  const ref = `${BOOK_BY_ID[sel.book]?.name} ${BOOK_BY_ID[sel.book]?.chapters === 1 ? '' : `${sel.chapter}:`}${sel.verse}`;

  if (toks === undefined)
    return (
      <div>
        <div className="skeleton" style={{ height: 60, marginBottom: 16 }} />
        <div className="skeleton" style={{ marginBottom: 8 }} />
        <div className="skeleton" style={{ width: '70%' }} />
      </div>
    );
  if (toks === null) return <p className="muted">Couldn’t load the original-language words for {ref}. Check your connection.</p>;

  // The entries to show: the chosen word(s), skipping words with no dictionary number.
  const entries = (chosen ?? []).filter((i) => toks[i][1]);
  const current = stack[stack.length - 1];

  return (
    <div>
      <div className="wp-head">
        <span className="wp-ref">{ref}</span>
        <span className="muted">{ot ? (toks.some((t) => t[6]) ? 'Hebrew & Aramaic' : 'Hebrew') : 'Greek'} · tap a word</span>
      </div>
      <div className={`ilin ${ot ? 'rtl' : ''}`} dir={ot ? 'rtl' : undefined}>
        {order.map(([t, i]) => (
          <button
            key={i}
            className={`il ${chosen?.includes(i) ? 'on' : ''} ${t[1] ? '' : 'none'}`}
            onClick={() => {
              setChosen([i]);
              setStack([]);
            }}
            title={t[4] >= 0 ? parsing[t[4]]?.[1] : undefined}
          >
            <span className={`il-o ${ot ? '' : 'greek'}`}>{t[2]}</span>
            <span className="il-t" dir="ltr">{t[3]}</span>
            <span className="il-e" dir="ltr">{shownEnglish(t[0])}</span>
            {t[1] && <span className="il-s" dir="ltr">{t[1]}</span>}
          </button>
        ))}
      </div>

      {chosen === null && (
        <p className="wp-note">
          {sel.translation === 'BSB'
            ? `“${sel.word}” has no single ${ot ? 'Hebrew' : 'Greek'} counterpart here: the translation supplies it. Choose a word above.`
            : `“${sel.word}” couldn’t be matched to a ${ot ? 'Hebrew' : 'Greek'} word automatically (the word-by-word data follows the BSB’s wording). Choose a word above.`}
        </p>
      )}

      {current ? (
        <>
          <button className="btn ghost wp-back" onClick={() => setStack((s) => s.slice(0, -1))}>
            <IconChevronL /> Back
          </button>
          <WordStudy id={current} compact onOpen={(id) => setStack((s) => [...s, id])} />
        </>
      ) : (
        entries.map((i) => {
          const t = toks[i];
          return (
            <div key={i} className="wp-entry">
              <WordStudy
                id={t[1]}
                compact
                form={{ original: t[2], translit: t[3], english: /^[—→…]$/.test(shownEnglish(t[0])) ? '' : shownEnglish(t[0]), parsing: t[4] >= 0 ? parsing[t[4]] : undefined }}
                onOpen={(id) => setStack((s) => [...s, id])}
              />
            </div>
          );
        })
      )}
    </div>
  );
}
