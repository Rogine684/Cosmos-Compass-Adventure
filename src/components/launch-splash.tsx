import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * The launch screen the app opens with: company logo, the Explore · Discover ·
 * Create Memories tagline and a slim loading shimmer.
 *
 * The same markup is in index.html so the screen paints before the JavaScript
 * bundle arrives; this copy takes over on the first React paint and fades away
 * once the app is ready.
 */
export function LaunchSplash() {
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const hold = window.setTimeout(() => setLeaving(true), 2200);
    const remove = window.setTimeout(() => setDone(true), 2700);
    return () => {
      window.clearTimeout(hold);
      window.clearTimeout(remove);
    };
  }, []);

  if (done) return null;

  return (
    <div
      className={cn("boot-splash", leaving && "boot-splash--leaving")}
      aria-hidden="true"
    >
      <img
        src="/icons/icon-512.png"
        alt=""
        width={228}
        height={228}
        className="boot-splash__logo"
      />
      <p className="boot-splash__tagline">
        Explore<span className="boot-splash__dot">·</span>Discover
        <span className="boot-splash__dot">·</span>Create Memories.
      </p>
      <span className="boot-splash__bar" />
    </div>
  );
}
