import { sha256 } from "@oslojs/crypto/sha2";

export const SIGNUP_CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const SIGNUP_CODE_COOLDOWN_MS = 60 * 1000; // one request per minute
export const SIGNUP_CODE_MAX_ATTEMPTS = 5;
export const PASSWORD_RESET_TTL_SECONDS = 15 * 60;

const GMAIL_PATTERN =
  /^[a-z0-9][a-z0-9._%+-]*@(gmail\.com|googlemail\.com)$/i;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isGmailAddress(email: string) {
  return GMAIL_PATTERN.test(email);
}

/** Cryptographically random six-digit code. */
export function generateSixDigitCode() {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const value =
    ((bytes[0] << 24) |
      (bytes[1] << 16) |
      (bytes[2] << 8) |
      bytes[3]) >>>
    0;
  return String(100000 + (value % 900000));
}

/** Codes are stored as a salted SHA-256 digest, never in plain text. */
export function hashOtp(email: string, code: string) {
  const digest = sha256(new TextEncoder().encode(`${email}:${code}`));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

/**
 * Delivers a six-digit code through the project's email gateway. Runs inside
 * Convex actions / auth providers, so it uses fetch rather than a Node SDK.
 */
export async function sendOtpEmail(email: string, code: string) {
  const base =
    process.env.VLY_INTEGRATION_BASE_URL || "https://integrations.vly.ai";
  const key = process.env.VLY_INTEGRATION_KEY;
  if (!key) {
    throw new Error(
      "Email delivery is not configured on this deployment (missing VLY_INTEGRATION_KEY).",
    );
  }

  const response = await fetch(
    `${base.replace(/\/+$/, "")}/v1/email/otp`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ to: email, otp: code }),
    },
  );

  if (!response.ok) {
    let detail = "";
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string") detail = `: ${payload.error}`;
    } catch {
      // The gateway may return an empty body; the status is enough.
    }
    throw new Error(
      `Could not send the verification email (HTTP ${response.status})${detail}`,
    );
  }
}
