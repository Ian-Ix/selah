// Verses per book (from the Berean Standard Bible's versification, which matches the ESV's book
// lengths to within a verse). Used to keep licensed text within its publishers' limits, which are
// stated as a share of a book.

export const BOOK_VERSES: Record<string, number> = {
  GEN: 1533, EXO: 1213, LEV: 859, NUM: 1288, DEU: 959, JOS: 658, JDG: 618, RUT: 85, '1SA': 810, '2SA': 695,
  '1KI': 816, '2KI': 719, '1CH': 942, '2CH': 822, EZR: 280, NEH: 406, EST: 167, JOB: 1070, PSA: 2461, PRO: 915,
  ECC: 222, SNG: 117, ISA: 1292, JER: 1364, LAM: 154, EZK: 1273, DAN: 357, HOS: 197, JOL: 73, AMO: 146,
  OBA: 21, JON: 48, MIC: 105, NAM: 47, HAB: 56, ZEP: 53, HAG: 38, ZEC: 211, MAL: 55, MAT: 1068,
  MRK: 673, LUK: 1149, JHN: 878, ACT: 1003, ROM: 432, '1CO': 437, '2CO': 257, GAL: 149, EPH: 155, PHP: 104,
  COL: 95, '1TH': 89, '2TH': 47, '1TI': 113, '2TI': 83, TIT: 46, PHM: 25, HEB: 303, JAS: 108, '1PE': 105,
  '2PE': 61, '1JN': 105, '2JN': 13, '3JN': 14, JUD: 25, REV: 404,
};

/**
 * Chapters longer than half their book (checked for all 66 books), with their verse counts. The
 * single-chapter books (Obadiah, Philemon, 2 and 3 John, Jude) are also longer than half their
 * book, but Crossway's guidelines except them, so they are shown whole and are not listed here.
 */
export const OVER_HALF: Record<string, number> = {
  'HAG 2': 23,
};

/** Most verses of a book that may be shown or held at once: half the book, and never over 500. */
export const halfBook = (book: string) => Math.min(500, Math.floor((BOOK_VERSES[book] ?? 1000) / 2));
