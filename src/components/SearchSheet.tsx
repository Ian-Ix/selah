import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { PEOPLE } from '../data/people';
import { PLACES } from '../data/places';
import { GROUPS } from '../data/groups';
import { BOOKS } from '../data/books';
import { ERA_BY_ID } from '../data/eras';
import { formatRef, parseHumanRef, parseRef } from '../lib/refs';
import { highlight, searchVerses, type VerseHit } from '../lib/verseSearch';
import { loadAllPeople, usePeopleIndex } from '../data/peopleAll';
import { IconClose, IconSearch } from './Icons';

type Hit =
  | { kind: 'ref'; label: string; sub: string; go: () => void }
  | { kind: 'book' | 'person' | 'place' | 'group'; label: string; sub: string; color: string; go: () => void };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * One box for everything: a reference ("John 3:16", "1 chr 1"), a book, anyone, anywhere or any
 * people the Bible names, under any translation's spelling ("Sheth" finds Seth), and words or a
 * phrase from the text itself, which open the verse in the reader.
 */
export function SearchSheet({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const openRef = useStore((s) => s.openRef);
  const goChapter = useStore((s) => s.goChapter);
  const setView = useStore((s) => s.setView);
  const showIn = useStore((s) => s.showIn);
  const version = usePeopleIndex();
  const [verses, setVerses] = useState<{ q: string; hits: VerseHit[]; total: number } | null>(null);
  const [verseState, setVerseState] = useState<'idle' | 'loading' | 'error'>('idle');

  // Words in the text, a moment after typing stops (the text loads the first time).
  useEffect(() => {
    const query = q.trim();
    if (query.length < 3 || (/\d/.test(query) && parseHumanRef(query))) {
      setVerses(null);
      return;
    }
    let live = true;
    setVerseState('loading');
    const t = setTimeout(() => {
      searchVerses(query)
        .then((r) => {
          if (!live) return;
          setVerses({ q: query, ...r });
          setVerseState('idle');
        })
        .catch(() => live && setVerseState('error'));
    }, 160);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const openVerse = (ref: string) => {
    const r = parseRef(ref);
    openRef(r);
    onClose();
  };

  useEffect(() => {
    loadAllPeople();
    const t = setTimeout(() => input.current?.focus(), 60);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', key);
    };
  }, [onClose]);

  const hits = useMemo<Hit[]>(() => {
    const s = norm(q.trim());
    if (s.length < 2) return [];
    const done = (f: () => void) => () => {
      f();
      onClose();
    };
    const out: Hit[] = [];
    // A reference, when the query has a chapter number in it.
    const ref = /\d\s*$|\d\s*[:.]/.test(s) ? parseHumanRef(q) : null;
    if (ref) out.push({ kind: 'ref', label: formatRef(ref), sub: 'Open in the reader', go: done(() => openRef(ref)) });

    const score = (names: string[]) => {
      let best = 0;
      for (const n of names) {
        const t = norm(n);
        const v = t === s ? 4 : t.startsWith(s) ? 3 : t.split(/[\s-]/).some((w) => w.startsWith(s)) ? 2 : t.includes(s) ? 1 : 0;
        if (v > best) best = v;
      }
      return best;
    };
    const ranked: { hit: Hit; score: number; weight: number }[] = [];
    for (const b of BOOKS) {
      const sc = score([b.name]);
      if (sc) ranked.push({ score: sc + 1, weight: 1e6, hit: { kind: 'book', label: b.name, sub: `Book · ${b.chapters} chapters`, color: 'var(--accent)', go: done(() => { goChapter(b.id, 1); setView('read'); }) } });
    }
    for (const g of GROUPS) {
      const sc = score([g.name, ...g.forms]);
      if (sc) ranked.push({ score: sc, weight: 5e5, hit: { kind: 'group', label: g.name, sub: `People group · ${ERA_BY_ID[g.era].name}`, color: 'var(--group)', go: done(() => showIn(g.map ? 'map' : useStore.getState().view, { kind: 'group', id: g.id })) } });
    }
    for (const p of PEOPLE) {
      const names = [p.name, ...(p.aliases ?? []), ...(p.names ?? []), ...(p.alt ?? []).map((a) => a[0])];
      const sc = score(names);
      if (!sc) continue;
      const via = sc && score([p.name]) < sc ? names.find((n) => score([n]) === sc) : null;
      const where = p.minor ? p.refs[0] && formatRef(p.refs[0]) : ERA_BY_ID[p.era].name;
      ranked.push({
        score: sc,
        weight: (p.minor ? 0 : 1e4) + (p.n ?? 0),
        hit: { kind: 'person', label: p.name, sub: `Person${via && via !== p.name ? ` · also ${via}` : ''} · ${where}`, color: 'var(--person)', go: done(() => showIn('people', { kind: 'person', id: p.id })) },
      });
    }
    for (const pl of PLACES) {
      const sc = score([pl.name, ...(pl.aliases ?? [])]);
      if (!sc) continue;
      ranked.push({
        score: sc,
        weight: (pl.minor ? 0 : 1e4) + pl.refs.length,
        hit: { kind: 'place', label: pl.name, sub: `Place${pl.modern ? ` · ${pl.modern}` : ''}`, color: 'var(--place)', go: done(() => showIn(pl.unlocated ? 'read' : 'map', { kind: 'place', id: pl.id })) },
      });
    }
    ranked.sort((a, b) => b.score - a.score || b.weight - a.weight);
    return [...out, ...ranked.slice(0, 40).map((r) => r.hit)];
  }, [q, version, onClose, openRef, goChapter, setView, showIn]);

  return (
    <motion.div className="search-sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onClick={onClose}>
      <motion.div
        className="search-box glass"
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -10, opacity: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="search-field">
          <IconSearch />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              if (hits[0]) hits[0].go();
              else if (verses?.hits[0]) openVerse(verses.hits[0].ref);
            }}
            placeholder="Words, a verse, book, person or place"
            aria-label="Search"
            enterKeyHint="go"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="icon-btn" onClick={onClose} aria-label="Close search"><IconClose /></button>
        </div>
        {q.trim().length >= 2 && (() => {
          const shown = verses && verses.hits.length ? hits.slice(0, hits[0]?.kind === 'ref' ? 1 : 6) : hits;
          const verseHits = verses && verses.q === q.trim() ? verses : null;
          const nothing = !shown.length && verseState === 'idle' && (!verseHits || !verseHits.hits.length) && (q.trim().length >= 3 || !hits.length);
          return (
            <div className="search-results scroll-y">
              {shown.map((h, i) => (
                <button key={i} className="search-hit" onClick={h.go}>
                  <span className="dot" style={{ background: h.kind === 'ref' ? 'var(--gold)' : h.color }} />
                  <span className="search-label">{h.label}</span>
                  <span className="search-sub">{h.sub}</span>
                </button>
              ))}
              {verseHits && verseHits.hits.length > 0 && (
                <>
                  <div className="search-sec">
                    In the text · {verseHits.total.toLocaleString()} verse{verseHits.total === 1 ? '' : 's'}
                    {verseHits.total > verseHits.hits.length ? ` (first ${verseHits.hits.length})` : ''} · BSB
                  </div>
                  {verseHits.hits.map((v) => (
                    <button key={v.ref} className="search-verse" onClick={() => openVerse(v.ref)}>
                      <span className="search-vref">{formatRef(v.ref)}</span>
                      <span className="search-vtext">
                        {highlight(v.text, verseHits.q).map((p, i) => (p.mark ? <mark key={i}>{p.text}</mark> : <span key={i}>{p.text}</span>))}
                      </span>
                    </button>
                  ))}
                </>
              )}
              {verseState === 'loading' && !verseHits && <div className="search-empty">Searching the text…</div>}
              {verseState === 'error' && <div className="search-empty">The text could not be searched just now (are you offline?).</div>}
              {nothing && <div className="search-empty">Nothing found for “{q.trim()}”.</div>}
            </div>
          );
        })()}
        {q.trim().length < 2 && <div className="search-empty">Try “John 3:16”, “love is patient”, “Sheth”, “Amorites” or “Bethel”.</div>}
      </motion.div>
    </motion.div>
  );
}
