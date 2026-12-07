import { BOOKS, BOOK_BY_ID } from '../data/books';

export interface Ref {
  book: string;
  chapter: number;
  verse?: number;
  verseEnd?: number;
}

/** Parses canonical refs like "JHN 3:16", "GEN 12:1-3", "PSA 23". */
export function parseRef(s: string): Ref {
  const m = s.trim().match(/^([1-3]?[A-Z]{2,3})\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) throw new Error(`Bad ref: ${s}`);
  return {
    book: m[1],
    chapter: Number(m[2]),
    verse: m[3] ? Number(m[3]) : undefined,
    verseEnd: m[4] ? Number(m[4]) : m[3] ? Number(m[3]) : undefined,
  };
}

export function formatRef(r: Ref | string): string {
  const ref = typeof r === 'string' ? parseRef(r) : r;
  const name = BOOK_BY_ID[ref.book]?.name ?? ref.book;
  const one = BOOK_BY_ID[ref.book]?.chapters === 1;
  if (ref.verse === undefined) return `${name} ${ref.chapter}`;
  const v = ref.verseEnd && ref.verseEnd !== ref.verse ? `${ref.verse}–${ref.verseEnd}` : `${ref.verse}`;
  return one ? `${name} ${v}` : `${name} ${ref.chapter}:${v}`;
}

const NAME_INDEX: { key: string; id: string }[] = BOOKS.flatMap((b) => {
  const keys = new Set([b.name.toLowerCase(), b.name.toLowerCase().replace(/\s/g, ''), b.id.toLowerCase()]);
  if (b.id === 'PSA') keys.add('psalm');
  if (b.id === 'SNG') { keys.add('song of solomon'); keys.add('song'); }
  if (b.id === 'JHN') keys.add('jn');
  if (b.id === 'PHP') keys.add('phil');
  if (b.id === 'PHM') keys.add('philem');
  return [...keys].map((key) => ({ key, id: b.id }));
});

/** Parses free text like "john 3:16", "1 cor 13", "Gen 1". Returns null if unrecognized. */
export function parseHumanRef(input: string): Ref | null {
  const m = input.trim().toLowerCase().match(/^([1-3]?\s*[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:.]\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
  if (!m) return null;
  const name = m[1].replace(/\./g, '').replace(/\s+/g, ' ').trim();
  const compact = name.replace(/\s/g, '');
  const hit =
    NAME_INDEX.find((n) => n.key === name || n.key === compact) ??
    NAME_INDEX.find((n) => n.key.startsWith(compact) && compact.length >= 2) ??
    NAME_INDEX.find((n) => n.key.replace(/\s/g, '').startsWith(compact) && compact.length >= 2);
  if (!hit) return null;
  const book = BOOK_BY_ID[hit.id];
  const chapter = Math.min(Math.max(Number(m[2] ?? 1), 1), book.chapters);
  const verse = m[3] ? Number(m[3]) : undefined;
  return { book: book.id, chapter, verse, verseEnd: m[4] ? Number(m[4]) : verse };
}

/** True if (book, chapter) falls inside one of the context specs ("MAT", "MAT:1", "MAT:1-2"). */
export function inContext(specs: string[], book: string, chapter: number): boolean {
  return specs.some((s) => {
    const [b, ch] = s.split(':');
    if (b !== book) return false;
    if (!ch) return true;
    const [a, z] = ch.split('-').map(Number);
    return chapter >= a && chapter <= (z ?? a);
  });
}
