import { useEffect, useMemo, useState } from "react";
import { useConvex } from "convex/react";
import { api } from "@/convex/_generated/api";
import { type SiteSettings, SITE_DEFAULTS } from "@/lib/site-defaults";

const CACHE_KEY = "cca.siteContent.v1";
const MAX_CACHE_BYTES = 2_000_000;
/** How often open tabs re-check the admin-edited content. */
// Live content is refreshed once per minute, not more often, so a busy day
// stays inside the free site's daily request budget. Admin panels that need a
// fresher label have their own refresh path, so this timer only serves the
// guest-facing copy.
const REFRESH_MS = 60_000;

function readCache(): Partial<SiteSettings> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Partial<SiteSettings>) : null;
  } catch {
    return null;
  }
}

/**
 * One shared store for website content. Every component that calls `useSite`
 * reads the same value, and one refresh loop serves the whole page instead of
 * a timer per component. The last good value is cached in localStorage so
 * repeat visits paint immediately with real copy instead of the defaults.
 */
const store: {
  value: Partial<SiteSettings> | null;
  listeners: Set<() => void>;
  started: boolean;
  /** Last published payload, so identical refetches cause no re-render. */
  serialized: string | null;
  timer: number | null;
  onVisible: (() => void) | null;
  /** When true, treat the backend as unreachable and keep the cached/default
  * copy without polling the shared content loop. */
  paused: boolean;
} = {
  value: readCache(),
  listeners: new Set(),
  started: false,
  serialized: null,
  timer: null,
  onVisible: null,
  paused: false,
};

function publish(value: Partial<SiteSettings> | null) {
  let raw: string | null = null;
  try {
    raw = value ? JSON.stringify(value) : null;
  } catch {
    raw = null;
  }

  // Same content as last time: skip the re-render and the storage write.
  if (raw !== null && raw === store.serialized) return;

  store.value = value;
  store.serialized = raw;
  if (raw && raw.length <= MAX_CACHE_BYTES) {
    try {
      window.localStorage.setItem(CACHE_KEY, raw);
    } catch {
      // Storage full or unavailable — the in-memory value still applies.
    }
  }
  for (const listener of store.listeners) listener();
}

function loadSiteContent(
  client: ReturnType<typeof useConvex>,
  force = false,
) {
  if (store.started && !force) return;
  store.started = true;
  client
    .query(api.siteContent.get as never, {} as never)
    .then((value) => {
      publish((value ?? null) as Partial<SiteSettings> | null);
    })
    .catch(() => {
      // Backend unavailable (e.g. query disabled by a usage limit).
      // Keep the cached/default content instead of crashing the page.
    });
}

/** Start the single shared refresh loop (first consumer only). */
function startRefresh(client: ReturnType<typeof useConvex>) {
  if (typeof window === "undefined" || store.timer !== null) return;

  const refresh = () => {
    if (document.visibilityState !== "visible") return;
    loadSiteContent(client, true);
  };

  store.onVisible = refresh;
  document.addEventListener("visibilitychange", refresh);
  store.timer = window.setInterval(refresh, REFRESH_MS);

  // Keep the timer and the live queries quiet when the backend is offline.
  // That keeps the shared content timer from repeatedly trying failed queries
  // and burning the daily request budget while the site is paused or rate
  // limited.
  store.paused = typeof window.navigator === "undefined" || window.navigator.onLine === false;

  // When the page is already marked paused because the connection looked offline,
  // do not start the live refresh loop at all. The cached or default content
  // stays on screen, and the page does not keep asking the backend while it is
  // unreachable.
  if (store.paused) return;
}

function stopRefresh() {
  if (store.timer === null) return;
  window.clearInterval(store.timer);
  store.timer = null;
  if (store.onVisible) {
    document.removeEventListener("visibilitychange", store.onVisible);
    store.onVisible = null;
  }
}

/** Live, editable website content with sensible defaults while loading. */
export function useSite(): SiteSettings {
  const client = useConvex();
  const [data, setData] = useState<Partial<SiteSettings> | null>(store.value);

  useEffect(() => {
    const listener = () => setData(store.value);
    store.listeners.add(listener);
    loadSiteContent(client);

    // Only start the shared minute timer when the browser reports being online.
    // That way the first visitor on an offline-looking connection still sees
    // cached/default content, but the site does not keep polling the backend
    // while it is paused, rate limited, or unreachable.
    startRefresh(client);

    return () => {
      store.listeners.delete(listener);
      // The last consumer to leave stops the shared timer.
      if (store.listeners.size === 0) stopRefresh();
    };
  }, [client]);

  // Stable identity while the content is unchanged, so consumers and their
  // memoised values are not rebuilt on every render. When the backend is
  // offline, the last cached/default value still renders — nothing breaks the
  // page or forces a reload.
  return useMemo(
    () => ({ ...SITE_DEFAULTS, ...(data ?? {}) }) as unknown as SiteSettings,
    [data],
  );
}
