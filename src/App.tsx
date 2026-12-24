import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { loadAllPeople } from './data/peopleAll';
import { isTyping } from './lib/keys';
import { loadNotes } from './lib/notes';
import { useStore, type View } from './store';
import { goBack, goForward, useBackForward } from './lib/backForward';
import { Reader } from './views/Reader';
import { TopicsView } from './views/TopicsView';
import { WordsView } from './views/WordsView';
import { CommentariesView } from './views/CommentariesView';
import { NotebookView } from './views/NotebookView';
import { RadialNav } from './components/RadialNav';
import { SearchSheet } from './components/SearchSheet';
import {
  IconBack, IconCommentary, IconCompass, IconForward, IconGospels, IconNotebook, IconGlobe, IconMap, IconMoon, IconPeople, IconRead, IconSearch, IconStudy, IconSun, IconTextSize, IconTimeline, IconTopics, IconWords, Logo,
} from './components/Icons';

const MapView = lazy(() => import('./views/MapView'));
const TimelineView = lazy(() => import('./views/TimelineView'));
const PeopleView = lazy(() => import('./views/PeopleView'));
const GospelsView = lazy(() => import('./views/GospelsView'));

const NAV: { id: View; label: string; Icon: (p: object) => JSX.Element }[] = [
  { id: 'read', label: 'Read', Icon: IconRead },
  { id: 'map', label: 'Map', Icon: IconMap },
  { id: 'timeline', label: 'Timeline', Icon: IconTimeline },
  { id: 'people', label: 'People', Icon: IconPeople },
  { id: 'topics', label: 'Topics', Icon: IconTopics },
  { id: 'gospels', label: 'Gospels', Icon: IconGospels },
  { id: 'words', label: 'Words', Icon: IconWords },
  { id: 'commentaries', label: 'Commentaries', Icon: IconCommentary },
  { id: 'notebook', label: 'Notebook', Icon: IconNotebook },
];
// On phones the bottom bar holds Read and two groups that open as radial menus.
const CONTEXT_GROUP: View[] = ['map', 'timeline', 'people'];
// Commentaries, the longest name, sits where its label has the most room (see RadialNav).
const STUDY_GROUP: View[] = ['topics', 'commentaries', 'gospels', 'words', 'notebook'];

function useResolvedTheme() {
  const theme = useStore((s) => s.theme);
  const [sys, setSys] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = () => setSys(mq.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  const resolved = theme === 'system' ? (sys ? 'dark' : 'light') : theme;
  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    // The phone's status bar takes its colour from theme-color: follow the app's theme, not the system's.
    const c = resolved === 'dark' ? '#101216' : '#f6f3ec';
    // A fresh tag rather than an edited one: iPhone home-screen apps notice a new tag more reliably.
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
    const m = document.createElement('meta');
    m.name = 'theme-color';
    m.content = c;
    document.head.appendChild(m);
    document.documentElement.style.background = c;
  }, [resolved]);
  return resolved;
}

class Boundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100%', textAlign: 'center', padding: 24 }}>
        <div>
          <div className="serif" style={{ fontSize: 28, marginBottom: 6 }}>This view couldn’t load</div>
          <p className="muted" style={{ maxWidth: 420 }}>{this.state.err.message}</p>
          <button className="btn primary" onClick={() => location.reload()}>Try again</button>
        </div>
      </div>
    );
  }
}

function Loading() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
      <div className="spinner" />
    </div>
  );
}

/**
 * A phone held sideways shows its bar along the short edge with the charging port, away from the
 * camera notch. Turned so the notch is on the left (the screen rotated 90°), the port is on the right;
 * turned the other way, on the left. Returns null when the phone isn't sideways.
 */
function usePortSide(): 'left' | 'right' | null {
  const q = '(orientation: landscape) and (max-height: 500px)';
  const read = (): 'left' | 'right' | null => {
    if (!window.matchMedia(q).matches) return null;
    const angle = screen.orientation?.angle ?? (window as unknown as { orientation?: number }).orientation ?? 90;
    return angle === 270 || angle === -90 ? 'left' : 'right';
  };
  const [side, setSide] = useState(read);
  useEffect(() => {
    const upd = () => setSide(read());
    const mq = window.matchMedia(q);
    mq.addEventListener('change', upd);
    window.addEventListener('resize', upd);
    window.addEventListener('orientationchange', upd);
    screen.orientation?.addEventListener('change', upd);
    return () => {
      mq.removeEventListener('change', upd);
      window.removeEventListener('resize', upd);
      window.removeEventListener('orientationchange', upd);
      screen.orientation?.removeEventListener('change', upd);
    };
  }, []);
  useEffect(() => {
    // The radial menus read this to fan toward the text.
    if (side) document.documentElement.dataset.rail = side;
    else delete document.documentElement.dataset.rail;
  }, [side]);
  return side;
}

/** The phone bar (Almanac · Read · Study) is showing: an upright phone, or one held sideways. */
function usePhoneBar() {
  const q = '(max-width: 760px), (orientation: landscape) and (max-height: 500px)';
  const [on, setOn] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const upd = () => setOn(mq.matches);
    mq.addEventListener('change', upd);
    window.addEventListener('resize', upd);
    return () => {
      mq.removeEventListener('change', upd);
      window.removeEventListener('resize', upd);
    };
  }, []);
  return on;
}

/** Opened from the home screen, where the iPhone colours the status bar only when the app starts. */
const standalone =
  (navigator as unknown as { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches;
const SCROLL_KEY = 'selah-scroll-after-theme';
// Where the reader was before such a restart (read once, at start).
const restoreY = Number(sessionStorage.getItem(SCROLL_KEY)) || 0;
sessionStorage.removeItem(SCROLL_KEY);

export function App() {
  const phoneBar = usePhoneBar();
  const port = usePortSide();
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const setTheme = useStore((s) => s.setTheme);
  const peek = useStore((s) => s.peek);
  const resolved = useResolvedTheme();
  const chromeHidden = useStore((s) => s.chromeHidden);
  // In the home-screen app the status bar keeps the colour it started with, so after switching
  // light and dark the app restarts itself (once the icon has turned), keeping your place.
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);
  // "/" or Ctrl/Cmd+K opens search.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === '/' && !isTyping(e)) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        setSearching(true);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const switchTheme = (t: 'light' | 'dark') => {
    setTheme(t);
    if (!standalone) return;
    const page = document.querySelector('.page');
    if (page) sessionStorage.setItem(SCROLL_KEY, String(page.scrollTop));
    sessionStorage.setItem('selah-theme-wash', '1');
    // A wash of the new colour, with its sun or moon, covers the restart so it reads as one smooth
    // change rather than the screen going blank.
    const dark = t === 'dark';
    const w = document.createElement('div');
    w.style.cssText = `position:fixed;inset:0;z-index:999;display:grid;place-items:center;opacity:0;transition:opacity .25s ease;background:${dark ? '#101216' : '#f6f3ec'};color:${dark ? '#e0b84a' : '#a8780e'}`;
    w.innerHTML = `<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${dark ? '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>' : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'}</svg>`;
    document.body.appendChild(w);
    requestAnimationFrame(() => (w.style.opacity = '1'));
    setTimeout(() => location.reload(), 260);
  };
  useEffect(() => {
    const wash = document.getElementById('theme-wash');
    const y = restoreY;
    if (!y && !wash) return;
    const lift = () => {
      if (!wash) return;
      wash.style.opacity = '0';
      setTimeout(() => wash.remove(), 400);
    };
    // Wait for the chapter to load, return to where you were, then lift the wash.
    let tries = 0;
    const t = setInterval(() => {
      const page = document.querySelector('.page');
      const ready = page && page.querySelector('.verse');
      if (ready && (!y || page.scrollHeight >= y + page.clientHeight)) {
        if (y) page.scrollTop = y;
        clearInterval(t);
        lift();
      } else if (!document.querySelector('.page') && document.querySelector('.view') && tries > 3) {
        // Not in the reader: nothing to wait for.
        clearInterval(t);
        lift();
      } else if (++tries > 40) {
        clearInterval(t);
        lift();
      }
    }, 60);
    return () => clearInterval(t);
  }, []);
  const panelOpen = useStore((s) => s.panel);
  const setPanel = useStore((s) => s.setPanel);
  const peeking = useStore((s) => !!s.focus);
  const go = (id: View) => {
    if (view !== id) peek(null);
    setView(id);
  };
  const group = (ids: View[]) =>
    ids.map((id) => {
      const n = NAV.find((x) => x.id === id)!;
      return { id, label: n.label, icon: <n.Icon />, active: view === id, onSelect: () => go(id) };
    });

  // The full index of people loads once the app is up (about a megabyte).
  useEffect(() => {
    loadNotes();
    const t = setTimeout(() => loadAllPeople(), 300);
    return () => clearTimeout(t);
  }, []);

  // Hash routing (#map, #timeline …) so views can be bookmarked.
  useEffect(() => {
    const fromHash = () => {
      const h = location.hash.slice(1) as View;
      if (NAV.some((n) => n.id === h)) setView(h);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, []);
  useEffect(() => {
    if (location.hash.slice(1) !== view) history.replaceState(null, '', `#${view}`);
  }, [view]);

  return (
    <>
      <div className="aurora" aria-hidden><i /><i /><i /></div>
      <div className={`app ${port ? `sideways rail-${port}` : ''}`}>
        <nav className="rail" aria-label="Sections">
          <div className="brand" title="Selah"><Logo /></div>
          {NAV.map(({ id, label, Icon }) => {
            // On the phone bar, once you are reading, the big centre button turns gold and becomes
            // Context: it opens and closes the panel of people and places, original languages and
            // commentary. Anywhere else it is Read and brings you back to the text.
            const asCtx = id === 'read' && phoneBar && view === 'read';
            return (
              <button
                key={id}
                className={`nav-btn nav-${id} ${asCtx ? 'as-ctx' : ''}`}
                aria-current={view === id ? 'page' : undefined}
                aria-pressed={asCtx ? panelOpen : undefined}
                aria-label={asCtx ? 'Context: people and places, original languages, commentary' : undefined}
                onClick={() => (asCtx ? setPanel(!panelOpen) : go(id))}
              >
                {view === id && <motion.span layoutId="navpill" className="pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                {id === 'read' ? (
                  // On phones Read is the centre of the bottom bar, raised in a bulge above the rest.
                  <span className="orb">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={asCtx ? 'ctx' : 'read'}
                        initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                        animate={{ rotate: 0, scale: 1, opacity: 1 }}
                        exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        style={{ display: 'grid', placeItems: 'center' }}
                      >
                        {asCtx ? <IconCompass /> : <Icon />}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                ) : (
                  <Icon />
                )}
                {asCtx ? 'Context' : label}
              </button>
            );
          })}
          <RadialNav className="nav-ctx" side="left" label="Almanac" icon={<IconGlobe />} items={group(CONTEXT_GROUP)} />
          <RadialNav className="nav-study" side="right" label="Study" icon={<IconStudy />} items={group(STUDY_GROUP)} />
          <span className="bump" aria-hidden />
        </nav>
        <main className="main">
          <Corners view={view} away={chromeHidden && view === 'read'} peeking={peeking} resolved={resolved} switchTheme={switchTheme} onSearch={() => setSearching(true)} />
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              className="view"
              initial={{ opacity: 0, scale: 0.985, filter: 'blur(6px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 1.01, filter: 'blur(6px)' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Boundary>
                <Suspense fallback={<Loading />}>
                  {view === 'read' && <Reader />}
                  {view === 'map' && <MapView />}
                  {view === 'timeline' && <TimelineView />}
                  {view === 'people' && <PeopleView />}
                  {view === 'topics' && <TopicsView />}
                  {view === 'words' && <WordsView />}
                  {view === 'commentaries' && <CommentariesView />}
                  {view === 'notebook' && <NotebookView />}
                  {view === 'gospels' && <GospelsView />}
                </Suspense>
              </Boundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      {/* A solid strip behind the phone's status bar, so text scrolling up there disappears under a clean
          edge instead of showing through the system's blur. */}
      <div className="status-cover" aria-hidden />
      <AnimatePresence>{searching && <SearchSheet onClose={closeSearch} />}</AnimatePresence>
    </>
  );
}

const TEXT_SCALES = [0.92, 1, 1.1, 1.22, 1.36];

/**
 * The corner buttons over the page: Back and Forward top left; light / dark and text size, then search,
 * top right. They step aside with the reader's header.
 */
function Corners({ away, peeking, resolved, switchTheme, onSearch, view }: { view: string; away: boolean; peeking: boolean; resolved: 'light' | 'dark'; switchTheme: (t: 'light' | 'dark') => void; onSearch: () => void }) {
  const textSize = useStore((s) => s.textSize);
  useEffect(() => {
    document.documentElement.style.setProperty('--ts', String(TEXT_SCALES[textSize] ?? 1));
  }, [textSize]);
  const { canBack, canForward } = useBackForward();
  return (
    <>
      <div className={`corners corners-l ${away ? 'away' : ''}`}>
        <button className="theme-fab" title="Back" aria-label="Back to where you were" disabled={!canBack} onClick={goBack}>
          <IconBack />
        </button>
        <button className="theme-fab" title="Forward" aria-label="Forward again" disabled={!canForward} onClick={goForward}>
          <IconForward />
        </button>
      </div>
      <div className={`corners corners-r ${away ? 'away' : ''} ${peeking ? 'peeking' : ''}`}>
        <DisplayMenu view={view} away={away} resolved={resolved} switchTheme={switchTheme} />
        <button className="theme-fab" title="Search" aria-label="Search verses, books, people and places" onClick={onSearch}>
          <IconSearch />
        </button>
      </div>
    </>
  );
}

/** Light or dark, and the text size, in one small menu. */
function DisplayMenu({ view, away, resolved, switchTheme }: { view: string; away: boolean; resolved: 'light' | 'dark'; switchTheme: (t: 'light' | 'dark') => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const textSize = useStore((s) => s.textSize);
  const setReadSize = useStore((s) => s.setTextSize);
  // The timeline keeps a text size of its own, so its names can be made larger without changing the reading text.
  const tlTextSize = useStore((s) => s.tlTextSize);
  const setTlTextSize = useStore((s) => s.setTlTextSize);
  const onTimeline = view === 'timeline';
  const size = onTimeline ? tlTextSize : textSize;
  const setSize = onTimeline ? setTlTextSize : setReadSize;
  useEffect(() => {
    if (away) setOpen(false);
  }, [away]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="display-menu" ref={ref}>
      <button
        className="theme-fab"
        title="Light, dark and text size"
        aria-label="Light, dark and text size"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <IconTextSize />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="display-pop"
            role="dialog"
            aria-label="Light, dark and text size"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
          >
            <div className="dp-theme">
              <button aria-pressed={resolved === 'light'} onClick={() => resolved !== 'light' && switchTheme('light')}>
                <IconSun /> Light
              </button>
              <button aria-pressed={resolved === 'dark'} onClick={() => resolved !== 'dark' && switchTheme('dark')}>
                <IconMoon /> Dark
              </button>
            </div>
            <div className="dp-label">{onTimeline ? 'Timeline text size' : 'Text size'}</div>
            <div className="dp-sizes">
              {[0, 1, 2, 3, 4].map((n) => (
                <button key={n} aria-pressed={size === n} aria-label={`Size ${n + 1} of 5`} onClick={() => setSize(n)} style={{ fontSize: 12 + n * 3 }}>
                  A
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
