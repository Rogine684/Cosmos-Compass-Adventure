import { internalMutation } from "./_generated/server";
import { manilaToday } from "./badges";
import { notifyAdminDesk, notifyGuest } from "./notify";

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
        title: `Your ${booking.tourName} tour is today`,
        body: `Departure ${booking.slot}. Keep reference ${booking.reference} handy and be at your pickup point a few minutes early.`,
        link: "/profile/bookings",
        tag: `today-${booking._id}`,
      });
    }

    const guests = live.reduce((total, booking) => total + booking.guests, 0);
    await notifyAdminDesk(ctx, {
      title: live.length
        ? `${guests} guest${guests === 1 ? "" : "s"} travelling today`
        : "No trips scheduled today",
      body: live.length
        ? `${live.length} trip${live.length === 1 ? "" : "s"} on the calendar for ${today}. Open Upcoming Trips for the manifest.`
        : "Nothing on the calendar for today.",
      link: "/admin/upcoming-trips",
      tag: "admin-daily-digest",
    });

    return { trips: live.length, guests };
  },
});
