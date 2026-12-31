import { BOOK_BY_ID } from '../data/books';
import { versesIn } from '../data/chapterVerses';
import type { Ref } from './refs';

/**
 * Finds the Bible references written in a commentary's text. Each commentary has its own way of
 * writing them, and they are plain text in all of them:
 *
 *   Matthew Henry, JFB, Keil   (Joh 1:1-5), Pe1 3:18, Psa 8:1-9 and 104, (v. 19-37), vv. 3-18
 *   Calvin, Gill, Lightfoot    (1 Timothy 3:16.), Acts 2:36, 8:35, Canticles 4:5, Joshua 6
 *   Clarke, Barnes             2Tim 1:10, Lev 4:3, 6:20, Ex 28:41, 29:7, Ps 132:10,11, Verse 2.
 *   Luther                     Rom. 1:2, Ps. 33:6, the first chapter of Genesis
 *   Scofield                   Luke 11:49-51; 17:26-29,32, 1 Sam. 1. 3, verses 14-18
 *   Catena Aurea               [Phi 2:6], [2Ti 2:2]
 *   People's New Testament     (Ge 12:3 Ge 22:18), 1Ch 3:11-12
 *   Tyndale                    (1:1), 2:12-13, 19, 22, (ch 1), 2 Chr 21:1–26:1, Pss 50, 73-83
 *
 * Older books and chapters in Roman numerals ("Isa. liii. 5", "chap. v. 3") are read too. Numbers
 * that only look like references (volumes, pages, the Mishnah, the Apocrypha, a verse no chapter
 * has) are left alone.
 */
export interface FoundRef {
  start: number;
  end: number;
  ref: Ref;
  /** Set when it runs past the end of its chapter ("2 Chr 21:1–26:1"). */
  through?: { chapter: number; verse: number };
}

/** What the text is commenting on: "verse 5" and "2:12" mean this book and chapter. */
export interface RefContext {
  book: string;
  chapter?: number;
}

// Names each book goes by. After the bar: short forms that are also words, or too short to trust
// without a verse ("Is 1:1", but not "Is 1").
const NAMES: Record<string, string> = {
  GEN: 'Genesis Gen|Ge Gn', EXO: 'Exodus Exod Exo|Ex', LEV: 'Leviticus Levit Lev|Le Lv', NUM: 'Numbers Numb Num|Nu Nm',
  DEU: 'Deuteronomy Deut Deu|De Dt', JOS: 'Joshua Josh|Jos', JDG: 'Judges Judg Jdg|Jud', RUT: 'Ruth|Rut Ru',
  EZR: 'Ezra Ezr', NEH: 'Nehemiah Neh|Ne', EST: 'Esther Esth|Est Es', JOB: 'Job',
  PSA: 'Psalms Psalm Psal Psa Pss Ps', PRO: 'Proverbs Prov|Pro Pr Prv', ECC: 'Ecclesiastes Eccles Eccl|Ecc Ec',
  SNG: 'Canticles Cant Song_of_Solomon Song_of_Songs Song_of_Sol|Can Song Sol So', ISA: 'Isaiah Isa Esaias|Esa Is',
  JER: 'Jeremiah Jer|Je', LAM: 'Lamentations Lam|La', EZK: 'Ezekiel Ezek Eze|Ezk', DAN: 'Daniel Dan|Da Dn',
  HOS: 'Hosea Hos|Ho', JOL: 'Joel|Joe Jl', AMO: 'Amos|Amo Am', OBA: 'Obadiah Obad|Oba Ob', JON: 'Jonah|Jon',
  MIC: 'Micah Mic|Mi', NAM: 'Nahum Nah|Na', HAB: 'Habakkuk Hab', ZEP: 'Zephaniah Zeph Zep', HAG: 'Haggai Hag',
  ZEC: 'Zechariah Zech Zec Zach Zac', MAL: 'Malachi|Mal', MAT: 'Matthew Matt|Mat Mt', MRK: 'Mark|Mar Mk Mr Mrk',
  LUK: 'Luke Luk|Lk Lu', JHN: 'John Joh|Jn Jhn Jno', ACT: 'Acts|Act Ac', ROM: 'Romans Rom|Ro Rm',
  GAL: 'Galatians Gal|Ga', EPH: 'Ephesians Ephes Eph', PHP: 'Philippians Philip Phil|Phi Php Phl', COL: 'Colossians Coloss Col',
  TIT: 'Titus Tit', PHM: 'Philemon Philem|Phm Plm', HEB: 'Hebrews Heb', JAS: 'James Jam|Jas Ja', JUD: 'Jude|Jde',
  REV: 'Revelation Revelations Rev Apoc|Re Rv',
};

// Books that come in ones, twos and threes. "1 John", "I. John", "1Jo" and the "Jo1" of some
// editions all name the same one.
const NUMBERED: [string, string][] = [
  ['SA', 'Samuel Sam Sa Sm'], ['KI', 'Kings Kgs Kin Ki Kg'], ['CH', 'Chronicles Chron Chro Chr Ch'],
  ['CO', 'Corinthians Cor Co'], ['TH', 'Thessalonians Thess Thes Th'], ['TI', 'Timothy Timm Tim Ti'],
  ['PE', 'Peter Pet Pe Pt'], ['JN', 'John Joh Jn Jhn Jo'],
];

const ORDINALS = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const TENS = 'twent thirt fort fift sixt sevent eight ninet'.split(' ');
const TENTH = `(?:${TENS.join('|')})`;
/** "eighty-second", "hundred and tenth", "thirtieth". */
const ORDINAL = `(?:(?:one\\s)?hundred\\s(?:and\\s)?)?(?:${TENTH}y[-\\s])?(?:${ORDINALS.join('|')})|(?:(?:one\\s)?hundred\\s(?:and\\s)?)?${TENTH}ieth|hundredth`;
const ordinal = (s: string): number => {
  const tens = TENS.findIndex((t) => new RegExp(`\\b${t}(?:y\\b|ieth$)`).test(s)) + 2;
  const units = ORDINALS.indexOf(s.split(/[-\s]/).pop()!) + 1;
  return (s.includes('hundred') ? 100 : 0) + (units === 20 || tens === 1 ? 0 : tens * 10) + units;
};

interface Name {
  id: string;
  /** Trusted with a chapter alone ("Joshua 6"). */
  alone: boolean;
}
const single = new Map<string, Name>();
const numbered = new Map<string, string>();
for (const [id, list] of Object.entries(NAMES)) {
  const [sure, short = ''] = list.split('|');
  for (const n of sure.split(' ')) single.set(n.replace(/_/g, ' '), { id, alone: true });
  for (const n of short.split(' ').filter(Boolean)) single.set(n, { id, alone: false });
}
for (const [id, list] of NUMBERED) for (const n of list.split(' ')) numbered.set(n, id);
// Headings are often in capitals.
for (const map of [single, numbered] as Map<string, unknown>[]) for (const [k, v] of [...map]) if (k.length > 3) map.set(k.toUpperCase(), v);

const longest = (names: Iterable<string>) => [...names].sort((a, b) => b.length - a.length).join('|');
const ONE = longest(single.keys());
const NUMS = longest(numbered.keys());

const HEAD = new RegExp(
  [
    `(?:([1-3]|I{1,3}|1st|2nd|3rd|First|Second|Third)\\.?\\s?(${NUMS}))(?![A-Za-z0-9])`, // 1, 2
    `(${NUMS})([1-3])(?=\\s\\d)`, // 3, 4
    `(${ONE}|${NUMS})(?![A-Za-z0-9])`, // 5
    `(\\d{1,3})(?:st|nd|rd|th|d)\\s+(?=[Cc]hap|[Pp]salm)|(${ORDINAL})\\s+(?=[Cc]hap|[Pp]salm)`, // 6, 7
    `([Cc]hapters?|[Cc]haps?|[Cc]hs?)(?=[\\s.]*[\\divxlc])`, // 8
    `([Vv]erses?|[Vv]ers?|[Vv]{1,2}s?)(?=[\\s.]*\\d)`, // 9
    `(\\d{1,3})(?=:\\d)`, // 10
  ].join('|'),
  'g',
);

// Works that are cited like Bible books but are not in Selah.
const OTHER_WORKS = /(?:\b(?:Maccabees|Macc?|Esdras|Esdr?|Ecclesiasticus|Ecclus|Sirach|Sir|Tobit|Tob|Judith|Jdt|Wisdom|Wisd?|Baruch|Bar|Enoch|Jubilees|Jub|Barnabas|Barn|Clement|Clem|Didache|Did|Hermas|Josephus|Antiquities|Antiq|Ant|Wars|War|Mishnah|Mishna|Misna|Talmud|Tosefta|Koran|Qur[’']an|Sura)|\b(?:Mishnah|Mishna|Misna|Talmud|Tosefta|Bab|Hieros|Midrash)\.?\s[A-Z][\w’']+(?:\s[A-Z]\w+)?)[.,]?\s*$/;
// "lib. iii. cap. 24", "vol. v. 3", "Institutes, chapter 3": parts of other books.
const OTHER_PART = /(?:\b(?:lib|book|bk|b|l|vol|part|tom|sect|p|pp|Hist|Bell|Inst|Institutes?|History|serm|hom|homil|homily|epist|ep|tract)\b[.,]?\s*(?:[ivxlc]+|[IVXLC]+|\d+)?[.,;]?\s*|\b[A-Z][a-z]*\.,?\s+)$/i;
const OTHER_CHAPTER = /(?:previous|preceding|former|last|foregoing|next|following|succeeding)\s+(?:chapter|psalm),?\s*$/i;
const LINKING = /^(?:See|Compare|Comp|Cf|Cp|In|At|On|Also|And|From|With|But|To|For|So|Verses?|Chapters?|Note|Read|Of|By|As|Or)$/;

const roman = (s: string): number => {
  const v: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 };
  const t = s.toLowerCase();
  if (!/^c?(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/.test(t)) return 0;
  return [...t].reduce((sum, c, i) => sum + (v[c] < (v[t[i + 1]] ?? 0) ? -v[c] : v[c]), 0);
};

const VERSE_WORD = '(?:[Vv]erses?|[Vv]ers?\\.?|[Vv]{1,2}s?\\.?)\\s*';
// 5, 5-7, 5–6:3, 5a, 5f., 5ff.
const VERSE = /(\d{1,3})(?!\d)(?:[a-d](?![a-z]))?(?:\s?[-–—]\s?(?:(\d{1,3})\s?:\s?)?(\d{1,3})(?!\d|\s?:\s?\d)(?:[a-d](?![a-z]))?)?(?![a-z]*\d)/y;
const ENDS = /(?=\s*(?:[,;.:)\]!?”"’']|[-–—]|$)|\s+(?:and|or|to|with|ff?|note|compared|&)\b|\s&)/y;

export function findRefs(text: string, ctx: RefContext): FoundRef[] {
  const out: FoundRef[] = [];

  /** Matches a pattern exactly at a position. */
  const at = (re: RegExp, i: number) => {
    re.lastIndex = i;
    return re.exec(text);
  };
  const re = {
    chapWord: /[.,]?\s*(?:[Cc]hapters?|[Cc]haps?|[Cc]hs?)(?:\.\s*|\s+)/y,
    gap: /\.?\s*/y,
    num: /(\d{1,3})(?![\da-z])/y,
    roman: /([ivxlc]+)(?![A-Za-z])/y,
    ROMAN: /([IVXLC]+)(?![A-Za-z])/y,
    colon: /\s?:\s?(?=\d)/y,
    dot: /\.\s?(?=\d)/y,
    afterRoman: /[.,:]?\s*(?=\d)/y,
    verseWord: new RegExp(`[.,]?\\s*${VERSE_WORD}(?=\\d)`, 'y'),
    word: new RegExp(VERSE_WORD, 'y'),
    listGap: /(?:,?\s*\(?notes?\)?(?=;))?\s*(?:[,;]\s*(?:and\s+)?|\band\s+|&\s*|\bwith\s+)/y,
    toChapter: /\s?[-–—]\s?(\d{1,3})(?![\d:])/y,
    chapterVerse: /(\d{1,3})\s?:\s?(?=\d)/y,
    dotted: /(\d{1,3})\.\s?(?=\d)/y,
    ofBook: new RegExp(`[Cc]hap(?:ter|\\.)?\\s+(?:of|to)\\s+(?:the\\s+)?(?:(?:[Bb]ook|[Gg]ospel|[Ee]pistle|[Pp]rophecy|[Pp]rophet)\\s+)?(?:of\\s+|to\\s+|according to\\s+)?(?:the\\s+)?(?:(?:St|Saint)\\.?\\s+)?(?:([1-3]|I{1,3}|First|Second|Third)\\.?\\s?(${NUMS})|(${ONE}))(?![A-Za-z0-9])`, 'y'),
    ofBookAfter: new RegExp(`\\s+of\\s+(?:the\\s+)?(?:(?:[Bb]ook|[Gg]ospel)\\s+of\\s+)?(?:(?:St|Saint)\\.?\\s+)?(?:([1-3]|I{1,3}|First|Second|Third)\\.?\\s?(${NUMS})|(${ONE}))(?![A-Za-z0-9])(?!\\s*\\d)`, 'y'),
    psalmWord: /[Pp]salm(?![a-z])/y,
  };

  const numberedId = (n: string, stem: string) => {
    const k = { '1': '1', I: '1', '1st': '1', First: '1', '2': '2', II: '2', '2nd': '2', Second: '2', '3': '3', III: '3', '3rd': '3', Third: '3' }[n];
    const id = `${k}${numbered.get(stem)}`;
    return BOOK_BY_ID[id] ? id : null;
  };

  /** Reads the verse or verses at `i` and records the link. Returns where it ends, and the last verse. */
  const verses = (start: number, i: number, book: string, chapter: number, listed = false): { end: number; last: number } | null => {
    const m = at(VERSE, i);
    if (!m) return null;
    const v = Number(m[1]);
    const count = versesIn(book, chapter);
    if (v < 1 || v > count) return null;
    let end = i + m[0].length;
    // In a list, a number that is followed by a word is not a verse ("Rom 3:4, 12 disciples").
    if (listed && !at(ENDS, end)) return null;
    let last = v;
    let through: FoundRef['through'];
    if (m[3]) {
      const to = Number(m[3]);
      const toChapter = m[2] ? Number(m[2]) : 0;
      if (toChapter > chapter && to >= 1 && to <= versesIn(book, toChapter)) {
        through = { chapter: toChapter, verse: to };
        last = count;
      } else if (toChapter && toChapter !== chapter) end = i + m[1].length;
      else if (to > v && to <= count) last = to;
      else if (to < v && v >= 10) last = Number(String(v).slice(0, -m[3].length) + m[3]) > v ? Math.min(count, Number(String(v).slice(0, -m[3].length) + m[3])) : v; // 105-6
      else last = v;
    }
    out.push({ start, end, ref: { book, chapter, verse: v, verseEnd: last }, ...(through && { through }) });
    return { end, last };
  };

  /** Goes on through "…, 6:20", "; 17:26-29,32", ", 19, 22" and " and verse 4", which leave out what they share with what came before. */
  const list = (from: number, book: string, chapterAt: number, verseAt: number): number => {
    let end = from;
    let chapter = chapterAt;
    let last = verseAt;
    for (;;) {
      const gap = at(re.listGap, end);
      if (!gap) return end;
      const i = end + gap[0].length;
      const cv = at(re.chapterVerse, i) ?? (gap[0].includes(';') ? at(re.dotted, i) : null);
      if (cv) {
        const next = verses(i, i + cv[0].length, book, Number(cv[1]), cv[0].includes('.'));
        if (!next) return end;
        chapter = Number(cv[1]);
        ({ end, last } = next);
        continue;
      }
      const word = at(re.word, i);
      const j = word ? i + word[0].length : i;
      const n = at(re.num, j);
      if (!n) return end;
      // "Psa 8:1-9 and 104": past any verse, so it is another psalm.
      if (book === 'PSA' && !word && Number(n[1]) > versesIn(book, chapter)) return psalms(end);
      if (gap[0].includes(';') && !word) return end;
      if (Number(n[1]) <= last && !word) return end;
      const next = verses(i, j, book, chapter, !word);
      if (!next) return end;
      ({ end, last } = next);
    }
  };

  /** "Pss 50, 73-83": psalms named by number alone. */
  const psalms = (from: number): number => {
    let end = from;
    for (;;) {
      const gap = at(re.listGap, end);
      const n = gap && at(re.num, end + gap[0].length);
      if (!gap || !n || !versesIn('PSA', Number(n[1]))) return end;
      const i = end + gap[0].length;
      if (at(re.chapterVerse, i)) return list(end, 'PSA', Number(n[1]), 999);
      if (!at(ENDS, i + n[1].length)) return end;
      end = i + n[1].length;
      const to = at(re.toChapter, end);
      if (to) end += to[0].length;
      out.push({ start: i, end, ref: { book: 'PSA', chapter: Number(n[1]) } });
    }
  };

  /** Reads "3:16", "3. 16", "iii. 16", "3, ver. 16" or "3" after a book's name. */
  const place = (start: number, from: number, book: string, alone: boolean): number | null => {
    const word = at(re.chapWord, from);
    const i = word ? from + word[0].length : from + at(re.gap, from)![0].length;
    const oneChapter = BOOK_BY_ID[book].chapters === 1;
    let m = at(re.num, i) ?? (at(/(\d{1,3})(?=[a-d](?![a-z]))/y, i));
    let chapter = m ? Number(m[1]) : 0;
    let style: 'num' | 'roman' | 'ROMAN' = 'num';
    if (!m) {
      m = at(re.roman, i);
      style = 'roman';
      if (!m) {
        m = at(re.ROMAN, i);
        style = 'ROMAN';
      }
      // "Matthew v." and "Rom. viii. 3", but not "Luke, v. 3" or "James I".
      if (!m || (i === from && !word)) return null;
      chapter = roman(m[1]);
    }
    let end = i + m[0].length;
    const sep =
      at(re.verseWord, end) ??
      (style === 'num' ? at(re.colon, end) : at(re.afterRoman, end));
    if (sep && versesIn(book, chapter)) {
      const v = verses(start, end + sep[0].length, book, chapter, style !== 'num');
      if (v) return list(v.end, book, chapter, v.last);
    }
    // "1 Sam. 1. 3, note"
    const dot = style === 'num' && at(re.dot, end);
    if (dot && versesIn(book, chapter)) {
      const j = end + dot[0].length;
      const stop = at(VERSE, j);
      // "Ecclesiastes 7.29" is plain enough; "1 Sam. 1. 3" has to be followed by an end.
      const ends = dot[0] === '.' ? ENDS : /(?=\s*[,;)\]]|\.?\s*$|\.\s*[,;)\]])/y;
      if (stop && at(ends, j + stop[0].length)) {
        const v = verses(start, j, book, chapter, true);
        if (v) return list(v.end, book, chapter, v.last);
      }
    }
    if (at(/\s?:\s?\d/y, end) || style === 'ROMAN') return null;
    // One-chapter books are cited by verse alone ("Jude 5").
    if (oneChapter && style === 'num' && !word) {
      const v = verses(start, i, book, 1);
      return v ? list(v.end, book, 1, v.last) : null;
    }
    if (!(alone || word) || !versesIn(book, chapter)) return null;
    const to = style === 'num' && at(re.toChapter, end);
    if (to && Number(to[1]) > chapter && versesIn(book, Number(to[1]))) end += to[0].length;
    out.push({ start, end, ref: { book, chapter } });
    return book === 'PSA' ? psalms(end) : end;
  };

  /** Past "4:3; 5:1" of a work that isn't in the Bible, so its numbers are not read as this book's. */
  const skip = (i: number): number => {
    const m = at(/[.,]?\s*\d{1,3}\s?[:.]\s?\d{1,3}(?:\s?[-–—]\s?\d+(?::\d+)?)?(?:\s*[,;]\s*\d{1,3}(?::\d{1,3})?(?:[-–—]\d+)?(?!\s?[A-Z]))*/y, i);
    return m ? i + m[0].length : i;
  };

  HEAD.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = HEAD.exec(text))) {
    const start = m.index;
    const after = start + m[0].length;
    const before = text.slice(Math.max(0, start - 60), start);
    let end: number | null = null;
    // Never the tail of a longer word or number.
    if (/[A-Za-z0-9’'][:.]?$/.test(before) && (/[A-Za-z0-9]$/.test(before) || m[10])) {
      HEAD.lastIndex = start + 1;
      continue;
    }
    if (m[1] || m[3] || m[5]) {
      const id = m[1] ? numberedId(m[1], m[2]) : m[3] ? numberedId(m[4], m[3]) : single.get(m[5])?.id;
      // "Hist. Eccles. 3. 24", "Ignatius ad Rom. 5": other works with a book's name in theirs.
      if (!id || /(?:\bHist\.?|\bad|\bKing|\bPsalms? of)\s+$/.test(before)) end = skip(after);
      else end = place(start, after, id, !m[5] || (single.get(m[5])!.alone && !/\b(?:Hom|Tract|Serm)\w*\.?,?\s(?:\d+\s)?(?:in|on)\s+$/.test(before)));
      // "1 John" without a chapter that John's letter has is John's Gospel after a number.
      if (end === null && m[1] && numbered.get(m[2]) === 'JN' && /^\d$/.test(m[1])) end = place(start + m[0].length - m[2].length, after, 'JHN', false);
    } else if (m[6] || m[7]) {
      const n = m[6] ? Number(m[6]) : ordinal(m[7]);
      const of = at(re.ofBook, after);
      const psalm = at(re.psalmWord, after);
      const id = of ? (of[1] ? numberedId(of[1], of[2]) : single.get(of[3])?.id) : psalm ? 'PSA' : null;
      if (id && versesIn(id, n)) {
        end = after + (of ?? psalm)![0].length;
        out.push({ start, end, ref: { book: id, chapter: n } });
      }
    } else if (m[8]) {
      // "chapter 3 of Daniel", or a chapter of the book being commented on.
      const n = at(/[\s.]*(\d{1,3}|[ivxlc]+)(?![\w])/y, after);
      const of = n && at(re.ofBookAfter, after + n[0].length);
      const id = of && (of[1] ? numberedId(of[1], of[2]) : single.get(of[3])?.id);
      const ch = n ? Number(n[1]) || roman(n[1]) : 0;
      if (id && of && n && versesIn(id, ch)) {
        end = after + n[0].length + of[0].length;
        out.push({ start, end, ref: { book: id, chapter: ch } });
      } else if (!(/^c/.test(m[8]) && OTHER_PART.test(before))) {
        const len = out.length;
        end = place(start, start, ctx.book, true);
        // "chapter 2:50" that this book doesn't have, right after another book: that book's.
        const prior = out[len - 1]?.ref.book;
        if (end === null && prior && prior !== ctx.book) end = place(start, start, prior, false);
      }
    } else if (m[9]) {
      const bare = /^v{1,2}s?$/.test(m[9]);
      const lower = /^v/.test(m[9]);
      if (ctx.chapter && !OTHER_CHAPTER.test(before) && !(bare && text[after] !== '.' && !/^v{1,2}s$/.test(m[9]) && !/[([]$/.test(before)) &&
        !(lower && m[9] !== 'verse' && m[9] !== 'verses' && (OTHER_PART.test(before) || /\d[.,]\s*$/.test(before)))) {
        const w = at(/[A-Za-z]+[\s.]*/y, start)!;
        const v = verses(start, start + w[0].length, ctx.book, ctx.chapter);
        if (v) end = list(v.end, ctx.book, ctx.chapter, v.last);
      }
    } else if (m[10]) {
      const prev = before.match(/([A-Za-z’']+)(\.?)[ \t]*$/);
      const named = prev && !prev[2] && /^[A-Z]/.test(prev[1]) && !LINKING.test(prev[1]) && !/[\n\r]\s*$/.test(before);
      if (OTHER_WORKS.test(before) || named) end = skip(start);
      else {
        const v = verses(start, after + 1, ctx.book, Number(m[10]));
        if (v) end = list(v.end, ctx.book, Number(m[10]), v.last);
        else end = skip(start);
      }
    }
    HEAD.lastIndex = end !== null && end > start ? end : after;
  }
  return out;
}
