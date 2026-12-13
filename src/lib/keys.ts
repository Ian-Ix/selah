/** True while the keyboard is writing into something, so single-key shortcuts keep out of the way.
 *  Notes are an editable element rather than a text box, so checking for inputs alone misses them. */
export function isTyping(e: KeyboardEvent): boolean {
  const el = e.target;
  return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}
