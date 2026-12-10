import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, type View } from './store';
import { Reader } from './views/Reader';
import { TopicsView } from './views/TopicsView';
import { WordsView } from './views/WordsView';
import { CommentariesView } from './views/CommentariesView';
import { RadialNav } from './components/RadialNav';
import {
  IconCommentary, IconCompass, IconGlobe, IconMap, IconMoon, IconPeople, IconRead, IconStudy, IconSun, IconTimeline, IconTopics, IconWords, Logo,
} from './components/Icons';

const MapView = lazy(() => import('./views/MapView'));
const TimelineView = lazy(() => import('./views/TimelineView'));
const PeopleView = lazy(() => import('./views/PeopleView'));

const NAV: { id: View; label: string; Icon: (p: object) => JSX.Element }[] = [
  { id: 'read', label: 'Read', Icon: IconRead },
  { id: 'map', label: 'Map', Icon: IconMap },
  { id: 'timeline', label: 'Timeline', Icon: IconTimeline },
  { id: 'people', label: 'People', Icon: IconPeople },
  { id: 'topics', label: 'Topics', Icon: IconTopics },
  { id: 'words', label: 'Words', Icon: IconWords },
  { id: 'commentaries', label: 'Commentaries', Icon: IconCommentary },
];
// On phones the bottom bar holds Read and two groups that open as radial menus.
const CONTEXT_GROUP: View[] = ['map', 'timeline', 'people'];
const STUDY_GROUP: View[] = ['topics', 'words', 'commentaries'];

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
  const switchTheme = (t: 'light' | 'dark') => {
    setTheme(t);
    if (!standalone) return;
    const page = document.querySelector('.page');
    if (page) sessionStorage.setItem(SCROLL_KEY, String(page.scrollTop));
    setTimeout(() => location.reload(), 320);
  };
  useEffect(() => {
    const y = restoreY;
    if (!y) return;
    // Wait for the chapter to load, then return to where you were.
    let tries = 0;
    const t = setInterval(() => {
      const page = document.querySelector('.page');
      if (page && page.querySelector('.verse') && page.scrollHeight >= y + page.clientHeight) {
        page.scrollTop = y;
        clearInterval(t);
      } else if (++tries > 40) clearInterval(t);
    }, 100);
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
                </Suspense>
              </Boundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      {/* A solid strip behind the phone's status bar, so text scrolling up there disappears under a clean
          edge instead of showing through the system's blur. */}
      <div className="status-cover" aria-hidden />
      {/* Light / dark: a sun or a moon in the top right corner. It steps aside with the reader's header. */}
      <button
        className={`theme-fab ${chromeHidden && view === 'read' ? 'away' : ''} ${peeking ? 'peeking' : ''}`}
        title={resolved === 'dark' ? 'Switch to light' : 'Switch to dark'}
        aria-label={resolved === 'dark' ? 'Switch to light' : 'Switch to dark'}
        onClick={() => switchTheme(resolved === 'dark' ? 'light' : 'dark')}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={resolved}
            initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 90, scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {resolved === 'dark' ? <IconSun /> : <IconMoon />}
          </motion.span>
        </AnimatePresence>
      </button>
    </>
  );
}
