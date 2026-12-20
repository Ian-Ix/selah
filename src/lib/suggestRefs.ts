import { BOOKS, BOOK_BY_ID, type Book } from '../data/books';
import { formatRef, parseHumanRef } from './refs';

export interface Suggestion {
  label: string;
  /** A finished reference: choosing it makes the link. */
  ref?: string;
  /** Only a book so far: choosing it writes the name and waits for the chapter. */
  fill?: string;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Letters added, dropped, changed or swapped to turn one word into the other. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** The letters of `short` in order inside `long`, starting alike: "mt" in "matthew", "1pt" in "1peter". */
function abbreviates(short: string, long: string): boolean {
  const start = /^[1-3]/.test(short) ? 2 : 1;
  if (short.length < start + 1 || short.slice(0, start) !== long.slice(0, start)) return false;
  let i = 0;
  for (const c of long) if (c === short[i]) i++;
  return i === short.length;
}

/** The books a typed name could mean, best first: the start of a name, then a usual abbreviation,
 *  then a misspelling ("jhon", "phillipians", "revelations"). */
function booksFor(name: string): Book[] {
  const c = squash(name);
  const found = BOOKS.filter((b) => squash(b.name).startsWith(c) || b.id.toLowerCase() === c);
  const alias = c === 'jo' ? BOOK_BY_ID.JHN : BOOK_BY_ID[parseHumanRef(name)?.book ?? ''];
  if (alias && (c === 'jo' || !found.includes(alias))) found.unshift(alias);
  if (found.length) return [...new Set(found)];
  // Past here only single words count, or ordinary writing after a slash would turn into books.
  if (/[a-z]\s+[a-z]/.test(name)) return [];
  if (c.length <= 5) {
    const short = BOOKS.filter((b) => abbreviates(c, squash(b.name)));
    if (short.length) return short;
  }
  const allow = c.length < 4 ? 0 : c.length < 6 ? 1 : c.length < 9 ? 2 : 3;
  return BOOKS
    .filter((b) => /^[1-3]/.test(b.name) === /^[1-3]/.test(c) && (!/^[1-3]/.test(c) || b.name[0] === c[0]))
    .map((b) => {
      const n = squash(b.name);
      return { b, d: Math.min(distance(c, n), distance(c, n.slice(0, c.length)) + 0.5) };
    })
    .filter((x) => x.d <= allow)
    .sort((x, y) => x.d - y.d)
    .map((x) => x.b);
}

/** What "/…" might mean: a verse of the note's own chapter (/16), a chapter and verse of its book
 *  (/3:16), or any book, chapter and verse (/john 3:16). */
export function suggestRefs(q: string, here: { book: string; chapter: number }): Suggestion[] {
  const s = q.trim().toLowerCase().replace(/[–—]/g, '-');
  if (!s) return [];
  const own = s.match(/^(?:(\d+)\s*:\s*)?(\d+)(?:\s*-\s*(\d+)?)?$/);
  if (own) {
    const ch = own[1] ? Number(own[1]) : here.chapter;
    if (ch < 1 || ch > BOOK_BY_ID[here.book].chapters || Number(own[2]) < 1) return [];
    const ref = `${here.book} ${ch}:${Number(own[2])}${own[3] ? `-${Number(own[3])}` : ''}`;
    return [{ label: formatRef(ref), ref }];
  }
  const m = s.match(/^([1-3]?\s*[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:.]\s*(\d+)?(?:\s*-\s*(\d+)?)?)?$/);
  if (!m) return [];
  const name = m[1].replace(/\./g, '').replace(/\s+/g, ' ').trim();
  return booksFor(name).slice(0, 6).flatMap((b): Suggestion[] => {
    if (!m[2]) return [{ label: b.name, fill: `${b.name} ` }];
    const ch = Number(m[2]);
    // One-chapter books are cited by verse alone ("Jude 5").
    if (b.chapters === 1 && !m[3]) {
      const ref = `${b.id} 1:${ch}`;
      return [{ label: formatRef(ref), ref }];
    }
    if (ch < 1 || ch > b.chapters) return [];
    const ref = `${b.id} ${ch}${m[3] ? `:${m[3]}${m[4] ? `-${m[4]}` : ''}` : ''}`;
    return [{ label: formatRef(ref), ref }];
  });
}

/**
 * How much of "/…" is a reference that has been typed past: "john 3:16 " or "john 3:16, and". Null
 * while it could still grow, so "1 " waits in case it is "1 Corinthians".
 */
export function finishedRef(q: string, here: { book: string; chapter: number }): string | null {
  const s = q.replace(/[–—]/g, '-').toLowerCase();
  const book = '[1-3]?\\s*[a-z][a-z .]*?\\s*';
  const m =
    s.match(new RegExp(`^(?:${book})?\\d+\\s*[:.]\\s*\\d+(?:-\\d+)?(?=[^\\d-])`)) ??
    s.match(new RegExp(`^${book}\\d+(?=[^\\d:.-]|[.:][^\\d]*\\s)`)) ??
    s.match(/^\d+(?:-\d+)?(?=[^\d:.-]|[.:][^\d]*\s)/);
  if (!m || !suggestRefs(m[0], here)[0]?.ref) return null;
  // A lone 1, 2 or 3 may be the start of a numbered book ("2 cor 14", "2cor"), not a verse here.
  if (/^[1-3]$/.test(m[0])) {
    const rest = s.slice(1);
    if (!rest.trim() && /^\s/.test(rest)) return null;
    const name = s.match(/^([1-3]\s*[a-z][a-z .]*?)\s*(?=\d|$)/)?.[1];
    if (name && booksFor(name.replace(/\./g, '').replace(/\s+/g, ' ').trim()).length) return null;
  }
  return m[0];
}
