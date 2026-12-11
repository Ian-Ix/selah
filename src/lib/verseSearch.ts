// Finding words and phrases in the text of the Bible (the BSB), from public/search/bsb.txt, which
// scripts/bake-search.mjs builds. The file (about 1.3 MB compressed) loads the first time it is needed.

export interface VerseHit {
  ref: string;
  text: string;
  /** The whole phrase, in order, rather than only all of its words. */
  phrase: boolean;
}

let data: Promise<{ refs: string[]; texts: string[]; norm: string[] }> | null = null;

const normalize = (s: string) =>
  ' ' + s.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';

export function loadVerses() {
  return (data ??= fetch(`${import.meta.env.BASE_URL}search/bsb.txt`)
    .then((r) => {
      if (!r.ok) throw new Error(`search text: ${r.status}`);
      return r.text();
    })
    .then((t) => {
      const refs: string[] = [], texts: string[] = [], norm: string[] = [];
      for (const line of t.split('\n')) {
        const i = line.indexOf('\t');
        refs.push(line.slice(0, i));
        texts.push(line.slice(i + 1));
        norm.push(normalize(line.slice(i + 1)));
      }
      return { refs, texts, norm };
    })
    .catch((e) => {
      data = null;
      throw e;
    }));
}

/** The query's words, as matched (lower case, no punctuation). */
export const queryWords = (q: string) => normalize(q).trim().split(' ').filter(Boolean);

/**
 * Verses containing the phrase (first, in Bible order), then verses containing all its words,
 * each as the start of a word ("shepherd" finds "shepherds" but not "sheepshepherd").
 */
export async function searchVerses(q: string, limit = 80): Promise<{ hits: VerseHit[]; total: number }> {
  const words = queryWords(q);
  if (!words.length || (words.length === 1 && words[0].length < 3)) return { hits: [], total: 0 };
  const { refs, texts, norm } = await loadVerses();
  const phrase = ` ${words.join(' ')}`;
  const starts = words.map((w) => ` ${w}`);
  const exact: VerseHit[] = [], loose: VerseHit[] = [];
  for (let i = 0; i < norm.length; i++) {
    const n = norm[i];
    if (n.includes(phrase)) exact.push({ ref: refs[i], text: texts[i], phrase: true });
    else if (words.length > 1 && starts.every((s) => n.includes(s))) loose.push({ ref: refs[i], text: texts[i], phrase: false });
  }
  const all = [...exact, ...loose];
  return { hits: all.slice(0, limit), total: all.length };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The verse split into plain and matching parts, trimmed around the first match if it is long. */
export function highlight(text: string, q: string, max = 170): { text: string; mark: boolean }[] {
  const words = queryWords(q);
  if (!words.length) return [{ text, mark: false }];
  const gap = "[^\\p{L}\\p{N}]+";
  const word = (w: string) => w.split('').map((c) => escape(c)).join("['’]?");
  const phrase = new RegExp(`(?<![\\p{L}\\p{N}])${words.map(word).join(gap)}`, 'giu');
  const any = new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(word).join('|')})`, 'giu');
  const re = phrase.test(text) ? phrase : any;
  re.lastIndex = 0;
  // Trim long verses to a window around the first match.
  let start = 0, end = text.length, s = text;
  const first = re.exec(text);
  re.lastIndex = 0;
  if (text.length > max && first) {
    start = Math.max(0, first.index - Math.round(max * 0.35));
    end = Math.min(text.length, start + max);
    if (start > 0) start = text.indexOf(' ', start) + 1 || start;
    s = text.slice(start, end);
  }
  const out: { text: string; mark: boolean }[] = [];
  let last = 0;
  for (const m of s.matchAll(re)) {
    const i = m.index ?? 0;
    // The match runs to the end of the word ("shepherd" lights up "shepherds").
    let j = i + m[0].length;
    while (j < s.length && /[\p{L}\p{N}]/u.test(s[j])) j++;
    if (i > last) out.push({ text: s.slice(last, i), mark: false });
    out.push({ text: s.slice(i, j), mark: true });
    last = j;
  }
  if (last < s.length) out.push({ text: s.slice(last), mark: false });
  if (start > 0) out.unshift({ text: '… ', mark: false });
  if (end < text.length) out.push({ text: ' …', mark: false });
  return out;
}
