import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const getProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    return {
      name: user.name ?? undefined,
      image: user.image ?? undefined,
      email: user.email ?? undefined,
      emailVerificationTime: user.emailVerificationTime ?? undefined,
      role: user.role ?? undefined,
    };
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    image: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to update your profile.");
    }

    const trimmedName = args.name?.trim();
    if (trimmedName !== undefined && trimmedName.length < 2) {
      throw new ConvexError("Your display name is too short.");
    }
    if (trimmedName !== undefined && trimmedName.length > 100) {
      throw new ConvexError("Your display name is too long.");
    }

    const trimmedImage = args.image?.trim();
    if (trimmedImage !== undefined) {
      if (!/^https?:\/\//i.test(trimmedImage)) {
        throw new ConvexError("Please enter a valid image URL.");
      }
      if (trimmedImage.length > 500) {
        throw new ConvexError("The profile photo URL is too long.");
      }
    }

    await ctx.db.patch(userId, {
      ...(trimmedName !== undefined ? { name: trimmedName } : {}),
      ...(trimmedImage !== undefined ? { image: trimmedImage } : {}),
    });

    const updated = await ctx.db.get(userId);
    return {
      name: updated?.name ?? undefined,
      image: updated?.image ?? undefined,
    };
  },
});
