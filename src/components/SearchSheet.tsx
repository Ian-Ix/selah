import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { PEOPLE } from '../data/people';
import { PLACES } from '../data/places';
import { GROUPS } from '../data/groups';
import { BOOKS } from '../data/books';
import { ERA_BY_ID } from '../data/eras';
import { formatRef, parseHumanRef } from '../lib/refs';
import { loadAllPeople, usePeopleIndex } from '../data/peopleAll';
import { IconClose, IconSearch } from './Icons';

type Hit =
  | { kind: 'ref'; label: string; sub: string; go: () => void }
  | { kind: 'book' | 'person' | 'place' | 'group'; label: string; sub: string; color: string; go: () => void };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * One box for everything: a reference ("John 3:16", "1 chr 1"), a book, or anyone, anywhere or any
 * people the Bible names, under any translation's spelling ("Sheth" finds Seth).
 */
export function SearchSheet({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const openRef = useStore((s) => s.openRef);
  const goChapter = useStore((s) => s.goChapter);
  const setView = useStore((s) => s.setView);
  const showIn = useStore((s) => s.showIn);
  const version = usePeopleIndex();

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
            onKeyDown={(e) => e.key === 'Enter' && hits[0]?.go()}
            placeholder="A verse, book, person, place or people"
            aria-label="Search"
            enterKeyHint="go"
            autoComplete="off"
            spellCheck={false}
          />
          <button className="icon-btn" onClick={onClose} aria-label="Close search"><IconClose /></button>
        </div>
        {q.trim().length >= 2 && (
          <div className="search-results scroll-y">
            {hits.length ? (
              hits.map((h, i) => (
                <button key={i} className="search-hit" onClick={h.go}>
                  <span className="dot" style={{ background: h.kind === 'ref' ? 'var(--gold)' : h.color }} />
                  <span className="search-label">{h.label}</span>
                  <span className="search-sub">{h.sub}</span>
                </button>
              ))
            ) : (
              <div className="search-empty">Nothing found for “{q.trim()}”.</div>
            )}
          </div>
        )}
        {q.trim().length < 2 && <div className="search-empty">Try “John 3:16”, “Ruth”, “Sheth”, “Amorites” or “Bethel”.</div>}
      </motion.div>
    </motion.div>
  );
}
