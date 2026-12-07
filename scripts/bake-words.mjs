// Builds the original-language word data behind the reader's "Original words" mode:
//
//   public/words/text/<BOOK>/<chapter>.json   every Hebrew/Greek word of each verse, in BSB order
//   public/words/lex/<H|G><n/100>.json         lexicon entries, 100 Strong's numbers per file
//   public/words/conc/<H|G><n/100>.json        concordance (every verse each word occurs in)
//   public/words/index.json                    search index: id, lemma, transliteration, gloss, count
//   public/words/parsing.json                  morphology codes, shared by all chapters
//
// Sources (downloaded into .cache/words, see README "Data"):
//   bsb_tables.tsv      Berean Standard Bible interlinear tables (public domain), bereanbible.com
//   HebrewStrong.xml    Strong's Hebrew dictionary, Open Scriptures Hebrew Bible project (CC BY 4.0)
//   lexindex.xml, bdb.xml   Brown-Driver-Briggs and its Strong's index, Open Scriptures (CC BY 4.0)
//   strongs-grk.js      Strong's Greek dictionary, Open Scriptures (CC BY-SA)
//   tbesh.txt, tbesg.txt    STEPBible.org / Tyndale House brief lexicons (CC BY 4.0): glosses, and
//                           for Greek the Abbott-Smith definitions. (The Hebrew definitions in TBESH
//                           come from Online Bible's abridged BDB and are not used.)
//
// Run: node scripts/bake-words.mjs

import fs from 'node:fs';
import path from 'node:path';

const SRC = '.cache/words';
const OUT = 'public/words';

const BOOKS = [
  ['GEN', 'Genesis'], ['EXO', 'Exodus'], ['LEV', 'Leviticus'], ['NUM', 'Numbers'], ['DEU', 'Deuteronomy'], ['JOS', 'Joshua'],
  ['JDG', 'Judges'], ['RUT', 'Ruth'], ['1SA', '1 Samuel'], ['2SA', '2 Samuel'], ['1KI', '1 Kings'], ['2KI', '2 Kings'],
  ['1CH', '1 Chronicles'], ['2CH', '2 Chronicles'], ['EZR', 'Ezra'], ['NEH', 'Nehemiah'], ['EST', 'Esther'], ['JOB', 'Job'],
  ['PSA', 'Psalm'], ['PRO', 'Proverbs'], ['ECC', 'Ecclesiastes'], ['SNG', 'Song of Solomon'], ['ISA', 'Isaiah'], ['JER', 'Jeremiah'],
  ['LAM', 'Lamentations'], ['EZK', 'Ezekiel'], ['DAN', 'Daniel'], ['HOS', 'Hosea'], ['JOL', 'Joel'], ['AMO', 'Amos'],
  ['OBA', 'Obadiah'], ['JON', 'Jonah'], ['MIC', 'Micah'], ['NAM', 'Nahum'], ['HAB', 'Habakkuk'], ['ZEP', 'Zephaniah'],
  ['HAG', 'Haggai'], ['ZEC', 'Zechariah'], ['MAL', 'Malachi'], ['MAT', 'Matthew'], ['MRK', 'Mark'], ['LUK', 'Luke'],
  ['JHN', 'John'], ['ACT', 'Acts'], ['ROM', 'Romans'], ['1CO', '1 Corinthians'], ['2CO', '2 Corinthians'], ['GAL', 'Galatians'],
  ['EPH', 'Ephesians'], ['PHP', 'Philippians'], ['COL', 'Colossians'], ['1TH', '1 Thessalonians'], ['2TH', '2 Thessalonians'],
  ['1TI', '1 Timothy'], ['2TI', '2 Timothy'], ['TIT', 'Titus'], ['PHM', 'Philemon'], ['HEB', 'Hebrews'], ['JAS', 'James'],
  ['1PE', '1 Peter'], ['2PE', '2 Peter'], ['1JN', '1 John'], ['2JN', '2 John'], ['3JN', '3 John'], ['JUD', 'Jude'], ['REV', 'Revelation'],
];
const BY_NAME = Object.fromEntries(BOOKS.map(([id, n]) => [n, id]));

// Book abbreviations used in the lexicons' scripture references (OSIS and STEPBible styles) -> USFM.
const ABBR = {};
const OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
const STEP = 'Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split(' ');
BOOKS.forEach(([id], i) => {
  ABBR[id.toLowerCase()] = id;
  ABBR[OSIS[i].toLowerCase()] = id;
  ABBR[STEP[i].toLowerCase()] = id;
});
ABBR['jude'] = 'JUD';
ABBR['song'] = 'SNG';

const ONE_CHAPTER = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);

/** "Gen.1.1", "Mat.5.43", "1Jn.2.5." -> "GEN 1:1"; null if not a verse reference. */
function osisRef(r) {
  const m = /^([1-3]?[A-Za-z]+)\.(\d+)(?:\.(\d+))?/.exec(r.trim());
  if (!m) return null;
  const b = ABBR[m[1].toLowerCase()];
  if (!b) return null;
  if (!m[3]) return ONE_CHAPTER.has(b) ? `${b} 1:${m[2]}` : `${b} ${m[2]}:1`;
  return `${b} ${m[2]}:${m[3]}`;
}

const esc = (s) => s.replace(/&(?!(?:[a-z]+|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* -------------------------------------------------------------- the interlinear */

// Keep vowel points but drop cantillation marks, meteg, paseq and sof pasuq, which make pointed
// Hebrew hard to read at small sizes.
const cleanHeb = (s) => s.replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3]/g, '').replace(/\s+/g, ' ').trim();

console.log('reading interlinear…');
const lines = fs.readFileSync(path.join(SRC, 'bsb_tables.tsv'), 'utf8').split('\n');
const parsing = [];
const parsingIdx = new Map();
const chapters = new Map(); // "GEN 1" -> Map(verse -> tokens)
const occ = new Map(); // strong -> [{ref, e}]
let cur = null;
const verseRef = new Map();

for (let i = 1; i < lines.length; i++) {
  const c = lines[i].replace(/\r$/, '').split('\t');
  if (c.length < 19) continue;
  if (c[12]) {
    const m = /^(.+) (\d+):(\d+)$/.exec(c[12].trim());
    if (!m || !BY_NAME[m[1]]) throw new Error(`unknown verse ${c[12]}`);
    verseRef.set(c[3], { book: BY_NAME[m[1]], ch: +m[2], v: +m[3] });
  }
  cur = verseRef.get(c[3]) ?? cur;
  const orig = c[5].trim();
  const eng = (c[18] ?? '').trim();
  if (!orig && !eng) continue;
  const heb = c[4] === 'Hebrew' || c[4] === 'Aramaic';
  const strong = c[10] ? `H${+c[10]}` : c[11] ? `G${+c[11]}` : '';
  let p = -1;
  if (c[8]) {
    const k = `${c[8]}\t${c[9]}`;
    if (!parsingIdx.has(k)) {
      parsingIdx.set(k, parsing.length);
      parsing.push([c[8], c[9]]);
    }
    p = parsingIdx.get(k);
  }
  const order = +(heb ? c[0] : c[1]) || 0;
  const key = `${cur.book} ${cur.ch}`;
  if (!chapters.has(key)) chapters.set(key, new Map());
  const ch = chapters.get(key);
  if (!ch.has(cur.v)) ch.set(cur.v, []);
  // Carry the BSB's punctuation on the word it follows, so verses can be rebuilt readably.
  const pnc = (c[19] ?? '').trim();
  const glossed = eng && eng !== '-' && eng !== 'vvv' && !/^[.\s]+$/.test(eng);
  ch.get(cur.v).push({ e: glossed ? eng + pnc : eng, s: strong, o: heb ? cleanHeb(orig) : orig, t: c[7].trim(), p, order, aram: c[4] === 'Aramaic' });
  if (strong) {
    if (!occ.has(strong)) occ.set(strong, []);
    occ.get(strong).push({ ref: `${cur.book} ${cur.ch}:${cur.v}`, e: eng });
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'text'), { recursive: true });
let bytes = 0;
const write = (rel, data) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const s = JSON.stringify(data);
  bytes += s.length;
  fs.writeFileSync(f, s);
};

for (const [key, verses] of chapters) {
  const [book, ch] = key.split(' ');
  const out = {};
  for (const [v, toks] of verses) {
    // Rank each word's position in the original-language word order within the verse.
    const ranks = toks.map((t, i) => [t.order, i]).sort((a, b) => a[0] - b[0]);
    const rank = new Array(toks.length);
    ranks.forEach(([, i], r) => (rank[i] = r));
    // [english, strong, original, transliteration, parsing index, original order, aramaic?]
    out[v] = toks.map((t, i) => {
      const row = [t.e, t.s, t.o, t.t, t.p, rank[i]];
      if (t.aram) row.push(1);
      return row;
    });
  }
  write(`text/${book}/${ch}.json`, out);
}
write('parsing.json', parsing);
console.log(`${chapters.size} chapters, ${occ.size} distinct words`);

/* -------------------------------------------------------------- renderings + concordance */

/** The English a word is rendered by, normalised for counting. */
function rendering(e) {
  if (!e || e === '-' || e === 'vvv' || /^[.\s]+$/.test(e)) return null;
  let s = e.replace(/[{}[\]()]/g, '').replace(/\s+/g, ' ').replace(/[,;:.!?—–'"’”]+$/, '').trim();
  // Drop the little words the English adds around the word itself ("of God", "your God", "and he
  // said"), so the counts read like a concordance's: God, gods, …
  for (;;) {
    const m = /^(the|a|an|of|to|and|but|then|so|for|in|from|with|by|at|on|upon|into|O|my|your|his|her|its|our|their|now|yet|or|as|when|that|this|these|those|may|let|is|are|i|you|we|he|she|it|they|who|whom|which|will|shall|would|should|must|can|could|might|do|does|did|not|has|have|had|was|were|be|been|being|am)\s+(.+)$/i.exec(s);
    if (!m) break;
    s = m[2];
  }
  return s || null;
}

const stats = new Map(); // strong -> { n, renderings: [[text, count]], conc: [ref, ri, ...] }
for (const [strong, list] of occ) {
  const counts = new Map(); // lower -> Map(casing -> count)
  for (const o of list) {
    const r = rendering(o.e);
    const k = r ? r.toLowerCase() : '—';
    if (!counts.has(k)) counts.set(k, new Map());
    const m = counts.get(k);
    const label = r ?? '(not translated)';
    m.set(label, (m.get(label) ?? 0) + 1);
  }
  const rend = [...counts].map(([k, m]) => {
    const best = [...m].sort((a, b) => b[1] - a[1])[0][0];
    return [best, [...m.values()].reduce((a, b) => a + b, 0), k];
  });
  rend.sort((a, b) => b[1] - a[1]);
  const ri = new Map(rend.map((r, i) => [r[2], i]));
  const conc = [];
  const seen = new Set();
  for (const o of list) {
    if (seen.has(o.ref)) continue;
    seen.add(o.ref);
    const r = rendering(o.e);
    conc.push(o.ref, ri.get(r ? r.toLowerCase() : '—'));
  }
  stats.set(strong, { n: list.length, verses: seen.size, renderings: rend.map(([t, n]) => [t, n]), conc });
}

/* -------------------------------------------------------------- lexicons */

console.log('reading lexicons…');

// STEPBible brief lexicons: glosses (both), Abbott-Smith definitions (Greek only).
function readStep(file) {
  const out = new Map();
  for (const line of fs.readFileSync(path.join(SRC, file), 'utf8').split('\n')) {
    const c = line.split('\t');
    if (!/^[HG]\d{4,5}$/.test(c[0]) || c.length < 8) continue;
    const id = c[0][0] + +c[0].slice(1);
    if (out.has(id) || /Part of/.test(c[1])) continue;
    out.set(id, { lemma: c[3], xlit: c[4], morph: c[5], gloss: c[6], meaning: c[7] });
  }
  return out;
}
const tbesh = readStep('tbesh.txt');
const tbesg = readStep('tbesg.txt');

/** STEPBible definition markup -> the small HTML subset the app renders. */
function stepHtml(s) {
  if (!s) return '';
  let out = '';
  let depth = 0;
  const re = /<ref='([^']*)'>|<\/ref>|<(\/?)(b|i|br|BR)\s*\/?>|<[^>]*>|([^<]+)/g;
  for (const m of s.matchAll(re)) {
    if (m[1] !== undefined) {
      if (depth++ === 0) {
        const r = osisRef(m[1]);
        out += r ? `<a data-ref="${r}">` : '<span>';
      }
    } else if (m[0] === '</ref>') {
      if (depth > 0 && --depth === 0) out += out.lastIndexOf('<a ') > out.lastIndexOf('<span>') ? '</a>' : '</span>';
    } else if (m[3]) {
      const t = m[3].toLowerCase();
      out += t === 'br' ? '<br>' : `<${m[2]}${t}>`;
    } else if (m[4] !== undefined) out += esc(m[4].replace(/__/g, ''));
  }
  while (depth-- > 0) out += '</a>';
  return out.replace(/(<br>\s*){3,}/g, '<br><br>').replace(/^(\s|<br>)+|(\s|<br>)+$/g, '');
}

/** Open Scriptures lexicon XML -> HTML subset. */
function xmlHtml(s) {
  return s
    .replace(/<status[^>]*>[\s\S]*?<\/status>/g, '')
    .replace(/<w src="([HG]?)(\d+)"[^>]*>([\s\S]*?)<\/w>/g, (_, p, n) => `<a data-s="${p || 'H'}${n}">${p || 'H'}${n}</a>`)
    .replace(/<w[^>]*>([\s\S]*?)<\/w>/g, '<span class="he" lang="he">$1</span>')
    .replace(/<ref r="([^"]+)"[^>]*>([\s\S]*?)<\/ref>/g, (_, r, t) => {
      const ref = osisRef(r);
      return ref ? `<a data-ref="${ref}">${t}</a>` : t;
    })
    .replace(/<(def|stem|asp)[^>]*>/g, '<b>').replace(/<\/(def|stem|asp)>/g, '</b>')
    .replace(/<(pos|em|foreign|conj|lang)[^>]*>/g, '<i>').replace(/<\/(pos|em|foreign|conj|lang)>/g, '</i>')
    .replace(/<sense n="([^"]*)"[^>]*>/g, '<div class="sense"><span class="sn">$1</span> ').replace(/<sense[^>]*>/g, '<div class="sense">').replace(/<\/sense>/g, '</div>')
    .replace(/<(?!\/?(a|b|i|div|span)\b)[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const lex = new Map();

// Hebrew: Strong's (corrected Open Scriptures edition), and BDB through the lexical index.
const hs = fs.readFileSync(path.join(SRC, 'HebrewStrong.xml'), 'utf8');
for (const m of hs.matchAll(/<entry id="H(\d+)">([\s\S]*?)<\/entry>/g)) {
  const body = m[2];
  const w = /<w ([^>]*)>([^<]*)<\/w>/.exec(body);
  const attr = (k) => new RegExp(`${k}="([^"]*)"`).exec(w?.[1] ?? '')?.[1] ?? '';
  const part = (tag) => {
    const x = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(body);
    return x ? xmlHtml(x[1]) : '';
  };
  lex.set(`H${m[1]}`, {
    lang: attr('xml:lang') === 'arc' ? 'Aramaic' : 'Hebrew',
    lemma: w?.[2] ?? '',
    xlit: attr('xlit'),
    pron: attr('pron'),
    pos: attr('pos'),
    deriv: part('source'),
    def: part('meaning'),
    kjv: part('usage'),
  });
}
const bdbBody = new Map();
for (const m of fs.readFileSync(path.join(SRC, 'bdb.xml'), 'utf8').matchAll(/<entry id="([^"]+)"[^>]*>([\s\S]*?)<\/entry>/g)) bdbBody.set(m[1], m[2]);
const strongToBdb = new Map();
for (const m of fs.readFileSync(path.join(SRC, 'lexindex.xml'), 'utf8').matchAll(/<xref bdb="([^"]+)" strong="(\d+)"/g)) {
  const k = `H${m[2]}`;
  if (!strongToBdb.has(k)) strongToBdb.set(k, []);
  strongToBdb.get(k).push(m[1]);
}
for (const [k, e] of lex) {
  const ids = strongToBdb.get(k) ?? [];
  const html = ids.map((id) => bdbBody.get(id)).filter(Boolean).map(xmlHtml).join('<hr>');
  if (html) e.bdb = html;
  const s = tbesh.get(k);
  if (s?.gloss) e.gloss = s.gloss;
}

// Greek: Strong's dictionary plus Abbott-Smith.
const gsrc = fs.readFileSync(path.join(SRC, 'strongs-grk.js'), 'utf8');
const gjson = JSON.parse(gsrc.slice(gsrc.indexOf('{', gsrc.indexOf('strongsGreekDictionary')), gsrc.lastIndexOf('}') + 1));
const linkG = (s) => esc(s ?? '').replace(/\b([GH])(\d+)\b/g, (_, l, n) => `<a data-s="${l}${+n}">${l}${+n}</a>`);
for (const [k, e] of Object.entries(gjson)) {
  const s = tbesg.get(k);
  lex.set(k, {
    lang: 'Greek',
    lemma: e.lemma ?? s?.lemma ?? '',
    xlit: e.translit ?? s?.xlit ?? '',
    pos: s?.morph?.replace(/^G:/, '') ?? '',
    deriv: linkG(e.derivation?.trim()),
    def: linkG(e.strongs_def?.trim()),
    kjv: esc(e.kjv_def?.trim() ?? ''),
    gloss: s?.gloss,
    abbott: stepHtml(s?.meaning),
  });
}

// Words used in the text but missing from Strong's (e.g. later Greek variant numbers): use STEPBible.
for (const k of stats.keys()) {
  if (lex.has(k)) continue;
  const s = (k[0] === 'H' ? tbesh : tbesg).get(k);
  lex.set(k, { lang: k[0] === 'H' ? 'Hebrew' : 'Greek', lemma: s?.lemma ?? '', xlit: s?.xlit ?? '', gloss: s?.gloss, pos: s?.morph ?? '' });
}

/* -------------------------------------------------------------- write */

const buckets = new Map();
const concBuckets = new Map();
const index = [];
for (const [k, e] of [...lex].sort((a, b) => a[0][0].localeCompare(b[0][0]) || +a[0].slice(1) - +b[0].slice(1))) {
  const st = stats.get(k);
  const b = `${k[0]}${Math.floor(+k.slice(1) / 100)}`;
  const entry = { ...e, n: st?.n ?? 0, verses: st?.verses ?? 0, renderings: st?.renderings.slice(0, 40) ?? [] };
  for (const f of Object.keys(entry)) if (entry[f] === '' || entry[f] === undefined) delete entry[f];
  if (!buckets.has(b)) buckets.set(b, {});
  buckets.get(b)[k] = entry;
  if (st) {
    if (!concBuckets.has(b)) concBuckets.set(b, {});
    concBuckets.get(b)[k] = { r: st.renderings.map((r) => r[0]), c: st.conc };
  }
  const gloss = e.gloss ?? (e.def ?? '').replace(/<[^>]+>/g, '').split(/[;,]/)[0].slice(0, 40);
  index.push([k, e.lemma, e.xlit, gloss, st?.n ?? 0, (st?.renderings ?? []).filter((r) => r[0][0] !== '(').slice(0, 6).map((r) => r[0].toLowerCase()).join('|')]);
}
for (const [b, d] of buckets) write(`lex/${b}.json`, d);
for (const [b, d] of concBuckets) write(`conc/${b}.json`, d);
write('index.json', index);
console.log(`${lex.size} lexicon entries, ${(bytes / 1e6).toFixed(1)} MB written`);
