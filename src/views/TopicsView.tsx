import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { TOPICS, TOPIC_BY_ID, type Topic, type TopicCategory } from '../data/topics';
import { LEXICON } from '../data/lexicon';
import { PEOPLE } from '../data/people';
import { PLACES } from '../data/places';
import { ALL_EVENTS as EVENTS } from '../data/events';
import { formatRef, parseRef } from '../lib/refs';
import { Excerpt } from '../components/Excerpt';
import { Peek } from '../components/Peek';
import { IconChevronL, IconSearch } from '../components/Icons';

function RefChips({ refs }: { refs: string[] }) {
  const openRef = useStore((s) => s.openRef);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <div className="refchips">
        {refs.map((r) => (
          <button key={r} className="refchip" aria-pressed={open === r} onClick={() => setOpen(open === r ? null : r)} onDoubleClick={() => openRef(parseRef(r))}>
            {formatRef(r)}
          </button>
        ))}
      </div>
      <AnimatePresence>
        {open && (
          <motion.div key={open} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden' }}>
            <div className="ref-card" style={{ marginTop: 10 }}><Excerpt refStr={open} max={5} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Category({ c, i }: { c: TopicCategory; i: number }) {
  const [open, setOpen] = useState(i === 0);
  return (
    <div className="cat">
      <button className="cat-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div>
          <b>{c.title}</b>
          <span>{c.summary}</span>
        </div>
        <span className="count">{c.refs.length} texts</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
            <div className="cat-refs">
              {c.refs.map((r) => (
                <div key={r.ref} className="ref-card"><Excerpt refStr={r.ref} note={r.note} max={4} /></div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TopicPage({ topic }: { topic: Topic }) {
  const setTopic = useStore((s) => s.setTopic);
  const total = topic.categories.reduce((n, c) => n + c.refs.length, 0);
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
      <button className="btn ghost" onClick={() => setTopic(null)} style={{ marginLeft: -10 }}><IconChevronL /> All topics</button>
      <div className="topic-hero" style={{ background: `linear-gradient(135deg, ${topic.accent}, color-mix(in srgb, ${topic.accent} 55%, #0e1014))` }}>
        <div className="field">{topic.field} · {total} key texts · {topic.views.length} traditions</div>
        <h2>{topic.title}</h2>
        <p className="q">{topic.question}</p>
      </div>
      <div className="topic-layout">
        <div className="prose">
          <p style={{ marginTop: 0 }}>{topic.overview}</p>
          <h3 id="texts">What the texts say</h3>
          {topic.categories.map((c, i) => <Category key={c.title} c={c} i={i} />)}
          <h3 id="views">How the traditions read them</h3>
          {topic.views.map((v) => (
            <div className="view-card" key={v.name}>
              <h4>{v.name}</h4>
              <div className="held">{v.held}</div>
              <p>{v.summary}</p>
              <RefChips refs={v.keyTexts} />
            </div>
          ))}
          <h3 id="tensions">Tensions and open questions</h3>
          {topic.tensions.map((tn) => (
            <div className="tension" key={tn.title}>
              <b>{tn.title}</b>
              <p>{tn.text}</p>
              <RefChips refs={tn.refs} />
            </div>
          ))}
          <h3 id="synthesis">Synthesis</h3>
          <div className="synth">{topic.synthesis}</div>
          <p className="muted" style={{ fontSize: 14, marginTop: 18, fontFamily: 'var(--sans)' }}>
            This synthesis aims to describe each position as its own adherents would. Tap a reference to read it; double-tap to open it in the reader.
          </p>
        </div>
        <nav className="toc">
          <div className="label" style={{ margin: '0 10px 6px' }}>On this page</div>
          <a href="#texts" onClick={(e) => { e.preventDefault(); document.getElementById('texts')?.scrollIntoView({ behavior: 'smooth' }); }}>What the texts say</a>
          <a href="#views" onClick={(e) => { e.preventDefault(); document.getElementById('views')?.scrollIntoView({ behavior: 'smooth' }); }}>Traditions</a>
          <a href="#tensions" onClick={(e) => { e.preventDefault(); document.getElementById('tensions')?.scrollIntoView({ behavior: 'smooth' }); }}>Tensions</a>
          <a href="#synthesis" onClick={(e) => { e.preventDefault(); document.getElementById('synthesis')?.scrollIntoView({ behavior: 'smooth' }); }}>Synthesis</a>
          <div className="label" style={{ margin: '18px 10px 6px' }}>Other topics</div>
          {TOPICS.filter((t) => t.id !== topic.id).map((t) => (
            <a key={t.id} href={`#topics`} onClick={(e) => { e.preventDefault(); setTopic(t.id); document.querySelector('.topics')?.scrollTo({ top: 0 }); }}>{t.title}</a>
          ))}
        </nav>
      </div>
    </motion.div>
  );
}

function SearchResults({ q }: { q: string }) {
  const setTopic = useStore((s) => s.setTopic);
  const peek = useStore((s) => s.peek);
  const s = q.toLowerCase();
  const topics = TOPICS.filter((t) => [t.title, t.field, t.question, t.overview, ...t.categories.map((c) => c.title + ' ' + c.summary), ...t.views.map((v) => v.name)].join(' ').toLowerCase().includes(s));
  const words = LEXICON.filter((l) => [l.gloss, l.translit, l.definition, ...l.range, ...l.triggers].join(' ').toLowerCase().includes(s));
  const people = PEOPLE.filter((p) => (p.name + ' ' + p.summary).toLowerCase().includes(s)).slice(0, 12);
  const places = PLACES.filter((p) => (p.name + ' ' + p.summary).toLowerCase().includes(s)).slice(0, 12);
  const events = EVENTS.filter((e) => (e.title + ' ' + e.summary).toLowerCase().includes(s)).slice(0, 12);
  const none = !topics.length && !words.length && !people.length && !places.length && !events.length;
  return (
    <div style={{ marginTop: 8 }}>
      {none && <p className="muted">Nothing catalogued matches “{q}” yet.</p>}
      {topics.length > 0 && (<><div className="sec">Topics</div><div className="refchips">{topics.map((t) => <button key={t.id} className="refchip" onClick={() => setTopic(t.id)}>{t.title}</button>)}</div></>)}
      {words.length > 0 && (<><div className="sec">Word studies</div><div className="refchips">{words.map((l) => <button key={l.id} className="refchip" style={{ color: 'var(--word)' }} onClick={() => peek({ kind: 'word', id: l.id })}>{l.translit} — {l.gloss}</button>)}</div></>)}
      {people.length > 0 && (<><div className="sec">People</div><div className="refchips">{people.map((p) => <button key={p.id} className="refchip" onClick={() => peek({ kind: 'person', id: p.id })}>{p.name}</button>)}</div></>)}
      {places.length > 0 && (<><div className="sec">Places</div><div className="refchips">{places.map((p) => <button key={p.id} className="refchip" style={{ color: 'var(--place)' }} onClick={() => peek({ kind: 'place', id: p.id })}>{p.name}</button>)}</div></>)}
      {events.length > 0 && (<><div className="sec">Events</div><div className="refchips">{events.map((e) => <button key={e.id} className="refchip" onClick={() => peek({ kind: 'event', id: e.id })}>{e.title}</button>)}</div></>)}
    </div>
  );
}

export function TopicsView() {
  const topicId = useStore((s) => s.topic);
  const setTopic = useStore((s) => s.setTopic);
  const [q, setQ] = useState('');
  const topic = topicId ? TOPIC_BY_ID[topicId] : null;
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="topics scroll-y">
        <div className="topics-inner">
          {topic ? (
            <TopicPage key={topic.id} topic={topic} />
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="topics-title">Topical research</h1>
              <p className="topics-lead">Instead of reading front to back, gather everything Scripture says on a question — grouped, set beside the major traditions, with the tensions left honestly in view.</p>
              <label className="search" style={{ maxWidth: 520, marginBottom: 22 }}>
                <IconSearch />
                <input placeholder="Search topics, words, people, places, events…" value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
              {q.trim().length > 1 ? (
                <SearchResults q={q.trim()} />
              ) : (
                <div className="topic-grid">
                  {TOPICS.map((t, i) => (
                    <motion.button
                      key={t.id}
                      className="topic-card"
                      onClick={() => setTopic(t.id)}
                      initial={{ opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <span className="glow" style={{ background: t.accent }} />
                      <span className="label" style={{ color: t.accent }}>{t.field}</span>
                      <h3>{t.title}</h3>
                      <p>{t.question}</p>
                      <span className="meta">{t.categories.reduce((n, c) => n + c.refs.length, 0)} texts · {t.categories.length} themes · {t.views.length} traditions</span>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
      <Peek view="topics" />
    </div>
  );
}
