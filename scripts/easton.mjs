// Shared by scripts/bake-people.mjs and scripts/bake-places.mjs: turning an Easton's Bible Dictionary
// entry (via Theographic Bible Metadata) into one or two plain sentences.

export function cleanEaston(t) {
  let s = String(t)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\bA\.\s?D\./g, 'AD')
    .replace(/\bB\.\s?C\./g, 'BC')
    .replace(/\s*\((?:[^()]|\([^()]*\))*\d+:\d+(?:[^()]|\([^()]*\))*\)/g, '') // reference lists
    .replace(/\s*\(\s*(?:comp\.|see|R\.V\.|A\.V\.)[^)]*\)/gi, '')
    .replace(/\s*\(\d+\.\)\s*/g, ' ')
    // Bare references in running text ("the Bedan of 1 Sam. 12:11") keep only the book's name.
    .replace(BARE_REF, (_, n, b) => (n ? n + ' ' : '') + (ABBR[b] ?? b))
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .trim();
  // Easton's often opens with what the name means ("Splendour, one of David’s sons"): drop it.
  const parts = s.split(/(?<=[,;])\s+/);
  const words = (x) => x.split(' ').length;
  for (let j = 1; j <= 2 && j < parts.length; j++) {
    if (parts.slice(0, j).every((p) => words(p) <= 6) && ROLE.test(parts[j]) && (!ROLE.test(parts[0]) || POSSESSIVE.test(parts[j]))) {
      s = parts.slice(j).join(' ').replace(/^or [^,;]*[,;]\s*/i, '').replace(/^./, (c) => c.toUpperCase());
      break;
    }
  }
  return s;
}
const POSSESSIVE = /^\p{Lu}[\p{L}-]*[’']s /u;
const ROLE = /^(?:or |\p{Lu}[\p{L}-]*[’']s (?:son|daughter|wife|husband|brother|sister|father|mother|eldest|youngest|first|second|third|fourth|fifth|sixth|seventh|grandson|servant)|one|a|an|the|son|daughter|wife|husband|king|queen|chief|father|mother|brother|sister|prince|priest|prophet|levite|descendant|head|leader|captain|officer|servant|grandson|granddaughter|eldest|youngest|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|first|last)\b/iu;
const ABBR = {
  Gen: 'Genesis', Ex: 'Exodus', Exod: 'Exodus', Lev: 'Leviticus', Num: 'Numbers', Deut: 'Deuteronomy', Josh: 'Joshua', Judg: 'Judges',
  Sam: 'Samuel', Kings: 'Kings', Chr: 'Chronicles', Neh: 'Nehemiah', Esth: 'Esther', Ps: 'Psalms', Prov: 'Proverbs', Eccl: 'Ecclesiastes',
  Isa: 'Isaiah', Jer: 'Jeremiah', Lam: 'Lamentations', Ezek: 'Ezekiel', Dan: 'Daniel', Hos: 'Hosea', Obad: 'Obadiah', Mic: 'Micah',
  Nah: 'Nahum', Hab: 'Habakkuk', Zeph: 'Zephaniah', Hag: 'Haggai', Zech: 'Zechariah', Mal: 'Malachi', Matt: 'Matthew', Rom: 'Romans',
  Cor: 'Corinthians', Gal: 'Galatians', Eph: 'Ephesians', Phil: 'Philippians', Col: 'Colossians', Thess: 'Thessalonians', Tim: 'Timothy',
  Philem: 'Philemon', Heb: 'Hebrews', Pet: 'Peter', Rev: 'Revelation',
};
const BARE_REF = /\b(?:([1-3]) )?(Gen|Ex|Exod|Lev|Num|Deut|Josh|Judg|Ruth|Sam|Kings|Chr|Ezra|Neh|Esth|Job|Ps|Prov|Eccl|Song|Isa|Jer|Lam|Ezek|Dan|Hos|Joel|Amos|Obad|Jonah|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Mark|Luke|John|Acts|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Titus|Philem|Heb|James|Pet|Jude|Rev)\.?\s*\d+(?::\d+)?(?:[-–]\d+)?(?:[,;]\s*\d+(?::\d+)?(?:[-–]\d+)?)*/g;
/** The first sentences of a text, up to about max characters. */
export function firstSentences(s, n, max) {
  const parts = s.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) ?? [s];
  let out = '';
  let k = 0;
  for (const p of parts) {
    // Abbreviations such as "B.C." or "i.e." do not end a sentence.
    const next = (out + p).trim();
    if (k >= n || (out && next.length > max)) break;
    out = next;
    if (!/\b(?:B\.C|A\.D|i\.e|e\.g|ch|comp|viz|St|Mt|vers?)\.$/.test(p.trim())) k++;
  }
  if (!out) out = s.slice(0, max);
  if (!/[.!?]$/.test(out)) out += '.';
  return out.replace(/^./, (c) => c.toUpperCase());
}

