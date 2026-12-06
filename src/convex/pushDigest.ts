import { internalMutation } from "./_generated/server";
import { manilaToday } from "./badges";
import { notifyAdminDesk, notifyGuest } from "./notify";

/** Tour dates are Philippine calendar dates, so "tomorrow" follows Manila too. */
function manilaTomorrow() {
  return manilaToday(Date.now() + 86_400_000);
}

function pickupNote(pickup?: string) {
  return pickup ? ` Pickup: ${pickup}.` : "";
}

/**
 * Morning digest: every guest travelling today gets a "your tour is today"
 * alert, and the admin desk gets the day's guest count.
 */
export const dailyTourDigest = internalMutation({
  args: {},
  handler: async (ctx) => {
    const today = manilaToday();

    const bookings = await ctx.db
      .query("bookings")
      .withIndex("by_date", (q) => q.eq("date", today))
      .collect();
    const live = bookings.filter((booking) => booking.status !== "cancelled");

    for (const booking of live) {
      await notifyGuest(ctx, {
        userId: booking.userId,
        type: "reminder",
        title: `Today's the day: ${booking.tourName} 🌴`,
        body: `Departure is at ${booking.slot}.${pickupNote(booking.pickup)} Please be at your pickup point a few minutes early and keep reference ${booking.reference} handy. Have an amazing trip!`,
        link: "/profile/bookings",
        tag: `today-${booking._id}`,
      });
    }

    const guests = live.reduce((total, booking) => total + booking.guests, 0);
    await notifyAdminDesk(ctx, {
      title: live.length
        ? `Admin · ${guests} guest${guests === 1 ? "" : "s"} travelling today`
        : "Admin · No trips scheduled today",
      body: live.length
        ? `${live.length} trip${live.length === 1 ? "" : "s"} on the calendar for ${today}. Open Upcoming Trips for the manifest.`
        : "Nothing on the calendar for today.",
      link: "/admin/upcoming-trips",
      tag: "admin-daily-digest",
    });

    return { trips: live.length, guests };
  },
});

/**
 * Day-before digest, early afternoon in Manila: one warm reminder for every
 * guest travelling tomorrow, so they can pack and plan the night before.
 */
export const tomorrowTourDigest = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tomorrow = manilaTomorrow();

    const bookings = await ctx.db
      .query("bookings")
      .withIndex("by_date", (q) => q.eq("date", tomorrow))
      .collect();
    const live = bookings.filter((booking) => booking.status !== "cancelled");

    for (const booking of live) {
      await notifyGuest(ctx, {
        userId: booking.userId,
        type: "reminder",
        title: `Tomorrow: your ${booking.tourName} adventure 🌅`,
        body: `You are all set for ${booking.date} at ${booking.slot}.${pickupNote(booking.pickup)} Keep reference ${booking.reference} handy, get a good night's rest, and we will see you tomorrow.`,
        link: "/profile/bookings",
        tag: `tomorrow-${booking._id}`,
      });
    }

    const guests = live.reduce((total, booking) => total + booking.guests, 0);
    await notifyAdminDesk(ctx, {
      title: live.length
        ? `Admin · ${guests} guest${guests === 1 ? "" : "s"} travelling tomorrow`
        : "Admin · No trips scheduled tomorrow",
      body: live.length
        ? `${live.length} trip${live.length === 1 ? "" : "s"} on the calendar for ${tomorrow}. Worth a quick check of pickups and guides.`
        : "Nothing on the calendar for tomorrow.",
      link: "/admin/upcoming-trips",
      tag: "admin-tomorrow-digest",
    });

    return { trips: live.length, guests };
  },
});
