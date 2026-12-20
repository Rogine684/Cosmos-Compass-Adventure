/**
 * Keeps the browser's install offer for the whole visit.
 *
 * Chrome fires `beforeinstallprompt` once, often before a page has rendered,
 * and only a tap can turn it into the "Install …" dialog. Holding the event in
 * a module instead of in a component means the guest who scanned the QR lands
 * on /install with a real one-tap install waiting for them.
 */

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = {
  /** Chrome is waiting for our button before showing its install dialog. */
  canPrompt: boolean;
  /** The site is already running as an installed app on this device. */
  installed: boolean;
  /** This address is a real home for the app, not a preview or local link. */
  installable: boolean;
};

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(displayMode || iosStandalone);
}

function notify() {
  for (const listener of listeners) listener();
}

export type Platform = "ios" | "android" | "desktop";
export type Browser = "chrome" | "edge" | "safari" | "firefox" | "other";

/** The kind of device that opened the install page. */
export function detectPlatform(
  ua = typeof navigator === "undefined" ? "" : navigator.userAgent,
): Platform {
  // An iPad reports a Mac user agent; its touch points give it away.
  const ipadOs =
    typeof navigator !== "undefined" &&
    navigator.platform === "MacIntel" &&
    navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/i.test(ua) || ipadOs) return "ios";
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

/** Each browser installs in its own way, so the steps follow the browser. */
export function detectBrowser(
  ua = typeof navigator === "undefined" ? "" : navigator.userAgent,
): Browser {
  if (!ua) return "other";
  if (/edgios|edga|edg\//i.test(ua)) return "edge";
  if (/fxios|firefox|fennec/i.test(ua)) return "firefox";
  if (/crios|chrome|chromium/i.test(ua)) return "chrome";
  if (/safari/i.test(ua)) return "safari";
  return "other";
}

/**
 * Preview and local addresses need the owner's sign-in and stop answering when
 * the preview ends, so an app installed from one of them opens to "Site
 * unavailable". The install offer is hidden there — a guest installs from the
 * public address only.
 */
export function isInstallableHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return !(
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".agent37.app") ||
    host.startsWith("pv-") ||
    host.includes("-preview.")
  );
}

if (typeof window !== "undefined") {
  installed = isStandalone();

  window.addEventListener("beforeinstallprompt", (event) => {
    // Holding the event stops Chrome showing its own mini-banner, so the page
    // controls when (and with what wording) the install is offered.
    event.preventDefault();
    deferred = event as InstallEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    notify();
  });

  window
    .matchMedia?.("(display-mode: standalone)")
    .addEventListener?.("change", (event) => {
      installed = event.matches;
      notify();
    });
}

export function getInstallState(): InstallState {
  const installable = isInstallableHost();
  return { canPrompt: installable && deferred !== null, installed, installable };
}

export function subscribeInstallState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Shows the browser's install dialog. Returns what the guest chose, or
 * "unavailable" when this browser has nothing to offer (iOS, desktop Safari,
 * or an install that already happened).
 */
export async function promptInstall(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  if (!deferred) return "unavailable";
  // Never hand a preview address to the phone's launcher.
  if (!isInstallableHost()) return "unavailable";

  // A captured event can only be used once.
  const event = deferred;
  deferred = null;

  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice.outcome;
  } catch {
    return "unavailable";
  } finally {
    notify();
  }
}
