export const GMAIL_PATTERN =
  /^[a-z0-9][a-z0-9._%+-]*@(gmail\.com|googlemail\.com)$/i;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isGmailAddress(email: string) {
  return GMAIL_PATTERN.test(normalizeEmail(email));
}

export function passwordProblem(password: string) {
  if (password.length < 8) return "Use at least 8 characters.";
  if (password.length > 72) return "Use 72 characters or fewer.";
  return null;
}

/** Turns provider/action errors into a sentence a guest can act on. */
export function authErrorMessage(error: unknown, fallback: string) {
  // ConvexError keeps the useful sentence in `data`. Read it without relying
  // on a single copy of the Convex package being loaded.
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: unknown }).data;
    if (typeof data === "string" && data.trim()) return data;
  }
  if (error instanceof Error && error.message) {
    if (/invalid credentials/i.test(error.message)) return fallback;
    const detail = error.message.match(/Uncaught (?:Convex)?Error:\s*([^\n]+)/);
    if (detail) return detail[1];
    if (/called by client|server error/i.test(error.message)) return fallback;
    return error.message;
  }
  return fallback;
}
