// Thin client for the Free Use Bible API (https://bible.helloao.org), with an in-memory
// cache plus a persistent Cache Storage layer so chapters already read work offline.

import { TRANSLATIONS } from '../data/sources';
import { getApiBibleChapter, getEsvChapter, getEsvVerses, trackFums } from './licensed';

const BASE = 'https://bible.helloao.org/api';

export interface Verse {
  number: number;
  text: string;
  poetry: boolean;
  jesus: boolean;
  heading?: string;
  noteIds: number[];
}

export interface Chapter {
  translation: string;
  book: string;
  chapter: number;
  verses: Verse[];
  footnotes: Record<number, string>;
  /** Present for licensed translations: notice that must be shown with the text. */
  copyright?: string;
  copyrightUrl?: string;
  fumsToken?: string;
  /** Set when a licence lets only part of the chapter be shown: how much, and where to read the rest. */
  partial?: { shown: number; total: number; url: string };
}

export interface CommentaryChapter {
  intro?: string;
  verses: Record<number, string>;
}

const mem = new Map<string, Promise<unknown>>();

async function getJson<T>(url: string): Promise<T> {
  if (!mem.has(url)) {
    mem.set(
      url,
      (async () => {
        let cache: Cache | undefined;
        try {
          cache = await caches.open('selah-api-v1');
          const hit = await cache.match(url);
          if (hit) return hit.json();
        } catch {
          /* Cache Storage unavailable */
        }
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} for ${url}`);
        if (cache) cache.put(url, res.clone()).catch(() => {});
        return res.json();
      })().catch((e) => {
        mem.delete(url);
        throw e;
      }),
    );
  }
  return mem.get(url) as Promise<T>;
}

type Part = string | { text?: string; wordsOfJesus?: boolean; poem?: number; noteId?: number; lineBreak?: boolean; heading?: string };

function flatten(parts: Part[]): { text: string; poetry: boolean; jesus: boolean; noteIds: number[] } {
  let text = '';
  let poetry = false;
  let jesus = false;
  const noteIds: number[] = [];
  for (const p of parts) {
    if (typeof p === 'string') text += (text && !text.endsWith(' ') ? ' ' : '') + p;
    else if (p.text) {
      text += (text && !text.endsWith(' ') ? ' ' : '') + p.text;
      if (p.poem) poetry = true;
      if (p.wordsOfJesus) jesus = true;
    } else if (typeof p.noteId === 'number') noteIds.push(p.noteId);
  }
  return { text: text.replace(/\s+([,.;:!?’”])/g, '$1').trim(), poetry, jesus, noteIds };
}

export async function getChapter(translation: string, book: string, chapter: number): Promise<Chapter> {
  const t = TRANSLATIONS.find((x) => x.id === translation);
  if (t?.provider === 'esv') return getEsvChapter(book, chapter);
  if (t?.provider === 'apiBible') return getApiBibleChapter(translation, t.short, book, chapter);
  const raw = await getJson<{
    chapter: { content: { type: string; number?: number; content?: Part[] }[]; footnotes?: { noteId: number; text: string }[] };
  }>(`${BASE}/${translation}/${book}/${chapter}.json`);
  const verses: Verse[] = [];
  let pendingHeading: string | undefined;
  for (const item of raw.chapter.content) {
    if (item.type === 'heading') pendingHeading = (item.content ?? []).map((c) => (typeof c === 'string' ? c : c.text ?? '')).join(' ');
    if (item.type === 'verse' && item.number) {
      verses.push({ number: item.number, heading: pendingHeading, ...flatten(item.content ?? []) });
      pendingHeading = undefined;
    }
  }
  const footnotes: Record<number, string> = {};
  for (const f of raw.chapter.footnotes ?? []) footnotes[f.noteId] = f.text;
  return { translation, book, chapter, verses, footnotes };
}

export async function getCommentary(id: string, book: string, chapter: number): Promise<CommentaryChapter | null> {
  try {
    const raw = await getJson<{ chapter: { introduction?: string; content: { type: string; number?: number; content?: Part[] }[] } }>(
      `${BASE}/c/${id}/${book}/${chapter}.json`,
    );
    const verses: Record<number, string> = {};
    for (const item of raw.chapter.content ?? []) {
      if (item.type === 'verse' && item.number) {
        const text = (item.content ?? []).map((c) => (typeof c === 'string' ? c : c.text ?? '')).join('\n\n').trim();
        if (text) verses[item.number] = text;
      }
    }
    return { intro: raw.chapter.introduction, verses };
  } catch {
    return null;
  }
}

/** Returns the verses of a ref range, from the chapter in the given translation. */
export async function getPassage(translation: string, book: string, chapter: number, from?: number, to?: number): Promise<Verse[]> {
  // The ESV is asked for just the verses wanted (its terms limit how much text is held).
  const esv = TRANSLATIONS.find((x) => x.id === translation)?.provider === 'esv' && from !== undefined;
  const ch = esv ? await getEsvVerses(book, chapter, from!, to ?? from!) : await getChapter(translation, book, chapter);
  trackFums(ch.fumsToken);
  if (from === undefined) return ch.verses;
  return ch.verses.filter((v) => v.number >= from && v.number <= (to ?? from));
}

export interface CommentaryBook {
  id: string;
  name: string;
  /** The commentary's introduction to the whole book, when it has one. */
  introduction?: string;
  firstChapterNumber: number;
  lastChapterNumber: number;
}

/** The books a commentary covers, in canonical order. */
export async function getCommentaryBooks(id: string): Promise<CommentaryBook[]> {
  const raw = await getJson<{ books: (CommentaryBook & { order: number })[] }>(`${BASE}/c/${id}/books.json`);
  return raw.books.slice().sort((a, b) => a.order - b.order);
}
