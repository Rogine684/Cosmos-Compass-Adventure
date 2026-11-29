import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { ADMIN_EMAIL } from "./config";
import { requireAdmin } from "./guards";

/**
 * Admin: registered guests for the Guest Control panel. Only the Gmail address
 * and the name the guest chose are exposed — never credentials or sessions.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const users = await ctx.db.query("users").collect();

    return users
      .filter((user) => !user.isAnonymous)
      .map((user) => ({
        id: user._id,
        email: user.email ?? "",
        name: user.name ?? "",
        blocked: Boolean(user.blocked),
        joinedAt: user._creationTime,
      }))
      .sort((a, b) => b.joinedAt - a.joinedAt);
  },
});

/** Ends every active session so a blocked guest is signed out immediately. */
async function clearSessions(ctx: MutationCtx, userId: Id<"users">) {
  const sessions = await ctx.db
    .query("authSessions")
    .withIndex("userId", (q) => q.eq("userId", userId))
    .collect();

  for (const session of sessions) {
    const tokens = await ctx.db
      .query("authRefreshTokens")
      .withIndex("sessionId", (q) => q.eq("sessionId", session._id))
      .collect();
    for (const token of tokens) {
      await ctx.db.delete(token._id);
    }
    await ctx.db.delete(session._id);
  }
}

/** Admin: block or unblock a guest account. */
export const setBlocked = mutation({
  args: { userId: v.id("users"), blocked: v.boolean() },
  handler: async (ctx, { userId, blocked }) => {
    await requireAdmin(ctx);

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("That guest account no longer exists.");
    }
    if (user.email?.toLowerCase() === ADMIN_EMAIL) {
      throw new ConvexError("The administrator account cannot be blocked.");
    }

    await ctx.db.patch(userId, { blocked });
    if (blocked) {
      await clearSessions(ctx, userId);
    }

    return { blocked };
  },
});

/** Admin: permanently delete a guest account and its sign-in records. */
export const remove = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await requireAdmin(ctx);

    const user = await ctx.db.get(userId);
    if (!user) {
      throw new ConvexError("That guest account no longer exists.");
    }
    if (user.email?.toLowerCase() === ADMIN_EMAIL) {
      throw new ConvexError("The administrator account cannot be deleted.");
    }

    await clearSessions(ctx, userId);

    const accounts = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", userId))
      .collect();

    for (const account of accounts) {
      const codes = await ctx.db
        .query("authVerificationCodes")
        .withIndex("accountId", (q) => q.eq("accountId", account._id))
        .collect();
      for (const code of codes) {
        await ctx.db.delete(code._id);
      }
      await ctx.db.delete(account._id);
    }

    await ctx.db.delete(userId);

    return { removed: true };
  },
});
