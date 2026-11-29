import { ConvexCredentials } from "@convex-dev/auth/providers/ConvexCredentials";
import {
  createAccount,
  invalidateSessions,
  modifyAccountCredentials,
  retrieveAccount,
  signInViaProvider,
} from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import { Scrypt } from "lucia";
import { internal } from "../_generated/api";
import { ADMIN_EMAIL } from "../config";
import { isGmailAddress, normalizeEmail } from "./otp";
import { passwordResetEmail } from "./passwordResetEmail";

const scrypt = new Scrypt();

function validatePassword(password: string) {
  if (password.length < 8) {
    throw new ConvexError("Password must be at least 8 characters.");
  }
  if (password.length > 72) {
    throw new ConvexError("Password must be 72 characters or fewer.");
  }
}

/**
 * Gmail + password credentials for guests.
 *
 * - `signUp` requires a valid, unused email code, verified server-side before
 *   any account row is created.
 * - `signIn` checks the scrypt hash only — verified guests never receive an
 *   OTP on normal login.
 * - `reset` / `reset-verification` use Convex Auth's expiring, single-use
 *   verification codes delivered through `passwordResetEmail`.
 */
export const guestPassword = ConvexCredentials({
  id: "password",

  crypto: {
    async hashSecret(password) {
      return await scrypt.hash(password);
    },
    async verifySecret(password, hash) {
      return await scrypt.verify(hash, password);
    },
  },

  authorize: async (params, ctx) => {
    const flow = String(params.flow ?? "");
    const email = normalizeEmail(String(params.email ?? ""));

    if (!isGmailAddress(email)) {
      throw new ConvexError(
        "Please use a valid Gmail address, for example name@gmail.com.",
      );
    }

    if (flow === "signUp") {
      const name = String(params.name ?? "").trim();
      if (name.length < 2 || name.length > 80) {
        throw new ConvexError("Please enter your full name.");
      }

      const password = String(params.password ?? "");
      validatePassword(password);

      const code = String(params.code ?? "").trim();
      if (!/^\d{6}$/.test(code)) {
        throw new ConvexError(
          "Enter the 6-digit verification code from your Gmail.",
        );
      }

      const existing = await ctx.runQuery(
        internal.authFlow.findUserByEmail,
        { email },
      );
      if (existing) {
        throw new ConvexError(
          "This Gmail is already registered. Log in or reset your password.",
        );
      }

      // Expiry, attempt limit and single use are enforced in this mutation.
      await ctx.runMutation(internal.authFlow.consumeSignupOtp, {
        email,
        code,
      });

      const created = await createAccount(ctx, {
        provider: "password",
        account: { id: email, secret: password },
        profile: {
          email,
          name,
          emailVerificationTime: Date.now(),
          role: email === ADMIN_EMAIL ? "admin" : "user",
        },
        shouldLinkViaEmail: false,
        shouldLinkViaPhone: false,
      });

      return { userId: created.user._id };
    }

    if (flow === "signIn") {
      const password = String(params.password ?? "");
      if (!password) {
        throw new ConvexError("Incorrect Gmail address or password.");
      }

      let retrieved;
      try {
        retrieved = await retrieveAccount(ctx, {
          provider: "password",
          account: { id: email, secret: password },
        });
      } catch {
        throw new ConvexError("Incorrect Gmail address or password.");
      }
      if (!retrieved) {
        throw new ConvexError("Incorrect Gmail address or password.");
      }

      return { userId: retrieved.user._id };
    }

    if (flow === "reset") {
      let retrieved;
      try {
        retrieved = await retrieveAccount(ctx, {
          provider: "password",
          account: { id: email },
        });
      } catch {
        retrieved = null;
      }
      if (!retrieved) {
        throw new ConvexError(
          "No guest account was found for that Gmail address.",
        );
      }

      return await signInViaProvider(ctx, passwordResetEmail, {
        accountId: retrieved.account._id,
        params,
      });
    }

    if (flow === "reset-verification") {
      const newPassword = String(params.newPassword ?? "");
      validatePassword(newPassword);

      const result = await signInViaProvider(ctx, passwordResetEmail, {
        params,
      });
      if (!result) {
        throw new ConvexError(
          "That reset code is incorrect or has expired. Request a new one.",
        );
      }

      await modifyAccountCredentials(ctx, {
        provider: "password",
        account: { id: email, secret: newPassword },
      });
      await invalidateSessions(ctx, {
        userId: result.userId,
        except: [result.sessionId],
      });

      return result;
    }

    throw new ConvexError("Unsupported authentication flow.");
  },

  extraProviders: [passwordResetEmail],
});
