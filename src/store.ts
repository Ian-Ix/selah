import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Ref } from './lib/refs';

export type View = 'read' | 'map' | 'timeline' | 'people' | 'topics' | 'words' | 'commentaries' | 'notebook' | 'gospels';
/** Tabs of the reader's context panel. */
export type StudyTab = 'places' | 'word' | 'commentary' | 'prophecy' | 'notes';

export type Focus =
  | { kind: 'person'; id: string }
  | { kind: 'place'; id: string }
  | { kind: 'group'; id: string }
  | { kind: 'event'; id: string }
  | { kind: 'book'; id: string }
  | { kind: 'word'; id: string };

interface State {
  view: View;
  translation: string;
  compareWith: string | null;
  theme: 'system' | 'light' | 'dark';
  book: string;
  chapter: number;
  highlight: { from: number; to: number } | null;
  selectedVerse: number | null;
  commentaries: string[];
  focus: Focus | null; // detail sheet ("peek") contents
  topic: string | null;
  /** The word study open in Words (cleared on going to another view). */
  word: string | null;
  setWord: (id: string | null) => void;
  /** The note open in the Notebook (cleared on going to another view). */
  note: string | null;
  setNote: (id: string | null) => void;
  /** The event last opened in the gospel harmony (it is open again when you come back). */
  gospelEvent: string | null;
  setGospelEvent: (id: string | null) => void;
  /** The context panel tab last open (it opens there next time). */
  studyTab: StudyTab;
  setStudyTab: (t: StudyTab) => void;
  /** Where the Commentaries view is: which commentary, book and chapter. */
  commentaryAt: { id: string; book: string; chapter: number } | null;
  openCommentary: (at: { id: string; book: string; chapter: number } | null) => void;
  /** The reader's Context panel is open (not remembered between visits). */
  panel: boolean;
  setPanel: (open: boolean) => void;
  /** The reader's header is scrolled away (the theme button goes with it). */
  chromeHidden: boolean;
  setChromeHidden: (h: boolean) => void;
  /** Share of the reader the study panel takes on phones and tablets (0.2 to 0.8). */
  split: number;
  setSplit: (f: number) => void;
  /** Personal API keys for licensed translations (stored only on this device). */
  keys: { esv: string; apiBible: string };
  setKey: (provider: 'esv' | 'apiBible', value: string) => void;
  setView: (v: View) => void;
  setTranslation: (t: string) => void;
  setCompare: (t: string | null) => void;
  setTheme: (t: State['theme']) => void;
  openRef: (r: Ref) => void;
  goChapter: (book: string, chapter: number) => void;
  /** Reading text size, 0 (smallest) to 4; 2 is the default. */
  textSize: number;
  setTextSize: (n: number) => void;
  /** The timeline's own text size, 0 (smallest) to 4 (see TL_SCALES); 1 is the default. */
  tlTextSize: number;
  setTlTextSize: (n: number) => void;
  selectVerse: (v: number | null) => void;
  toggleCommentary: (id: string) => void;
  peek: (f: Focus | null) => void;
  /** Open an entity inside a specific view (map/timeline/people). */
  showIn: (view: View, f: Focus) => void;
  setTopic: (id: string | null) => void;
}

/** How much the timeline's names are scaled at each of its text sizes. */
export const TL_SCALES = [0.85, 1, 1.15, 1.3, 1.5];

export const useStore = create<State>()(
  persist(
    (set) => ({
      view: 'read',
      translation: 'BSB',
      compareWith: null,
      theme: 'system',
      book: 'JHN',
      chapter: 1,
      highlight: null,
      selectedVerse: null,
      textSize: 2,
      setTextSize: (textSize) => set({ textSize }),
      tlTextSize: 1,
      setTlTextSize: (tlTextSize) => set({ tlTextSize }),
      commentaries: ['matthew-henry', 'adam-clarke', 'scofield', 'catena', 'tyndale'],
      focus: null,
      topic: null,
      word: null,
      setWord: (word) => set({ word }),
      note: null,
      setNote: (note) => set({ note }),
      gospelEvent: null,
      setGospelEvent: (gospelEvent) => set({ gospelEvent }),
      studyTab: 'places',
      setStudyTab: (studyTab) => set({ studyTab }),
      commentaryAt: null,
      openCommentary: (commentaryAt) => set({ commentaryAt, view: 'commentaries', focus: null }),
      panel: typeof window !== 'undefined' && window.innerWidth > 1100,
      setPanel: (panel) => set({ panel }),
      chromeHidden: false,
      setChromeHidden: (chromeHidden) => set({ chromeHidden }),
      split: 0.45,
      setSplit: (f) => set({ split: Math.min(0.8, Math.max(0.2, f)) }),
      keys: { esv: '', apiBible: '' },
      setKey: (provider, value) => set((s) => ({ keys: { ...s.keys, [provider]: value.trim() } })),
      // Words and the Notebook open on their lists when you come to them from another view.
      setView: (view) => set((s) => (s.view === view ? {} : { view, word: null, note: null })),
      setTranslation: (translation) => set({ translation }),
      setCompare: (compareWith) => set({ compareWith }),
      setTheme: (theme) => set({ theme }),
      openRef: (r) =>
        set({
          view: 'read',
          book: r.book,
          chapter: r.chapter,
          highlight: r.verse ? { from: r.verse, to: r.verseEnd ?? r.verse } : null,
          selectedVerse: r.verse ?? null,
          focus: null,
        }),
      goChapter: (book, chapter) => set({ book, chapter, highlight: null, selectedVerse: null }),
      selectVerse: (selectedVerse) => set({ selectedVerse }),
      toggleCommentary: (id) =>
        set((s) => ({ commentaries: s.commentaries.includes(id) ? s.commentaries.filter((c) => c !== id) : [...s.commentaries, id] })),
      peek: (focus) => set({ focus }),
      showIn: (view, focus) => set({ view, focus }),
      setTopic: (topic) => set({ topic }),
    }),
    {
      name: 'selah-state',
      partialize: (s) => ({
        translation: s.translation,
        compareWith: s.compareWith,
        theme: s.theme,
        textSize: s.textSize,
        tlTextSize: s.tlTextSize,
        book: s.book,
        chapter: s.chapter,
        commentaries: s.commentaries,
        view: s.view,
        keys: s.keys,
        studyTab: s.studyTab,
        commentaryAt: s.commentaryAt,
        split: s.split,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, keys: { ...current.keys, ...(p.keys ?? {}) } };
      },
    },
  ),
);
