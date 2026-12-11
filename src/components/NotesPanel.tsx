import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useStore } from '../store';
import { formatRef, parseRef } from '../lib/refs';
import { createNote, noteLinks, pruneIfEmpty, setActiveNote, useActiveNoteId, useNotes, useNotesLoaded } from '../lib/notes';
import { NoteEditor, NoteRow } from './NoteEditor';
import { VerseTip, type VerseTipState } from './VerseTip';

/** The reader's Notes tab: the notes on the open chapter, and the one being written. */
export function NotesPanel() {
  const { book, chapter } = useStore();
  const openRef = useStore((s) => s.openRef);
  const notes = useNotes();
  const loaded = useNotesLoaded();
  const activeId = useActiveNoteId();
  const active = notes.find((n) => n.id === activeId);
  const [tip, setTip] = useState<VerseTipState | null>(null);
  const chapterName = formatRef({ book, chapter });

  // Leaving the tab with an empty note open throws the note away.
  useEffect(() => () => {
    const id = activeId;
    if (id) pruneIfEmpty(id);
  }, [activeId]);

  const onLink = (ref: string, el: HTMLElement) => {
    const r = parseRef(ref);
    // A verse of the open chapter: the text goes to it. Anywhere else: show it, with a way there.
    if (r.book === book && r.chapter === chapter) {
      setTip(null);
      openRef(r);
    } else setTip({ ref, rect: el.getBoundingClientRect() });
  };

  if (active) {
    return (
      <>
        <NoteEditor
          noteId={active.id}
          backLabel={`Notes on ${chapterName}`}
          onBack={() => {
            pruneIfEmpty(active.id);
            setActiveNote(null);
          }}
          onLink={onLink}
          acceptsVerses
        />
        <AnimatePresence>{tip && <VerseTip key={tip.ref} tip={tip} onClose={() => setTip(null)} />}</AnimatePresence>
      </>
    );
  }

  const here = notes.filter((n) => n.book === book && n.chapter === chapter).sort((a, b) => b.updated - a.updated);
  const elsewhere = notes
    .filter((n) => !(n.book === book && n.chapter === chapter) && noteLinks(n.html).some((x) => x.startsWith(`${book} ${chapter}:`) || x === `${book} ${chapter}`))
    .sort((a, b) => b.updated - a.updated);

  return (
    <div className="notes-panel">
      <div className="notes-head">
        <span className="serif">Notes on {chapterName}</span>
        <button className="btn primary" onClick={() => setActiveNote(createNote(book, chapter).id)}>New note</button>
      </div>
      {!loaded ? null : here.length ? (
        <div className="note-list">{here.map((n) => <NoteRow key={n.id} note={n} onOpen={() => setActiveNote(n.id)} />)}</div>
      ) : (
        <div className="side-empty" style={{ paddingTop: 18 }}>
          No notes on {chapterName} yet. Start one, or tap a verse in the text to begin a note with it.
        </div>
      )}
      {elsewhere.length > 0 && (
        <>
          <div className="sec">Other notes that link here</div>
          <div className="note-list">{elsewhere.map((n) => <NoteRow key={n.id} note={n} showChapter onOpen={() => setActiveNote(n.id)} />)}</div>
        </>
      )}
    </div>
  );
}
