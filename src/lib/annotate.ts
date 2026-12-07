import { PEOPLE } from '../data/people';
import { PLACES } from '../data/places';
import { LEXICON } from '../data/lexicon';
import { BOOK_BY_ID } from '../data/books';
import { inContext } from './refs';

export type Target = { kind: 'person' | 'place'; id: string } | { kind: 'word'; id: string };

export interface Segment {
  text: string;
  target?: Target;
}

interface Matcher {
  re: RegExp | null;
  map: Map<string, Target>;
}

const cache = new Map<string, Matcher>();

// Place names that are also personal or tribal names: only link them in these books.
const PLACE_CONTEXT: Record<string, string[]> = {
  Dan: ['JDG:18', '1KI:12', '2KI:10', 'AMO:8'],
};

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildMatcher(book: string, chapter: number, words: boolean, entities: boolean): Matcher {
  const map = new Map<string, Target>();
  const add = (text: string, t: Target, caseInsensitive = false) => {
    if (!map.has(text)) map.set(text, t);
    if (caseInsensitive) {
      const cap = text[0].toUpperCase() + text.slice(1);
      if (!map.has(cap)) map.set(cap, t);
    }
  };

  if (entities) {
    for (const p of PEOPLE) {
      for (const c of p.contextual ?? []) if (inContext(c.in, book, chapter)) add(c.text, { kind: 'person', id: p.id });
      if (!p.ambiguous && !p.contextual?.some((c) => c.text === p.name)) add(p.name, { kind: 'person', id: p.id });
      else if (!p.ambiguous && p.name.includes(' ')) add(p.name, { kind: 'person', id: p.id });
      for (const a of p.aliases ?? []) add(a, { kind: 'person', id: p.id });
    }
    for (const pl of PLACES) {
      for (const n of [pl.name, ...(pl.aliases ?? [])]) {
        const ctx = PLACE_CONTEXT[n];
        if (ctx && !inContext(ctx, book, chapter)) continue;
        add(n, { kind: 'place', id: pl.id });
      }
    }
  }

  if (words) {
    const lang = BOOK_BY_ID[book]?.testament === 'NT' ? 'Greek' : 'Hebrew';
    for (const l of LEXICON) {
      if (l.lang !== lang) continue;
      for (const t of l.triggers) {
        const ci = t === t.toLowerCase();
        add(t, { kind: 'word', id: l.id }, ci);
      }
    }
  }

  const keys = [...map.keys()].sort((a, b) => b.length - a.length);
  const re = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${keys.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'gu') : null;
  return { re, map };
}

export function annotate(text: string, book: string, chapter: number, opts: { words: boolean; entities: boolean }): Segment[] {
  const key = `${book}:${chapter}:${opts.words}:${opts.entities}`;
  let m = cache.get(key);
  if (!m) {
    m = buildMatcher(book, chapter, opts.words, opts.entities);
    cache.set(key, m);
  }
  if (!m.re) return [{ text }];
  const out: Segment[] = [];
  let last = 0;
  m.re.lastIndex = 0;
  for (const hit of text.matchAll(m.re)) {
    const i = hit.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i) });
    out.push({ text: hit[0], target: m.map.get(hit[0]) });
    last = i + hit[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
