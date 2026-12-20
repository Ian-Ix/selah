import { useSyncExternalStore } from 'react';

/**
 * The notebook. Notes live on this device only, in IndexedDB (pasted pictures make them too large
 * for localStorage). Each note belongs to a chapter; verse links inside it are
 * <a class="vlink" data-ref="ACT 16:3">Acts 16:3</a>.
 */
export interface Note {
  id: string;
  book: string;
  chapter: number;
  title: string;
  html: string;
  tags: string[];
  created: number;
  updated: number;
}

export const STANDARD_TAGS = ['Personal devotions', 'Group study', 'Sermon notes', 'Questions'];
/** A tag in its standard spelling if it is one, so a custom "questions" isn't a second Questions. */
const standardTag = (t: string) => STANDARD_TAGS.find((s) => s.toLowerCase() === t.toLowerCase());

const DB_NAME = 'selah-notes';
const STORE = 'notes';
const TAGS_KEY = 'selah-tags';

let notes: Note[] = [];
let loaded = false;
let activeId: string | null = null;
let customTags: string[] = readTags();
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

function readTags(): string[] {
  try {
    const t = JSON.parse(localStorage.getItem(TAGS_KEY) ?? '[]');
    return Array.isArray(t) ? t.filter((x) => typeof x === 'string' && !standardTag(x)) : [];
  } catch {
    return [];
  }
}

let dbp: Promise<IDBDatabase> | null = null;
function db() {
  dbp ??= new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => {
      // Another tab upgrading or clearing the notebook should not be held up by this one.
      r.result.onversionchange = () => {
        r.result.close();
        dbp = null;
      };
      resolve(r.result);
    };
    r.onerror = () => reject(r.error);
  });
  return dbp;
}

async function tx(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => void) {
  const d = await db();
  return new Promise<void>((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    fn(t.objectStore(STORE));
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

export async function loadNotes() {
  if (loaded) return;
  try {
    const d = await db();
    const all = await new Promise<Note[]>((resolve, reject) => {
      const r = d.transaction(STORE, 'readonly').objectStore(STORE).getAll();
      r.onsuccess = () => resolve(r.result as Note[]);
      r.onerror = () => reject(r.error);
    });
    notes = all.map((n) => ({ ...n, html: sanitize(n.html), tags: [...new Set(n.tags.map((t) => standardTag(t) ?? t))] }));
  } catch (e) {
    console.warn('Notes could not be loaded', e);
  }
  loaded = true;
  emit();
}

// Writes wait a moment so typing is not a write per key; anything pending goes out when the page hides.
const pending = new Map<string, number>();
function flush(id: string) {
  window.clearTimeout(pending.get(id));
  pending.delete(id);
  const n = notes.find((x) => x.id === id);
  if (n) tx('readwrite', (s) => s.put(n)).catch((e) => console.warn('Note not saved', e));
}
if (typeof window !== 'undefined') {
  const all = () => [...pending.keys()].forEach(flush);
  window.addEventListener('pagehide', all);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && all());
}

export function saveNote(patch: Partial<Note> & { id: string }) {
  notes = notes.map((n) => (n.id === patch.id ? { ...n, ...patch, updated: Date.now() } : n));
  emit();
  window.clearTimeout(pending.get(patch.id));
  pending.set(patch.id, window.setTimeout(() => flush(patch.id), 400));
}

export function createNote(book: string, chapter: number, html = ''): Note {
  const now = Date.now();
  const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${now}-${Math.random().toString(36).slice(2)}`;
  // A note begun on a Sunday is most likely taken in church, so it starts tagged as one; the tag can be changed.
  const tags = new Date(now).getDay() === 0 ? ['Sermon notes'] : [];
  const n: Note = { id, book, chapter, title: '', html, tags, created: now, updated: now };
  notes = [n, ...notes];
  emit();
  tx('readwrite', (s) => s.put(n)).catch((e) => console.warn('Note not saved', e));
  return n;
}

export function deleteNote(id: string) {
  window.clearTimeout(pending.get(id));
  pending.delete(id);
  notes = notes.filter((n) => n.id !== id);
  if (activeId === id) activeId = null;
  emit();
  tx('readwrite', (s) => s.delete(id)).catch(() => {});
}

/** A note left with no title, words or pictures is not kept. */
export function pruneIfEmpty(id: string) {
  const n = notes.find((x) => x.id === id);
  if (n && !n.title.trim() && !notePlain(n.html).trim() && !n.html.includes('<img')) deleteNote(id);
}

export function useNotes() {
  return useSyncExternalStore(subscribe, () => notes);
}
export const useNotesLoaded = () => useSyncExternalStore(subscribe, () => loaded);

/** The note open in the reader's Notes tab. */
export function setActiveNote(id: string | null) {
  activeId = id;
  emit();
}
export const useActiveNoteId = () => useSyncExternalStore(subscribe, () => activeId);

export function addCustomTag(tag: string) {
  const t = tag.trim().slice(0, 40);
  const known = standardTag(t);
  if (known) return known;
  if (!t || customTags.some((s) => s.toLowerCase() === t.toLowerCase())) return t;
  customTags = [...customTags, t];
  localStorage.setItem(TAGS_KEY, JSON.stringify(customTags));
  emit();
  return t;
}
export function removeCustomTag(tag: string) {
  customTags = customTags.filter((t) => t !== tag);
  localStorage.setItem(TAGS_KEY, JSON.stringify(customTags));
  emit();
}
/** Every tag: the standard ones, then the user's own (including any found on notes). */
export function useAllTags() {
  const ns = useNotes();
  const custom = useSyncExternalStore(subscribe, () => customTags);
  const seen = new Set([...STANDARD_TAGS, ...custom]);
  const extra: string[] = [];
  for (const n of ns) for (const t of n.tags) if (!seen.has(t)) (seen.add(t), extra.push(t));
  return { standard: STANDARD_TAGS, custom: [...custom, ...extra] };
}

/* ---------- verse links dropped from the reader ---------- */

let inserter: ((ref: string) => void) | null = null;
const queued: string[] = [];
/** The open editor takes verse links the reader sends it. */
export function registerInserter(fn: ((ref: string) => void) | null) {
  inserter = fn;
  if (fn) while (queued.length) fn(queued.shift()!);
}
/** A verse tapped while the Notes tab is open: into the open note, or a new note on its chapter. */
export function dropVerse(ref: string, book: string, chapter: number) {
  if (inserter && activeId && notes.some((n) => n.id === activeId)) return inserter(ref);
  const n = createNote(book, chapter);
  queued.push(ref);
  setActiveNote(n.id);
}

/* ---------- reading note HTML ---------- */

const plainCache = new Map<string, string>();
export function notePlain(html: string): string {
  let t = plainCache.get(html);
  if (t === undefined) {
    const doc = new DOMParser().parseFromString(html.replace(/<(br|\/p|\/div|\/li)>/gi, ' $&'), 'text/html');
    t = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (plainCache.size > 500) plainCache.clear();
    plainCache.set(html, t);
  }
  return t;
}

export function noteLinks(html: string): string[] {
  return [...html.matchAll(/data-ref="([^"]+)"/g)].map((m) => m[1]);
}

const ALLOWED = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'UL', 'OL', 'LI', 'IMG', 'A', 'SPAN', 'BLOCKQUOTE', 'H3']);

/** Keeps only the plain formatting the editor makes: no scripts, styles or outside links. */
export function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const walk = (el: Element) => {
    for (const c of [...el.children]) {
      if (!ALLOWED.has(c.tagName)) {
        if (['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT'].includes(c.tagName)) c.remove();
        else {
          walk(c);
          c.replaceWith(...c.childNodes);
        }
        continue;
      }
      const ref = c.getAttribute('data-ref');
      const src = c.getAttribute('src');
      for (const a of [...c.attributes]) c.removeAttribute(a.name);
      if (c.tagName === 'A') {
        if (ref && /^[1-3]?[A-Z]{2,3} \d+(:\d+(-\d+)?)?$/.test(ref)) {
          c.className = 'vlink';
          c.setAttribute('data-ref', ref);
          c.setAttribute('contenteditable', 'false');
        } else c.replaceWith(...c.childNodes);
        continue;
      }
      if (c.tagName === 'IMG') {
        if (src?.startsWith('data:image/')) c.setAttribute('src', src);
        else c.remove();
        continue;
      }
      walk(c);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

/** A pasted or chosen picture, shrunk so a note stays a sensible size. */
export async function imageToDataUrl(file: Blob, max = 1400): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    // Small PNGs (screenshots, diagrams) stay sharp; photos become JPEGs, on white where clear.
    const png = file.type === 'image/png' && file.size < 600_000;
    const g = c.getContext('2d')!;
    if (!png) {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
    }
    g.drawImage(img, 0, 0, c.width, c.height);
    return png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const getNote = (id: string) => notes.find((n) => n.id === id);
