import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { LEXICON } from '../data/lexicon';
import { WordStudy } from '../components/WordStudy';
import { IconChevronL, IconSearch } from '../components/Icons';

export function WordsView() {
  const focus = useStore((s) => s.focus);
  const peek = useStore((s) => s.peek);
  const [sel, setSel] = useState<string | null>(() => (focus?.kind === 'word' ? focus.id : null));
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
        {list.map((l) => (
          <button key={l.id} className={`word-item ${sel === l.id ? 'on' : ''}`} onClick={() => setSel(l.id)}>
            <span className="l" lang={l.lang === 'Greek' ? 'grc' : 'he'}>{l.lemma}</span>
            <span className="t">{l.translit}</span>
            <span className="g">{l.gloss.split(',')[0]}</span>
          </button>
        ))}
      </div>
      <div className="word-detail scroll-y">
        <AnimatePresence mode="wait">
          {sel ? (
            <motion.div key={sel} className="word-detail-inner" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              <button className="btn ghost" onClick={() => setSel(null)} style={{ marginLeft: -10, marginBottom: 10 }}><IconChevronL /> All words</button>
              <WordStudy id={sel} />
            </motion.div>
          ) : (
            <motion.div key="empty" className="word-detail-inner" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2 className="serif" style={{ fontSize: 44, fontWeight: 500, margin: '0 0 8px' }}>The words beneath the words</h2>
              <p className="serif" style={{ fontSize: 20, color: 'var(--ink-2)', maxWidth: 560 }}>
                Choose a Hebrew or Greek word to see its range of meaning and how the same word is used in other passages, often with surprising differences.
                In the reader, words with a dotted underline open here.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
