import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./guards";

/**
 * A guest leaves one review per completed trip. Reviews start hidden and only
 * appear on the homepage once an administrator switches them on with the eye
 * icon in the Guest Reviews panel.
 */
export const create = mutation({
  args: {
    bookingId: v.id("bookings"),
    rating: v.number(),
    message: v.string(),
  },
  handler: async (ctx, { bookingId, rating, message }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to leave a review.");
    }

    const booking = await ctx.db.get(bookingId);
    if (!booking) {
      throw new ConvexError("We couldn't find that booking.");
    }
    if (booking.userId !== userId) {
      throw new ConvexError("You can only review your own trip.");
    }
    if (booking.status !== "complete") {
      throw new ConvexError(
        "You can leave a review once the team marks your trip as complete.",
      );
    }

    const stars = Math.round(rating);
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
      throw new ConvexError("Please choose a rating from 1 to 5 stars.");
    }

    const text = message.trim();
    if (text.length < 5) {
      throw new ConvexError("Please share a few words about your experience.");
    }
    if (text.length > 1200) {
      throw new ConvexError("Please keep your review under 1,200 characters.");
    }

    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_booking", (q) => q.eq("bookingId", bookingId))
      .first();
    if (existing) {
      throw new ConvexError("You have already reviewed this trip. Thank you!");
    }

    const user = await ctx.db.get(userId);

    await ctx.db.insert("reviews", {
      bookingId,
      userId,
      guestName: user?.name?.trim() || booking.fullName,
      tourSlug: booking.tourSlug,
      tourName: booking.tourName,
      rating: stars,
      message: text,
      featured: false,
      seenByAdmin: false,
      createdAt: Date.now(),
    });

    return { ok: true as const };
  },
});

/** The signed-in guest's own reviews, so the form knows what is already sent. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];

    const rows = await ctx.db
      .query("reviews")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return rows.map((row) => ({
      bookingId: row.bookingId,
      featured: row.featured,
      createdAt: row.createdAt,
    }));
  },
});

/** Public homepage feed: only the reviews the admin has switched on. */
export const featured = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("reviews")
      .withIndex("by_featured", (q) => q.eq("featured", true))
      .collect();

    // The homepage shows four at a time and reveals the rest on demand.
    const newest = rows.sort((a, b) => b.createdAt - a.createdAt).slice(0, 60);

    return await Promise.all(
      newest.map(async (row) => {
        const guest = await ctx.db.get(row.userId);
        return {
          _id: row._id,
          guestName: row.guestName,
          // their Cosmos Compass profile photo, when they uploaded one
          guestImage: guest?.image ?? undefined,
          tourName: row.tourName,
          rating: row.rating,
          message: row.message,
          createdAt: row.createdAt,
        };
      }),
    );
  },
});

/** Admin panel list: every review, newest first, posted or hidden. */
export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const rows = await ctx.db.query("reviews").collect();

    return await Promise.all(
      rows
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(async (row) => {
          const guest = await ctx.db.get(row.userId);
          return {
            _id: row._id,
            guestName: row.guestName,
            guestImage: guest?.image ?? undefined,
            tourName: row.tourName,
            tourSlug: row.tourSlug,
            rating: row.rating,
            message: row.message,
            featured: row.featured,
            createdAt: row.createdAt,
          };
        }),
    );
  },
});

/** Star badge on the admin dashboard: reviews nobody has opened yet. */
export const unseenCount = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("reviews").collect();
    return rows.filter((row) => row.seenByAdmin !== true).length;
  },
});

/** Called when the Guest Reviews panel opens, which clears the badge. */
export const markAllSeen = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("reviews").collect();
    for (const row of rows) {
      if (row.seenByAdmin !== true) {
        await ctx.db.patch(row._id, { seenByAdmin: true });
      }
    }
    return { ok: true as const };
  },
});

/** Eye icon: switch a review on or off the homepage. */
export const setFeatured = mutation({
  args: { reviewId: v.id("reviews"), featured: v.boolean() },
  handler: async (ctx, { reviewId, featured }) => {
    await requireAdmin(ctx);
    const review = await ctx.db.get(reviewId);
    if (!review) {
      throw new ConvexError("That review no longer exists.");
    }
    await ctx.db.patch(reviewId, { featured });
    return { ok: true as const, featured };
  },
});

export const remove = mutation({
  args: { reviewId: v.id("reviews") },
  handler: async (ctx, { reviewId }) => {
    await requireAdmin(ctx);
    const review = await ctx.db.get(reviewId);
    if (!review) {
      throw new ConvexError("That review no longer exists.");
    }
    await ctx.db.delete(reviewId);
    return { ok: true as const };
  },
});
