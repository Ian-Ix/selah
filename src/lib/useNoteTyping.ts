import { useEffect, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/**
 * True while a note is being written with an on-screen keyboard up, when the study panel gives its
 * tab row over to the note. A keyboard covers the page without resizing it, so it shows only as a
 * shorter visual viewport; waiting for that, rather than for the tap, also means the text doesn't
 * move under the finger placing the caret.
 */
export function useNoteTyping(root: RefObject<HTMLElement>): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    let now = false;
    let timer = 0;
    const check = () => {
      const keyboard = document.documentElement.clientHeight - vv.height > 120;
      const next = keyboard && !!document.activeElement?.closest('.side .note-editor');
      if (next === now) return;
      now = next;
      // The note gains room above it while its words stay where they were.
      const body = root.current?.querySelector('.side-body');
      const before = body?.getBoundingClientRect().top ?? 0;
      flushSync(() => setTyping(next));
      if (body) body.scrollTop += body.getBoundingClientRect().top - before;
    };
    const soon = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(check, 120);
    };
    vv.addEventListener('resize', soon);
    document.addEventListener('focusin', soon);
    document.addEventListener('focusout', soon);
    return () => {
      window.clearTimeout(timer);
      vv.removeEventListener('resize', soon);
      document.removeEventListener('focusin', soon);
      document.removeEventListener('focusout', soon);
    };
  }, [root]);
  return typing;
}
