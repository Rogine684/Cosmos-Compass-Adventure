import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

// Guest side of the guest <-> admin chat thread.
// Admin side lives in AdminBackend.ts (listChatMessages / sendChatMessage).

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];

    const rows = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();

    return rows.sort((a, b) => a.createdAt - b.createdAt);
  },
});

export const send = mutation({
  args: {
    text: v.optional(v.string()),
    imageStorageIds: v.optional(v.array(v.id("_storage"))),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { text, imageStorageIds, imageStorageId }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to message the team.");
    }

    const user = await ctx.db.get(userId);
    if (user?.blocked) {
      throw new ConvexError(
        "Your account is blocked. Contact Customer Service to restore it.",
      );
    }

    const ids = [...(imageStorageIds ?? [])];
    if (imageStorageId) ids.push(imageStorageId);
    if (ids.length > 5) {
      throw new ConvexError("You can attach up to 5 photos in one message.");
    }

    const trimmed = (text ?? "").trim();
    if (trimmed.length === 0 && ids.length === 0) {
      throw new ConvexError(
        "Write a message or attach photos before sending.",
      );
    }
    if (trimmed.length > 2000) {
      throw new ConvexError("That message is too long. Keep it under 2000 characters.");
    }

    const imageUrls: string[] = [];
    for (const id of ids) {
      const url = await ctx.storage.getUrl(id);
      if (!url) {
        throw new ConvexError("One of those photos could not be attached. Try again.");
      }
      imageUrls.push(url);
    }

    const id = await ctx.db.insert("chatMessages", {
      userId,
      senderType: "guest",
      text: trimmed,
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      status: "sent",
      createdAt: Date.now(),
    });

    return { id };
  },
});

/** How many unread replies from the team the guest has. */
export const unreadForGuest = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return 0;

    const rows = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();

    return rows.filter(
      (row) => row.senderType === "admin" && row.status !== "read",
    ).length;
  },
});

export const markAdminMessagesRead = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { updated: 0 };

    const rows = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();

    const unread = rows.filter(
      (row) => row.senderType === "admin" && row.status !== "read",
    );

    for (const row of unread) {
      await ctx.db.patch(row._id, { status: "read" });
    }

    return { updated: unread.length };
  },
});
