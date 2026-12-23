import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../store';
import { BOOKS } from '../data/books';
import { formatRef } from '../lib/refs';
import { createNote, notePlain, pruneIfEmpty, removeCustomTag, setActiveNote, useAllTags, useNotes, useNotesLoaded } from '../lib/notes';
import { NoteEditor, NoteRow } from '../components/NoteEditor';
import { VerseTip, type VerseTipState } from '../components/VerseTip';
import { IconSearch } from '../components/Icons';

const BOOK_ORDER = Object.fromEntries(BOOKS.map((b, i) => [b.id, i]));

/** Every note, to search, filter by tag and open. */
export function NotebookView() {
  const notes = useNotes();
  const loaded = useNotesLoaded();
  const { standard, custom } = useAllTags();
  const { book, chapter } = useStore();
  // The open note is kept in the store, so Back and Forward can return to it.
  const openId = useStore((s) => s.note);
  const setOpenId = useStore((s) => s.setNote);
  const [tag, setTag] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [order, setOrder] = useState<'recent' | 'bible'>('recent');
  const [tip, setTip] = useState<VerseTipState | null>(null);
  const open = notes.find((n) => n.id === openId);

  const toReader = (id: string) => {
    const n = notes.find((x) => x.id === id);
    if (!n) return;
    const s = useStore.getState();
    s.goChapter(n.book, n.chapter);
    s.setStudyTab('notes');
    s.setPanel(true);
    setActiveNote(n.id);
    s.setView('read');
  };

  const needle = q.trim().toLowerCase();
  const shown = notes
    .filter((n) => !tag || n.tags.includes(tag))
    .filter((n) => !needle || `${n.title} ${notePlain(n.html)} ${formatRef({ book: n.book, chapter: n.chapter })} ${n.tags.join(' ')}`.toLowerCase().includes(needle))
    .sort((a, b) => (order === 'recent' ? b.updated - a.updated : BOOK_ORDER[a.book] - BOOK_ORDER[b.book] || a.chapter - b.chapter || b.updated - a.updated));
  const used = new Set(notes.flatMap((n) => n.tags));

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div className="topics scroll-y">
        <div className="topics-inner notebook">
          {open ? (
            <motion.div key={open.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <NoteEditor
                noteId={open.id}
                backLabel="All notes"
                onBack={() => {
                  pruneIfEmpty(open.id);
                  setOpenId(null);
                }}
                onLink={(ref, el) => setTip({ ref, rect: el.getBoundingClientRect() })}
                actions={<button className="btn ghost" onClick={() => toReader(open.id)}>Open with {formatRef({ book: open.book, chapter: open.chapter })}</button>}
              />
            </motion.div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h1 className="topics-title">Notebook</h1>
              <p className="topics-lead">Your notes, kept on this device. Write them beside the text from the Notes tab of a chapter’s context panel.</p>
              <div className="notebook-bar">
                <label className="search">
                  <IconSearch />
                  <input placeholder="Search your notes" value={q} onChange={(e) => setQ(e.target.value)} />
                </label>
                <button className="btn primary" onClick={() => setOpenId(createNote(book, chapter).id)}>New note on {formatRef({ book, chapter })}</button>
              </div>
              <div className="note-tags notebook-tags">
                <button className="tag" aria-pressed={!tag} onClick={() => setTag(null)}>All notes</button>
                {[...standard, ...custom].map((t) => (
                  <span key={t} className="tag-wrap">
                    <button className="tag" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>{t}</button>
                    {custom.includes(t) && !used.has(t) && (
                      <button className="tag-x" aria-label={`Remove the tag ${t}`} title="Remove this unused tag" onClick={() => { removeCustomTag(t); if (tag === t) setTag(null); }}>×</button>
                    )}
                  </span>
                ))}
                <span className="grow" />
                <button className="tag" aria-pressed={order === 'bible'} onClick={() => setOrder(order === 'bible' ? 'recent' : 'bible')}>
                  {order === 'bible' ? 'In Bible order' : 'Most recent first'}
                </button>
              </div>
              {!loaded ? null : shown.length ? (
                <div className="note-list notebook-list">
                  {shown.map((n) => <NoteRow key={n.id} note={n} showChapter onOpen={() => setOpenId(n.id)} />)}
                </div>
              ) : (
                <div className="side-empty">
                  <span className="serif">{notes.length ? 'No notes match' : 'No notes yet'}</span>
                  {notes.length ? 'Try another word or tag.' : 'Open a chapter, then the Notes tab in its context panel, to write your first.'}
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
      <AnimatePresence>{tip && <VerseTip key={tip.ref} tip={tip} onClose={() => setTip(null)} />}</AnimatePresence>
    </div>
  );
}
