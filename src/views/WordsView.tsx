import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { LEXICON } from '../data/lexicon';
import { WordStudy } from '../components/WordStudy';
import { IconChevronL, IconSearch } from '../components/Icons';
import { getIndex, type IndexRow } from '../lib/words';

/** Lowercase, without accents, breathings or vowel points, so "agape" finds ἀγάπη. */
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05C7\u02BC\u02BE\u02BF\u2019'\u00B7]/g, '').toLowerCase();

export function WordsView() {
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  // The open study is kept in the store, so Back and Forward can return to it.
  const word = useStore((s) => s.word);
  const setSel = useStore((s) => s.setWord);
  const sel = word ?? (focus?.kind === 'word' ? focus.id : null);
  const [q, setQ] = useState('');
  const [lang, setLang] = useState<'all' | 'Hebrew' | 'Greek'>('all');

  // A word opened from elsewhere (e.g. "related words") lands here.
  useEffect(() => {
    if (focus?.kind === 'word') {
      setSel(focus.id);
      peek(null);
    }
  }, [focus]);

  const s = q.trim().toLowerCase();
  const list = LEXICON.filter((l) => (lang === 'all' || l.lang === lang) && (!s || [l.translit, l.gloss, l.id, l.lemma, ...l.triggers].join(' ').toLowerCase().includes(s)));

  // Every Hebrew and Greek word, loaded the first time someone searches.
  const [index, setIndex] = useState<IndexRow[] | null>(null);
  useEffect(() => {
    if (s && !index) getIndex().then(setIndex).catch(() => {});
  }, [s, index]);
  const folded = useMemo(() => index?.map((r) => [r[0].toLowerCase(), fold(r[1]), fold(r[2]), r[3].toLowerCase(), r[5] ?? ''] as const), [index]);
  const all = useMemo(() => {
    if (!s || !index || !folded) return [];
    const f = fold(s);
    const num = /^[hg]?\d+$/.test(s) ? s : null;
    const shown = new Set(list.map((l) => l.id));
    const hits: [IndexRow, number][] = [];
    index.forEach((r, i) => {
      if (shown.has(r[0])) return;
      if (lang === 'Hebrew' && r[0][0] !== 'H') return;
      if (lang === 'Greek' && r[0][0] !== 'G') return;
      const [id, lemma, xlit, gloss, renders] = folded[i];
      const rendered = renders.split('|');
      let score = -1;
      if (num) score = id === num || id.slice(1) === num ? 3 : -1;
      else if (gloss === s || xlit === f || lemma === f) score = 2;
      else if (gloss.split(/[^a-z]+/).includes(s) || rendered.some((x) => x === s || x.split(' ').includes(s))) score = 1;
      else if (gloss.includes(s) || xlit.includes(f) || lemma.includes(f) || renders.includes(s)) score = 0;
      if (score >= 0) hits.push([r, score]);
    });
    hits.sort((a, b) => b[1] - a[1] || b[0][4] - a[0][4]);
    return hits.slice(0, 80).map((h) => h[0]);
  }, [s, index, folded, lang, list]);

  return (
    <div className={`words ${sel ? 'has-sel' : ''}`}>
      <div className="words-list scroll-y">
        <h1>Word studies</h1>
        <label className="search" style={{ marginBottom: 10 }}>
          <IconSearch />
          <input placeholder="English, Hebrew, Greek or Strong’s" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <div className="refchips" style={{ marginBottom: 10 }}>
          {(['all', 'Hebrew', 'Greek'] as const).map((l) => (
            <button key={l} className="chip" aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'all' ? 'Both' : l}</button>
          ))}
        </div>
        {!s && <div className="label" style={{ margin: '4px 2px 6px' }}>Featured studies · or search any of 14,000 words</div>}
        {list.map((l) => (
          <button key={l.id} className={`word-item ${sel === l.id ? 'on' : ''}`} onClick={() => setSel(l.id)}>
            <span className="l" lang={l.lang === 'Greek' ? 'grc' : 'he'}>{l.lemma}</span>
            <span className="t">{l.translit}</span>
            <span className="g">{l.gloss.split(',')[0]}</span>
          </button>
        ))}
        {s && !index && <div className="skeleton" style={{ margin: '10px 0' }} />}
        {all.map((r) => (
          <button key={r[0]} className={`word-item ${sel === r[0] ? 'on' : ''}`} onClick={() => setSel(r[0])}>
            <span className="l" lang={r[0][0] === 'G' ? 'grc' : 'he'}>{r[1]}</span>
            <span className="t">{r[2]}</span>
            <span className="g">{r[3]}<span className="muted"> · {r[0]}{r[4] ? ` · ${r[4].toLocaleString('en-US')}×` : ''}</span></span>
          </button>
        ))}
        {s && index && list.length + all.length === 0 && <p className="muted" style={{ fontSize: 13 }}>No words match “{q}”.</p>}
      </div>
      <div className="word-detail scroll-y">
        <AnimatePresence mode="wait">
          {sel ? (
            <motion.div key={sel} className="word-detail-inner" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              <button className="btn ghost word-back" onClick={() => setSel(null)}><IconChevronL /> All words</button>
              <WordStudy id={sel} />
            </motion.div>
          ) : (
            <motion.div key="empty" className="word-detail-inner" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="serif" style={{ fontSize: 44, fontWeight: 500, margin: '0 0 8px' }}>The words beneath the words</h2>
              <p className="serif" style={{ fontSize: 20, color: 'var(--ink-2)', maxWidth: 560 }}>
                Choose a Hebrew or Greek word to see its range of meaning and how the same word is used in other passages, often with surprising differences.
                Search any of the 14,000 words of the Hebrew and Greek Bible, or in the reader turn on Original words and click any word.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
