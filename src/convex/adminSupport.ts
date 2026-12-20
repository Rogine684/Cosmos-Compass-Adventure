import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./guards";
import { notifyGuest } from "./notify";

/**
 * Administrator side of Customer Support: one row per guest thread, with the
 * last message and unread count, plus reply and read tracking.
 */
export const conversations = query({
  // A search finds a guest by name or email even if they never sent a message,
  // so staff can open a thread and write to them first.
  args: { search: v.optional(v.string()) },
  handler: async (ctx, { search }) => {
    await requireAdmin(ctx);
    const term = (search ?? "").trim().toLowerCase();

    // The inbox only needs recent activity, not the entire message history.
    const messages = await ctx.db
      .query("chatMessages")
      .withIndex("by_created")
      .order("desc")
      .take(400);
    const byUser = new Map<Id<"users">, typeof messages>();
    for (const message of messages) {
      const list = byUser.get(message.userId) ?? [];
      list.push(message);
      byUser.set(message.userId, list);
    }

    const rows = await Promise.all(
      Array.from(byUser.entries()).map(async ([userId, list]) => {
        const user = await ctx.db.get(userId);
        const sorted = [...list].sort((a, b) => a.createdAt - b.createdAt);
        const last = sorted[sorted.length - 1];
        return {
          userId,
          name: user?.name ?? "Guest",
          email: user?.email ?? "",
          image: user?.image ?? null,
          lastMessage:
            last?.text ||
            (last?.imageUrls?.length
              ? last.imageUrls.length > 1
                ? `${last.imageUrls.length} photos`
                : "Photo attached"
              : last?.imageUrl
                ? "Photo attached"
                : ""),
          lastAt: last?.createdAt ?? 0,
          lastFrom: last?.senderType ?? "guest",
          unread: sorted.filter(
            (row) => row.senderType === "guest" && row.status !== "read",
          ).length,
          total: sorted.length,
        };
      }),
    );

    if (term.length >= 2) {
      const known = new Set(rows.map((row) => row.userId));
      const users = await ctx.db.query("users").collect();
      const matches = users.filter((user) => {
        if (known.has(user._id)) return false;
        const name = (user.name ?? "").toLowerCase();
        const email = (user.email ?? "").toLowerCase();
        return name.includes(term) || email.includes(term);
      });
      for (const user of matches.slice(0, 25)) {
        rows.push({
          userId: user._id,
          name: user.name ?? "Guest",
          email: user.email ?? "",
          image: user.image ?? null,
          lastMessage: "No messages yet — write the first one.",
          lastAt: 0,
          lastFrom: "guest" as const,
          unread: 0,
          total: 0,
        });
      }
      // Only the guests that match the search stay in the list.
      return rows
        .filter((row) =>
          `${row.name} ${row.email}`.toLowerCase().includes(term),
        )
        .sort((a, b) => b.lastAt - a.lastAt);
    }

    return rows.sort((a, b) => b.lastAt - a.lastAt);
  },
});

/** Admin: how many guest messages are still unread across all threads. */
export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("chatMessages").collect();
    return rows.filter(
      (row) => row.senderType === "guest" && row.status !== "read",
    ).length;
  },
});

export const messages = query({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  },
});

export const reply = mutation({
  args: {
    userId: v.id("users"),
    text: v.optional(v.string()),
    imageStorageIds: v.optional(v.array(v.id("_storage"))),
    imageStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { userId, text, imageStorageIds, imageStorageId }) => {
    await requireAdmin(ctx);

    const ids = [...(imageStorageIds ?? [])];
    if (imageStorageId) ids.push(imageStorageId);
    if (ids.length > 5) {
      throw new ConvexError("You can attach up to 5 photos in one reply.");
    }

    const trimmed = (text ?? "").trim();
    if (!trimmed && ids.length === 0) {
      throw new ConvexError("Write a reply or attach photos before sending.");
    }
    if (trimmed.length > 2000) {
      throw new ConvexError("That reply is too long.");
    }

    const user = await ctx.db.get(userId);
    if (!user) throw new ConvexError("Guest not found.");

    const imageUrls: string[] = [];
    for (const id of ids) {
      const url = await ctx.storage.getUrl(id);
      if (!url) {
        throw new ConvexError("One of those photos could not be attached. Try again.");
      }
      imageUrls.push(url);
    }

    await ctx.db.insert("chatMessages", {
      userId,
      senderType: "admin",
      text: trimmed,
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      status: "sent",
      createdAt: Date.now(),
    });

    await notifyGuest(ctx, {
      userId,
      type: "message",
      title: "New message from Cosmos Compass Adventure Philippines 💬",
      body: trimmed
        ? trimmed.slice(0, 140)
        : imageUrls.length > 1
          ? `Sent you ${imageUrls.length} photos`
          : "Sent you a photo",
      link: "/profile/chat",
      tag: "support-reply",
    });

    return { ok: true };
  },
});

export const markGuestMessagesRead = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => {
    await requireAdmin(ctx);
    const rows = await ctx.db
      .query("chatMessages")
      .withIndex("by_user_created", (q) => q.eq("userId", userId))
      .collect();
    let updated = 0;
    for (const row of rows) {
      if (row.senderType === "guest" && row.status !== "read") {
        await ctx.db.patch(row._id, { status: "read" });
        updated += 1;
      }
    }
    return { updated };
  },
});

/** Admin: recent bookings, used as the new-booking notification feed. */
export const recentBookings = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("bookings").collect();
    return rows
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit ?? 25)
      .map((row) => ({
        id: row._id,
        reference: row.reference,
        guestName: row.fullName,
        email: row.email,
        phone: row.phone,
        tourName: row.tourName,
        date: row.date,
        slot: row.slot,
        guests: row.guests,
        total: row.total,
        status: row.status,
        paymentStatus: row.paymentStatus ?? "pending",
        paymentChoice: row.paymentChoice ?? "cash",
        pickup: row.pickup ?? "",
        dropoff: row.dropoff ?? "",
        notes: row.notes ?? "",
        createdAt: row.createdAt,
      }));
  },
});
