/**
 * Keeps the page itself from zooming, which would push the bars and panels off the screen.
 * Safari ignores the viewport tag's `user-scalable=no`, so its own pinch events are cancelled here,
 * along with a trackpad pinch on a computer (which arrives as a wheel with Ctrl held). Touch pinches
 * and double taps are also ruled out by `touch-action` in styles.css. The map, the timeline and the
 * people network read the fingers or the wheel themselves, so they still zoom.
 */
export function lockPageZoom() {
  const stop = (e: Event) => e.preventDefault();
  document.addEventListener('gesturestart', stop, { passive: false });
  document.addEventListener('gesturechange', stop, { passive: false });
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false, capture: true });
}
