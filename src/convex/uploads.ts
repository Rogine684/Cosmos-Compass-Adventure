import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./guards";
import { getAuthUserId } from "@convex-dev/auth/server";

/** Administrator image uploads (tour photos, logo, hero image, payment QR). */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const resolveUrl = query({
  args: { storageId: v.string() },
  handler: async (ctx, { storageId }) => {
    await requireAdmin(ctx);
    const url = await ctx.storage.getUrl(storageId as never);
    if (!url) throw new ConvexError("That upload could not be found.");
    return url;
  },
});

export const generateGuestUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to upload a profile photo.");
    }

    return await ctx.storage.generateUploadUrl();
  },
});
