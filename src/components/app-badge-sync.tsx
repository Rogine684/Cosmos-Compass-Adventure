import { useEffect } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type BadgingNavigator = Navigator & {
  setAppBadge?: (contents?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/**
 * Mirrors the unread count onto the installed app's icon (the number that
 * floats above the app on the home screen / dock) using the Badging API.
 * Renders nothing — there is no in-page indicator.
 */
export function AppBadgeSync() {
  const { isAuthenticated } = useConvexAuth();
  const overview = useQuery(api.badges.overview, isAuthenticated ? {} : "skip");
  const count = overview?.total ?? 0;

  useEffect(() => {
    if (typeof navigator === "undefined") return;
    const badging = navigator as BadgingNavigator;
    if (typeof badging.setAppBadge !== "function") return;

    if (!isAuthenticated || count <= 0) {
      void badging.clearAppBadge?.();
      return;
    }

    // Launchers that support it render large values as "99+"; keep the count
    // honest rather than flattening everything above 10 to the same number.
    void badging.setAppBadge(Math.min(count, 99));
  }, [count, isAuthenticated]);

  return null;
}
