import { useSyncExternalStore } from 'react';
import { useStore, type Focus, type View } from '../store';

/**
 * Back and Forward through the places you have been in the app: chapters and verses, the person or
 * place sheet that was open, a topic, a word study, a commentary, a note, and the view itself. Works
 * like a browser's history, kept for the visit (it survives the restart after switching light and
 * dark).
 */

interface Place {
  view: View;
  book: string;
  chapter: number;
  highlight: { from: number; to: number } | null;
  focus: Focus | null;
  topic: string | null;
  commentaryAt: { id: string; book: string; chapter: number } | null;
  word: string | null;
  note: string | null;
  /** The harmony event that was open (remembered, but opening one isn't a step of its own). */
  gospelEvent?: string | null;
  /** How far down the chapter you had read, when leaving the reader. */
  y?: number;
}

const KEY = 'selah-back-forward';
const MAX = 100;
/** Changes that come this close together (a tap that changes several things, a view that settles) count as one step. */
const SETTLE_MS = 350;

const snap = (): Place => {
  const s = useStore.getState();
  return {
    view: s.view, book: s.book, chapter: s.chapter, highlight: s.highlight, focus: s.focus, topic: s.topic,
    commentaryAt: s.commentaryAt, word: s.word, note: s.note, gospelEvent: s.gospelEvent,
  };
};

// A word sheet is only on its way into the Words view, so it isn't a place of its own.
const sheet = (p: Place) => (p.focus && p.focus.kind !== 'word' ? p.focus : null);

/** What makes two places different pages: only what the view shows counts. */
const keyOf = (p: Place) =>
  JSON.stringify([
    p.view,
    sheet(p),
    p.view === 'read' ? [p.book, p.chapter, p.highlight] :
    p.view === 'topics' ? p.topic :
    p.view === 'commentaries' ? p.commentaryAt :
    p.view === 'words' ? p.word :
    p.view === 'notebook' ? p.note : null,
  ]);

const readerPage = () => document.querySelector<HTMLElement>('.reader .page');
const withScroll = (p: Place): Place => (p.view === 'read' ? { ...p, y: readerPage()?.scrollTop ?? 0 } : p);

let back: Place[] = [];
let fwd: Place[] = [];
try {
  const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
  if (saved && Array.isArray(saved.back) && Array.isArray(saved.fwd)) ({ back, fwd } = saved);
} catch {
  /* a fresh start */
}
let here = snap();
/** The place you were on when a change began, until the change settles. */
let pending: Place | null = null;
let timer = 0;
/** Changes until this time are the app settling (at start, or after going back), not you moving. */
let quietUntil = performance.now() + 1200;
let scrollRestoring = false;

const listeners = new Set<() => void>();
let state = { canBack: false, canForward: false };
const notify = () => {
  const k = keyOf(here);
  const next = { canBack: back.some((p) => keyOf(p) !== k), canForward: fwd.some((p) => keyOf(p) !== k) };
  if (next.canBack !== state.canBack || next.canForward !== state.canForward) {
    state = next;
    listeners.forEach((l) => l());
  }
};
const save = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ back, fwd }));
  } catch {
    /* storage full or off: history still works for this page */
  }
};

function commit() {
  window.clearTimeout(timer);
  timer = 0;
  const from = pending;
  pending = null;
  if (!from) return;
  const now = snap();
  here = now;
  const changed = keyOf(now) !== keyOf(from);
  // Closing a sheet isn't going anywhere: Back goes to where you were before it opened.
  const closedSheet = sheet(from) && !sheet(now) && keyOf({ ...now, focus: from.focus }) === keyOf(from);
  if (changed && !closedSheet) {
    back.push(from);
    if (back.length > MAX) back.shift();
    fwd = [];
    save();
  }
  notify();
}

useStore.subscribe(() => {
  if (performance.now() < quietUntil) {
    here = snap();
    return notify();
  }
  if (!pending) {
    const now = snap();
    // Nothing that makes a new page changed, but keep what was open (a harmony event) for coming back.
    if (keyOf(now) === keyOf(here)) return void (here = now);
    // The page you are leaving is still on screen, so its scroll can be read now.
    pending = withScroll(here);
  }
  window.clearTimeout(timer);
  timer = window.setTimeout(commit, SETTLE_MS);
});

/** Back in the reader, the chapter returns to where you had read to once its text is in. */
function restoreScroll(y: number) {
  const start = performance.now();
  let held = 0;
  scrollRestoring = true;
  const tick = () => {
    const el = readerPage();
    if (el && el.querySelector('[id^="v-"]') && el.scrollHeight >= y + el.clientHeight * 0.5) {
      el.scrollTop = y;
      // Kept a few frames, so a scroll toward a highlighted verse doesn't carry the page off.
      if (++held >= 12) return void (scrollRestoring = false);
    }
    if (performance.now() - start > 2500) return void (scrollRestoring = false);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function go(dir: -1 | 1) {
  commit();
  const from = dir < 0 ? back : fwd;
  const to = dir < 0 ? fwd : back;
  const cur = withScroll(snap());
  const k = keyOf(cur);
  let target: Place | undefined;
  while ((target = from.pop()) && keyOf(target) === k);
  if (!target) return notify();
  to.push(cur);
  save();
  const p = target;
  const patch: Partial<ReturnType<typeof useStore.getState>> = { view: p.view, focus: sheet(p) };
  if (p.view === 'read') Object.assign(patch, { book: p.book, chapter: p.chapter, highlight: p.highlight, selectedVerse: p.highlight?.from ?? null });
  if (p.view === 'topics') patch.topic = p.topic;
  if (p.view === 'commentaries') patch.commentaryAt = p.commentaryAt;
  if (p.view === 'words') patch.word = p.word;
  if (p.view === 'notebook') patch.note = p.note;
  if (p.view === 'gospels') patch.gospelEvent = p.gospelEvent ?? null;
  quietUntil = performance.now() + 500;
  useStore.setState(patch);
  here = snap();
  notify();
  if (p.view === 'read' && p.y) restoreScroll(p.y);
}

export const goBack = () => go(-1);
export const goForward = () => go(1);
/** The reader is being returned to where you had read to (its header stays put meanwhile). */
export const isRestoringScroll = () => scrollRestoring;

export function useBackForward() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

notify();
