import { getAuthUserId } from "@convex-dev/auth/server";
import { query, mutation, type MutationCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { notifyGuest } from "./notify";
import { getTour } from "./tours";
import {
  isFlatPriceOffer,
  MAX_GUESTS_PER_BOOKING,
} from "./tourCatalog";

const ADMIN_EMAIL = "cosmoscompassadventure@gmail.com";
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

async function requireAdmin(ctx: MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("Sign in to open the admin portal.");
  }
  const user = await ctx.db.get(userId);
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    throw new Error("Administrator access only.");
  }
  return user;
}

const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;

/**
 * The current calendar date in Manila time plus the epoch bounds of that day.
 * Used so dashboard/booking views roll over at midnight Philippine time.
 */
function manilaDay() {
  const today = new Date(Date.now() + MANILA_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
  const start = Date.parse(`${today}T00:00:00.000Z`) - MANILA_OFFSET_MS;
  return { today, start, end: start + 86_400_000 };
}

export type DashboardRequestRow = {
  id: Id<"bookings">;
  reference: string;
  guestName: string;
  guests: number;
  tourName: string;
  travelDate: string;
  slot: string;
  bookedAt: number;
  total: number;
  status: string;
};

export type DashboardTransactionRow = {
  id: Id<"bookings">;
  reference: string;
  guestName: string;
  email: string;
  tourName: string;
  bookedAt: number;
  guests: number;
  status: string;
};

export type DashboardData = {
  today: string;
  stats: {
    today: number;
    confirmed: number;
    pending: number;
    cancelled: number;
    complete: number;
  };
  requests: DashboardRequestRow[];
  transactions: DashboardTransactionRow[];
};

export const dashboard = query({
  args: {},
  handler: async (ctx) => {
    const { today, start: startOfDay, end: endOfDay } = manilaDay();

    // Read only today's slice of the table instead of every booking ever made.
    const todayRows = await ctx.db
      .query("bookings")
      .withIndex("by_created", (q) => q.gte("createdAt", startOfDay))
      .take(1000);

    // Only today's bookings — this resets at midnight Manila time.
    const todayBookings = todayRows.filter((row) => row.createdAt < endOfDay);

    const stats = {
      today: todayBookings.length,
      confirmed: todayBookings.filter((row) => row.status === "confirmed").length,
      pending: todayBookings.filter((row) => row.status === "pending").length,
      cancelled: todayBookings.filter((row) => row.status === "cancelled").length,
      complete: todayBookings.filter((row) => row.status === "complete").length,
    };

    const requests: DashboardRequestRow[] = [];
    const transactions: DashboardTransactionRow[] = [];

    for (const row of todayBookings.sort((a, b) => a.createdAt - b.createdAt)) {
      const request: DashboardRequestRow = {
        id: row._id as Id<"bookings">,
        reference: row.reference,
        guestName: row.fullName,
        guests: row.guests,
        tourName: row.tourName,
        travelDate: row.date,
        slot: row.slot,
        bookedAt: row.createdAt,
        total: row.total,
        status: row.status,
      };
      requests.push(request);

      const transaction: DashboardTransactionRow = {
        id: row._id as Id<"bookings">,
        reference: row.reference,
        guestName: row.fullName,
        email: row.email,
        tourName: row.tourName,
        bookedAt: row.createdAt,
        guests: row.guests,
        status: row.status,
      };
      transactions.push(transaction);
    }

    return {
      today,
      stats,
      requests: requests.reverse(),
      transactions: transactions.reverse(),
    };
  },
});

/** Admin: every booking ever made, newest first, for Transaction History. */
export const transactionHistory = query({
  args: { search: v.optional(v.string()) },
  handler: async (ctx, { search }) => {
    const needle = (search ?? "").trim().toLowerCase();
    // History only needs the newest few hundred entries; a search falls back to
    // scanning the table so older references stay findable.
    const rows = needle
      ? await ctx.db.query("bookings").collect()
      : await ctx.db
          .query("bookings")
          .withIndex("by_created")
          .order("desc")
          .take(300);

    const matching = needle
      ? rows.filter((row) =>
          [row.reference, row.fullName, row.email, row.tourName]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(needle),
        )
      : rows;

    const transactions: DashboardTransactionRow[] = matching
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((row) => ({
        id: row._id as Id<"bookings">,
        reference: row.reference,
        guestName: row.fullName,
        email: row.email,
        tourName: row.tourName,
        bookedAt: row.createdAt,
        guests: row.guests,
        status: row.status,
      }));

    return { today: manilaDay().today, transactions };
  },
});

/** Admin: trips happening today or later, grouped by activity date. */
export const upcomingTrips = query({
  args: {},
  handler: async (ctx) => {
    const { today } = manilaDay();

    const rows = await ctx.db
      .query("bookings")
      .withIndex("by_date", (q) => q.gte("date", today))
      .take(300);

    const trips = rows
      .filter((row) => row.date >= today && row.status !== "cancelled")
      .sort((a, b) =>
        a.date === b.date
          ? a.slot.localeCompare(b.slot)
          : a.date.localeCompare(b.date),
      )
      .map((row) => ({
        id: row._id as Id<"bookings">,
        reference: row.reference,
        guestName: row.fullName,
        guests: row.guests,
        tourName: row.tourName,
        travelDate: row.date,
        slot: row.slot,
        total: row.total,
        status: row.status,
      }));

    return { today, trips };
  },
});

export const setBookingStatus = mutation({
  args: {
    bookingId: v.id("bookings"),
    status: v.union(
      v.literal("pending"),
      v.literal("confirmed"),
      v.literal("cancelled"),
      v.literal("complete"),
    ),
  },
  handler: async (ctx, { bookingId, status }) => {
    await requireAdmin(ctx);

    const booking = await ctx.db.get(bookingId);
    if (!booking) {
      throw new Error("That booking no longer exists.");
    }

    const previousStatus = booking.status;
    await ctx.db.patch(bookingId, { status });
    const updated = await ctx.db.get(bookingId);

    // Guests only ever learn about confirmations and cancellations here, so
    // every real status change has to leave a notification behind.
    if (previousStatus !== status) {
      const copy = {
        pending: {
          title: `Booking ${booking.reference} is with our team`,
          body: `We have your ${booking.tourName} reservation for ${booking.date} at ${booking.slot}. Our team will confirm it shortly — thank you for choosing Cosmos Compass Adventure Philippines.`,
        },
        confirmed: {
          title: `Booking confirmed ✅ ${booking.tourName}`,
          body: `Wonderful news — your ${booking.tourName} on ${booking.date} at ${booking.slot} is confirmed. Reference ${booking.reference}. We will send a reminder the afternoon before your trip. We cannot wait to explore with you!`,
        },
        complete: {
          title: `Thank you for exploring ${booking.tourName} with us 🌴`,
          body: `We hope ${booking.date} was everything you hoped for. Leave a review in My Bookings and help the next traveller find their adventure — it means a lot to our team.`,
        },
        cancelled: {
          title: `Booking cancelled · ${booking.tourName}`,
          body: `We are sorry to let you know your ${booking.date} trip at ${booking.slot} (${booking.reference}) has been cancelled. Message us in Customer Support and we will happily help you find another date.`,
        },
      }[status];

      await notifyGuest(ctx, {
        userId: booking.userId,
        type: `booking_${status}`,
        title: copy.title,
        body: copy.body,
        link: status === "cancelled" ? "/profile/chat" : "/profile/bookings",
        // Each update lands as its own alert, so a confirmation never hides
        // behind (or replaces) the "booking received" message.
        tag: `guest-booking-${status}-${bookingId}`,
      });
    }

    return {
      ok: true,
      booking: {
        id: updated!._id as Id<"bookings">,
        reference: updated!.reference,
        status: updated!.status,
      },
    };
  },
});

export const listBookings = query({
  args: {
    search: v.optional(v.string()),
    date: v.optional(v.string()),
    createdOn: v.optional(v.string()),
    /** Matches bookings made that day OR tours travelling that day. */
    activeOn: v.optional(v.string()),
    status: v.optional(
      v.union(
        v.literal("pending"),
        v.literal("confirmed"),
        v.literal("cancelled"),
        v.literal("complete"),
      ),
    ),
  },
  handler: async (ctx, { search, date, createdOn, activeOn, status }) => {
    const rows = await ctx.db
      .query("bookings")
      .collect();

    const filtered = rows.filter((row) => {
      if (status !== undefined && row.status !== status) return false;
      if (date !== undefined && row.date !== date) return false;
      if (activeOn !== undefined) {
        const dayStart =
          Date.parse(`${activeOn}T00:00:00.000Z`) - MANILA_OFFSET_MS;
        const dayEnd = dayStart + 86_400_000;
        const bookedThatDay = row.createdAt >= dayStart && row.createdAt < dayEnd;
        // Keep today's trips on screen even when they were booked earlier.
        if (!bookedThatDay && row.date !== activeOn) return false;
      }
      if (search !== undefined && search) {
        const haystack = [
          row.reference,
          row.fullName,
          row.email,
          row.tourName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search.toLowerCase())) return false;
      }
      if (createdOn !== undefined) {
        // Bounds follow the Manila (UTC+8) calendar day, like the dashboard.
        const startOfDay =
          Date.parse(`${createdOn}T00:00:00.000Z`) - MANILA_OFFSET_MS;
        const endOfDay = startOfDay + 86_400_000;
        if (!(row.createdAt >= startOfDay && row.createdAt < endOfDay))
          return false;
      }
      return true;
    });

    return filtered.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const updateBooking = mutation({
  args: {
    bookingId: v.id("bookings"),
    date: v.string(),
    slot: v.string(),
    guests: v.number(),
    fullName: v.string(),
    phone: v.string(),
    pickup: v.optional(v.string()),
    dropoff: v.optional(v.string()),
    notes: v.optional(v.string()),
    // Staff can set the final total by hand, e.g. to give the guest a special
    // discount. When it is left out, the total follows the tour price as before.
    total: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const booking = await ctx.db.get(args.bookingId);
    if (!booking) {
      throw new Error("That booking no longer exists.");
    }

    if (!DATE_PATTERN.test(args.date)) {
      throw new ConvexError("Please choose a valid activity date.");
    }
    if (!TIME_PATTERN.test(args.slot)) {
      throw new ConvexError("Please choose a valid start time.");
    }
    if (!Number.isInteger(args.guests) || args.guests < 1) {
      throw new ConvexError("Please enter at least one traveller.");
    }

    // Staff can set any group size the guest asked for, even above a flat-price
    // offer's capacity: extra travellers need extra transport, and the desk
    // arranges that with the guest. The only cap is the same 999 the guest form
    // uses for one booking.
    if (args.guests > MAX_GUESTS_PER_BOOKING) {
      throw new ConvexError(
        `One booking holds up to ${MAX_GUESTS_PER_BOOKING} travellers. Make a second booking for a bigger group.`,
      );
    }
    const tour = await getTour(ctx, booking.tourSlug);
    const priceIsFlat = isFlatPriceOffer(tour ?? { slug: booking.tourSlug });

    // Keep the rate the guest booked at. A tour sold at one price per booking
    // (private transport and any Private Transportation offer) keeps that one
    // total, while every per-traveller tour follows the new group size.
    let total: number;
    if (args.total !== undefined) {
      if (!Number.isFinite(args.total) || args.total < 0) {
        throw new ConvexError("Enter a total amount of ₱0 or more.");
      }
      if (args.total > 10_000_000) {
        throw new ConvexError(
          "That total is too large. Enter an amount below ₱10,000,000.",
        );
      }
      total = Math.round(args.total);
    } else {
      total = priceIsFlat
        ? booking.total
        : booking.guests > 0
          ? Math.round((booking.total / booking.guests) * args.guests)
          : booking.total;
    }

    await ctx.db.patch(args.bookingId, {
      date: args.date,
      slot: args.slot,
      guests: args.guests,
      total,
      fullName: args.fullName,
      phone: args.phone,
      pickup: args.pickup ?? undefined,
      dropoff: args.dropoff ?? undefined,
      notes: args.notes ?? undefined,
    });

    const updated = await ctx.db.get(args.bookingId);
    return updated!;
  },
});

export const resetTransactions = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);

    const removed: Id<"bookings">[] = [];

    for (const payment of await ctx.db.query("payments").collect()) {
      await ctx.db.delete(payment._id);
    }

    for (const notification of await ctx.db.query("notifications").collect()) {
      await ctx.db.delete(notification._id);
    }

    for (const booking of await ctx.db.query("bookings").collect()) {
      removed.push(booking._id as Id<"bookings">);
      await ctx.db.delete(booking._id);
    }

    return { removed: removed.length };
  },
});
