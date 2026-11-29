/**
 * Jump straight to the top of a newly opened page. The site sets
 * `scroll-behavior: smooth`, which otherwise turns every route change into a
 * long glide back up from wherever the previous page was scrolled to.
 */
export function jumpToTop() {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo({ top: 0, left: 0 });
  root.style.scrollBehavior = previous;
}
