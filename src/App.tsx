import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore, type View } from './store';
import { Reader } from './views/Reader';
import { TopicsView } from './views/TopicsView';
import { WordsView } from './views/WordsView';
import { IconMap, IconMoon, IconPeople, IconRead, IconSun, IconTimeline, IconTopics, IconWords, Logo } from './components/Icons';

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
];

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

export function App() {
  const view = useStore((s) => s.view);
  const setView = useStore((s) => s.setView);
  const setTheme = useStore((s) => s.setTheme);
  const peek = useStore((s) => s.peek);
  const resolved = useResolvedTheme();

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
      <div className="app">
        <nav className="rail" aria-label="Sections">
          <div className="brand" title="Selah"><Logo /></div>
          {NAV.map(({ id, label, Icon }) => (
            <button
              key={id}
              className={`nav-btn nav-${id}`}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => {
                if (view !== id) peek(null);
                setView(id);
              }}
            >
              {view === id && <motion.span layoutId="navpill" className="pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
              {id === 'read' ? (
                // On phones Read is the centre of the bottom bar, raised in a bulge above the rest.
                <span className="orb"><Icon /></span>
              ) : (
                <Icon />
              )}
              {label}
            </button>
          ))}
          <div className="spacer" />
          <span className="bump" aria-hidden />
          <button className="icon-btn theme-btn" title="Toggle light / dark" onClick={() => setTheme(resolved === 'dark' ? 'light' : 'dark')}>
            {resolved === 'dark' ? <IconSun /> : <IconMoon />}
            <span className="theme-label">{resolved === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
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
                </Suspense>
              </Boundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </>
  );
}
