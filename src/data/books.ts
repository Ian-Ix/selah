// Canon metadata. Years are astronomical-ish integers: negative = BC, positive = AD.
// "trad" = traditional / conservative dating; "crit" = mainstream critical scholarship.
// "span" = the period the book narrates or the ministry it records (omitted for
// letters, wisdom and apocalyptic works whose content is not a narrated period).

export type Genre = 'Law' | 'History' | 'Wisdom' | 'Prophets' | 'Gospels' | 'Acts' | 'Letters' | 'Apocalypse';

export interface Book {
  id: string; // USFM code, matches the API
  name: string;
  chapters: number;
  testament: 'OT' | 'NT';
  genre: Genre;
  author: string;
  trad: [number, number];
  crit: [number, number];
  span?: [number, number];
  note?: string;
}

type Row = [string, string, number, Genre, string, number, number, number, number, number?, number?, string?];

const rows: Row[] = [
  ['GEN', 'Genesis', 50, 'Law', 'Moses (traditional)', -1445, -1405, -950, -450, -2166, -1805, 'Chapters 1–11 (primeval history) are not dated on this timeline.'],
  ['EXO', 'Exodus', 40, 'Law', 'Moses (traditional)', -1445, -1405, -950, -450, -1526, -1445, 'Early (c. 1446 BC) and late (c. 1260 BC) Exodus dates are both held; the early date is shown.'],
  ['LEV', 'Leviticus', 27, 'Law', 'Moses (traditional)', -1445, -1405, -600, -450, -1445, -1444],
  ['NUM', 'Numbers', 36, 'Law', 'Moses (traditional)', -1445, -1405, -700, -450, -1444, -1406],
  ['DEU', 'Deuteronomy', 34, 'Law', 'Moses (traditional)', -1407, -1406, -650, -550, -1407, -1406],
  ['JOS', 'Joshua', 24, 'History', 'Joshua (traditional)', -1400, -1370, -620, -550, -1406, -1375],
  ['JDG', 'Judges', 21, 'History', 'Samuel (traditional)', -1050, -1000, -620, -550, -1375, -1050],
  ['RUT', 'Ruth', 4, 'History', 'Unknown; Samuel (Talmud)', -1010, -970, -600, -400, -1150, -1100],
  ['1SA', '1 Samuel', 31, 'History', 'Samuel, Nathan, Gad (traditional)', -930, -900, -620, -550, -1105, -1010],
  ['2SA', '2 Samuel', 24, 'History', 'Nathan, Gad (traditional)', -930, -900, -620, -550, -1010, -970],
  ['1KI', '1 Kings', 22, 'History', 'Jeremiah (Talmud)', -560, -540, -600, -550, -970, -853],
  ['2KI', '2 Kings', 25, 'History', 'Jeremiah (Talmud)', -560, -540, -600, -550, -853, -561],
  ['1CH', '1 Chronicles', 29, 'History', 'Ezra (traditional)', -450, -430, -400, -300, -1010, -970],
  ['2CH', '2 Chronicles', 36, 'History', 'Ezra (traditional)', -450, -430, -400, -300, -970, -538],
  ['EZR', 'Ezra', 10, 'History', 'Ezra', -440, -420, -400, -300, -538, -457],
  ['NEH', 'Nehemiah', 13, 'History', 'Nehemiah', -430, -420, -400, -300, -445, -432],
  ['EST', 'Esther', 10, 'History', 'Unknown', -470, -400, -400, -200, -483, -473],
  ['JOB', 'Job', 42, 'Wisdom', 'Unknown', -950, -700, -600, -400, -2000, -1800, 'Setting appears patriarchal; date of writing is uncertain in every view.'],
  ['PSA', 'Psalms', 150, 'Wisdom', 'David, Asaph, sons of Korah, Moses, Solomon, others', -1000, -450, -800, -200],
  ['PRO', 'Proverbs', 31, 'Wisdom', 'Solomon, Agur, Lemuel; edited under Hezekiah', -970, -700, -600, -300],
  ['ECC', 'Ecclesiastes', 12, 'Wisdom', 'Solomon (traditional)', -940, -930, -300, -200],
  ['SNG', 'Song of Songs', 8, 'Wisdom', 'Solomon (traditional)', -965, -950, -500, -300],
  ['ISA', 'Isaiah', 66, 'Prophets', 'Isaiah son of Amoz', -740, -680, -740, -450, -740, -681, 'Critical scholars commonly divide chs. 1–39, 40–55 and 56–66 between the 8th century, the exile and after.'],
  ['JER', 'Jeremiah', 52, 'Prophets', 'Jeremiah (with Baruch)', -627, -580, -600, -500, -627, -580],
  ['LAM', 'Lamentations', 5, 'Prophets', 'Jeremiah (traditional)', -586, -585, -586, -540, -586, -586],
  ['EZK', 'Ezekiel', 48, 'Prophets', 'Ezekiel', -593, -571, -590, -550, -593, -571],
  ['DAN', 'Daniel', 12, 'Prophets', 'Daniel', -537, -530, -167, -164, -605, -536, 'Critical scholarship dates final composition to the Maccabean crisis.'],
  ['HOS', 'Hosea', 14, 'Prophets', 'Hosea', -755, -715, -750, -600, -755, -715],
  ['JOL', 'Joel', 3, 'Prophets', 'Joel', -835, -796, -500, -350, undefined, undefined, 'Undated in the text; proposals range from the 9th century to after the exile.'],
  ['AMO', 'Amos', 9, 'Prophets', 'Amos', -760, -750, -760, -600, -760, -750],
  ['OBA', 'Obadiah', 1, 'Prophets', 'Obadiah', -585, -550, -586, -500],
  ['JON', 'Jonah', 4, 'Prophets', 'Jonah (traditional)', -785, -760, -500, -300, -785, -760],
  ['MIC', 'Micah', 7, 'Prophets', 'Micah', -735, -700, -735, -500, -735, -700],
  ['NAM', 'Nahum', 3, 'Prophets', 'Nahum', -660, -612, -660, -612],
  ['HAB', 'Habakkuk', 3, 'Prophets', 'Habakkuk', -609, -598, -609, -598],
  ['ZEP', 'Zephaniah', 3, 'Prophets', 'Zephaniah', -640, -621, -640, -500],
  ['HAG', 'Haggai', 2, 'Prophets', 'Haggai', -520, -520, -520, -520, -520, -520],
  ['ZEC', 'Zechariah', 14, 'Prophets', 'Zechariah', -520, -480, -520, -300, -520, -518],
  ['MAL', 'Malachi', 4, 'Prophets', 'Malachi', -433, -420, -500, -450],
  ['MAT', 'Matthew', 28, 'Gospels', 'Matthew the apostle (traditional)', 50, 65, 80, 90, -5, 30],
  ['MRK', 'Mark', 16, 'Gospels', 'John Mark, from Peter (traditional)', 55, 65, 65, 73, 27, 30],
  ['LUK', 'Luke', 24, 'Gospels', 'Luke the physician', 59, 62, 80, 90, -6, 30],
  ['JHN', 'John', 21, 'Gospels', 'John the apostle (traditional)', 85, 95, 90, 110, 27, 30],
  ['ACT', 'Acts', 28, 'Acts', 'Luke', 62, 63, 80, 95, 30, 62],
  ['ROM', 'Romans', 16, 'Letters', 'Paul', 56, 57, 56, 57],
  ['1CO', '1 Corinthians', 16, 'Letters', 'Paul', 53, 55, 53, 55],
  ['2CO', '2 Corinthians', 13, 'Letters', 'Paul', 55, 56, 55, 56],
  ['GAL', 'Galatians', 6, 'Letters', 'Paul', 48, 49, 50, 56],
  ['EPH', 'Ephesians', 6, 'Letters', 'Paul', 60, 62, 80, 100, undefined, undefined, 'Many critical scholars regard it as written by a follower of Paul.'],
  ['PHP', 'Philippians', 4, 'Letters', 'Paul', 60, 62, 54, 62],
  ['COL', 'Colossians', 4, 'Letters', 'Paul', 60, 62, 70, 90],
  ['1TH', '1 Thessalonians', 5, 'Letters', 'Paul', 50, 51, 50, 51],
  ['2TH', '2 Thessalonians', 3, 'Letters', 'Paul', 51, 52, 80, 100],
  ['1TI', '1 Timothy', 6, 'Letters', 'Paul', 62, 66, 100, 120],
  ['2TI', '2 Timothy', 4, 'Letters', 'Paul', 66, 67, 100, 120],
  ['TIT', 'Titus', 3, 'Letters', 'Paul', 62, 66, 100, 120],
  ['PHM', 'Philemon', 1, 'Letters', 'Paul', 60, 62, 54, 62],
  ['HEB', 'Hebrews', 13, 'Letters', 'Unknown', 64, 69, 70, 95],
  ['JAS', 'James', 5, 'Letters', 'James, brother of Jesus', 45, 49, 80, 120],
  ['1PE', '1 Peter', 5, 'Letters', 'Peter', 62, 64, 75, 95],
  ['2PE', '2 Peter', 3, 'Letters', 'Peter', 65, 68, 110, 140],
  ['1JN', '1 John', 5, 'Letters', 'John the apostle (traditional)', 85, 95, 95, 110],
  ['2JN', '2 John', 1, 'Letters', 'John "the elder"', 85, 95, 95, 110],
  ['3JN', '3 John', 1, 'Letters', 'John "the elder"', 85, 95, 95, 110],
  ['JUD', 'Jude', 1, 'Letters', 'Jude, brother of James', 65, 80, 80, 120],
  ['REV', 'Revelation', 22, 'Apocalypse', 'John', 95, 96, 95, 96, undefined, undefined, 'Some date it c. AD 68, before the fall of Jerusalem.'],
];

export const BOOKS: Book[] = rows.map((r, i) => ({
  id: r[0],
  name: r[1],
  chapters: r[2],
  genre: r[3],
  author: r[4],
  trad: [r[5], r[6]],
  crit: [r[7], r[8]],
  span: r[9] !== undefined && r[10] !== undefined ? [r[9], r[10]] : undefined,
  note: r[11],
  testament: i < 39 ? 'OT' : 'NT',
}));

export const BOOK_BY_ID: Record<string, Book> = Object.fromEntries(BOOKS.map((b) => [b.id, b]));

export const GENRE_COLORS: Record<Genre, string> = {
  Law: '#b5763a',
  History: '#7d8a3a',
  Wisdom: '#9a5fb0',
  Prophets: '#c2564b',
  Gospels: '#2f6fd6',
  Acts: '#2a9b8f',
  Letters: '#4b5fc0',
  Apocalypse: '#b0447e',
};

export function formatYear(y: number): string {
  if (y < 0) return `${-y} BC`;
  return `AD ${y}`;
}

export function formatRange(r: [number, number]): string {
  if (r[0] === r[1]) return `c. ${formatYear(r[0])}`;
  if (r[0] < 0 && r[1] < 0) return `c. ${-r[0]}–${-r[1]} BC`;
  if (r[0] > 0) return `c. AD ${r[0]}–${r[1]}`;
  return `c. ${formatYear(r[0])} – ${formatYear(r[1])}`;
}
