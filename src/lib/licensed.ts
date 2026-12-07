// Copyrighted translations served by their publishers' own APIs, using the reader's personal key.
//   ESV — Crossway's ESV API (api.esv.org). Free key for non-commercial use.
//   NIV — API.Bible (American Bible Society). Free "Starter" key, non-commercial, NIV must be added to the app.
// Licensed text is kept in memory only (never written to Cache Storage) to stay within the publishers' terms.

import { BOOK_BY_ID } from '../data/books';
import { OVER_HALF, halfBook } from '../data/verseCounts';
import { useStore } from '../store';
import type { Chapter, Verse } from './api';

export type Provider = 'esv' | 'apiBible';

export class KeyError extends Error {
  constructor(public provider: Provider, public reason: 'missing' | 'rejected' | 'unavailable', message?: string) {
    super(message ?? `${provider} key ${reason}`);
    this.name = 'KeyError';
  }
}

export const PROVIDER_INFO: Record<Provider, { label: string; signup: string; steps: string[]; terms: string }> = {
  esv: {
    label: 'ESV API (Crossway)',
    signup: 'https://api.esv.org/account/create-application/',
    steps: ['Create a free account at api.esv.org', 'Create an API application (non-commercial)', 'Copy its key and paste it here'],
    terms: 'Free for non-commercial use. Scripture text is fetched on demand and not stored on this device.',
  },
  apiBible: {
    label: 'API.Bible (American Bible Society)',
    signup: 'https://api.bible/sign-up',
    steps: ['Sign up for the free Starter plan at api.bible', 'Create an app and add the NIV to its Bibles', 'Copy the app’s API key and paste it here'],
    terms: 'Starter plan: non-commercial, ~5,000 requests a month. Views are reported to the publisher (FUMS), as API.Bible requires.',
  },
};

export const ESV_COPYRIGHT =
  'Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.';

const mem = new Map<string, Promise<Chapter>>();

function remember(key: string, load: () => Promise<Chapter>) {
  if (!mem.has(key)) mem.set(key, load().catch((e) => { mem.delete(key); throw e; }));
  return mem.get(key)!;
}

/* ---------- shared HTML → verses walker ---------- */

interface WalkRules {
  /** Return a verse number if this element starts a verse (its own text is then skipped). */
  verseStart: (el: Element) => number | null;
  /** Return heading text if this element is a heading (its text is not part of a verse). */
  heading: (el: Element) => string | null;
  skip: (el: Element) => boolean;
  jesus: (el: Element) => boolean;
  poetry: (el: Element) => boolean;
}

const BLOCK = new Set(['P', 'DIV', 'BR', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5']);

function htmlToVerses(html: string, rules: WalkRules): Verse[] {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const verses: Verse[] = [];
  let cur: Verse | null = null;
  let pendingHeading: string | undefined;

  const walk = (node: Node, jesus: boolean, poetry: boolean) => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!cur) return;
      cur.text += (node.textContent ?? '').replace(/ /g, ' ');
      if (jesus && node.textContent?.trim()) cur.jesus = true;
      if (poetry && node.textContent?.trim()) cur.poetry = true;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    if (rules.skip(el)) return;
    const h = rules.heading(el);
    if (h !== null) {
      if (h) pendingHeading = pendingHeading ? `${pendingHeading} · ${h}` : h;
      return;
    }
    const n = rules.verseStart(el);
    if (n !== null) {
      if (!cur || cur.number !== n) {
        cur = { number: n, text: '', poetry: false, jesus: false, noteIds: [], heading: pendingHeading };
        pendingHeading = undefined;
        verses.push(cur);
      }
      return;
    }
    if (BLOCK.has(el.tagName) && cur) cur.text += ' ';
    const j = jesus || rules.jesus(el);
    const p = poetry || rules.poetry(el);
    el.childNodes.forEach((c) => walk(c, j, p));
  };
  walk(doc.body.firstChild!, false, false);

  for (const v of verses) v.text = v.text.replace(/\s+/g, ' ').replace(/\s+([,.;:!?’”)])/g, '$1').trim();
  return verses.filter((v) => v.text);
}

const hasClass = (el: Element, ...names: string[]) => names.some((n) => el.classList.contains(n));

/* ---------- ESV ---------- */

const ESV_NAME: Record<string, string> = { SNG: 'Song of Solomon' };
const ESV_BASE: string = import.meta.env.VITE_ESV_BASE ?? (import.meta.env.DEV ? '/esv-api' : 'https://api.esv.org');

/*
 * Crossway's API v3 guidelines, and how this file keeps to them:
 * - Copyright: the Reader shows the full notice under ESV text; excerpts end with "(ESV)".
 * - At most 500 verses or half a book per query, per page and held locally: every query is one
 *   chapter or less, and Haggai 2, the only chapter of a longer book that is over half of it
 *   (OVER_HALF), is requested and shown only up to half the book, with a link to the rest on
 *   esv.org. Single-chapter books are shown whole, as the guidelines' exception for them allows.
 * - Never more than 500 verses or half a book stored: ESV text lives only in memory (never Cache
 *   Storage or localStorage), and that memory is trimmed (oldest first) to stay under both limits;
 *   the chapter just loaded is always kept, so a single-chapter book is held only while it is read.
 * - 5,000 queries a day, 1,000 an hour, 60 a minute: esvSlot() keeps under all three.
 */

/** In-memory ESV text, oldest first, trimmed to Crossway's storage limits after every load. */
const esvMem = new Map<string, { p: Promise<Chapter>; book: string; verses: number }>();

function esvRemember(key: string, book: string, load: () => Promise<Chapter>) {
  const hit = esvMem.get(key);
  if (hit) {
    esvMem.delete(key); // most recently used goes last
    esvMem.set(key, hit);
    return hit.p;
  }
  const entry = { p: load(), book, verses: 0 };
  esvMem.set(key, entry);
  entry.p.then(
    (c) => {
      entry.verses = c.verses.length;
      trimEsv(key);
    },
    () => esvMem.delete(key),
  );
  return entry.p;
}

function trimEsv(keep: string) {
  const held = () => [...esvMem.values()].reduce((n, e) => n + e.verses, 0);
  const inBook = (b: string) => [...esvMem.values()].filter((e) => e.book === b).reduce((n, e) => n + e.verses, 0);
  for (const [k, e] of esvMem) {
    if (k === keep) continue;
    if (held() <= 500 && inBook(e.book) <= halfBook(e.book)) continue;
    esvMem.delete(k);
  }
}

/** Lengths of the API's rate windows, and how many queries this app allows itself in each. */
const WINDOWS: [number, number][] = [
  [60_000, 50],
  [3_600_000, 900],
  [86_400_000, 4_500],
];
const LOG_KEY = 'selah.esvQueries'; // timestamps only, never text

class EsvLimitError extends Error {}

/** Waits for room under the per-minute limit; refuses outright when the hour's or day's is used up. */
async function esvSlot(): Promise<void> {
  for (;;) {
    const now = Date.now();
    let log: number[] = [];
    try {
      log = (JSON.parse(localStorage.getItem(LOG_KEY) ?? '[]') as number[]).filter((t) => now - t < 86_400_000);
    } catch {
      /* unreadable: start afresh */
    }
    const full = WINDOWS.find(([ms, max]) => log.filter((t) => now - t < ms).length >= max);
    if (!full) {
      log.push(now);
      localStorage.setItem(LOG_KEY, JSON.stringify(log));
      return;
    }
    const [ms] = full;
    if (ms > 60_000)
      throw new EsvLimitError(
        `This app has used its ${ms === 3_600_000 ? 'hourly' : 'daily'} allowance of ESV requests, which keeps it within Crossway’s limits. Try again later, or read in another translation meanwhile.`,
      );
    // Wait until the oldest query in the last minute leaves the window.
    const oldest = Math.min(...log.filter((t) => now - t < ms));
    await new Promise((r) => setTimeout(r, oldest + ms - now + 50));
  }
}

export function getEsvChapter(book: string, chapter: number): Promise<Chapter> {
  return getEsv(book, chapter);
}

/** Only the verses an excerpt needs, so quoting a verse does not load and hold its whole chapter. */
export function getEsvVerses(book: string, chapter: number, from: number, to: number): Promise<Chapter> {
  return getEsv(book, chapter, [from, to]);
}

function getEsv(book: string, chapter: number, range?: [number, number]): Promise<Chapter> {
  const key = useStore.getState().keys.esv.trim();
  if (!key) return Promise.reject(new KeyError('esv', 'missing'));
  // A chapter longer than half its book is cut to half the book.
  const len = OVER_HALF[`${book} ${chapter}`];
  const cap = len ? halfBook(book) : null;
  let span = range;
  if (cap !== null) span = range ? [Math.min(range[0], cap), Math.min(range[1], cap)] : [1, cap];
  return esvRemember(`ESV/${key}/${book}/${chapter}${span ? `/${span[0]}-${span[1]}` : ''}`, book, async () => {
    const name = ESV_NAME[book] ?? BOOK_BY_ID[book]?.name ?? book;
    await esvSlot();
    const params = new URLSearchParams({
      q: span ? `${name} ${chapter}:${span[0]}${span[1] > span[0] ? `-${span[1]}` : ''}` : `${name} ${chapter}`,
      'include-passage-references': 'false',
      'include-footnotes': 'false',
      'include-headings': 'true',
      'include-subheadings': 'true',
      'include-short-copyright': 'false',
      'include-copyright': 'false',
      'include-audio-link': 'false',
      'include-chapter-numbers': 'true',
      'include-first-verse-numbers': 'true',
      'include-surrounding-chapters': 'false',
      'include-crossrefs': 'false',
      'include-book-titles': 'false',
    });
    let res: Response;
    try {
      res = await fetch(`${ESV_BASE}/v3/passage/html/?${params}`, { headers: { Authorization: `Token ${key}` } });
    } catch {
      // Direct browser calls fail opaquely when the key is refused (no CORS headers on errors).
      throw new KeyError('esv', 'rejected', 'The ESV API didn’t accept the request. Check the key, then try again.');
    }
    if (res.status === 401 || res.status === 403) throw new KeyError('esv', 'rejected', `The ESV API didn’t accept that key (${res.status}).`);
    if (res.status === 429) throw new Error('The ESV API is limiting requests for now. Try again in a little while.');
    if (!res.ok) throw new Error(`ESV API error ${res.status}`);
    const json: { passages: string[] } = await res.json();
    const verses = parseEsvHtml(json.passages.join('\n'), chapter);
    const rest =
      cap !== null && !range
        ? { shown: cap, total: len, url: `https://www.esv.org/${encodeURIComponent(`${name} ${chapter}`).replace(/%20/g, '+')}/` }
        : undefined;
    return { translation: 'ESV', book, chapter, verses, footnotes: {}, copyright: ESV_COPYRIGHT, copyrightUrl: 'https://www.esv.org', partial: rest };
  });
}

export function parseEsvHtml(html: string, chapter: number): Verse[] {
  return htmlToVerses(html, {
    // <b class="verse-num" id="v43001002-1">2 </b>  ·  <b class="chapter-num" id="v43001001-1">1:1 </b>
    verseStart: (el) => {
      if (!hasClass(el, 'verse-num', 'chapter-num')) return null;
      const m = /^v\d{2}(\d{3})(\d{3})/.exec(el.id);
      if (m) return Number(m[1]) === chapter ? Number(m[2]) : null;
      const t = /(?:\d+:)?(\d+)/.exec(el.textContent ?? '');
      return t ? Number(t[1]) : null;
    },
    heading: (el) => (/^H[3-5]$/.test(el.tagName) ? (el.textContent ?? '').replace(/\s+/g, ' ').trim() : null),
    skip: (el) =>
      el.tagName === 'H2' ||
      el.tagName === 'SUP' ||
      hasClass(el, 'extra_text', 'footnote', 'footnotes', 'audio', 'mp3link', 'copyright', 'crossref') ||
      (el.tagName === 'P' && !!el.querySelector(':scope > a.copyright')),
    jesus: (el) => hasClass(el, 'woc'),
    poetry: (el) => hasClass(el, 'line', 'block-indent', 'line-group'),
  });
}

export function parseApiBibleHtml(html: string): Verse[] {
  return htmlToVerses(html, {
    // <span data-number="1" data-sid="GEN 1:1" class="v">1</span>
    verseStart: (el) => (hasClass(el, 'v') && el.getAttribute('data-number') ? parseInt(el.getAttribute('data-number')!, 10) : null),
    heading: (el) =>
      el.tagName === 'P' && [...el.classList].some((c) => /^(s\d?|ms\d?|d|sp|qa|is\d?)$/.test(c))
        ? (el.textContent ?? '').replace(/\s+/g, ' ').trim()
        : null,
    skip: (el) => el.tagName === 'SUP' || [...el.classList].some((c) => /^(r|mr|sr|f|x|fr|ft|xo|xt|cl)$/.test(c)),
    jesus: (el) => hasClass(el, 'wj'),
    poetry: (el) => [...el.classList].some((c) => /^(q\d?|qc|qr|qm\d?)$/.test(c)),
  });
}

/* ---------- API.Bible (NIV) ---------- */

const API_BIBLE = 'https://rest.api.bible/v1';
const bibleIds = new Map<string, Promise<string>>();

async function apiBibleFetch(path: string, key: string, forbidden: 'rejected' | 'unavailable') {
  const res = await fetch(`${API_BIBLE}${path}`, { headers: { 'api-key': key } });
  if (res.status === 401 || (res.status === 403 && forbidden === 'rejected'))
    throw new KeyError('apiBible', 'rejected', `API.Bible didn’t accept that key (${res.status}).`);
  if (res.status === 403) throw new KeyError('apiBible', 'unavailable', 'Your API.Bible app doesn’t have access to the NIV yet. Add it under the app’s Bibles (403).');
  if (!res.ok) throw new Error(`API.Bible error ${res.status}`);
  return res.json();
}

/** Finds the bible id for an abbreviation among the Bibles this key can use (e.g. NIV → 78a9f6124f344018-01). */
function findBibleId(abbr: string, key: string) {
  const k = `${abbr}/${key}`;
  if (!bibleIds.has(k)) {
    bibleIds.set(
      k,
      (async () => {
        const json: { data: { id: string; abbreviation: string; abbreviationLocal: string; name: string }[] } = await apiBibleFetch(
          `/bibles?language=eng&abbreviation=${encodeURIComponent(abbr)}`,
          key,
          'rejected',
        );
        const pick = json.data.find((b) => b.abbreviation === abbr || b.abbreviationLocal === abbr) ?? json.data[0];
        if (!pick) throw new KeyError('apiBible', 'unavailable', `No ${abbr} in this API.Bible app — add it under your app’s Bibles`);
        return pick.id;
      })().catch((e) => {
        bibleIds.delete(k);
        throw e;
      }),
    );
  }
  return bibleIds.get(k)!;
}

let fumsLoading: Promise<void> | null = null;
declare global {
  interface Window { fums?: (cmd: string, arg: unknown) => void }
}
/** API.Bible requires web apps to report views through its Fair Use Management System. */
export function trackFums(token?: string) {
  if (!token) return;
  fumsLoading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://pkg.api.bible/fumsV3.min.js';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { fumsLoading = null; reject(new Error('FUMS failed to load')); };
    document.head.appendChild(s);
  });
  fumsLoading.then(() => window.fums?.('trackView', token)).catch(() => {});
}

export function getApiBibleChapter(translation: string, abbr: string, book: string, chapter: number): Promise<Chapter> {
  const key = useStore.getState().keys.apiBible.trim();
  if (!key) return Promise.reject(new KeyError('apiBible', 'missing'));
  return remember(`${translation}/${key}/${book}/${chapter}`, async () => {
    const id = await findBibleId(abbr, key);
    const params = new URLSearchParams({
      'content-type': 'html',
      'include-notes': 'false',
      'include-titles': 'true',
      'include-chapter-numbers': 'false',
      'include-verse-numbers': 'true',
      'include-verse-spans': 'false',
    });
    const json: { data: { content: string; copyright: string }; meta?: { fumsToken?: string } } = await apiBibleFetch(
      `/bibles/${id}/chapters/${book}.${chapter}?${params}`,
      key,
      'unavailable',
    );
    const verses = parseApiBibleHtml(json.data.content);
    return { translation, book, chapter, verses, footnotes: {}, copyright: json.data.copyright, fumsToken: json.meta?.fumsToken };
  });
}
