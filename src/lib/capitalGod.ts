/** Words that, just before it, mean some other god: "a god", "a foreign god", "the sun god". */
const NOT_HIM = new Set(
  ('a another any each every other false foreign strange pagan idol lesser little minor man-made so-called '
    + 'sun moon sky sea storm rain war fertility river household local tribal national patron '
    + 'greek roman egyptian canaanite babylonian assyrian sumerian persian philistine moabite ammonite phoenician norse hindu').split(' '),
);

/**
 * Where a lowercase "god" just typed should start with a capital, or -1. `before` is the text up to
 * the caret; the word counts once something follows it, or at `ended` (a new line, leaving the note).
 * "gods" and "godly" are left alone.
 */
export function godToFix(before: string, ended = false): number {
  const m = before.match(ended ? /(?<![\p{L}\p{N}'’-])god(?:['’]s)?$/u : /(?<![\p{L}\p{N}'’-])god(?:['’]s?)?[^\p{L}\p{N}'’-]$/u);
  if (!m) return -1;
  const prev = before.slice(0, m.index).match(/([\p{L}-]+)\s+$/u)?.[1].toLowerCase();
  return prev && NOT_HIM.has(prev) ? -1 : m.index!;
}
