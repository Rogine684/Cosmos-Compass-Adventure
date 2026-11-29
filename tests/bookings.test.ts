import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "../src/convex/_generated/api";
import { ADMIN_EMAIL } from "../src/convex/config";
import schema from "../src/convex/schema";

const modules = import.meta.glob("../src/convex/**/*.ts");

async function setup() {
  const t = convexTest(schema, modules);
  const { adminId, guestId, guestBookingId } = await t.run(async (ctx) => {
    const adminId = await ctx.db.insert("users", { email: ADMIN_EMAIL });
    const guestId = await ctx.db.insert("users", { email: "guest@example.com" });
    const guestBookingId = await ctx.db.insert("bookings", {
      userId: guestId,
      reference: "CCA-TEST1",
      tourSlug: "cebu-city",
      tourName: "Cebu City Heritage & Skyline",
      date: "2026-12-01",
      slot: "08:00",
      guests: 2,
      total: 2 * 1850,
      fullName: "Test Guest",
      email: "guest@example.com",
      phone: "09171234567",
      status: "confirmed",
      createdAt: Date.now(),
    });
    return { adminId, guestId, guestBookingId };
  });
  return { t, adminId, guestId, guestBookingId };
}

describe("guest cancellations are blocked", () => {
  test("a guest cannot cancel their own booking", async () => {
    const { t, guestId, guestBookingId } = await setup();

    await expect(
      t
        .withIdentity({ subject: guestId })
        .mutation(api.bookings.cancel, { bookingId: guestBookingId }),
    ).rejects.toThrow(/cancelled by our team/i);

    const booking = await t.run((ctx) => ctx.db.get(guestBookingId));
    expect(booking?.status).toBe("confirmed");
  });

  test("an anonymous caller cannot cancel either", async () => {
    const { t, guestBookingId } = await setup();

    await expect(
      t.mutation(api.bookings.cancel, { bookingId: guestBookingId }),
    ).rejects.toThrow(/cancelled by our team/i);
  });
});

describe("admin booking edits", () => {
  test("non-admins cannot edit a booking", async () => {
    const { t, guestId, guestBookingId } = await setup();

    await expect(
      t.withIdentity({ subject: guestId }).mutation(api.admin.updateBooking, {
        bookingId: guestBookingId,
        guests: 4,
      }),
    ).rejects.toThrow(/Administrator access only/i);
  });

  test("admin changes date, time, guests, pickup and contact details", async () => {
    const { t, adminId, guestBookingId } = await setup();

    await t.withIdentity({ subject: adminId }).mutation(api.admin.updateBooking, {
      bookingId: guestBookingId,
      date: "2026-12-05",
      slot: "13:00",
      guests: 4,
      fullName: "Renamed Guest",
      phone: "09998887777",
      pickup: "Ayala Center Cebu",
      notes: "Picked up at the lobby",
    });

    const booking = await t.run((ctx) => ctx.db.get(guestBookingId));
    expect(booking).toMatchObject({
      date: "2026-12-05",
      slot: "13:00",
      guests: 4,
      fullName: "Renamed Guest",
      phone: "09998887777",
      pickup: "Ayala Center Cebu",
      notes: "Picked up at the lobby",
      total: 4 * 1850,
    });
  });

  test("the seat limit still applies when moving a booking", async () => {
    const { t, adminId, guestId, guestBookingId } = await setup();

    // Six seats already taken on the afternoon departure.
    await t.run((ctx) =>
      ctx.db.insert("bookings", {
        userId: guestId,
        reference: "CCA-TEST2",
        tourSlug: "cebu-city",
        tourName: "Cebu City Heritage & Skyline",
        date: "2026-12-05",
        slot: "13:00",
        guests: 6,
        total: 6 * 1850,
        fullName: "Other Guest",
        email: "other@example.com",
        phone: "09170000000",
        status: "confirmed",
        createdAt: Date.now(),
      }),
    );

    // 6 + 7 = 13 seats on a 12-seat tour, so this move is rejected.
    await expect(
      t.withIdentity({ subject: adminId }).mutation(api.admin.updateBooking, {
        bookingId: guestBookingId,
        date: "2026-12-05",
        slot: "13:00",
        guests: 7,
      }),
    ).rejects.toThrow(/Only 6 seats left/i);

    // A rejected move leaves the booking exactly as it was.
    const booking = await t.run((ctx) => ctx.db.get(guestBookingId));
    expect(booking?.date).toBe("2026-12-01");
    expect(booking?.guests).toBe(2);
  });

  test("an invalid or missing date is rejected", async () => {
    const { t, adminId, guestBookingId } = await setup();

    await expect(
      t.withIdentity({ subject: adminId }).mutation(api.admin.updateBooking, {
        bookingId: guestBookingId,
        date: "05/12/2026",
      }),
    ).rejects.toThrow(/valid activity date/i);
  });
});

describe("guest booking rows", () => {
  test("listMine only returns the signed-in guest's bookings", async () => {
    const { t, guestId, adminId } = await setup();

    const guestRows = await t
      .withIdentity({ subject: guestId })
      .query(api.bookings.listMine, {});
    expect(guestRows.map((row) => row.reference)).toEqual(["CCA-TEST1"]);

    const adminRows = await t
      .withIdentity({ subject: adminId })
      .query(api.bookings.listMine, {});
    expect(adminRows).toEqual([]);
  });
});
