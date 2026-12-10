/**
 * Jump straight to the top of a newly opened page. The site sets
 * `scroll-behavior: smooth`, which otherwise turns every route change into a
 * long glide back up from wherever the previous page was scrolled to.
 *
 * The override is a class on <html> instead of an inline style change: Chrome
 * resolves a synchronous inline-style write too late and still animates the
 * scroll, which is exactly the glide guests were seeing when they opened a
 * tour. The class is held for two frames so the jump itself is never animated.
 */
export function jumpToTop() {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  root.classList.add("no-smooth-scroll");
  // Force a style recalculation before scrolling, so the next scroll is not
  // animated by the smooth behaviour still on the page.
  void root.offsetHeight;
  window.scrollTo(0, 0);
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() =>
      root.classList.remove("no-smooth-scroll"),
    );
  });
}
