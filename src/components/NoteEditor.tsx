import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BOOKS, BOOK_BY_ID } from '../data/books';
import { formatRef, parseHumanRef } from '../lib/refs';
import {
  addCustomTag, deleteNote, getNote, imageToDataUrl, notePlain, registerInserter, saveNote, useAllTags, useNotes, type Note,
} from '../lib/notes';
import { IconChevronL } from './Icons';

interface Suggestion {
  label: string;
  /** A finished reference: choosing it makes the link. */
  ref?: string;
  /** Only a book so far: choosing it writes the name and waits for the chapter. */
  fill?: string;
}

/** What "/…" might mean: a verse of the note's own chapter (/16), a chapter and verse of its book
 *  (/3:16), or any book, chapter and verse (/john 3:16). */
export function suggestRefs(q: string, here: { book: string; chapter: number }): Suggestion[] {
  const s = q.trim();
  if (!s) return [];
  let m = s.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
  if (m) {
    const ref = `${here.book} ${here.chapter}:${m[1]}${m[2] ? `-${m[2]}` : ''}`;
    return [{ label: formatRef(ref), ref }];
  }
  m = s.match(/^(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/);
  if (m) {
    if (Number(m[1]) < 1 || Number(m[1]) > BOOK_BY_ID[here.book].chapters) return [];
    const ref = `${here.book} ${Number(m[1])}:${m[2]}${m[3] ? `-${m[3]}` : ''}`;
    return [{ label: formatRef(ref), ref }];
  }
  m = s.toLowerCase().match(/^([1-3]?\s*[a-z][a-z .]*?)\s*(\d+)?(?:\s*[:.]\s*(\d+)?(?:\s*-\s*(\d+))?)?$/);
  if (!m) return [];
  const name = m[1].replace(/\./g, '').replace(/\s+/g, ' ').trim();
  const compact = name.replace(/\s/g, '');
  const books = BOOKS.filter((b) => {
    const n = b.name.toLowerCase();
    return n.startsWith(name) || n.replace(/\s/g, '').startsWith(compact) || b.id.toLowerCase() === compact;
  });
  const alias = parseHumanRef(name);
  if (alias && !books.some((b) => b.id === alias.book)) books.unshift(BOOK_BY_ID[alias.book]);
  return books.slice(0, 6).flatMap((b): Suggestion[] => {
    if (!m![2]) return [{ label: b.name, fill: `${b.name} ` }];
    const ch = Number(m![2]);
    // One-chapter books are cited by verse alone ("Jude 5").
    if (b.chapters === 1 && !m![3]) {
      const ref = `${b.id} 1:${ch}`;
      return [{ label: formatRef(ref), ref }];
    }
    if (ch < 1 || ch > b.chapters) return [];
    const ref = `${b.id} ${ch}${m![3] ? `:${m![3]}${m![4] ? `-${m![4]}` : ''}` : ''}`;
    return [{ label: formatRef(ref), ref }];
  });
}

function linkNode(ref: string) {
  const a = document.createElement('a');
  a.className = 'vlink';
  a.dataset.ref = ref;
  a.contentEditable = 'false';
  a.textContent = formatRef(ref);
  return a;
}

interface Autocomplete {
  node: Text;
  start: number;
  end: number;
  q: string;
  rect: DOMRect;
  sel: number;
}

export function NoteEditor({
  noteId, backLabel, onBack, onLink, acceptsVerses, actions,
}: {
  noteId: string;
  backLabel: string;
  onBack: () => void;
  /** A verse link in the note was tapped. */
  onLink: (ref: string, el: HTMLElement) => void;
  /** In the reader: verses tapped in the text drop in as links. */
  acceptsVerses?: boolean;
  actions?: ReactNode;
}) {
  const note = useNotes().find((n) => n.id === noteId);
  const { standard, custom } = useAllTags();
  const body = useRef<HTMLDivElement>(null);
  const lastRange = useRef<Range | null>(null);
  const dismissed = useRef<{ node: Text; start: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [ac, setAc] = useState<Autocomplete | null>(null);
  const [addingTag, setAddingTag] = useState(false);
  const here = note ? { book: note.book, chapter: note.chapter } : { book: 'JHN', chapter: 1 };
  const items = ac ? suggestRefs(ac.q, here) : [];

  // The note's text goes in once; after that the page holds it and each change is saved from there.
  useEffect(() => {
    if (body.current) body.current.innerHTML = getNote(noteId)?.html ?? '';
    lastRange.current = null;
  }, [noteId]);

  const save = () => {
    const el = body.current;
    if (!el) return;
    if (el.innerHTML === '<br>') el.innerHTML = '';
    saveNote({ id: noteId, html: el.innerHTML });
  };

  /** Puts nodes where the caret last was in the note (or at its end), and the caret after them. */
  const insertAt = (nodes: Node[], range?: Range | null) => {
    const el = body.current;
    if (!el || !nodes.length) return;
    let r = range ?? lastRange.current;
    if (!r || !el.contains(r.startContainer)) {
      r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(false);
    }
    r.deleteContents();
    const frag = document.createDocumentFragment();
    nodes.forEach((n) => frag.appendChild(n));
    const last = nodes[nodes.length - 1];
    r.insertNode(frag);
    const after = document.createRange();
    after.setStartAfter(last);
    after.collapse(true);
    lastRange.current = after;
    if (document.activeElement === el) {
      const s = getSelection();
      s?.removeAllRanges();
      s?.addRange(after);
    }
    save();
  };
  const insertLink = (ref: string, range?: Range | null) => insertAt([linkNode(ref), document.createTextNode(' ')], range);
  const insertImage = async (file: Blob) => {
    try {
      const img = document.createElement('img');
      img.src = await imageToDataUrl(file);
      insertAt([img, document.createElement('br')]);
    } catch {
      window.alert('That picture could not be added.');
    }
  };

  useEffect(() => {
    if (!acceptsVerses) return;
    registerInserter((ref) => insertLink(ref));
    return () => registerInserter(null);
  }, [noteId, acceptsVerses]);

  // "/" starts a reference: watch the text just before the caret.
  const detect = () => {
    const s = getSelection();
    const el = body.current;
    if (!s || !s.rangeCount || !s.isCollapsed || !el?.contains(s.anchorNode) || s.anchorNode?.nodeType !== Node.TEXT_NODE) return setAc(null);
    const node = s.anchorNode as Text;
    const off = s.anchorOffset;
    const m = node.data.slice(0, off).match(/(^|[\s (])\/([^/\n]{0,24})$/);
    if (!m) return setAc(null);
    const start = off - m[2].length - 1;
    if (dismissed.current?.node === node && dismissed.current.start === start) return setAc(null);
    const r = document.createRange();
    r.setStart(node, start);
    r.setEnd(node, off);
    const rect = r.getBoundingClientRect();
    setAc((prev) => ({ node, start, end: off, q: m[2], rect, sel: prev && prev.q === m[2] ? prev.sel : 0 }));
  };

  useEffect(() => {
    const f = () => {
      const s = getSelection();
      if (s?.rangeCount && body.current?.contains(s.anchorNode)) {
        lastRange.current = s.getRangeAt(0).cloneRange();
        detect();
      }
    };
    document.addEventListener('selectionchange', f);
    return () => document.removeEventListener('selectionchange', f);
  }, []);

  const choose = (it: Suggestion) => {
    if (!ac) return;
    if (it.ref) {
      const r = document.createRange();
      r.setStart(ac.node, ac.start);
      r.setEnd(ac.node, ac.end);
      setAc(null);
      insertLink(it.ref, r);
    } else if (it.fill) {
      ac.node.replaceData(ac.start + 1, ac.end - ac.start - 1, it.fill);
      const pos = ac.start + 1 + it.fill.length;
      const s = getSelection();
      const r = document.createRange();
      r.setStart(ac.node, pos);
      r.collapse(true);
      s?.removeAllRanges();
      s?.addRange(r);
      save();
      detect();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!ac) return;
    if (e.key === 'Escape') {
      dismissed.current = { node: ac.node, start: ac.start };
      setAc(null);
      e.preventDefault();
      return;
    }
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setAc({ ...ac, sel: (ac.sel + d + items.length) % items.length });
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      choose(items[Math.min(ac.sel, items.length - 1)]);
    }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const files = [...e.clipboardData.items].filter((i) => i.type.startsWith('image/')).map((i) => i.getAsFile()).filter(Boolean) as File[];
    e.preventDefault();
    if (files.length) {
      files.forEach(insertImage);
      return;
    }
    // Text comes in plain, so the note keeps its own look.
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  };

  const onDrop = (e: React.DragEvent) => {
    const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    const pos = (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(e.clientX, e.clientY);
    if (pos && body.current?.contains(pos.startContainer)) lastRange.current = pos;
    files.forEach(insertImage);
  };

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest('a.vlink') as HTMLElement | null;
    if (!a?.dataset.ref) return;
    e.preventDefault();
    onLink(a.dataset.ref, a);
  };

  const format = (cmd: string) => (e: React.PointerEvent) => {
    e.preventDefault(); // keep the selection in the note
    body.current?.focus();
    document.execCommand(cmd);
    save();
  };

  if (!note) return null;
  const toggleTag = (t: string) => saveNote({ id: note.id, tags: note.tags.includes(t) ? note.tags.filter((x) => x !== t) : [...note.tags, t] });
  const finishTag = (v: string) => {
    setAddingTag(false);
    const t = addCustomTag(v);
    if (t && !note.tags.includes(t)) saveNote({ id: note.id, tags: [...note.tags, t] });
  };

  return (
    <div className="note-editor">
      <div className="note-top">
        <button className="btn ghost note-back" onClick={onBack}><IconChevronL /> {backLabel}</button>
        <span className="grow" />
        {actions}
        <button
          className="btn ghost note-delete"
          onClick={() => window.confirm('Delete this note? This can’t be undone.') && (deleteNote(note.id), onBack())}
        >
          Delete
        </button>
      </div>
      <div className="note-chapter">{formatRef({ book: note.book, chapter: note.chapter })} · {new Date(note.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</div>
      <input
        className="note-title"
        placeholder="Title"
        value={note.title}
        onChange={(e) => saveNote({ id: note.id, title: e.target.value })}
      />
      <div className="note-tags">
        {[...standard, ...custom].map((t) => (
          <button key={t} className="tag" aria-pressed={note.tags.includes(t)} onClick={() => toggleTag(t)}>{t}</button>
        ))}
        {addingTag ? (
          <input
            className="tag tag-input"
            autoFocus
            placeholder="New tag"
            maxLength={40}
            onKeyDown={(e) => {
              if (e.key === 'Enter') finishTag(e.currentTarget.value);
              if (e.key === 'Escape') setAddingTag(false);
            }}
            onBlur={(e) => finishTag(e.currentTarget.value)}
          />
        ) : (
          <button className="tag tag-add" onClick={() => setAddingTag(true)}>+ New tag</button>
        )}
      </div>
      <div className="note-tools">
        <button onPointerDown={format('bold')} aria-label="Bold"><b>B</b></button>
        <button onPointerDown={format('italic')} aria-label="Italic"><i>I</i></button>
        <button onPointerDown={format('insertUnorderedList')} aria-label="Bulleted list">• List</button>
        <button onClick={() => fileInput.current?.click()} aria-label="Add a picture">Picture</button>
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => { [...(e.target.files ?? [])].forEach(insertImage); e.target.value = ''; }} />
        <span className="note-hint">{acceptsVerses ? 'Tap a verse to link it · ' : ''}type / for a reference</span>
      </div>
      <div
        ref={body}
        className="note-body"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Note"
        data-placeholder={acceptsVerses ? 'Write here. Tap a verse in the text to link it, or type / and a reference (/16, /john 3:16).' : 'Write here. Type / and a reference (/john 3:16) to link a verse.'}
        onInput={() => {
          dismissed.current = dismissed.current && body.current?.contains(dismissed.current.node) ? dismissed.current : null;
          save();
          detect();
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onDrop={onDrop}
        onClick={onClick}
        onBlur={() => window.setTimeout(() => setAc(null), 150)}
      />
      {ac && createPortal(
        <div
          className="ref-suggest"
          style={{
            left: Math.max(8, Math.min(ac.rect.left, window.innerWidth - 268)),
            ...(ac.rect.bottom + 230 > window.innerHeight ? { bottom: window.innerHeight - ac.rect.top + 6 } : { top: ac.rect.bottom + 6 }),
          }}
        >
          {items.length ? items.map((it, i) => (
            <button
              key={it.label}
              className="ref-suggest-item"
              aria-selected={i === ac.sel}
              onPointerDown={(e) => {
                e.preventDefault();
                choose(it);
              }}
            >
              {it.label}
              {it.fill && <span>…</span>}
            </button>
          )) : (
            <div className="ref-suggest-hint">{ac.q.trim() ? 'No book by that name' : 'A verse here (/16) or anywhere (/john 3:16)'}</div>
          )}
        </div>
      , document.body)}
    </div>
  );
}

/** One note in a list: its title (or first words), chapter, tags and when it was last changed. */
export function NoteRow({ note, onOpen, showChapter }: { note: Note; onOpen: () => void; showChapter?: boolean }) {
  const text = notePlain(note.html);
  const pics = (note.html.match(/<img/g) ?? []).length;
  return (
    <button className="note-row" onClick={onOpen}>
      <span className="note-row-top">
        <b>{note.title.trim() || text.slice(0, 60) || 'Untitled note'}</b>
        <span>{new Date(note.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      </span>
      <span className="note-row-sub">
        {showChapter && <span className="note-row-ch">{formatRef({ book: note.book, chapter: note.chapter })}</span>}
        {note.title.trim() && text ? text.slice(0, 120) : ''}
        {pics > 0 && ` · ${pics} picture${pics > 1 ? 's' : ''}`}
      </span>
      {note.tags.length > 0 && <span className="note-row-tags">{note.tags.map((t) => <i key={t}>{t}</i>)}</span>}
    </button>
  );
}
