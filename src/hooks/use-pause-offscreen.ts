import { useEffect, useRef } from "react";

/**
 * Pauses every CSS animation inside the returned element while it is off
 * screen. The homepage runs a few hundred snowflakes, sparkles and glow lights
 * at once, and keeping them animating far below the fold is what makes
 * scrolling feel heavy on phones.
 */
export function usePauseOffscreen<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    // A data attribute survives React re-renders, unlike a class added here.
    // Nothing is animating until the layer is actually near the viewport.
    node.dataset.animPaused = "true";

    const observer = new IntersectionObserver(
      ([entry]) => {
        node.dataset.animPaused = entry.isIntersecting ? "false" : "true";
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return ref;
}
