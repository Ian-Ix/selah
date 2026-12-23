import { useEffect, useRef, type RefObject } from 'react';

/** Swipes that start this close to the screen's sides are left to Safari, whose edge swipe goes back. */
const EDGE = 24;

const typingIn = (el: Element) => !!el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], .note-editor');

/** Whether anything between the touched element and the swipe area scrolls sideways on its own. */
function scrollsSideways(from: Element, area: Element) {
  for (let el: Element | null = from; el && el !== area; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const o = getComputedStyle(el).overflowX;
      if (o === 'auto' || o === 'scroll') return true;
    }
  }
  return false;
}

const selecting = () => {
  const s = window.getSelection();
  return !!s && !s.isCollapsed && s.toString().trim() !== '';
};

/**
 * Swipe the chapter sideways to turn the page: to the left for the next chapter, to the right for
 * the previous one. The text follows the finger while it moves and springs back if the swipe is
 * short, or if there is no chapter that way. A mostly upright drag scrolls as usual. Left alone:
 * swipes that start at the very edge of the screen (Safari's back gesture), text being selected,
 * fields being typed in, and anything inside the text that scrolls sideways itself.
 *
 * `shift` is the element moved with the finger. After a turn it stays where it was let go, so the
 * old chapter fades out there; call the returned `settle` once it has gone to put it back.
 */
export function useChapterSwipe(
  area: RefObject<HTMLElement>,
  shift: RefObject<HTMLElement>,
  can: (dir: 1 | -1) => boolean,
  turn: (dir: 1 | -1) => void,
) {
  const latest = useRef({ can, turn });
  latest.current = { can, turn };
  const fallback = useRef<number>();

  const place = (x: number, animate: boolean) => {
    const w = shift.current;
    if (!w) return;
    w.style.transition = animate ? 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s' : 'none';
    w.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
    w.style.opacity = x ? String(1 - Math.min(Math.abs(x) / (area.current?.clientWidth || 400), 0.6)) : '';
  };
  const settle = () => {
    window.clearTimeout(fallback.current);
    place(0, false);
  };

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    let start: { x: number; y: number } | null = null;
    let sideways = false;
    let dx = 0;
    // The last few positions, for the speed of the finger when it lifts.
    let trail: { x: number; t: number }[] = [];

    const reset = () => {
      if (sideways) place(0, true);
      start = null;
      sideways = false;
    };
    const down = (e: TouchEvent) => {
      if (e.touches.length !== 1) return reset();
      const t = e.touches[0];
      const target = e.target as Element;
      if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
      if (typingIn(target) || scrollsSideways(target, el) || selecting()) return;
      start = { x: t.clientX, y: t.clientY };
      sideways = false;
      dx = 0;
      trail = [{ x: t.clientX, t: e.timeStamp }];
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      if (e.touches.length !== 1) return reset();
      const t = e.touches[0];
      const mx = t.clientX - start.x, my = t.clientY - start.y;
      if (!sideways) {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        // Decided once: clearly sideways turns the page, anything else is left to scroll.
        if (Math.abs(mx) < Math.abs(my) * 1.4 || selecting()) {
          start = null;
          return;
        }
        sideways = true;
      }
      // Keeps the page from creeping up or down while the finger moves sideways.
      if (e.cancelable) e.preventDefault();
      dx = mx;
      trail.push({ x: t.clientX, t: e.timeStamp });
      if (trail.length > 5) trail.shift();
      const room = latest.current.can(mx < 0 ? 1 : -1);
      place(mx * (room ? 0.7 : 0.18), false);
    };
    const up = () => {
      if (!start || !sideways) {
        start = null;
        return;
      }
      const first = trail[0], last = trail[trail.length - 1];
      const speed = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      const far = Math.abs(dx) > Math.min(90, el.clientWidth * 0.22);
      const flick = Math.abs(dx) > 40 && Math.abs(speed) > 0.4 && Math.sign(speed) === Math.sign(dx);
      start = null;
      sideways = false;
      if ((far || flick) && latest.current.can(dir) && !selecting()) {
        latest.current.turn(dir);
        // Normally put back when the old chapter has faded out; this catches it if that never comes.
        window.clearTimeout(fallback.current);
        fallback.current = window.setTimeout(() => place(0, false), 900);
      } else {
        place(0, true);
      }
    };
    const cancel = () => reset();

    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', up, { passive: true });
    el.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
      window.clearTimeout(fallback.current);
    };
  }, [area, shift]);

  return settle;
}
