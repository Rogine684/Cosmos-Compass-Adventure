import { ConvexError, v } from "convex/values";
import {
  action,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { internal } from "./_generated/api";
import {
  SIGNUP_CODE_COOLDOWN_MS,
  SIGNUP_CODE_MAX_ATTEMPTS,
  SIGNUP_CODE_TTL_MS,
  generateSixDigitCode,
  hashOtp,
  isGmailAddress,
  normalizeEmail,
  sendOtpEmail,
} from "./auth/otp";

/** Internal: look up an existing account by normalized Gmail. */
export const findUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", normalizeEmail(email)))
      .first();
  },
});

/** Internal: the newest sign-up code issued for an email. */
export const latestSignupOtp = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const rows = await ctx.db
      .query("authOtps")
      .withIndex("by_email_purpose", (q) =>
        q.eq("email", normalizeEmail(email)).eq("purpose", "signup"),
      )
      .collect();
    return rows.sort((a, b) => b.createdAt - a.createdAt)[0] ?? null;
  },
});

/** Internal: store a new code and retire any older unused ones. */
export const issueSignupOtp = internalMutation({
  args: { email: v.string(), codeHash: v.string(), expiresAt: v.number() },
  handler: async (ctx, { email, codeHash, expiresAt }) => {
    const normalized = normalizeEmail(email);
    const now = Date.now();

    const existing = await ctx.db
      .query("authOtps")
      .withIndex("by_email_purpose", (q) =>
        q.eq("email", normalized).eq("purpose", "signup"),
      )
      .collect();
    for (const row of existing) {
      if (!row.usedAt) await ctx.db.patch(row._id, { usedAt: now });
    }

    await ctx.db.insert("authOtps", {
      email: normalized,
      codeHash,
      purpose: "signup",
      attempts: 0,
      expiresAt,
      createdAt: now,
    });
  },
});

/** Internal: retire outstanding codes (used when delivery fails). */
export const clearSignupOtps = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const normalized = normalizeEmail(email);
    const now = Date.now();
    const rows = await ctx.db
      .query("authOtps")
      .withIndex("by_email_purpose", (q) =>
        q.eq("email", normalized).eq("purpose", "signup"),
      )
      .collect();
    for (const row of rows) {
      if (!row.usedAt) await ctx.db.patch(row._id, { usedAt: now });
    }
  },
});

/**
 * Internal: verify a sign-up code. Enforces expiry, attempt limits and
 * single use; called from the password provider before an account is created.
 */
export const consumeSignupOtp = internalMutation({
  args: { email: v.string(), code: v.string() },
  handler: async (ctx, { email, code }) => {
    const normalized = normalizeEmail(email);
    const rows = await ctx.db
      .query("authOtps")
      .withIndex("by_email_purpose", (q) =>
        q.eq("email", normalized).eq("purpose", "signup"),
      )
      .collect();
    const otp = rows.sort((a, b) => b.createdAt - a.createdAt)[0];

    if (!otp || otp.usedAt) {
      throw new ConvexError(
        "No active verification code. Request a new one.",
      );
    }
    if (otp.expiresAt < Date.now()) {
      await ctx.db.patch(otp._id, { usedAt: Date.now() });
      throw new ConvexError("That code has expired. Request a new one.");
    }
    if (otp.attempts >= SIGNUP_CODE_MAX_ATTEMPTS) {
      throw new ConvexError(
        "Too many incorrect attempts. Request a new verification code.",
      );
    }

    if (hashOtp(normalized, code) !== otp.codeHash) {
      const attempts = otp.attempts + 1;
      await ctx.db.patch(otp._id, { attempts });
      const left = SIGNUP_CODE_MAX_ATTEMPTS - attempts;
      throw new ConvexError(
        left > 0
          ? `Incorrect verification code. ${left} attempt${left === 1 ? "" : "s"} left.`
          : "Too many incorrect attempts. Request a new verification code.",
      );
    }

    await ctx.db.patch(otp._id, { usedAt: Date.now() });
    return true;
  },
});

/**
 * Send a sign-up verification code. Public action: validates the Gmail,
 * rejects duplicates and rate-limits resends before storing a hashed code.
 */
export const requestSignupCode = action({
  args: { fullName: v.string(), email: v.string() },
  handler: async (ctx, { fullName, email }) => {
    const normalized = normalizeEmail(email);

    if (!isGmailAddress(normalized)) {
      throw new ConvexError(
        "Enter a valid Gmail address, for example name@gmail.com.",
      );
    }
    const name = fullName.trim();
    if (name.length < 2) {
      throw new ConvexError("Please enter your full name.");
    }
    if (name.length > 80) {
      throw new ConvexError("Please use 80 characters or fewer for your name.");
    }

    const existing = await ctx.runQuery(
      internal.authFlow.findUserByEmail,
      { email: normalized },
    );
    if (existing) {
      throw new ConvexError(
        "This Gmail is already registered. Log in or reset your password.",
      );
    }

    const latest = await ctx.runQuery(
      internal.authFlow.latestSignupOtp,
      { email: normalized },
    );
    if (latest && Date.now() - latest.createdAt < SIGNUP_CODE_COOLDOWN_MS) {
      const wait = Math.ceil(
        (SIGNUP_CODE_COOLDOWN_MS - (Date.now() - latest.createdAt)) / 1000,
      );
      throw new ConvexError(
        `Please wait ${wait} second${wait === 1 ? "" : "s"} before requesting another code.`,
      );
    }

    const code = generateSixDigitCode();
    const expiresAt = Date.now() + SIGNUP_CODE_TTL_MS;

    await ctx.runMutation(internal.authFlow.issueSignupOtp, {
      email: normalized,
      codeHash: hashOtp(normalized, code),
      expiresAt,
    });

    try {
      await sendOtpEmail(normalized, code);
    } catch (error) {
      await ctx.runMutation(internal.authFlow.clearSignupOtps, {
        email: normalized,
      });
      throw new ConvexError(
        error instanceof Error
          ? error.message
          : "The verification email could not be sent. Please try again.",
      );
    }

    return { email: normalized, expiresAt };
  },
});
