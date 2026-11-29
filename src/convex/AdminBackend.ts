import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { ADMIN_EMAIL } from "./config";
import { notifyGuest } from "./notify";

const paymentStatusValidator = v.union(
  v.literal("unpaid"),
  v.literal("pending"),
  v.literal("paid"),
  v.literal("paid_online"),
  v.literal("partial"),
  v.literal("refunded"),
  // Payment methods used to be offered as statuses. Accept them from older
  // admin tabs and fold them into "paid_online" below.
  v.literal("paid_via_gcash"),
  v.literal("paid_via_maya"),
  v.literal("paid_via_paypal"),
  v.literal("paid_via_bank_transfer")
);

const onlineMethodLabels: Record<string, string> = {
  paid_via_gcash: "GCash",
  paid_via_maya: "Maya",
  paid_via_paypal: "PayPal",
  paid_via_bank_transfer: "Bank Transfer",
};

/**
 * The admin screen may send the method either as the old option key
 * ("paid_via_gcash") or already normalised ("paid_online" + method "GCash").
 * Either way the booking must remember which wallet or bank was used.
 */
function onlineMethodFromLabel(method?: string) {
  if (!method) return undefined;
  const wanted = method.trim().toLowerCase();
  return Object.values(onlineMethodLabels).find(
    (label) => label.toLowerCase() === wanted,
  );
}

const SETTLED_STATUSES = ["paid", "paid_online"];

type StoredPaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "paid_online"
  | "partial"
  | "refunded";

async function requireAdmin(ctx: MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError("Sign in to open the admin portal.");
  }
  const user = await ctx.db.get(userId);
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    throw new ConvexError("Administrator access only.");
  }
  return user;
}

export const getUser = query({
  args: { slug: v.string() },
  handler: async (_ctx, args) => {
    return {
      slug: args.slug,
      name: "Admin user",
    };
  },
});

export const setPaymentStatus = mutation({
  args: {
    bookingId: v.id("bookings"),
    status: paymentStatusValidator,
    amountPaid: v.number(),
    remainingBalance: v.number(),
    method: v.string(),
    paidDate: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const booking = await ctx.db.get(args.bookingId);
    if (!booking) {
      throw new ConvexError("That booking no longer exists.");
    }

    const viaMethod = onlineMethodLabels[args.status];
    const status = (viaMethod ? "paid_online" : args.status) as StoredPaymentStatus;
    const settled = SETTLED_STATUSES.includes(status);
    const total = booking.total;
    const method = viaMethod ?? args.method;
    // Named method for the guest's badge, e.g. "GCash" (never "Online Payment").
    const specificMethod = viaMethod ?? onlineMethodFromLabel(args.method);

    const previousPaymentStatus = booking.paymentStatus ?? "unpaid";

    // Mirror the payment onto the booking itself: the guest's booking card and
    // payment record read the booking, so they update the moment this lands.
    await ctx.db.patch(args.bookingId, {
      paymentStatus: status,
      amountPaid: settled ? total : 0,
      ...(settled
        ? { paymentMethod: specificMethod, paidAt: args.paidDate }
        : { paymentMethod: undefined, paidAt: undefined }),
    });
    await ctx.db.insert("payments", {
      bookingId: args.bookingId,
      reference: booking.reference,
      amountPaid: settled ? total : args.amountPaid,
      remainingBalance: settled ? 0 : args.remainingBalance,
      amountPaidBy: admin.name ?? admin.email ?? "Administrator",
      paymentMethod: method,
      paymentDate: args.paidDate,
      status,
      notes: viaMethod ? `Paid via ${viaMethod}` : args.notes,
      createdAt: Date.now(),
    });

    // Push the change to the guest's notifications page as well, otherwise a
    // verified payment or refund is silent until they open Payment Records.
    if (previousPaymentStatus !== status) {
      const recorded = settled ? total : args.amountPaid;
      await notifyGuest(ctx, {
        userId: booking.userId,
        type: settled ? "payment" : "payment_update",
        title: settled
          ? `Payment received for ${booking.reference}`
          : `Payment update for ${booking.reference}`,
        body: settled
          ? `We recorded ₱${recorded.toLocaleString("en-PH")} via ${specificMethod ?? method} for ${booking.tourName} on ${booking.date}. You are all set.`
          : `Your payment for ${booking.tourName} on ${booking.date} is now ${status.replace(/_/g, " ")}. Recorded amount: ₱${recorded.toLocaleString("en-PH")}.`,
        link: "/profile/payments",
        tag: `payment-${args.bookingId}`,
      });
    }

    return { ok: true as const };
  },
});

export const broadcastNotification = mutation({
  args: {
    type: v.string(),
    title: v.string(),
    body: v.string(),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const users = await ctx.db.query("users").collect();
    const guests = users.filter((user) => !user.isAnonymous);
    const createdAt = Date.now();

    for (const guest of guests) {
      await notifyGuest(ctx, {
        userId: guest._id,
        type: args.type,
        title: args.title,
        body: args.body,
        link: args.link,
        tag: `announcement-${createdAt}`,
      });
    }

    return { sentTo: guests.length };
  },
});

type RequestLike = {
  headers?: Record<string, string | undefined>;
  url?: string;
};

function asRequest(value: unknown): RequestLike | null {
  if (typeof value !== "object" || value === null) return null;
  const obj = value as Record<string, unknown>;
  if ("headers" in obj && typeof obj.headers === "object" && obj.headers !== null) {
    const headers = obj.headers as Record<string, unknown>;
    if (typeof headers === "object" && headers !== null) {
      return {
        headers: Object.fromEntries(
          Object.entries(headers as Record<string, unknown>).filter(
            ([, v]) => typeof v === "string"
          )
        ) as Record<string, string | undefined>,
        url: typeof obj.url === "string" ? obj.url : undefined,
      };
    }
  }
  return null;
}

export async function getUserRaw(body: unknown) {
  const request = asRequest(body);
  if (!request) {
    return { ok: false as const };
  }
  return {
    ok: true as const,
    headers: request.headers,
    url: request.url,
  };
}
