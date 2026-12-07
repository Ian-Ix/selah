// Original-language word data (built by scripts/bake-words.mjs into public/words) and the
// matching of English words on the page to the Hebrew, Aramaic or Greek words behind them.

/** One original-language word, in BSB English order:
 *  [english, strong, original, transliteration, parsing index, original-order rank, aramaic?] */
export type Tok = [string, string, string, string, number, number, 1?];

export interface LexEntry {
  lang: 'Hebrew' | 'Aramaic' | 'Greek';
  lemma: string;
  xlit: string;
  pron?: string;
  pos?: string;
  /** Strong's derivation, definition and KJV renderings (HTML subset). */
  deriv?: string;
  def?: string;
  kjv?: string;
  gloss?: string;
  /** Brown-Driver-Briggs (Hebrew) or Abbott-Smith (Greek), HTML subset. */
  bdb?: string;
  abbott?: string;
  /** Occurrences, verses, and how the BSB renders it. */
  n: number;
  verses: number;
  renderings: [string, number][];
}

export interface Concordance {
  /** Renderings, indexed by the numbers in c. */
  r: string[];
  /** Flat pairs: verse reference, rendering index. */
  c: (string | number)[];
}

/** Search index row; the last field is the commonest BSB renderings, "|"-separated. */
export type IndexRow = [id: string, lemma: string, xlit: string, gloss: string, n: number, renders?: string];

const BASE = `${import.meta.env.BASE_URL}words/`;
const mem = new Map<string, Promise<unknown>>();

function load<T>(path: string): Promise<T> {
  if (!mem.has(path)) {
    mem.set(
      path,
      fetch(BASE + path)
        .then((r) => {
          if (!r.ok) throw new Error(`${r.status} for ${path}`);
          return r.json();
        })
        .catch((e) => {
          mem.delete(path);
          throw e;
        }),
    );
  }
  return mem.get(path) as Promise<T>;
}

const bucket = (id: string) => `${id[0]}${Math.floor(+id.slice(1) / 100)}`;

export const getChapterWords = (book: string, chapter: number) => load<Record<string, Tok[]>>(`text/${book}/${chapter}.json`);
export const getParsing = () => load<[string, string][]>('parsing.json');
export const getIndex = () => load<IndexRow[]>('index.json');
export const getEntry = (id: string) => load<Record<string, LexEntry>>(`lex/${bucket(id)}.json`).then((d) => d[id] ?? null);
export const getConcordance = (id: string) =>
  load<Record<string, Concordance>>(`conc/${bucket(id)}.json`).then((d) => d[id] ?? null).catch(() => null);

/* ------------------------------------------------------------------ matching */

export interface Piece {
  text: string;
  /** Index of this word among the verse's words; undefined for spaces and punctuation. */
  word?: number;
}

const WORD_RE = /[\p{L}\p{N}][\p{L}\p{N}’'̀-ͯ-]*/gu;

/** Splits verse text into words and the spaces/punctuation between them. */
export function splitWords(text: string): Piece[] {
  const out: Piece[] = [];
  let last = 0;
  let w = 0;
  for (const m of text.matchAll(WORD_RE)) {
    const i = m.index ?? 0;
    // Keep a trailing possessive apostrophe or hyphen out of the word.
    const t = m[0].replace(/[’'-]+$/, '');
    if (i > last) out.push({ text: text.slice(last, i) });
    out.push({ text: t, word: w++ });
    last = i + t.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

const norm = (w: string) => w.toLowerCase().replace(/’/g, "'").replace(/'s$/, '');
const englishWords = (e: string) => (e.replace(/[{}[\]()]/g, ' ').match(WORD_RE) ?? []).map(norm);
const isGloss = (e: string) => !!e && e !== '-' && e !== 'vvv' && !/^[.\s]+$/.test(e);

/** The tokens a click on token i should show: i plus any "vvv" tokens the BSB folds into it. */
function group(toks: Tok[], i: number): number[] {
  const g = [i];
  for (let j = i - 1; j >= 0 && toks[j][0] === 'vvv'; j--) g.unshift(j);
  return g;
}

/**
 * For BSB text: which tokens each word of the verse belongs to. The BSB tables list the English
 * in reading order, so words are matched in sequence, allowing a little drift where the text and
 * the tables differ by an edition.
 */
export function alignBsb(text: string, toks: Tok[]): (number[] | null)[] {
  const words = splitWords(text).filter((p) => p.word !== undefined).map((p) => norm(p.text));
  const out: (number[] | null)[] = words.map(() => null);
  let at = 0;
  toks.forEach((t, i) => {
    if (!isGloss(t[0])) return;
    const g = group(toks, i);
    for (const w of englishWords(t[0])) {
      for (let j = at; j < Math.min(words.length, at + 8); j++) {
        if (words[j] === w) {
          out[j] = g;
          at = j + 1;
          break;
        }
      }
    }
  });
  return out;
}

const stem = (w: string) => w.replace(/(eth|est|ing|ed|es|s)$/, '').replace(/e$/, '').replace(/(.)\1$/, '$1');

/**
 * Second try for other translations: match the clicked word against each word's KJV renderings in
 * Strong's dictionary (e.g. KJV "moved" -> רָחַף, which the BSB renders "was hovering").
 */
export function matchByLexicon(word: string, at: number, of: number, toks: Tok[], entries: Record<string, LexEntry | null>): number[] | null {
  const s = stem(norm(word));
  if (s.length < 3) return null;
  const pos = of > 1 ? at / (of - 1) : 0;
  let best: { i: number; d: number } | null = null;
  toks.forEach((t, i) => {
    const e = t[1] ? entries[t[1]] : null;
    if (!e) return;
    const words = `${e.kjv ?? ''} ${e.gloss ?? ''}`.replace(/<[^>]+>/g, ' ').match(WORD_RE) ?? [];
    if (!words.some((x) => stem(norm(x)) === s)) return;
    const d = Math.abs(i / Math.max(1, toks.length - 1) - pos);
    if (!best || d < best.d) best = { i, d };
  });
  return best ? group(toks, (best as { i: number }).i) : null;
}

/**
 * For other translations: the token whose BSB English best matches a clicked word, preferring
 * the one nearest the same place in the verse. Null when nothing matches.
 */
export function matchWord(word: string, at: number, of: number, toks: Tok[]): number[] | null {
  const w = norm(word);
  const s = stem(w);
  const pos = of > 1 ? at / (of - 1) : 0;
  let best: { i: number; score: number } | null = null;
  toks.forEach((t, i) => {
    if (!isGloss(t[0]) || !t[1]) return;
    const ws = englishWords(t[0]);
    const exact = ws.includes(w);
    const near = !exact && s.length > 2 && ws.some((x) => stem(x) === s);
    if (!exact && !near) return;
    const score = (exact ? 0 : 1) + Math.abs(i / Math.max(1, toks.length - 1) - pos);
    if (!best || score < best.score) best = { i, score };
  });
  return best ? group(toks, (best as { i: number }).i) : null;
}

/* ------------------------------------------------------------------ labels */

const HEB: Record<string, string> = {
  n: 'Noun', v: 'Verb', a: 'Adjective', adv: 'Adverb', prep: 'Preposition', conj: 'Conjunction', inj: 'Interjection',
  pron: 'Pronoun', p: 'Pronoun', prt: 'Particle', x: 'Particle', d: 'Demonstrative', i: 'Interrogative', r: 'Relative',
  np: 'Proper name', dp: 'Demonstrative particle', m: 'masculine', f: 'feminine', gent: 'gentilic',
};
const GRK: Record<string, string> = {
  N: 'Noun', V: 'Verb', A: 'Adjective', ADV: 'Adverb', PREP: 'Preposition', CONJ: 'Conjunction', PRT: 'Particle', T: 'Article',
  P: 'Personal pronoun', F: 'Reflexive pronoun', S: 'Possessive pronoun', R: 'Relative pronoun', D: 'Demonstrative pronoun',
  I: 'Interrogative pronoun', K: 'Correlative pronoun', Q: 'Correlative pronoun', X: 'Indefinite pronoun', C: 'Reciprocal pronoun',
  COND: 'Conditional', INJ: 'Interjection', HEB: 'Hebrew word', ARAM: 'Aramaic word',
};
const GRK_MORE: Record<string, string> = {
  M: 'masculine', F: 'feminine', N: 'neuter', 'M/F': 'masculine or feminine', 'M/N': 'masculine or neuter', P: 'person', L: 'place',
  LG: 'people of a place', PG: 'people group', T: 'title', NUI: 'number', LI: 'letter', OI: 'indeclinable', C: 'comparative',
  S: 'superlative', I: 'interrogative', '1': '1st person', '2': '2nd person', '3': '3rd person',
};

/** Part of speech from the lexicons' codes: "n-pr-m" -> "Proper name · masculine", "N:N-M-P" -> "Proper name · masculine · person". */
export function posLabel(pos?: string) {
  if (!pos) return '';
  if (/^[a-z]/.test(pos)) {
    const parts = pos.split(' ')[0].split('-');
    if (parts[1] === 'pr') {
      const kind = parts[2] === 'loc' ? 'Place name' : 'Proper name';
      return [kind, parts[2] === 'm' ? 'masculine' : parts[2] === 'f' ? 'feminine' : ''].filter(Boolean).join(' · ');
    }
    return parts.map((p) => HEB[p] ?? p).join(' · ');
  }
  const first = pos.split(/\s*[/+]\s*/)[0];
  const [cat, rest] = first.includes(':') ? first.split(':') : ['', first];
  const parts = rest.split('-').filter(Boolean);
  const main = cat === 'N' ? 'Proper name' : GRK[parts[0]] ?? parts[0];
  return [main, ...parts.slice(1).map((p) => GRK_MORE[p] ?? p)].join(' · ');
}
