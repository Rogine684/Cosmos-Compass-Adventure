import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getTour } from "./tours";
import { flatPriceGuestLimit, hasFixedTotalPrice } from "./tourCatalog";
import { ROLES } from "./schema";
import { notifyAdminDesk, notifyGuest } from "./notify";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Seats already booked for one tour on one date. */
export const availability = query({
  args: { tourSlug: v.string(), date: v.string() },
  handler: async (ctx, { tourSlug, date }) => {
    if (!DATE_PATTERN.test(date)) return 0;

    const rows = await ctx.db
      .query("bookings")
      .withIndex("by_slot", (q) => q.eq("tourSlug", tourSlug).eq("date", date))
      .collect();

    return rows
      .filter((row) => row.status !== "cancelled")
      .reduce((sum, row) => sum + row.guests, 0);
  },
});

/** Bookings belonging to the signed-in traveller, soonest first. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];

    const rows = await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return rows.sort((a, b) => {
      const byDate = a.date.localeCompare(b.date);
      return byDate !== 0 ? byDate : a.slot.localeCompare(b.slot);
    });
  },
});

function makeReference() {
  // All-numeric reference after the prefix, e.g. CCA-156728.
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += String(Math.floor(Math.random() * 10));
  }
  return `CCA-${code}`;
}

export const create = mutation({
  args: {
    tourSlug: v.string(),
    date: v.string(),
    slot: v.string(),
    guests: v.number(),
    fullName: v.string(),
    email: v.string(),
    phone: v.string(),
    pickup: v.optional(v.string()),
    dropoff: v.optional(v.string()),
    notes: v.optional(v.string()),
    paymentChoice: v.optional(v.union(v.literal("cash"), v.literal("online"))),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("Please sign in to confirm your booking.");
    }
    const user = await ctx.db.get(userId);
    if (!user || user.isAnonymous) {
      throw new ConvexError(
        "Create a guest account or log in to confirm your booking.",
      );
    }
    if (user.blocked) {
      throw new ConvexError(
        "Your account is blocked. Contact Customer Service to restore it.",
      );
    }

    const tour = await getTour(ctx, args.tourSlug);
    if (!tour || !tour.available) {
      throw new ConvexError("That tour is not open for bookings right now.");
    }

    if (!DATE_PATTERN.test(args.date)) {
      throw new ConvexError("Please choose a valid travel date.");
    }
    const earliestBookable = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    if (args.date < earliestBookable) {
      throw new ConvexError("That date has already passed. Pick another day.");
    }
    if (!TIME_PATTERN.test(args.slot)) {
      throw new ConvexError("Please choose a valid start time.");
    }
    const priceIsFlat = hasFixedTotalPrice(tour.slug);
    const guests = args.guests;
    if (!Number.isInteger(guests) || guests < 1) {
      throw new ConvexError("Please enter at least one traveller.");
    }
    // A flat price covers the group the tour's capacity is set to, so a guest
    // can never book more travellers than that for the one price.
    const maxGuests = flatPriceGuestLimit(tour);
    if (priceIsFlat && guests > maxGuests) {
      throw new ConvexError(
        `${tour.name} is one price for up to ${maxGuests} travellers. Message us if your group is bigger and we will arrange it for you.`,
      );
    }
    // A tour on promotion is booked at the promo price, so the discount the
    // guest saw on the card is what the booking, payments and admin panel show.
    const unitPrice =
      tour.discountPrice && tour.discountPrice > 0
        ? tour.discountPrice
        : tour.price;
    const total = priceIsFlat ? unitPrice : unitPrice * guests;

    const fullName = args.fullName.trim();
    const email = args.email.trim();
    const phone = args.phone.trim();
    if (fullName.length < 2) {
      throw new ConvexError("Please enter the lead traveller's full name.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ConvexError("Please enter a valid email address.");
    }
    if (phone.replace(/\D/g, "").length < 7) {
      throw new ConvexError("Please enter a reachable phone number.");
    }
    const pickup = args.pickup?.trim() ?? "";
    const dropoff = args.dropoff?.trim() ?? "";

    const bookingId = await ctx.db.insert("bookings", {
      userId,
      reference: makeReference(),
      tourSlug: tour.slug,
      tourName: tour.name,
      date: args.date,
      slot: args.slot,
      guests,
      total,
      fullName,
      email,
      phone,
      pickup: pickup || undefined,
      dropoff: dropoff || undefined,
      notes: args.notes?.trim() || undefined,
      status: "pending",
      paymentStatus: "pending",
      paymentChoice: args.paymentChoice ?? "cash",
      createdAt: Date.now(),
    });

    const booking = await ctx.db.get(bookingId);

    await notifyGuest(ctx, {
      userId,
      type: "booking",
      title: `Booking ${booking!.reference} received`,
      body: `${tour.name} on ${args.date} at ${args.slot}. ${guests} guest${guests === 1 ? "" : "s"}. Total ${total} PHP.`,
      link: "/profile/bookings",
      tag: `booking-${bookingId}`,
    });

    // The operations desk has to confirm every reservation, so it gets its own
    // alert for each new booking.
    await notifyAdminDesk(ctx, {
      title: `New booking ${booking!.reference} needs confirmation`,
      body: `${fullName} booked ${tour.name} on ${args.date} at ${args.slot} for ${guests} guest${guests === 1 ? "" : "s"} (${total} PHP).${pickup ? ` Pickup: ${pickup}.` : ""}${dropoff ? ` Drop-off: ${dropoff}.` : ""}`,
      link: "/admin/bookings",
      tag: `admin-booking-${bookingId}`,
    });

    // Temporary trace so we can see which gate a failed submit hit.
    console.log(
      "[booking.create]",
      "trace:",
      "auth_ok,user_ok,blocked_ok,tour_ok,date_ok,slot_ok,fields_ok,inserted",
      "reference:",
      booking!.reference,
      "tour:",
      tour.slug,
      "date:",
      args.date,
      "slot:",
      args.slot,
      "guests:",
      guests,
      "total:",
      total,
    );

    return booking!;
  },
});

export const cancel = mutation({
  args: { bookingId: v.id("bookings") },
  handler: async () => {
    // Guests cannot cancel on their own: changes and cancellations are handled
    // by the team so seats are released only after confirmation.
    throw new ConvexError(
      "Bookings can only be cancelled by our team. Message Customer Service and we will take care of it.",
    );
  },
});

export const complete = mutation({
  args: { bookingId: v.id("bookings") },
  handler: async (ctx, { bookingId }) => {
    const supervisor = await getAuthUserId(ctx);
    if (supervisor === null) {
      throw new ConvexError(
        "Only signed-in administrators can mark bookings complete.",
      );
    }

    const user = await ctx.db.get(supervisor);
    if (!user || user.role !== ROLES.ADMIN) {
      throw new ConvexError("Only administrators can mark bookings complete.");
    }

    const booking = await ctx.db.get(bookingId);
    if (!booking) {
      throw new ConvexError("We couldn't find that booking.");
    }
    if (booking.status === "complete") return booking;

    await ctx.db.patch(bookingId, { status: "complete" });

    // Invite the guest back to My Bookings, where the trip is congratulated and
    // a review of the experience can be left.
    await notifyGuest(ctx, {
      userId: booking.userId,
      type: "review",
      title: `You completed the ${booking.tourName} adventure`,
      body: `Thank you for travelling with Cosmos Compass Adventure Philippines. We would love to hear how your ${booking.tourName} experience went — leave a review in My Bookings.`,
      link: "/profile/bookings",
      tag: `review-${bookingId}`,
    });

    return (await ctx.db.get(bookingId))!;
  },
});
