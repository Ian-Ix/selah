// Builds src/data/gazetteer.json: every place named in the Bible, with where it is (when that is
// known) and which chapters name it, so the reader can link each place where it appears and the
// map can show it.
//
// Source (downloaded into .cache/geo, see README "Data"):
//   ancient.jsonl   OpenBible.info Bible Geocoding Data (CC BY 4.0),
//                   https://github.com/openbibleinfo/Bible-Geocoding-Data
//
// The hand-written places in src/data/places.ts keep their own ids, summaries and periods; the
// matching place in the dataset only adds the chapters that name it.
//
// Run: node scripts/bake-places.mjs (after node scripts/bake-words.mjs, whose BSB text it uses to
// tell place names that are also everyday English words).

import fs from 'node:fs';
import path from 'node:path';
import { cleanEaston, firstSentences } from './easton.mjs';

const SRC = '.cache/geo/ancient.jsonl';
const OUT = 'src/data/gazetteer.json';

const BOOKS = [
  'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA', '1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB',
  'PSA', 'PRO', 'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO', 'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP',
  'HAG', 'ZEC', 'MAL', 'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH', 'PHP', 'COL', '1TH', '2TH', '1TI',
  '2TI', 'TIT', 'PHM', 'HEB', 'JAS', '1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
];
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

/** The period a chapter's events belong to (roughly: the setting of the book, or its writing for prophets and poetry). */
function eraOf(book, ch) {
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
const ERA_ORDER = ['primeval', 'patriarchs', 'exodus', 'judges', 'kingdom', 'divided', 'exile', 'return', 'gospels', 'church'];

const KIND = {
  settlement: 'city', campsite: 'site', 'district in settlement': 'site', structure: 'site', gate: 'site', hall: 'site', room: 'site',
  fortification: 'site', altar: 'site', tree: 'site', field: 'site', garden: 'site', road: 'site', 'stone heap': 'site', rock: 'site',
  mine: 'site', cliff: 'site', ford: 'site', 'mountain pass': 'site', island: 'site',
  mountain: 'mountain', 'mountain range': 'mountain', 'mountain ridge': 'mountain', hill: 'mountain', promontory: 'mountain',
  river: 'water', 'body of water': 'water', canal: 'water', well: 'water', pool: 'water', spring: 'water', wadi: 'water',
  region: 'region', 'natural area': 'region', valley: 'region', forest: 'region', 'people group': 'region',
};
const TYPE_LABEL = {
  settlement: 'Town', campsite: 'Wilderness camp', 'district in settlement': 'District', structure: 'Building', gate: 'Gate',
  hall: 'Hall', room: 'Room', fortification: 'Fortress', altar: 'Altar', tree: 'Tree', field: 'Field', garden: 'Garden', road: 'Road',
  'stone heap': 'Stone heap', rock: 'Rock', mine: 'Mine', cliff: 'Cliff', ford: 'Ford', 'mountain pass': 'Pass', island: 'Island',
  mountain: 'Mountain', 'mountain range': 'Mountain range', 'mountain ridge': 'Ridge', hill: 'Hill', promontory: 'Headland',
  river: 'River', 'body of water': 'Sea or lake', canal: 'Canal', well: 'Well', pool: 'Pool', spring: 'Spring', wadi: 'Wadi',
  region: 'Region', 'natural area': 'Area', valley: 'Valley', forest: 'Forest', 'people group': 'Land',
};

const rows = fs.readFileSync(SRC, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const baseName = (f) => f.replace(/ \d+$/, '');

// Everyday English words (as the BSB uses them in lower case), so that a place called "On" or
// a stray "Proud" in another translation does not turn every such word into a link.
const vocab = new Map();
for (const b of fs.readdirSync('public/words/text')) {
  for (const f of fs.readdirSync(path.join('public/words/text', b))) {
    const ch = JSON.parse(fs.readFileSync(path.join('public/words/text', b, f), 'utf8'));
    for (const toks of Object.values(ch)) for (const t of toks) for (const w of t[0].match(/[A-Za-z]+(?:-[A-Za-z]+)*/g) ?? []) {
      if (w === w.toLowerCase()) vocab.set(w, (vocab.get(w) ?? 0) + 1);
    }
  }
}
const everyday = (name) => !name.includes(' ') && !name.includes('-') && (vocab.get(name.toLowerCase()) ?? 0) >= 3;

// Hand-written places: id, names and coordinates, read from places.ts.
const curated = [];
for (const m of fs.readFileSync('src/data/places.ts', 'utf8').matchAll(/\{ id: '([^']+)', name: '([^']+)'(?:, aliases: \[([^\]]*)\])?,\s*lat: ([-\d.]+), lon: ([-\d.]+)/g)) {
  const aliases = [...(m[3] ?? '').matchAll(/'([^']+)'/g)].map((x) => x[1]);
  curated.push({ id: m[1], names: [m[2], ...aliases], lat: +m[4], lon: +m[5] });
}

// Dataset places that are hand-written ones although their likeliest spots differ.
const SAME = { 'Eden 1': 'eden' };

const primary = new Set(rows.map((r) => baseName(r.friendly_id)));
const km = (a, b) => {
  const r = Math.PI / 180;
  const x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
};

// Descriptions: the Easton's Bible Dictionary entry that Theographic Bible Metadata (CC BY-SA 4.0,
// downloaded into .cache/theo) attaches to the same place, and the BSB headings of the passages
// that name it (.cache/bsb-complete.json, from bible.helloao.org).
const OSIS = {
  Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT', '1Sam': '1SA', '2Sam': '2SA',
  '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR', Neh: 'NEH', Esth: 'EST', Job: 'JOB', Ps: 'PSA', Prov: 'PRO',
  Eccl: 'ECC', Song: 'SNG', Isa: 'ISA', Jer: 'JER', Lam: 'LAM', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO',
  Obad: 'OBA', Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL', Matt: 'MAT',
  Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gal: 'GAL', Eph: 'EPH', Phil: 'PHP',
  Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI', '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS',
  '1Pet': '1PE', '2Pet': '2PE', '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV',
};
const theoPlaces = JSON.parse(fs.readFileSync('.cache/theo/places.json', 'utf8'));
const verseChapter = new Map();
for (const v of JSON.parse(fs.readFileSync('.cache/theo/verses.json', 'utf8'))) {
  const [b, c] = v.fields.osisRef.split('.');
  verseChapter.set(v.id, `${OSIS[b]}${c}`);
}
const theoByName = new Map();
for (const p of theoPlaces) {
  const f = p.fields;
  const entry = {
    text: f.dictText?.[0] ?? '',
    lat: f.openBibleLat ? +f.openBibleLat : f.latitude ? +f.latitude : null,
    lon: f.openBibleLong ? +f.openBibleLong : f.longitude ? +f.longitude : null,
    chapters: new Set((f.verses ?? []).map((v) => verseChapter.get(v)).filter(Boolean)),
  };
  for (const n of new Set([f.displayTitle, f.kjvName, f.esvName].filter(Boolean))) {
    const k = n.toLowerCase();
    theoByName.set(k, [...(theoByName.get(k) ?? []), entry]);
  }
}
const headingAt = new Map();
for (const b of JSON.parse(fs.readFileSync('.cache/bsb-complete.json', 'utf8')).books) {
  let h = '';
  for (const c of b.chapters)
    for (const item of c.chapter.content) {
      if (item.type === 'heading') h = (item.content ?? []).map((x) => (typeof x === 'string' ? x : x.text ?? '')).join(' ').trim();
      else if (item.type === 'verse') headingAt.set(`${b.id} ${c.chapter.number}:${item.number}`, h);
    }
}
/** The dictionary entry for a place: same name, and nearby or named in the same chapters. */
function eastonFor(names, pt, chapters) {
  let best = null, bestScore = 0;
  for (const n of names) for (const e of theoByName.get(n.toLowerCase()) ?? []) {
    if (!e.text) continue;
    let score = 0;
    if (pt && e.lat != null && !Number.isNaN(e.lat)) score += km(pt, { lat: e.lat, lon: e.lon }) < 80 ? 2 : -2;
    for (const c of chapters) if (e.chapters.has(c)) { score += 1; break; }
    if (score > bestScore) { bestScore = score; best = e; }
  }
  return best ? firstSentences(cleanEaston(best.text), 2, 260) : '';
}

const places = [];
const curatedChapters = {};
let unlocated = 0;

for (const r of rows) {
  const name = baseName(r.friendly_id);
  const verses = (r.verses ?? []).filter((v) => v.translations?.length && v.usx);
  if (!verses.length) continue;

  // Spellings the translations use for this place. A spelling is kept when it is common, close to
  // the name (e.g. "Zidon", "Sidonians"), and not the name of a different place ("Aram" for Hadrach).
  const counts = r.translation_name_counts ?? {};
  const top = Math.max(1, ...Object.values(counts));
  const names = [name];
  for (const [s, n] of Object.entries(counts)) {
    if (s === name || !/^[A-Z]/.test(s) || names.includes(s)) continue;
    if (primary.has(s)) continue;
    const close = s.slice(0, 3).toLowerCase() === name.slice(0, 3).toLowerCase() || s.toLowerCase().includes(name.toLowerCase());
    if (!close && n / top < 0.15) continue;
    names.push(s);
  }
  const linkNames = names.filter((n) => !everyday(n));

  // Best identification (highest score) and its first resolution with coordinates.
  const ids = (r.identifications ?? []).slice().sort((a, b) => (b.score?.time_total ?? 0) - (a.score?.time_total ?? 0));
  let lonlat = null;
  let best = null;
  for (const i of ids) {
    const res = (i.resolutions ?? []).find((x) => x.lonlat);
    if (res) {
      lonlat = res.lonlat.split(',').map(Number);
      best = i;
      break;
    }
  }
  const score = best?.score?.time_total ?? 0;
  const second = ids.find((i) => i !== best && (i.resolutions ?? []).some((x) => x.lonlat));
  const uncertain = !best || score < 500 || (second && (second.score?.time_total ?? 0) > score * 0.5);

  // Chapters naming it, and the periods those chapters belong to.
  const chapters = [];
  const eras = new Set();
  const books = [];
  for (const v of verses) {
    const [b, cv] = v.usx.split(' ');
    const ch = +cv.split(':')[0];
    const key = `${b}${ch}`;
    if (chapters[chapters.length - 1] !== key && !chapters.includes(key)) chapters.push(key);
    eras.add(eraOf(b, ch));
    if (!books.includes(b)) books.push(b);
  }
  // A few references spread across the places it is named.
  const pick = verses.length <= 4 ? verses : [0, 1, 2, 3].map((k) => verses[Math.round((k * (verses.length - 1)) / 3)]);
  const refs = [...new Set(pick.map((v) => v.usx))];

  // Is this one of the hand-written places?
  const pt = lonlat ? { lon: lonlat[0], lat: lonlat[1] } : null;
  // (By name, or "Pisidian Antioch" for an "Antioch", and nearby.)
  const match =
    curated.find((c) => c.id === SAME[r.friendly_id]) ??
    curated.find((c) => c.names.some((n) => names.includes(n) || n.endsWith(` ${name}`)) && (!pt || km(c, pt) < 90));
  if (match) {
    // Several dataset places can be one hand-written place (Zion and Jerusalem): join them.
    const prev = curatedChapters[match.id] ?? { chapters: '', names: [] };
    const all = new Set([...prev.chapters.split(' ').filter(Boolean), ...chapters]);
    curatedChapters[match.id] = { chapters: [...all].join(' '), names: [...new Set([...prev.names, ...linkNames])] };
    continue;
  }

  const type = (r.types ?? []).find((t) => t !== 'special') ?? 'region';
  const label = TYPE_LABEL[type] ?? 'Place';
  const where = best ? strip(best.description) : 'Location unknown';
  const n = verses.length;
  const span = books.length === 1 ? BOOK_NAME[books[0]] : `${BOOK_NAME[books[0]]} to ${BOOK_NAME[books[books.length - 1]]}`;
  // What the dictionary says, then where it is named and what those passages are about.
  // (Some entries open with spellings, "=Askelon=Ascalon, was one of…": give the sentence its subject.)
  const easton = eastonFor(names, pt, chapters)
    .replace(/^['"]?=[^,]*,\s*/, `${name} `)
    .replace(/^\([^)]*\)\.?\s*/, '')
    .replace(/^,\s*/, `${name}, `);
  const heads = [...new Set(verses.map((v) => headingAt.get(v.usx)).filter(Boolean))];
  const about = heads.length ? `, in “${heads[0]}”${heads.length > 1 ? ` and ${heads.length - 1} other passage${heads.length > 2 ? 's' : ''}` : ''}` : '';
  const named = `named in ${n === 1 ? '' : `${n} verses, in `}${span}${about}.`;
  const summary = easton ? `${easton} ${named[0].toUpperCase()}${named.slice(1)}` : `${label} ${named}`;
  if (!pt) unlocated++;
  places.push([
    r.id,
    name,
    names.slice(1),
    linkNames.includes(name) ? 0 : 1, // 1: the name itself is an everyday word, so link only its other spellings
    pt ? +pt.lat.toFixed(3) : null,
    pt ? +pt.lon.toFixed(3) : null,
    KIND[type] ?? 'site',
    uncertain ? 1 : 0,
    where[0].toUpperCase() + where.slice(1),
    summary,
    ERA_ORDER.filter((e) => eras.has(e)),
    refs,
    chapters.join(' '),
  ]);
}

fs.writeFileSync(OUT, JSON.stringify({ places, curated: curatedChapters }));
const size = fs.statSync(OUT).size;
console.log(`${places.length} places (+${Object.keys(curatedChapters).length} hand-written matched, ${unlocated} without coordinates), ${(size / 1024).toFixed(0)} KB`);
const missing = curated.filter((c) => !curatedChapters[c.id]).map((c) => c.id);
if (missing.length) console.log('hand-written places not found in the dataset:', missing.join(', '));
