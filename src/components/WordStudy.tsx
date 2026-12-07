import { LEX_BY_ID } from '../data/lexicon';
import { useStore } from '../store';
import { Excerpt } from './Excerpt';

export function WordStudy({ id, compact = false }: { id: string; compact?: boolean }) {
  const l = LEX_BY_ID[id];
  const peek = useStore((s) => s.peek);
  const setView = useStore((s) => s.setView);
  if (!l) return null;
  return (
    <div>
      <div className="lex-head">
        <span className={`lemma ${l.lang === 'Greek' ? 'greek' : ''}`} lang={l.lang === 'Greek' ? 'grc' : 'he'} dir={l.lang === 'Hebrew' ? 'rtl' : undefined}>
          {l.lemma}
        </span>
        <span className="translit">{l.translit}</span>
      </div>
      <div className="strongs">
        {l.lang} · Strong’s {l.id}
      </div>
      <div className="gloss">{l.gloss}</div>
      <p className="serif" style={{ fontSize: compact ? 16.5 : 18.5, lineHeight: 1.55, color: 'var(--ink-2)', margin: 0 }}>
        {l.definition}
      </p>
      <div className="sec">Range of meaning</div>
      <div className="range">{l.range.map((r) => <span key={r}>{r}</span>)}</div>
      {l.note && (
        <div className="tension" style={{ marginBottom: 16 }}>
          <p style={{ margin: 0 }}>{l.note}</p>
        </div>
      )}
      <div className="sec">The word in other contexts</div>
      {l.uses.map((u) => (
        <div className="use" key={u.ref}>
          <div className="sense">{u.sense}</div>
          <Excerpt refStr={u.ref} max={2} />
        </div>
      ))}
      {l.related && l.related.length > 0 && (
        <>
          <div className="sec">Related words</div>
          <div className="refchips">
            {l.related.map((r) =>
              LEX_BY_ID[r] ? (
                <button key={r} className="refchip" onClick={() => (compact ? peek({ kind: 'word', id: r }) : (setView('words'), peek({ kind: 'word', id: r })))}>
                  {LEX_BY_ID[r].translit} · {r}
                </button>
              ) : (
                <span key={r} className="chip">{r}</span>
              ),
            )}
          </div>
        </>
      )}
    </div>
  );
}
