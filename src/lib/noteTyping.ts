/**
 * Fits the app into the space above a phone's keyboard while a note is being written. The keyboard
 * covers the page without resizing it (it shows only as a shorter visual viewport), so without this
 * the end of a note sits behind the keys, where no amount of scrolling reaches it.
 *
 * Sets `note-typing` on the page, with the visible area in `--vv-h` and `--vv-top`; styles.css does
 * the rest, and also sets aside the bars a writer doesn't need.
 */
export function watchNoteTyping() {
  const vv = window.visualViewport;
  if (!vv) return;
  const root = document.documentElement;
  let on = false;
  let timer = 0;
  // How far the reader's text moved up when its header went, to put it back after.
  let lifted = 0;
  // On a touch screen, tapping into a note means a keyboard is coming. Until this time the app
  // takes the writing layout without waiting to see it, so nothing shows half-moved while it rises.
  let expectUntil = 0;
  const touch = window.matchMedia('(pointer: coarse)');

  const fit = () => {
    // Safari slides the whole page up to show the caret; with the app fitted there's no need.
    if (vv.offsetTop || window.scrollY) window.scrollTo(0, 0);
    root.style.setProperty('--vv-h', `${vv.height}px`);
    root.style.setProperty('--vv-top', `${vv.offsetTop}px`);
  };

  const inNote = () => !!document.activeElement?.closest('.note-editor');

  const check = () => {
    const keyboard = root.clientHeight - vv.height > 120;
    const next = inNote() && (keyboard || performance.now() < expectUntil);
    if (!next && !on) return;
    if (next) fit();
    if (next !== on) {
      on = next;
      const page = document.querySelector('.reader .page');
      const height = page?.scrollHeight ?? 0;
      const at = page?.scrollTop ?? 0;
      root.classList.toggle('note-typing', on);
      if (page) {
        page.scrollTop = at + (on ? page.scrollHeight - height : lifted);
        lifted = on ? at - page.scrollTop : 0;
      }
      if (!on) window.scrollTo(0, 0);
    }
    if (on) showCaret();
  };
  // Settles on the final size once the keyboard has stopped moving.
  const soon = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(check, 100);
  };

  vv.addEventListener('resize', () => {
    // While writing, follow the keyboard as it moves rather than only once it stops.
    if (on) fit();
    soon();
  });
  vv.addEventListener('scroll', () => on && fit());
  window.addEventListener('scroll', () => on && fit());
  document.addEventListener('focusin', () => {
    if (touch.matches && inNote()) {
      expectUntil = performance.now() + 1000;
      check();
      // If no keyboard came (one plugged in, say), let the layout go back.
      window.setTimeout(check, 1100);
    }
    soon();
  });
  document.addEventListener('focusout', soon);
}

/** Scrolls the note, if need be, so the line being written is in view. */
function showCaret() {
  const el = document.activeElement as HTMLElement | null;
  const box = el?.closest('.scroll-y');
  if (!el || !box) return;
  let rect = el.getBoundingClientRect();
  const s = getSelection();
  if (el.isContentEditable && s?.rangeCount && el.contains(s.anchorNode)) {
    const r = s.getRangeAt(0);
    // A caret on an empty line has no box of its own.
    const n = r.startContainer;
    const near = n instanceof Element ? n.childNodes[r.startOffset] ?? n.lastChild : null;
    if (n !== el || near) rect = r.getClientRects()[0] ?? (near instanceof Element ? near : n instanceof Element ? n : n.parentElement!).getBoundingClientRect();
  }
  const view = box.getBoundingClientRect();
  if (rect.bottom > view.bottom - 24) box.scrollTop += rect.bottom - view.bottom + 24;
  else if (rect.top < view.top + 12) box.scrollTop -= view.top + 12 - rect.top;
}
