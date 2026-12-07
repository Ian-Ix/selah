import { useEffect, useState, type MouseEvent } from 'react';
import { LEX_BY_ID } from '../data/lexicon';
import { BOOK_BY_ID, BOOKS } from '../data/books';
import { useStore } from '../store';
import { parseRef } from '../lib/refs';
import { getChapterWords, getConcordance, getEntry, posLabel, type Concordance, type LexEntry, type Tok } from '../lib/words';
import { Excerpt } from './Excerpt';

/** How the word appears in the verse it was chosen from. */
export interface WordForm {
  original: string;
  translit: string;
  english: string;
  parsing?: [string, string];
}

const fmt = (n: number) => n.toLocaleString('en-US');
const rtl = (lang?: string) => lang === 'Hebrew' || lang === 'Aramaic';

/** A lexicon entry for any Strong's number: Strong's, BDB or Abbott-Smith, BSB usage, concordance. */
export function WordStudy({ id, compact = false, form, onOpen }: { id: string; compact?: boolean; form?: WordForm; onOpen?: (id: string) => void }) {
  const [e, setE] = useState<LexEntry | null | undefined>(undefined);
  const curated = LEX_BY_ID[id];
  const peek = useStore((s) => s.peek);
  const openRef = useStore((s) => s.openRef);
  const setView = useStore((s) => s.setView);

  useEffect(() => {
    let live = true;
    setE(undefined);
    getEntry(id)
      .then((x) => live && setE(x))
      .catch(() => live && setE(null));
    return () => {
      live = false;
    };
  }, [id]);

  const open = (to: string) => (onOpen ? onOpen(to) : compact ? peek({ kind: 'word', id: to }) : (setView('words'), peek({ kind: 'word', id: to })));
  // Links inside the lexicon text: scripture references and other Strong's numbers.
  const onLink = (ev: MouseEvent) => {
    const a = (ev.target as HTMLElement).closest('a');
    if (!a) return;
    ev.preventDefault();
    if (a.dataset.ref) {
      try {
        openRef(parseRef(a.dataset.ref));
      } catch {
        /* not a reference this app can open */
      }
    }
    else if (a.dataset.s) open(a.dataset.s);
  };

  if (e === undefined)
    return (
      <div>
        <div className="skeleton" style={{ height: 40, width: '50%', marginBottom: 14 }} />
        <div className="skeleton" style={{ marginBottom: 8 }} />
        <div className="skeleton" style={{ width: '80%' }} />
      </div>
    );
  if (e === null && !curated) return <p className="muted">No lexicon entry for {id}.</p>;

  const lang = e?.lang ?? curated?.lang;
  const lemma = e?.lemma || curated?.lemma;
  const greek = lang === 'Greek';
  return (
    <div className="lex" onClick={onLink}>
      <div className="lex-head">
        <span className={`lemma ${greek ? 'greek' : ''}`} lang={greek ? 'grc' : 'he'} dir={rtl(lang) ? 'rtl' : undefined}>{lemma}</span>
        <span className="translit">{e?.xlit || curated?.translit}</span>
      </div>
      <div className="strongs">
        {lang} · Strong’s {id}
        {e?.pos ? ` · ${posLabel(e.pos)}` : ''}
        {e?.pron ? ` · say “${e.pron}”` : ''}
      </div>
      <div className="gloss">{e?.gloss || curated?.gloss}</div>

      {form && (
        <div className="lex-form">
          <div className="label">In this verse</div>
          <span className={`f-orig ${greek ? 'greek' : ''}`} dir={rtl(lang) ? 'rtl' : undefined}>{form.original}</span>
          <span className="f-tr">{form.translit}</span>
          {form.english && <span className="f-en">“{form.english}”</span>}
          {form.parsing && <div className="f-parse" title={form.parsing[0]}>{form.parsing[1]}</div>}
        </div>
      )}

      {curated && (
        <p className="serif" style={{ fontSize: compact ? 16.5 : 18.5, lineHeight: 1.55, color: 'var(--ink-2)', margin: '0 0 6px' }}>{curated.definition}</p>
      )}

      {e && (e.def || e.deriv) && (
        <>
          <div className="sec">Strong’s definition</div>
          <p className="lex-html">
            {e.deriv && <span className="muted" dangerouslySetInnerHTML={{ __html: e.deriv + ' ' }} />}
            {e.def && <span dangerouslySetInnerHTML={{ __html: e.def }} />}
          </p>
        </>
      )}
      {e?.kjv && (
        <>
          <div className="sec">The KJV renders it</div>
          <p className="lex-html" dangerouslySetInnerHTML={{ __html: e.kjv }} />
        </>
      )}

      {e && e.n > 0 && <Usage e={e} />}

      {e?.bdb && <Long title="Brown-Driver-Briggs" html={e.bdb} />}
      {e?.abbott && <Long title="Abbott-Smith lexicon" html={e.abbott} />}

      {curated && (
        <>
          <div className="sec">Range of meaning</div>
          <div className="range">{curated.range.map((r) => <span key={r}>{r}</span>)}</div>
          {curated.note && (
            <div className="tension" style={{ marginBottom: 16 }}>
              <p style={{ margin: 0 }}>{curated.note}</p>
            </div>
          )}
          <div className="sec">The word in other contexts</div>
          {curated.uses.map((u) => (
            <div className="use" key={u.ref}>
              <div className="sense">{u.sense}</div>
              <Excerpt refStr={u.ref} max={2} />
            </div>
          ))}
          {curated.related && curated.related.length > 0 && (
            <>
              <div className="sec">Related words</div>
              <div className="refchips">
                {curated.related.map((r) => (
                  <button key={r} className="refchip" onClick={() => open(r)}>
                    {LEX_BY_ID[r]?.translit ?? r} · {r}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {e && e.verses > 0 && <Occurrences id={id} verses={e.verses} />}

      <p className="lex-credit">
        {greek
          ? 'Strong’s Greek dictionary (Open Scriptures, CC BY-SA); Abbott-Smith and glosses from STEPBible.org / Tyndale House (CC BY 4.0).'
          : 'Strong’s Hebrew dictionary and Brown-Driver-Briggs (Open Scriptures Hebrew Bible, CC BY 4.0); glosses from STEPBible.org / Tyndale House (CC BY 4.0).'}{' '}
        Word-by-word text and counts from the Berean Standard Bible interlinear (public domain).
      </p>
    </div>
  );
}

function Usage({ e }: { e: LexEntry }) {
  const [all, setAll] = useState(false);
  const list = all ? e.renderings : e.renderings.slice(0, 10);
  return (
    <>
      <div className="sec">In the BSB</div>
      <div className="muted" style={{ fontSize: 13, marginBottom: 8 }}>
        {fmt(e.n)} {e.n === 1 ? 'time' : 'times'}{e.verses !== e.n ? ` in ${fmt(e.verses)} verses` : ''}, rendered:
      </div>
      <div className="renders">
        {list.map(([t, n]) => (
          <span key={t}>{t} <b>{fmt(n)}</b></span>
        ))}
        {e.renderings.length > 10 && (
          <button className="link-btn" onClick={() => setAll(!all)}>{all ? 'Fewer' : `${e.renderings.length - 10} more`}</button>
        )}
      </div>
    </>
  );
}

/** A long lexicon article, folded until asked for. */
function Long({ title, html }: { title: string; html: string }) {
  const [open, setOpen] = useState(false);
  const long = html.length > 700;
  return (
    <>
      <div className="sec">{title}</div>
      <div className={`lex-long lex-html ${open || !long ? 'open' : ''}`} dangerouslySetInnerHTML={{ __html: html }} />
      {long && <button className="cm-more" onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Read the full entry'}</button>}
    </>
  );
}

/** Every verse the word occurs in, by book. */
function Occurrences({ id, verses }: { id: string; verses: number }) {
  const [data, setData] = useState<Concordance | null | undefined>(undefined);
  const [show, setShow] = useState(false);
  const [openBooks, setOpenBooks] = useState<Set<string>>(new Set());
  const openRef = useStore((s) => s.openRef);
  useEffect(() => {
    setData(undefined);
    setShow(false);
    setOpenBooks(new Set());
  }, [id]);
  useEffect(() => {
    if (show && data === undefined) getConcordance(id).then(setData);
  }, [show, data, id]);

  const byBook = new Map<string, [string, string][]>();
  if (data) {
    for (let i = 0; i < data.c.length; i += 2) {
      const ref = data.c[i] as string;
      const b = ref.split(' ')[0];
      if (!byBook.has(b)) byBook.set(b, []);
      byBook.get(b)!.push([ref, data.r[data.c[i + 1] as number] ?? '']);
    }
  }
  const books = BOOKS.filter((b) => byBook.has(b.id));
  const toggle = (b: string) => setOpenBooks((s) => {
    const n = new Set(s);
    if (n.has(b)) n.delete(b);
    else n.add(b);
    return n;
  });

  return (
    <>
      <div className="sec">Concordance</div>
      {!show ? (
        <button className="btn" onClick={() => setShow(true)}>Show all {fmt(verses)} {verses === 1 ? 'verse' : 'verses'}</button>
      ) : data === undefined ? (
        <div className="skeleton" />
      ) : !data ? (
        <p className="muted">Couldn’t load the concordance.</p>
      ) : (
        <div className="conc">
          {books.map((b) => {
            const refs = byBook.get(b.id)!;
            const isOpen = openBooks.has(b.id) || books.length === 1;
            return (
              <div key={b.id} className={`conc-book ${isOpen ? 'open' : ''}`}>
                <button className="conc-head" onClick={() => toggle(b.id)} aria-expanded={isOpen}>
                  <span>{BOOK_BY_ID[b.id].name}</span>
                  <span className="muted">{fmt(refs.length)}</span>
                </button>
                {isOpen && (
                  <ConcVerses refs={refs.map((r) => r[0])} id={id} onOpen={(ref) => openRef(parseRef(ref))} />
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

const PAGE = 30;
const plain = (e: string) => (e === '-' || e === 'vvv' || /^[.\s]+$/.test(e) ? '' : e.replace(/[{}]/g, ''));

/** The verses of one book where the word occurs, in BSB English with the word lit. */
function ConcVerses({ refs, id, onOpen }: { refs: string[]; id: string; onOpen: (ref: string) => void }) {
  const [n, setN] = useState(PAGE);
  const [chapters, setChapters] = useState<Record<string, Record<string, Tok[]>>>({});
  const shown = refs.slice(0, n);
  useEffect(() => {
    let live = true;
    const need = [...new Set(shown.map((r) => r.split(':')[0]))].filter((c) => !(c in chapters));
    for (const c of need) {
      const [b, ch] = c.split(' ');
      getChapterWords(b, +ch).then((w) => live && setChapters((x) => ({ ...x, [c]: w }))).catch(() => {});
    }
    return () => {
      live = false;
    };
  }, [n, refs]);
  return (
    <div className="conc-verses">
      {shown.map((ref) => {
        const [c, v] = ref.split(':');
        const toks = chapters[c]?.[v];
        return (
          <button key={ref} className="conc-v" onClick={() => onOpen(ref)}>
            <span className="conc-vr">{ref.split(' ')[1]}</span>
            <span className="conc-vt">
              {toks
                ? toks.map((t, i) => {
                    const e = plain(t[0]);
                    if (!e) return null;
                    return t[1] === id ? <mark key={i}>{e} </mark> : <span key={i}>{e} </span>;
                  })
                : '…'}
            </span>
          </button>
        );
      })}
      {refs.length > n && (
        <button className="link-btn" style={{ margin: '4px 10px 8px' }} onClick={() => setN(n + PAGE * 2)}>
          {refs.length - n} more
        </button>
      )}
    </div>
  );
}
