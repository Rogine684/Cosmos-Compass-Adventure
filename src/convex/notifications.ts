import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];

    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();

    return rows.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const markRead = mutation({
  args: {
    id: v.id("notifications"),
  },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to update notifications.");
    }

    const notification = await ctx.db.get(id);
    if (!notification || notification.userId !== userId) {
      throw new ConvexError("That notification doesn't belong to you.");
    }

    await ctx.db.patch(id, { read: true });
    return { id, read: true };
  },
});

export const markUnread = mutation({
  args: {
    id: v.id("notifications"),
  },
  handler: async (ctx, { id }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to update notifications.");
    }

    const notification = await ctx.db.get(id);
    if (!notification || notification.userId !== userId) {
      throw new ConvexError("That notification doesn't belong to you.");
    }

    await ctx.db.patch(id, { read: false });
    return { id, read: false };
  },
});
