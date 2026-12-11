import { PEOPLE } from '../data/people';
import { PLACES, placesInChapter } from '../data/places';
import { inContext } from './refs';
import { CHAPTER_PEOPLE, peopleIndexVersion } from '../data/peopleAll';
import { GROUPS } from '../data/groups';

export type Target = { kind: 'person' | 'place' | 'group'; id: string };

export interface Segment {
  text: string;
  target?: Target;
}

interface Matcher {
  re: RegExp | null;
  map: Map<string, Target>;
  /** Spellings linked only in certain verses (verse → spelling → target). */
  byVerse: Map<number, Map<string, Target>>;
}

const cache = new Map<string, Matcher>();

// Place names that are also personal or tribal names: only link them in these books.
const PLACE_CONTEXT: Record<string, string[]> = {
  Dan: ['JDG:18', '1KI:12', '2KI:10', 'AMO:8'],
};

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildMatcher(book: string, chapter: number, entities: boolean): Matcher {
  const map = new Map<string, Target>();
  const add = (text: string, t: Target, caseInsensitive = false) => {
    if (!map.has(text)) map.set(text, t);
    if (caseInsensitive) {
      const cap = text[0].toUpperCase() + text.slice(1);
      if (!map.has(cap)) map.set(cap, t);
    }
  };

  const byVerse = new Map<number, Map<string, Target>>();
  const verseOnly = new Set<string>();
  if (entities) {
    // Peoples and nations (Amorites, Philistines) first: their names are never a person's.
    for (const g of GROUPS) for (const f of g.forms) add(f, { kind: 'group', id: g.id });
    // Then everyone the full index says this chapter names, by the spelling the BSB uses here: this
    // tells apart the many people who share a name. A spelling two people share in the chapter, or
    // that is also an everyday word, is pinned to the verses that name each.
    for (const [text, id, verses] of CHAPTER_PEOPLE[`${book}:${chapter}`] ?? []) {
      if (!verses) add(text, { kind: 'person', id });
      else {
        verseOnly.add(text);
        for (const v of verses) {
          const m = byVerse.get(v) ?? new Map<string, Target>();
          if (!m.has(text)) m.set(text, { kind: 'person', id });
          byVerse.set(v, m);
        }
      }
    }
    // Then the places the gazetteer says this chapter names. This tells apart places that share
    // a name (the several Ramahs) and a place from a person of the same name in that chapter
    // (Adam the town in Joshua 3). Then people, then the hand-written places wherever they appear.
    for (const pl of placesInChapter(book, chapter)) for (const n of pl.names) add(n, { kind: 'place', id: pl.id });
    for (const p of PEOPLE) {
      // Minor people are linked only where the index says a chapter names them (above): their
      // names are often everyday words elsewhere ("So", "On", "Lot").
      if (p.minor) continue;
      for (const c of p.contextual ?? []) if (inContext(c.in, book, chapter)) add(c.text, { kind: 'person', id: p.id });
      if (!p.ambiguous && !p.contextual?.some((c) => c.text === p.name)) add(p.name, { kind: 'person', id: p.id });
      else if (!p.ambiguous && p.name.includes(' ')) add(p.name, { kind: 'person', id: p.id });
      for (const a of p.aliases ?? []) add(a, { kind: 'person', id: p.id });
    }
    for (const pl of PLACES) {
      if (pl.minor) continue;
      for (const n of [pl.name, ...(pl.aliases ?? [])]) {
        const ctx = PLACE_CONTEXT[n];
        if (ctx && !inContext(ctx, book, chapter)) continue;
        add(n, { kind: 'place', id: pl.id });
      }
    }
  }


  // A spelling pinned to verses is not linked elsewhere in the chapter by a looser rule.
  for (const t of verseOnly) if (map.get(t)?.kind === 'person') map.delete(t);
  const keys = [...new Set([...map.keys(), ...verseOnly])].sort((a, b) => b.length - a.length);
  const re = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${keys.map(escape).join('|')})(?![\\p{L}\\p{N}])`, 'gu') : null;
  return { re, map, byVerse };
}

export function annotate(text: string, book: string, chapter: number, opts: { entities: boolean }, verse = 0): Segment[] {
  const key = `${book}:${chapter}:${opts.entities}:${peopleIndexVersion()}`;
  let m = cache.get(key);
  if (!m) {
    m = buildMatcher(book, chapter, opts.entities);
    cache.set(key, m);
  }
  if (!m.re) return [{ text }];
  const out: Segment[] = [];
  let last = 0;
  m.re.lastIndex = 0;
  for (const hit of text.matchAll(m.re)) {
    const i = hit.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i) });
    const target = m.byVerse.get(verse)?.get(hit[0]) ?? m.map.get(hit[0]);
    out.push(target ? { text: hit[0], target } : { text: hit[0] });
    last = i + hit[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
