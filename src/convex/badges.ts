import { getAuthUserId } from "@convex-dev/auth/server";
import { query } from "./_generated/server";
import { ADMIN_EMAIL } from "./config";

/** Tour dates are stored as YYYY-MM-DD in Philippine time (UTC+8). */
export function manilaToday(now = Date.now()) {
  return new Date(now + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * One query feeds the floating badge for both roles:
 *  - guests: unread notifications + unread support replies
 *  - admin: bookings waiting for confirmation + unread guest messages + trips today
 */
export const overview = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    const today = manilaToday();

    if (user.email?.toLowerCase() === ADMIN_EMAIL) {
      const bookings = await ctx.db.query("bookings").collect();
      const pendingBookings = bookings.filter(
        (booking) => booking.status === "pending",
      ).length;
      const todaysBookings = bookings.filter(
        (booking) => booking.date === today && booking.status !== "cancelled",
      );
      const todayGuests = todaysBookings.reduce(
        (total, booking) => total + booking.guests,
        0,
      );

      const messages = await ctx.db.query("chatMessages").collect();
      const unreadMessages = messages.filter(
        (message) =>
          message.senderType === "guest" && message.status !== "read",
      ).length;

      return {
        role: "admin" as const,
        total: pendingBookings + todayGuests + unreadMessages,
        unreadNotifications: 0,
        unreadMessages,
        pendingBookings,
        todayBookings: todaysBookings.length,
        todayGuests,
      };
    }

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", userId).eq("read", false),
      )
      .collect();

    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();
    const unreadMessages = messages.filter(
      (message) => message.senderType === "admin" && message.status !== "read",
    ).length;

    const myBookings = await ctx.db
      .query("bookings")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    const todaysTours = myBookings.filter(
      (booking) => booking.date === today && booking.status !== "cancelled",
    ).length;

    return {
      role: "guest" as const,
      total: notifications.length + unreadMessages,
      unreadNotifications: notifications.length,
      unreadMessages,
      pendingBookings: 0,
      todayBookings: todaysTours,
      todayGuests: 0,
    };
  },
});
