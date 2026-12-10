import { useEffect } from "react";

/**
 * Fades out the launch screen that index.html already painted.
 *
 * The markup and the styles live in index.html so the first paint is the
 * designed beach screen. React does not draw a second copy: it only adds the
 * leaving class to the existing node and removes it when the fade ends.
 */
export function LaunchSplash() {
  useEffect(() => {
    const splash = document.getElementById("boot-splash");
    if (!splash) return;

    const hold = window.setTimeout(
      () => splash.classList.add("boot-splash--leaving"),
      2200,
    );
    const remove = window.setTimeout(() => splash.remove(), 2750);

    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(remove);
    };
  }, []);

  return null;
}
