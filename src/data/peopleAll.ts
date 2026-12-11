import { useSyncExternalStore } from 'react';
import { PEOPLE, PERSON_BY_ID, RELATIONS, type Person } from './people';
import type { EraId } from './eras';

// Everyone the Bible names, from src/data/people-all.json (baked by scripts/bake-people.mjs). It is
// about a megabyte, so it loads after the app has started and is merged into PEOPLE, PERSON_BY_ID and
// RELATIONS; components that show people re-render when it arrives (usePeopleIndex).

interface Raw {
  id: string;
  curated?: boolean;
  name: string;
  names?: string[];
  /** Other translations' spellings: [spelling, "KJV ASV …"]. */
  alt?: [string, string][];
  g?: 'M' | 'F';
  era: EraId;
  summary?: string;
  group?: string;
  refs: string[];
  n: number;
  father?: string[];
  mother?: string[];
  partners?: string[];
}
/** For one chapter: [spelling, person id] or, where a spelling must be pinned down, [spelling, id, verses]. */
export type ChapterEntry = [string, string] | [string, string, number[]];

export const CHAPTER_PEOPLE: Record<string, ChapterEntry[]> = {};
export const LAYOUT: Record<string, [number, number]> = {};

let version = 0;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();

export function loadAllPeople() {
  loading ??= import('./people-all.json').then((m) => {
    const data = m.default as unknown as { people: Raw[]; chapters: Record<string, ChapterEntry[]>; layout: Record<string, [number, number]> };
    const relKey = new Set(RELATIONS.map((r) => `${r.from}|${r.type}|${r.to}`));
    const addRel = (from: string, type: 'parent' | 'spouse', to: string) => {
      if (relKey.has(`${from}|${type}|${to}`) || (type === 'spouse' && relKey.has(`${to}|spouse|${from}`))) return;
      relKey.add(`${from}|${type}|${to}`);
      RELATIONS.push({ from, type, to });
    };
    for (const r of data.people) {
      const known = PERSON_BY_ID[r.id];
      if (known) {
        known.n = r.n;
        known.g = r.g;
        known.names = r.names;
        known.alt = r.alt;
      } else {
        const p: Person = { id: r.id, name: r.name, era: r.era, summary: r.summary ?? '', refs: r.refs, minor: true, n: r.n, g: r.g, group: r.group, names: r.names, alt: r.alt };
        PEOPLE.push(p);
        PERSON_BY_ID[p.id] = p;
      }
    }
    for (const r of data.people) {
      for (const f of [...(r.father ?? []), ...(r.mother ?? [])]) if (PERSON_BY_ID[f]) addRel(f, 'parent', r.id);
      for (const s of r.partners ?? []) if (PERSON_BY_ID[s]) addRel(s, 'spouse', r.id);
    }
    Object.assign(CHAPTER_PEOPLE, data.chapters);
    Object.assign(LAYOUT, data.layout);
    version++;
    subs.forEach((f) => f());
  });
  return loading;
}

/** Re-renders when the full index arrives; returns a number that changes when it does. */
export function usePeopleIndex() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => version,
  );
}
export const peopleIndexVersion = () => version;
