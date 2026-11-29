import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { ADMIN_EMAIL } from "./config";

type GuestAlert = {
  userId: Id<"users">;
  type: string;
  title: string;
  body: string;
  link?: string;
  tag?: string;
};

/**
 * Store a notification for the guest and push it to their phone. Every guest
 * facing event goes through here so the notification page, the floating badge
 * and the OS notification bar can never disagree.
 */
export async function notifyGuest(ctx: MutationCtx, alert: GuestAlert) {
  const id = await ctx.db.insert("notifications", {
    userId: alert.userId,
    type: alert.type,
    title: alert.title,
    body: alert.body,
    link: alert.link,
    read: false,
    createdAt: Date.now(),
  });

  await ctx.scheduler.runAfter(0, internal.pushSend.sendToUser, {
    userId: alert.userId,
    title: alert.title,
    body: alert.body,
    link: alert.link ?? "/profile/notifications",
    tag: alert.tag ?? alert.type,
  });

  return id;
}

/**
 * Alerts for the operations console. These are not stored in the guest
 * notifications table — the admin badge counts real work (bookings to confirm,
 * guests travelling today) — so this only pushes to the admin's devices.
 */
export async function notifyAdminDesk(
  ctx: MutationCtx,
  alert: { title: string; body: string; link?: string; tag?: string },
) {
  const admins = (await ctx.db.query("users").collect()).filter(
    (user) => user.email?.toLowerCase() === ADMIN_EMAIL,
  );

  for (const admin of admins) {
    await ctx.scheduler.runAfter(0, internal.pushSend.sendToUser, {
      userId: admin._id,
      title: alert.title,
      body: alert.body,
      link: alert.link ?? "/admin/notifications",
      tag: alert.tag ?? "admin-desk",
    });
  }
}
