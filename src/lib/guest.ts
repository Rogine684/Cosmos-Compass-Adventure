/**
 * Pricing placeholder shown to a visitor who is not signed in. The real price
 * never reaches the browser for a guest, so this is all the page can show.
 */
export const HIDDEN_PRICE = "₱ ----";

/**
 * Where a "View Details" or "Book Now" action should go. A signed-in guest
 * goes straight to the page they asked for; a visitor who is not signed in is
 * sent to the existing sign-in / registration portal first, and the portal
 * brings them back to that same page afterwards.
 */
export function gateHref(isAuthenticated: boolean, path: string): string {
  if (isAuthenticated) return path;
  return `/auth?returnTo=${encodeURIComponent(path)}`;
}
