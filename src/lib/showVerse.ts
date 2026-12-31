/**
 * Brings verses of the open chapter into view in the reader and gives them a short, soft glow. It
 * touches nothing that is remembered: no step for Back, and the verse picked for commentary stays.
 * False if the verse isn't on the page (a translation that leaves it out, or text still loading).
 */
export function showVerse(from: number, to = from): boolean {
  const page = document.querySelector<HTMLElement>('.reader .page');
  if (!page) return false;
  // Every translation on the page, when two are being compared.
  const verses = [...page.querySelectorAll<HTMLElement>('.verse[id^="v-"]')].filter((el) => {
    const n = Number(el.id.slice(el.id.lastIndexOf('-') + 1));
    return n >= from && n <= to;
  });
  if (!verses.length) return false;

  const view = page.getBoundingClientRect();
  const rects = verses.map((el) => el.getBoundingClientRect());
  const top = Math.min(...rects.map((r) => r.top)) - view.top + page.scrollTop;
  const bottom = Math.max(...rects.map((r) => r.bottom)) - view.top + page.scrollTop;
  // The header floats over the top of the page. It comes back on the way up, and slides away on the way down.
  const bar = page.parentElement?.querySelector<HTMLElement>('.toolbar')?.offsetHeight ?? 0;
  const place = (covered: number) => {
    const room = page.clientHeight - covered;
    return top - covered - (bottom - top < room ? (room - (bottom - top)) / 2 : 12);
  };
  const down = place(0);
  const target = Math.max(0, Math.min(down > page.scrollTop && down > 48 ? down : place(bar), page.scrollHeight - page.clientHeight));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  page.scrollTo({ top: target, behavior: still ? 'auto' : 'smooth' });

  // Glow once the page has come to rest, so it is seen.
  const start = performance.now();
  let last = NaN;
  let rest = 0;
  const settle = () => {
    rest = page.scrollTop === last ? rest + 1 : 0;
    last = page.scrollTop;
    if (rest < 5 && performance.now() - start < 1500) return void requestAnimationFrame(settle);
    verses.forEach(glow);
  };
  requestAnimationFrame(settle);
  return true;
}

/** A soft wash of gold that fades in and slowly out. */
export function glow(el: HTMLElement) {
  // It starts and ends at whatever the element already looks like (a verse may be picked or highlighted).
  const on = { backgroundColor: 'var(--glow)', boxShadow: '0 0 18px 5px var(--glow)' };
  el.animate([{ ...on, offset: 0.18 }, { ...on, offset: 0.45 }], { duration: 2200, easing: 'ease-in-out' });
}
