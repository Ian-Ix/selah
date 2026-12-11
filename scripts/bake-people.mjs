// Builds src/data/people-all.json: every named person in the Bible, with a short description, their
// family, and the spelling the BSB uses for them in each chapter that names them, so the reader can
// link each name to the right person (the Bible has some thirty Zechariahs) and the People view can
// draw them all.
//
// Source (downloaded into .cache/theo, see README "Data"):
//   people.json, verses.json   Theographic Bible Metadata (CC BY-SA 4.0),
//                              https://github.com/robertrouse/theographic-bible-metadata
//   Descriptions start from the Easton's Bible Dictionary entry (public domain) that the dataset
//   attaches to each person, shortened, with their family and where they appear added.
//
// The hand-written people in src/data/people.ts keep their ids, summaries, periods and
// relationships; the matching person in the dataset only adds the chapters and spellings.
//
// Run: node scripts/bake-people.mjs (after node scripts/bake-words.mjs, whose BSB text it uses).

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { cleanEaston, firstSentences } from './easton.mjs';

const OUT = 'src/data/people-all.json';
const theo = (f) => JSON.parse(fs.readFileSync(path.join('.cache/theo', f), 'utf8'));

// The hand-written people, compiled from TypeScript.
execSync('npx esbuild src/data/people.ts --bundle --format=esm --platform=node --outfile=.cache/people-curated.mjs --log-level=error');
const { PEOPLE } = await import(pathToFileURL(path.resolve('.cache/people-curated.mjs')).href + '?' + Date.now());

const OSIS = {
  Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT', '1Sam': '1SA', '2Sam': '2SA',
  '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR', Neh: 'NEH', Esth: 'EST', Job: 'JOB', Ps: 'PSA', Prov: 'PRO',
  Eccl: 'ECC', Song: 'SNG', Isa: 'ISA', Jer: 'JER', Lam: 'LAM', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO',
  Obad: 'OBA', Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL', Matt: 'MAT',
  Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gal: 'GAL', Eph: 'EPH', Phil: 'PHP',
  Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI', '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS',
  '1Pet': '1PE', '2Pet': '2PE', '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV',
};
const BOOKS = Object.values(OSIS);
const BOOK_NAME = {
  GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy', JOS: 'Joshua', JDG: 'Judges', RUT: 'Ruth',
  '1SA': '1 Samuel', '2SA': '2 Samuel', '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles', EZR: 'Ezra',
  NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalms', PRO: 'Proverbs', ECC: 'Ecclesiastes', SNG: 'Song of Songs', ISA: 'Isaiah',
  JER: 'Jeremiah', LAM: 'Lamentations', EZK: 'Ezekiel', DAN: 'Daniel', HOS: 'Hosea', JOL: 'Joel', AMO: 'Amos', OBA: 'Obadiah',
  JON: 'Jonah', MIC: 'Micah', NAM: 'Nahum', HAB: 'Habakkuk', ZEP: 'Zephaniah', HAG: 'Haggai', ZEC: 'Zechariah', MAL: 'Malachi',
  MAT: 'Matthew', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts', ROM: 'Romans', '1CO': '1 Corinthians', '2CO': '2 Corinthians',
  GAL: 'Galatians', EPH: 'Ephesians', PHP: 'Philippians', COL: 'Colossians', '1TH': '1 Thessalonians', '2TH': '2 Thessalonians',
  '1TI': '1 Timothy', '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon', HEB: 'Hebrews', JAS: 'James', '1PE': '1 Peter', '2PE': '2 Peter',
  '1JN': '1 John', '2JN': '2 John', '3JN': '3 John', JUD: 'Jude', REV: 'Revelation',
};

function eraOfChapter(book, ch) {
  if (book === 'GEN') return ch <= 11 ? 'primeval' : 'patriarchs';
  if (book === 'JOB') return 'patriarchs';
  if (['EXO', 'LEV', 'NUM', 'DEU', 'JOS'].includes(book)) return 'exodus';
  if (['JDG', 'RUT'].includes(book)) return 'judges';
  if (['1SA', '2SA', '1CH', 'PSA', 'PRO', 'ECC', 'SNG'].includes(book)) return 'kingdom';
  if (book === '1KI') return ch <= 11 ? 'kingdom' : 'divided';
  if (book === '2CH') return ch <= 9 ? 'kingdom' : 'divided';
  if (['2KI', 'ISA', 'JER', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP'].includes(book)) return 'divided';
  if (['LAM', 'EZK', 'DAN'].includes(book)) return 'exile';
  if (['EZR', 'NEH', 'EST', 'HAG', 'ZEC', 'MAL'].includes(book)) return 'return';
  if (['MAT', 'MRK', 'LUK', 'JHN'].includes(book)) return 'gospels';
  return 'church';
}
function eraOfYear(y) {
  if (y < -2166) return 'primeval';
  if (y <= -1527) return 'patriarchs';
  if (y <= -1375) return 'exodus';
  if (y <= -1051) return 'judges';
  if (y <= -931) return 'kingdom';
  if (y <= -587) return 'divided';
  if (y <= -539) return 'exile';
  if (y < -6) return 'return';
  if (y <= 30) return 'gospels';
  return 'church';
}

// ---------------------------------------------------------------- the BSB text, word by word

/** BSB words of each verse ("1CH 1:1" → ["Adam", "Seth", …]), and how often each word is used in lower case. */
const bsb = new Map();
const vocab = new Map();
for (const b of fs.readdirSync('public/words/text')) {
  for (const f of fs.readdirSync(path.join('public/words/text', b))) {
    const ch = Number(f.replace('.json', ''));
    const verses = JSON.parse(fs.readFileSync(path.join('public/words/text', b, f), 'utf8'));
    for (const [v, toks] of Object.entries(verses)) {
      const words = [];
      for (const t of toks) {
        for (const w of String(t[0]).replace(/\[[^\]]*\]/g, ' ').split(/[^\p{L}'’-]+/u)) {
          const clean = w.replace(/^['’-]+|['’-]+$/g, '').replace(/['’]s$/, '');
          if (!clean) continue;
          words.push(clean);
          if (clean[0] === clean[0].toLowerCase()) vocab.set(clean.toLowerCase(), (vocab.get(clean.toLowerCase()) ?? 0) + 1);
        }
      }
      bsb.set(`${b} ${ch}:${v}`, words);
    }
  }
}
const everyday = (w) => (vocab.get(w.toLowerCase()) ?? 0) >= 3;

function lev(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/** How far apart two spellings of a name are (0 same … 1 unrelated). */
const dist = (a, b) => lev(a.toLowerCase().replace(/[^a-z]/g, ''), b.toLowerCase().replace(/[^a-z]/g, '')) / Math.max(a.length, b.length);

// ---------------------------------------------------------------- the BSB's section headings

// .cache/bsb-complete.json is https://bible.helloao.org/api/BSB/complete.json. Each verse gets the
// heading of the passage it is in, which says what is going on where a person is named.
const headingAt = new Map();
{
  const full = JSON.parse(fs.readFileSync('.cache/bsb-complete.json', 'utf8'));
  for (const b of full.books) {
    let h = '';
    for (const c of b.chapters) {
      for (const item of c.chapter.content) {
        if (item.type === 'heading') h = (item.content ?? []).map((x) => (typeof x === 'string' ? x : x.text ?? '')).join(' ').trim();
        else if (item.type === 'verse') headingAt.set(`${b.id} ${c.chapter.number}:${item.number}`, h);
      }
    }
  }
}

// ---------------------------------------------------------------- people and where they are named

const SKIP = new Set(['god_1324', 'holy_spirit_7400']);
const people = theo('people.json').filter((p) => !SKIP.has(p.fields.personLookup));
const byRec = new Map(people.map((p) => [p.id, p]));
const verses = theo('verses.json');

// Words that name a people (src/data/groups.ts: Amorites, Benjamites): those link to the group, so
// they are never a person's spelling, and a record that is only a people ("the Amorite") is dropped.
const GROUP_FORMS = new Set();
for (const m of fs.readFileSync('src/data/groups.ts', 'utf8').matchAll(/\[((?:'[^']+',?\s*)+)\], '/g))
  for (const x of m[1].matchAll(/'([^']+)'/g)) GROUP_FORMS.add(x[1]);

/** For each person: the verses naming them, and the BSB spelling found there. */
const seen = new Map(); // rec → [{ref, book, ch, v, spelling}]
for (const vr of verses) {
  const f = vr.fields;
  if (!f.people?.length) continue;
  const [ob, ch, v] = f.osisRef.split('.');
  const book = OSIS[ob];
  const ref = `${book} ${ch}:${v}`;
  const words = (bsb.get(ref) ?? []).filter((w) => /^\p{Lu}/u.test(w));
  for (const rec of f.people) {
    const p = byRec.get(rec);
    if (!p) continue;
    const names = [p.fields.name, ...String(p.fields.alsoCalled ?? '').split(/[,;]/)].map((s) => s.trim()).filter(Boolean);
    let best = null, bestD = 1;
    for (const w of words) for (const n of names) {
      const d = dist(w, n);
      if (d < bestD) { bestD = d; best = w; }
    }
    const list = seen.get(rec) ?? [];
    list.push({ ref, book, ch: Number(ch), v: Number(v), spelling: best && bestD <= 0.34 && !GROUP_FORMS.has(best) ? best : null });
    seen.set(rec, list);
  }
}

for (const [rec, list] of seen) {
  const n = byRec.get(rec).fields.name;
  if (!list.some((x) => x.spelling) && (GROUP_FORMS.has(n) || GROUP_FORMS.has(`${n}s`))) seen.delete(rec);
}

// ---------------------------------------------------------------- other translations' spellings

// The same verses in other translations (bible.helloao.org complete.json files, downloaded into
// .cache/tr as the README describes): the reader links "Sheth" in the KJV to the same person
// as the BSB's "Seth", and a card lists every spelling.
const TRANSLATIONS = {
  eng_kjv: 'KJV', ENGWEBP: 'WEB', eng_net: 'NET', eng_leb: 'LEB', eng_asv: 'ASV', eng_ylt: 'YLT', eng_lsv: 'LSV',
  eng_dby: 'Darby', eng_gnv: 'Geneva', eng_dra: 'DRA', eng_bbe: 'BBE', eng_jps: 'JPS', eng_tnt: 'Tyndale',
};
/** Capitalised words of a verse that could be names (not sentence-starting everyday words). */
const nameWords = (text) =>
  (text.match(/\p{L}[\p{L}'’-]*/gu) ?? []).map((w) => w.replace(/['’]s?$/, '')).filter((w) => /^\p{Lu}\p{Ll}/u.test(w) && !everyday(w));
const trWords = {}; // translation → ref → name words
for (const [file, short] of Object.entries(TRANSLATIONS)) {
  const p = `.cache/tr/${file}.json`;
  if (!fs.existsSync(p)) continue;
  const m = new Map();
  for (const b of JSON.parse(fs.readFileSync(p, 'utf8')).books)
    for (const c of b.chapters)
      for (const item of c.chapter.content) {
        if (item.type !== 'verse') continue;
        const text = item.content.map((x) => (typeof x === 'string' ? x : x.text ?? '')).join(' ');
        m.set(`${b.id} ${c.chapter.number}:${item.number}`, nameWords(text));
      }
  trWords[short] = m;
}
// BSB name words per verse, in order, for lining names up by position.
const bsbNames = (ref) => (bsb.get(ref) ?? []).filter((w) => /^\p{Lu}\p{Ll}/u.test(w) && !everyday(w));

/** For each sighting with a BSB spelling: the spelling each other translation uses in that verse. */
for (const list of seen.values()) for (const s of list) {
  if (!s.spelling) continue;
  s.alt = {};
  const order = bsbNames(s.ref);
  const rank = order.indexOf(s.spelling);
  /** Whether a word is nearer this person's spelling than any other name in the BSB verse. */
  const ours = (w) => order.every((o) => o === s.spelling || dist(w, o) > dist(w, s.spelling));
  for (const [short, m] of Object.entries(trWords)) {
    const words = m.get(s.ref);
    if (!words?.length || words.includes(s.spelling)) continue;
    let best = null, bestD = 1;
    for (const w of words) {
      const d = dist(w, s.spelling);
      if (d < bestD) { bestD = d; best = w; }
    }
    // Close enough by spelling, or (Kenan / Cainan) in the same place in a list of names that lines up.
    if (best && bestD <= 0.34 && !order.includes(best) && ours(best) && best !== `${s.spelling}s`) s.alt[best] = [...(s.alt[best] ?? []), short];
    else if (rank >= 0 && words.length === order.length && dist(words[rank], s.spelling) <= 0.6 && !order.includes(words[rank]) && ours(words[rank]))
      s.alt[words[rank]] = [...(s.alt[words[rank]] ?? []), short];
  }
}

// ---------------------------------------------------------------- the hand-written people

const chapterOfRef = (r) => r.replace(/:.*/, '');
/** theo rec → curated id */
const curatedOf = new Map();
const special = { jesus_904: 'jesus', jesus_905: 'jesus' };
for (const p of people) if (special[p.fields.personLookup]) curatedOf.set(p.id, special[p.fields.personLookup]);
for (const c of PEOPLE) {
  if (c.id === 'jesus') continue;
  const names = new Set([c.name, ...(c.aliases ?? []), ...(c.contextual ?? []).map((x) => x.text)].map((n) => n.replace(/ .*/, '')));
  const want = new Set((c.refs ?? []).map(chapterOfRef));
  let best = null, bestScore = 0;
  for (const p of people) {
    if (curatedOf.has(p.id)) continue;
    const pn = [p.fields.name, ...String(p.fields.alsoCalled ?? '').split(',')].map((s) => s.trim());
    if (!pn.some((n) => names.has(n))) continue;
    const chs = new Set((seen.get(p.id) ?? []).map((s) => `${s.book} ${s.ch}`));
    let score = 0;
    for (const w of want) if (chs.has(w)) score++;
    score += Math.min(p.fields.verseCount ?? 0, 400) / 10000; // ties: the better-known namesake
    if (score > bestScore) { bestScore = score; best = p; }
  }
  if (best && bestScore >= 1) curatedOf.set(best.id, c.id);
}

// ---------------------------------------------------------------- descriptions

const groups = Object.fromEntries(theo('peopleGroups.json').map((g) => [g.id, g.fields.groupName]));

/** A person as named in a description: "Daughter of Lot - Older" reads "daughter of Lot (older)". */
const display = (rec) => {
  const n = byRec.get(rec)?.fields.name;
  if (!n) return n;
  const m = n.match(/^(.*?) - (.*)$/);
  return m ? `${m[1].replace(/^(Daughter|Son|Wife|Mother|Father) /, (w) => w.toLowerCase())} (${m[2].toLowerCase()})` : n;
};
const listNames = (recs, cap = 3) => {
  const n = recs.map(display).filter(Boolean);
  if (!n.length) return '';
  const head = n.slice(0, cap);
  const rest = n.length - head.length;
  if (rest > 0) return `${head.join(', ')} and ${rest} other${rest > 1 ? 's' : ''}`;
  return head.length > 1 ? `${head.slice(0, -1).join(', ')} and ${head.at(-1)}` : head[0];
};
function where(list) {
  // "1 Chronicles 1" or "2 Kings 9–10" or "Genesis, 1 Chronicles"
  const books = [...new Set(list.map((s) => s.book))].sort((a, b) => BOOKS.indexOf(a) - BOOKS.indexOf(b));
  if (books.length === 1) {
    const chs = [...new Set(list.map((s) => s.ch))].sort((a, b) => a - b);
    const span = chs.length === 1 ? `${chs[0]}` : chs.length === 2 && chs[1] === chs[0] + 1 ? `${chs[0]}–${chs[1]}` : chs.length <= 3 ? chs.join(', ') : `${chs[0]}–${chs.at(-1)}`;
    return `${BOOK_NAME[books[0]]} ${span}`;
  }
  const shown = books.slice(0, 3).map((b) => BOOK_NAME[b]);
  return books.length > 3 ? `${shown.join(', ')} and ${books.length - 3} more books` : shown.length === 2 ? shown.join(' and ') : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
}

function describe(p, list) {
  const f = p.fields;
  const easton = f.dictText?.[0] ? cleanEaston(f.dictText[0]) : '';
  const out = [];
  if (easton.length > 12) out.push(firstSentences(easton, 2, 260));
  const said = out.join(' ');
  const g = f.gender === 'Female' ? 'F' : f.gender === 'Male' ? 'M' : '';
  const fam = [];
  const parents = [...(f.father ?? []), ...(f.mother ?? [])].filter((r) => byRec.has(r) && !said.includes(display(r)));
  if (parents.length) fam.push(`${g === 'F' ? 'Daughter' : g === 'M' ? 'Son' : 'Child'} of ${listNames(parents, 2)}`);
  const partners = (f.partners ?? []).filter((r) => byRec.has(r) && !said.includes(display(r)));
  if (partners.length) fam.push(`${g === 'F' ? 'wife' : g === 'M' ? 'husband' : 'spouse'} of ${listNames(partners, 2)}`);
  const kids = (f.children ?? []).filter((r) => byRec.has(r));
  if (kids.length && !said.includes(display(kids[0]))) fam.push(`${g === 'F' ? 'mother' : g === 'M' ? 'father' : 'parent'} of ${listNames(kids)}`);
  if (fam.length) out.push(fam.join('; ').replace(/^./, (c) => c.toUpperCase()) + '.');
  const group = (f.memberOf ?? []).map((g) => groups[g]).filter(Boolean)[0];
  if (group && !easton && !out.join(' ').includes(group.replace('Tribe of ', ''))) out.push(`Of the ${group.replace(/^Tribe/, 'tribe')}.`);
  const n = list.length;
  const at = where(list);
  // Where the person is named, and what that passage is about (its BSB heading).
  const heads = [...new Set(list.map((x) => headingAt.get(x.ref)).filter(Boolean))];
  const about = heads.length ? `, in “${heads[0]}”${heads.length > 1 ? ` and ${heads.length - 1} other passage${heads.length > 2 ? 's' : ''}` : ''}` : '';
  if (out.length < 2 || !easton) out.push(n <= 2 ? `Named in ${at}${about}.` : `Named in ${n} verses, in ${at}${about}.`);
  return out.slice(0, 3).join(' ');
}

// ---------------------------------------------------------------- output

// Names of people the Bible names often: another translation's word that is one of these (Elisha
// where the BSB has Elijah) is a different person, not a spelling.
const famous = new Set();
for (const list of seen.values()) if (list.length >= 20) for (const s of list) if (s.spelling) famous.add(s.spelling);
const isVariant = (w, own) => !own.includes(w) && !own.some((n) => w === `${n}s`) && !famous.has(w);

const outPeople = [];
const idOf = new Map();
for (const p of people) {
  const list = seen.get(p.id) ?? [];
  if (!list.length) continue;
  idOf.set(p.id, curatedOf.get(p.id) ?? p.fields.personLookup);
}
for (const p of people) {
  const id = idOf.get(p.id);
  if (!id) continue;
  const list = seen.get(p.id);
  const f = p.fields;
  const spell = new Map();
  for (const s of list) if (s.spelling) spell.set(s.spelling, (spell.get(s.spelling) ?? 0) + 1);
  const names = [...spell.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  // Other translations' spellings, with the translations that use each.
  const altMap = new Map();
  for (const s of list) for (const [w, trs] of Object.entries(s.alt ?? {})) {
    if (!isVariant(w, names)) continue;
    const e = altMap.get(w) ?? new Set();
    for (const t of trs) e.add(t);
    altMap.set(w, e);
  }
  const alt = [...altMap].map(([w, trs]) => [w, [...trs].join(' ')]);
  const base = names[0] && dist(names[0], f.name) > 0 ? names[0] : f.name;
  const name = f.surname && !base.includes(f.surname) ? `${base} ${f.surname}` : base.replace(/^(.*?) - (.*)$/, '$1 ($2)');
  const year = f.minYear ?? f.birthYear;
  // The dataset's year, unless it would put the person after the book that first names them.
  const ORDER = ['primeval', 'patriarchs', 'exodus', 'judges', 'kingdom', 'divided', 'exile', 'return', 'gospels', 'church'];
  const byChapter = eraOfChapter(list[0].book, list[0].ch);
  const byYear = typeof year === 'number' ? eraOfYear(year) : null;
  const era = byYear && ORDER.indexOf(byYear) <= ORDER.indexOf(byChapter) ? byYear : byChapter;
  const fam = (recs) => (recs ?? []).map((r) => idOf.get(r)).filter(Boolean);
  const group = (f.memberOf ?? []).map((g) => groups[g]).filter(Boolean)[0];
  outPeople.push({
    id,
    curated: curatedOf.has(p.id) || undefined,
    name,
    names: names.length ? names : undefined,
    alt: alt.length ? alt : undefined,
    g: f.gender === 'Female' ? 'F' : f.gender === 'Male' ? 'M' : undefined,
    era,
    summary: curatedOf.has(p.id) ? undefined : describe(p, list),
    group,
    refs: list.slice(0, 4).map((s) => s.ref),
    n: list.length,
    father: fam(f.father),
    mother: fam(f.mother),
    partners: fam(f.partners),
  });
}
// Merge records that map to the same hand-written person (Jesus).
const merged = new Map();
for (const p of outPeople) {
  const m = merged.get(p.id);
  if (!m) merged.set(p.id, p);
  else {
    m.n += p.n;
    m.names = [...new Set([...(m.names ?? []), ...(p.names ?? [])])];
    if (p.alt) m.alt = [...(m.alt ?? []), ...p.alt];
  }
}

// Spellings per chapter. A spelling shared by two people in a chapter, or that is also an everyday
// word, is linked only in the verses that name that person.
const chapters = {};
for (const p of people) {
  const id = idOf.get(p.id);
  if (!id) continue;
  for (const s of seen.get(p.id)) {
    if (!s.spelling) continue;
    const key = `${s.book}:${s.ch}`;
    const row = (chapters[key] ??= {});
    const e = (row[s.spelling] ??= {});
    (e[id] ??= new Set()).add(s.v);
  }
}
// Other translations' spellings, always pinned to their verses, unless the BSB uses that word for
// someone in the chapter (then the BSB's link stands).
const variants = {};
for (const p of people) {
  const id = idOf.get(p.id);
  if (!id) continue;
  for (const s of seen.get(p.id)) for (const w of Object.keys(s.alt ?? {})) {
    if (!isVariant(w, [s.spelling])) continue;
    const key = `${s.book}:${s.ch}`;
    const row = (variants[key] ??= {});
    ((row[w] ??= {})[id] ??= new Set()).add(s.v);
  }
}
const chapterOut = {};
for (const [key, row] of Object.entries(chapters)) {
  const list = [];
  for (const [spelling, ids] of Object.entries(row)) {
    const entries = Object.entries(ids);
    const verseOnly = entries.length > 1 || everyday(spelling);
    for (const [id, vs] of entries) list.push(verseOnly ? [spelling, id, [...vs].sort((a, b) => a - b)] : [spelling, id]);
  }
  chapterOut[key] = list;
}
for (const [key, row] of Object.entries(variants)) {
  const list = (chapterOut[key] ??= []);
  for (const [w, ids] of Object.entries(row)) {
    if (chapters[key]?.[w]) continue;
    for (const [id, vs] of Object.entries(ids)) list.push([w, id, [...vs].sort((a, b) => a - b)]);
  }
}

// ---------------------------------------------------------------- a layout for the People view

// Everyone on one map, laid out once here rather than in the browser: periods run left to right,
// and families (and the hand-written relationships) pull people together.
const { RELATIONS } = await import(pathToFileURL(path.resolve('.cache/people-curated.mjs')).href + '?' + Date.now());
const { forceSimulation, forceLink, forceManyBody, forceCollide, forceX, forceY } = await import('d3-force');
const SPACING = 1400;
const ERA_ORDER = ['primeval', 'patriarchs', 'exodus', 'judges', 'kingdom', 'divided', 'exile', 'return', 'gospels', 'church'];
const all = [...merged.values()];
const nodes = all.map((p, i) => ({ id: p.id, era: p.era, x: (ERA_ORDER.indexOf(p.era) - 4.5) * SPACING + ((i * 37) % 300) - 150, y: ((i * 53) % 1600) - 800 }));
const nodeById = new Map(nodes.map((n) => [n.id, n]));
for (const c of PEOPLE) if (!nodeById.has(c.id)) {
  const n = { id: c.id, era: c.era, x: (ERA_ORDER.indexOf(c.era) - 4.5) * SPACING, y: 0 };
  nodes.push(n);
  nodeById.set(c.id, n);
}
const linkKeys = new Set();
const links = [];
const addLink = (a, b, w) => {
  if (!nodeById.has(a) || !nodeById.has(b) || a === b) return;
  const k = a < b ? `${a}|${b}` : `${b}|${a}`;
  if (linkKeys.has(k)) return;
  linkKeys.add(k);
  links.push({ source: a, target: b, w });
};
for (const p of all) {
  for (const f of [...(p.father ?? []), ...(p.mother ?? [])]) addLink(f, p.id, 1);
  for (const s of p.partners ?? []) addLink(s, p.id, 1);
}
for (const r of RELATIONS) addLink(r.from, r.to, r.type === 'prophesied' || r.type === 'foreshadowed' ? 0.02 : 0.6);
const linked = new Set(links.flatMap((l) => [l.source, l.target]));
/** A steady pseudo-random number in [-1, 1] for a person. */
const spread = (id, salt) => {
  let h = salt * 2654435761;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 2246822519) >>> 0;
  return (h / 4294967295) * 2 - 1;
};
const sim = forceSimulation(nodes)
  .force('link', forceLink(links).id((n) => n.id).distance(30).strength((l) => (l.source.era === l.target.era ? l.w : l.w * 0.08)))
  .force('charge', forceManyBody().strength(-90).distanceMax(700))
  .force('collide', forceCollide(10))
  // People with no recorded family drift to a spot of their own in their period's column, instead
  // of piling into a ring round its middle.
  .force('x', forceX((n) => (ERA_ORDER.indexOf(n.era) - 4.5) * SPACING + (linked.has(n.id) ? 0 : spread(n.id, 1) * SPACING * 0.38)).strength((n) => (linked.has(n.id) ? 0.06 : 0.12)))
  .force('y', forceY((n) => spread(n.id, 2) * (linked.has(n.id) ? 900 : 1500)).strength((n) => (linked.has(n.id) ? 0.02 : 0.08)))
  .stop();
for (let i = 0; i < 400; i++) sim.tick();
const layout = Object.fromEntries(nodes.map((n) => [n.id, [Math.round(n.x), Math.round(n.y)]]));

const result = { people: [...merged.values()].map((p) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length)))), chapters: chapterOut, layout };
fs.writeFileSync(OUT, JSON.stringify(result));
const unmatched = [...seen.values()].flat().filter((s) => !s.spelling).length;
console.log(`${result.people.length} people (${curatedOf.size} hand-written), ${Object.keys(chapterOut).length} chapters, ${unmatched} mentions without a BSB spelling, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
