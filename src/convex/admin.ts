import { getAuthUserId } from "@convex-dev/auth/server";
import { query, mutation, type MutationCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { notifyGuest } from "./notify";
import { getTour } from "./tours";
import { flatPriceGuestLimit, hasFixedTotalPrice } from "./tourCatalog";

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
          title: `Booking ${booking.reference} is pending review`,
          body: `We are reviewing your ${booking.tourName} booking for ${booking.date} at ${booking.slot}. We will confirm it shortly.`,
        },
        confirmed: {
          title: `Booking ${booking.reference} confirmed`,
          body: `${booking.tourName} is confirmed for ${booking.date} at ${booking.slot}. Keep reference ${booking.reference} handy — see you soon!`,
        },
        complete: {
          title: `Booking ${booking.reference} completed`,
          body: `Thank you for joining ${booking.tourName} on ${booking.date}. We would love to hear how it went — leave a review in My Bookings.`,
        },
        cancelled: {
          title: `Booking ${booking.reference} cancelled`,
          body: `Your ${booking.tourName} booking for ${booking.date} at ${booking.slot} was cancelled. Message us in Customer Support if you would like to rebook.`,
        },
      }[status];

      await notifyGuest(ctx, {
        userId: booking.userId,
        type: `booking_${status}`,
        title: copy.title,
        body: copy.body,
        link: status === "cancelled" ? "/profile/chat" : "/profile/bookings",
        tag: `booking-${bookingId}`,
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

    const priceIsFlat = hasFixedTotalPrice(booking.tourSlug);
    // A flat-price offer covers the group its capacity allows, so a staff edit
    // can never raise it past what a guest is able to book at that one price.
    // A booking may already sit above the capacity (it was booked before the
    // cap, or the capacity was lowered later): staff must still be able to fix
    // its details and bring the count down, they just can't grow it further.
    if (priceIsFlat) {
      const tour = await getTour(ctx, booking.tourSlug);
      const maxGuests = flatPriceGuestLimit(tour);
      if (args.guests > maxGuests && args.guests > booking.guests) {
        throw new ConvexError(
          booking.guests > maxGuests
            ? `This booking already has ${booking.guests} travellers, above the ${maxGuests} that one price covers. You can lower it or keep it, but not raise it — arrange extra transport for the bigger group.`
            : `${booking.tourName} is one price for up to ${maxGuests} travellers. For a bigger group, arrange extra transport rather than raising the count here.`,
        );
      }
    }

    // Keep the rate the guest booked at. A tour sold at one price per booking
    // (Cebu City Tour, private transport, combo package) keeps that one total,
    // while every other tour follows the new group size.
    const total = priceIsFlat
      ? booking.total
      : booking.guests > 0
        ? Math.round((booking.total / booking.guests) * args.guests)
        : booking.total;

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
