// Copyrighted translations served by their publishers' own APIs, using the reader's personal key.
//   ESV — Crossway's ESV API (api.esv.org). Free key for non-commercial use.
//   NIV — API.Bible (American Bible Society). Free "Starter" key, non-commercial, NIV must be added to the app.
// Licensed text is kept in memory only (never written to Cache Storage) to stay within the publishers' terms.

import { BOOK_BY_ID } from '../data/books';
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

export function getEsvChapter(book: string, chapter: number): Promise<Chapter> {
  const key = useStore.getState().keys.esv.trim();
  if (!key) return Promise.reject(new KeyError('esv', 'missing'));
  return remember(`ESV/${key}/${book}/${chapter}`, async () => {
    const name = ESV_NAME[book] ?? BOOK_BY_ID[book]?.name ?? book;
    const params = new URLSearchParams({
      q: `${name} ${chapter}`,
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
    if (!res.ok) throw new Error(`ESV API error ${res.status}`);
    const json: { passages: string[] } = await res.json();
    const verses = parseEsvHtml(json.passages.join('\n'), chapter);
    return { translation: 'ESV', book, chapter, verses, footnotes: {}, copyright: ESV_COPYRIGHT, copyrightUrl: 'https://www.esv.org' };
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
