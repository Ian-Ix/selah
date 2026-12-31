import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { COMMENTARIES, PERSPECTIVE_COLORS } from '../data/sources';
import { BOOK_BY_ID } from '../data/books';
import { getCommentary, getCommentaryBooks, type CommentaryBook, type CommentaryChapter } from '../lib/api';
import { CommentaryText } from '../components/CommentaryText';
import { glow } from '../lib/showVerse';
import type { Ref } from '../lib/refs';
import { IconChevronL, IconChevronR } from '../components/Icons';

// Whole commentaries, read on their own: choose a voice, then a book and chapter, and read its
// comment from the chapter's introduction through every verse it treats.

const clean = (s: string) =>
  s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, '’').trim();
const shortAuthor = (a: string) => a.split(' (')[0].replace('Jamieson, Fausset & Brown', 'JFB');

export function CommentariesView() {
  const at = useStore((s) => s.commentaryAt);
  const openCommentary = useStore((s) => s.openCommentary);
  const readerBook = useStore((s) => s.book);
  const readerChapter = useStore((s) => s.chapter);
  const [listOpen, setListOpen] = useState(!at);
  const meta = at ? COMMENTARIES.find((c) => c.id === at.id) : null;

  const choose = (id: string) => {
    openCommentary({ id, book: at?.book ?? readerBook, chapter: at?.chapter ?? readerChapter });
    setListOpen(false);
  };

  return (
    <div className={`words cmv ${at && !listOpen ? 'has-sel' : ''}`}>
      <div className="words-list scroll-y">
        <h1>Commentaries</h1>
        <p className="muted" style={{ margin: '-6px 6px 14px', fontSize: 13 }}>Read any of them whole, chapter by chapter.</p>
        {COMMENTARIES.map((c) => (
          <button key={c.id} className={`cmv-item ${at?.id === c.id ? 'on' : ''}`} onClick={() => choose(c.id)}>
            <span className="dot" style={{ background: PERSPECTIVE_COLORS[c.perspective] }} />
            <span className="cmv-text">
              <b>{shortAuthor(c.author)}</b>
              <span>{c.name}, {c.year}</span>
              <span className="cmv-tag">{c.perspective}{c.scope ? ` · ${c.scope === 'selected' ? 'selected passages' : c.scope === 'Gospels' ? 'the Gospels' : c.scope === 'OT' ? 'Old Testament' : 'New Testament'}` : ''}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="word-detail scroll-y">
        {at && meta ? (
          <CommentaryReader key={at.id} id={at.id} book={at.book} chapter={at.chapter} onBack={() => setListOpen(true)} />
        ) : (
          <div className="side-empty" style={{ marginTop: 60 }}>
            <span className="serif">Choose a commentary</span>
            Pick a voice on the left to read it whole.
          </div>
        )}
      </div>
    </div>
  );
}

function CommentaryReader({ id, book, chapter, onBack }: { id: string; book: string; chapter: number; onBack: () => void }) {
  const meta = COMMENTARIES.find((c) => c.id === id)!;
  const openCommentary = useStore((s) => s.openCommentary);
  const openRef = useStore((s) => s.openRef);
  const [books, setBooks] = useState<CommentaryBook[] | null>(null);
  const [data, setData] = useState<CommentaryChapter | null | undefined>(undefined);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    let live = true;
    getCommentaryBooks(id).then((b) => live && setBooks(b)).catch(() => live && setBooks([]));
    return () => {
      live = false;
    };
  }, [id]);

  // If the commentary does not cover the book asked for, start at its first book.
  const bk = useMemo(() => books?.find((b) => b.id === book) ?? books?.[0], [books, book]);
  const ch = bk ? Math.min(Math.max(chapter, bk.firstChapterNumber), bk.lastChapterNumber) : chapter;
  useEffect(() => {
    if (bk && (bk.id !== book || ch !== chapter)) openCommentary({ id, book: bk.id, chapter: ch });
  }, [bk, ch, book, chapter, id, openCommentary]);

  useEffect(() => {
    if (!bk) return;
    let live = true;
    setData(undefined);
    getCommentary(id, bk.id, ch).then((d) => live && setData(d));
    document.querySelector('.cmv .word-detail')?.scrollTo({ top: 0 });
    return () => {
      live = false;
    };
  }, [id, bk, ch]);

  const go = (b: CommentaryBook, c: number) => openCommentary({ id, book: b.id, chapter: c });
  const step = (d: number) => {
    if (!books || !bk) return;
    const i = books.indexOf(bk);
    if (ch + d >= bk.firstChapterNumber && ch + d <= bk.lastChapterNumber) return go(bk, ch + d);
    const nb = books[i + d];
    if (nb) go(nb, d > 0 ? nb.firstChapterNumber : nb.lastChapterNumber);
  };
  const color = PERSPECTIVE_COLORS[meta.perspective];
  const verses = data ? Object.entries(data.verses).map(([v, t]) => [Number(v), t] as const).sort((a, b) => a[0] - b[0]) : [];

  // A verse of the chapter on this page has a comment of its own here: its card offers a way to it.
  const toComment = useCallback((r: Ref) => {
    if (!bk || !data || r.book !== bk.id || r.chapter !== ch || !r.verse) return undefined;
    const v = Object.keys(data.verses).map(Number).filter((k) => k <= r.verse!).sort((a, b) => b - a)[0];
    if (v === undefined) return undefined;
    return {
      label: `Comment on v. ${r.verse}`,
      run: () => {
        const el = document.querySelector<HTMLElement>(`.cmv-verse[data-verse="${v}"]`);
        const head = el?.querySelector<HTMLElement>('.cmv-ref');
        el?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        if (head) window.setTimeout(() => glow(head), 600);
      },
    };
  }, [bk, ch, data]);
  const name = bk ? BOOK_BY_ID[bk.id]?.name ?? bk.name : '';

  return (
    <div className="word-detail-inner">
      <button className="btn cmv-back" onClick={onBack}><IconChevronL /> All commentaries</button>
      <div className="cmv-head">
        <h2>{shortAuthor(meta.author)}</h2>
        <div className="muted">{meta.name}, {meta.year}</div>
        <span className="cm-tag" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)`, color }}>{meta.perspective}</span>
      </div>

      {books && books.length === 0 && <div className="side-empty">This commentary could not be loaded. Check the connection and try again.</div>}
      {bk && books && (
        <div className="cmv-nav">
          <select className="select" value={bk.id} onChange={(e) => go(books.find((b) => b.id === e.target.value)!, 1)} aria-label="Book">
            {books.map((b) => <option key={b.id} value={b.id}>{BOOK_BY_ID[b.id]?.name ?? b.name}</option>)}
          </select>
          <select className="select" value={ch} onChange={(e) => go(bk, Number(e.target.value))} aria-label="Chapter">
            {Array.from({ length: bk.lastChapterNumber - bk.firstChapterNumber + 1 }, (_, k) => bk.firstChapterNumber + k).map((c) => (
              <option key={c} value={c}>Chapter {c}</option>
            ))}
          </select>
          <span className="grow" />
          <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous chapter"><IconChevronL /></button>
          <button className="icon-btn" onClick={() => step(1)} aria-label="Next chapter"><IconChevronR /></button>
        </div>
      )}

      {bk && (
        <motion.div key={`${bk.id}${ch}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <h3 className="cmv-title">
            {name} {ch}
            <button className="link-btn" onClick={() => openRef({ book: bk.id, chapter: ch })}>Read the chapter</button>
          </h3>
          {bk.introduction && ch === bk.firstChapterNumber && (
            <div className="cmv-intro">
              <button className="cm-more" onClick={() => setShowIntro(!showIntro)}>{showIntro ? 'Hide' : 'Show'} the introduction to {name}</button>
              {showIntro && <div className="cmv-body"><CommentaryText text={clean(bk.introduction)} book={bk.id} /></div>}
            </div>
          )}
          {data === undefined && (
            <>
              <div className="skeleton" style={{ marginBottom: 10 }} />
              <div className="skeleton" style={{ width: '80%', marginBottom: 10 }} />
              <div className="skeleton" style={{ width: '60%' }} />
            </>
          )}
          {data === null && <div className="side-empty">{shortAuthor(meta.author)} has no comment on {name} {ch}.</div>}
          {data?.intro && <div className="cmv-body cmv-lead"><CommentaryText text={clean(data.intro)} book={bk.id} chapter={ch} tipAction={toComment} /></div>}
          {verses.map(([v, t], i) => {
            const end = verses[i + 1] ? verses[i + 1][0] - 1 : null;
            return (
              <section key={v} className="cmv-verse" data-verse={v}>
                <button className="cmv-ref" onClick={() => openRef({ book: bk.id, chapter: ch, verse: v })} title="Read in the reader">
                  {name} {ch}:{v}{end && end > v ? `–${end}` : ''}
                </button>
                <div className="cmv-body"><CommentaryText text={clean(t)} book={bk.id} chapter={ch} tipAction={toComment} /></div>
              </section>
            );
          })}
          {data && (
            <div className="chap-nav">
              <button className="btn" onClick={() => step(-1)}><IconChevronL /> Previous</button>
              <button className="btn" onClick={() => step(1)}>Next <IconChevronR /></button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
