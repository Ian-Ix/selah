import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { godToFix } from '../lib/capitalGod';
import { formatRef, parseRef } from '../lib/refs';
import { finishedRef, suggestRefs, type Suggestion } from '../lib/suggestRefs';
import {
  addCustomTag, deleteNote, getNote, imageToDataUrl, notePlain, registerInserter, saveNote, useAllTags, useNotes, type Note,
} from '../lib/notes';
import { IconChevronL } from './Icons';

function linkNode(ref: string) {
  const a = document.createElement('a');
  a.className = 'vlink';
  a.dataset.ref = ref;
  a.contentEditable = 'false';
  a.textContent = formatRef(ref);
  return a;
}

/** One reference covering both, if they are neighbouring or overlapping verses of one chapter. */
function joinRefs(a: string, b: string): string | null {
  const x = parseRef(a), y = parseRef(b);
  if (x.book !== y.book || x.chapter !== y.chapter || !x.verse || !y.verse) return null;
  const xEnd = x.verseEnd ?? x.verse, yEnd = y.verseEnd ?? y.verse;
  if (y.verse > xEnd + 1 || x.verse > yEnd + 1) return null;
  const from = Math.min(x.verse, y.verse), to = Math.max(xEnd, yEnd);
  return `${x.book} ${x.chapter}:${from}${to > from ? `-${to}` : ''}`;
}

/** The link next to this one with nothing but space between them, and that space. */
function neighbour(a: Node, side: 'previousSibling' | 'nextSibling') {
  const gap: ChildNode[] = [];
  let n = a[side];
  while (n?.nodeType === Node.TEXT_NODE && !n.textContent!.trim()) {
    gap.push(n);
    n = n[side];
  }
  return n instanceof HTMLElement && n.matches('a.vlink') && n.dataset.ref ? { link: n, gap } : null;
}

/** "John 1:4 John 1:5" becomes "John 1:4–5". */
function joinNeighbours(a: HTMLElement) {
  const set = (el: HTMLElement, ref: string) => {
    el.dataset.ref = ref;
    el.textContent = formatRef(ref);
  };
  let link = a;
  // Filling the last gap can join a whole run, so each join looks again.
  for (;;) {
    const prev = neighbour(link, 'previousSibling');
    const left = prev && joinRefs(prev.link.dataset.ref!, link.dataset.ref!);
    if (prev && left) {
      set(prev.link, left);
      prev.gap.forEach((n) => n.remove());
      link.remove();
      link = prev.link;
      continue;
    }
    const next = neighbour(link, 'nextSibling');
    const right = next && joinRefs(link.dataset.ref!, next.link.dataset.ref!);
    if (!next || !right) return;
    set(link, right);
    next.link.remove(); // the space stays: the caret may be in it
  }
}

/** The bottom of what can be seen, above a phone's keyboard when it's up. */
const screenBottom = () => (window.visualViewport ? window.visualViewport.offsetTop + window.visualViewport.height : window.innerHeight);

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
  // For the listeners set up once, below.
  const hereRef = useRef(here);
  hereRef.current = here;
  const acRef = useRef(ac);
  acRef.current = ac;

  // The note's text goes in once; after that the page holds it and each change is saved from there.
  useEffect(() => {
    if (body.current) {
      body.current.innerHTML = getNote(noteId)?.html ?? '';
      // Last first, so each joins the one before it and the space between goes.
      [...body.current.querySelectorAll<HTMLElement>('a.vlink[data-ref]')].reverse().forEach((a) => a.isConnected && joinNeighbours(a));
    }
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
    // Inside the text rather than after it: Safari draws the caret in the wrong place otherwise.
    if (last.nodeType === Node.TEXT_NODE) after.setStart(last, (last as Text).length);
    else after.setStartAfter(last);
    after.collapse(true);
    lastRange.current = after;
    if (document.activeElement === el) {
      const s = getSelection();
      s?.removeAllRanges();
      s?.addRange(after);
    }
    save();
  };
  const insertLink = (ref: string, range?: Range | null) => {
    const a = linkNode(ref);
    insertAt([a, document.createTextNode('\u00a0')], range);
    joinNeighbours(a);
    save();
  };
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
  const detect = (typed = false) => {
    const s = getSelection();
    const el = body.current;
    if (!s || !s.rangeCount || !s.isCollapsed || !el?.contains(s.anchorNode) || s.anchorNode?.nodeType !== Node.TEXT_NODE) return setAc(null);
    const node = s.anchorNode as Text;
    const off = s.anchorOffset;
    const m = node.data.slice(0, off).match(/(^|[\s (])\/([^/\n]{0,48})$/);
    if (!m) return setAc(null);
    const start = off - m[2].length - 1;
    if (dismissed.current?.node === node && dismissed.current.start === start) return setAc(null);
    // Typing on past a finished reference turns it into a link, where it stands.
    const done = typed ? finishedRef(m[2], hereRef.current) : null;
    if (done) {
      const options = suggestRefs(done, hereRef.current);
      const cur = acRef.current;
      const pick = options[cur && cur.q === done ? cur.sel : 0] ?? options[0];
      const tail = off - (start + 1 + done.length);
      const r = document.createRange();
      r.setStart(node, start);
      r.setEnd(node, start + 1 + done.length);
      setAc(null);
      const a = linkNode(pick.ref!);
      insertAt([a], r);
      // What was typed after it stays, with the caret still at its end.
      const rest = a.nextSibling;
      if (rest?.nodeType === Node.TEXT_NODE) getSelection()?.collapse(rest, Math.min(tail, (rest as Text).length));
      joinNeighbours(a);
      save();
      return;
    }
    if (m[2].trim() && !suggestRefs(m[2], hereRef.current).length) return setAc(null);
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

  // The word last capitalized: changed back by hand, it stays that way.
  const capitalized = useRef<{ in: Node; at: number } | null>(null);
  const isNew = (where: Node, at: number) => {
    if (at < 0 || (capitalized.current?.in === where && capitalized.current.at === at)) return false;
    capitalized.current = { in: where, at };
    return true;
  };
  /** "god" becomes "God" as the word is finished. */
  const capitalize = (ended = false) => {
    const r = lastRange.current;
    const s = getSelection();
    const live = s?.isCollapsed && body.current?.contains(s.anchorNode);
    const node = live ? s!.anchorNode : r?.startContainer;
    const off = live ? s!.anchorOffset : r?.startOffset ?? 0;
    if (!(node instanceof Text) || !body.current?.contains(node)) return false;
    const at = godToFix(node.data.slice(0, off), ended);
    if (!isNew(node, at)) return false;
    node.replaceData(at, 1, 'G');
    return true;
  };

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
    if (!ac) {
      if (e.key === 'Enter') capitalize(true);
      return;
    }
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
        onChange={(e) => {
          const el = e.target;
          const pos = el.selectionStart ?? el.value.length;
          const at = (e.nativeEvent as InputEvent).inputType?.startsWith('delete') ? -1 : godToFix(el.value.slice(0, pos));
          if (isNew(el, at)) {
            el.value = `${el.value.slice(0, at)}G${el.value.slice(at + 1)}`;
            el.setSelectionRange(pos, pos);
          }
          saveNote({ id: note.id, title: el.value });
        }}
        onBlur={(e) => {
          const at = godToFix(e.target.value, true);
          if (isNew(e.target, at)) saveNote({ id: note.id, title: `${e.target.value.slice(0, at)}G${e.target.value.slice(at + 1)}` });
        }}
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
        onInput={(e) => {
          dismissed.current = dismissed.current && body.current?.contains(dismissed.current.node) ? dismissed.current : null;
          const typed = !(e.nativeEvent as InputEvent).isComposing && !(e.nativeEvent as InputEvent).inputType?.startsWith('delete');
          if (typed) capitalize();
          save();
          detect(typed);
        }}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onDrop={onDrop}
        // Tapping a link shows its verse; it shouldn't also bring up the keyboard.
        onMouseDown={(e) => (e.target as HTMLElement).closest('a.vlink') && e.preventDefault()}
        onClick={onClick}
        onBlur={() => {
          if (capitalize(true)) save();
          window.setTimeout(() => setAc(null), 150);
        }}
      />
      {ac && createPortal(
        <div
          className="ref-suggest"
          style={{
            left: Math.max(8, Math.min(ac.rect.left, window.innerWidth - 268)),
            // Above the line when there's no room under it, counting a phone's keyboard.
            ...(ac.rect.bottom + 236 > screenBottom() ? { top: ac.rect.top - 6, transform: 'translateY(-100%)' } : { top: ac.rect.bottom + 6 }),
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
            <div className="ref-suggest-hint">A verse here (/16) or anywhere (/john 3:16)</div>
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
