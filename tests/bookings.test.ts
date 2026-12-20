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
        date: "2026-12-05",
        slot: "13:00",
        guests: 4,
        fullName: "Test Guest",
        phone: "09171234567",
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
      // The Cebu City Tour is priced per traveller, so four travellers pay
      // four times the rate the guest booked at.
      total: 4 * 1850,
    });
  });

  test("a per-guest tour follows the new group size", async () => {
    const { t, adminId, guestId } = await setup();

    const bookingId = await t.run((ctx) =>
      ctx.db.insert("bookings", {
        userId: guestId,
        reference: "CCA-TEST3",
        tourSlug: "moalboal",
        tourName: "Moalboal Snorkeling Adventure",
        date: "2026-12-02",
        slot: "06:00",
        guests: 2,
        total: 2 * 2400,
        fullName: "Offer Guest",
        email: "guest@example.com",
        phone: "09171234567",
        status: "confirmed",
        createdAt: Date.now(),
      }),
    );

    await t
      .withIdentity({ subject: adminId })
      .mutation(api.admin.updateBooking, {
        bookingId,
        date: "2026-12-02",
        slot: "06:00",
        guests: 4,
        fullName: "Offer Guest",
        phone: "09171234567",
      });

    const booking = await t.run((ctx) => ctx.db.get(bookingId));
    // The rate the guest booked at is kept, now for four travellers.
    expect(booking).toMatchObject({ guests: 4, total: 4 * 2400 });
  });

  test("moving a booking leaves other bookings on that slot alone", async () => {
    const { t, adminId, guestId, guestBookingId } = await setup();

    // Six travellers already on the afternoon departure.
    const otherId = await t.run((ctx) =>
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

    await t
      .withIdentity({ subject: adminId })
      .mutation(api.admin.updateBooking, {
        bookingId: guestBookingId,
        date: "2026-12-05",
        slot: "13:00",
        guests: 7,
        fullName: "Test Guest",
        phone: "09171234567",
      });

    const moved = await t.run((ctx) => ctx.db.get(guestBookingId));
    expect(moved).toMatchObject({
      date: "2026-12-05",
      slot: "13:00",
      guests: 7,
      total: 7 * 1850,
    });

    const other = await t.run((ctx) => ctx.db.get(otherId));
    expect(other).toMatchObject({ guests: 6, total: 6 * 1850 });
  });

  test("staff can raise a flat-price booking above its capacity", async () => {
    const { t, adminId, guestId } = await setup();

    const bookingId = await t.run((ctx) =>
      ctx.db.insert("bookings", {
        userId: guestId,
        reference: "CCA-VAN1",
        tourSlug: "private-transport",
        tourName: "Private Transportation",
        date: "2026-12-02",
        slot: "05:00",
        guests: 4,
        total: 4500,
        fullName: "Van Guest",
        email: "guest@example.com",
        phone: "09171234567",
        status: "confirmed",
        createdAt: Date.now(),
      }),
    );

    // The desk can take a bigger group and arrange extra transport. The one
    // price for the offer stays as booked.
    const raised = await t
      .withIdentity({ subject: adminId })
      .mutation(api.admin.updateBooking, {
        bookingId,
        date: "2026-12-05",
        slot: "13:00",
        guests: 30,
        fullName: "Van Guest",
        phone: "09171234567",
      });

    expect(raised).toMatchObject({ guests: 30, total: 4500 });

    const booking = await t.run((ctx) => ctx.db.get(bookingId));
    expect(booking?.guests).toBe(30);
    expect(booking?.total).toBe(4500);
  });

  test("an over-capacity booking can still have its details fixed", async () => {
    const { t, adminId, guestId } = await setup();

    const bookingId = await t.run((ctx) =>
      ctx.db.insert("bookings", {
        userId: guestId,
        reference: "CCA-OVERCAP",
        tourSlug: "private-transport",
        tourName: "Private Transportation",
        date: "2026-12-02",
        slot: "08:00",
        guests: 20,
        total: 4500,
        fullName: "Big Group",
        email: "guest@example.com",
        phone: "09171234567",
        status: "confirmed",
        createdAt: Date.now(),
      }),
    );

    // The phone number can still be corrected while the count stays as booked.
    await t
      .withIdentity({ subject: adminId })
      .mutation(api.admin.updateBooking, {
        bookingId,
        date: "2026-12-02",
        slot: "08:00",
        guests: 20,
        fullName: "Big Group",
        phone: "09998887777",
      });

    let booking = await t.run((ctx) => ctx.db.get(bookingId));
    expect(booking).toMatchObject({ phone: "09998887777", guests: 20 });

    // Bringing the group back inside the cap is allowed.
    await t
      .withIdentity({ subject: adminId })
      .mutation(api.admin.updateBooking, {
        bookingId,
        date: "2026-12-02",
        slot: "08:00",
        guests: 12,
        fullName: "Big Group",
        phone: "09998887777",
      });
    booking = await t.run((ctx) => ctx.db.get(bookingId));
    expect(booking?.guests).toBe(12);

    // It can grow past the cap too, since the desk sorts out extra transport.
    await t.withIdentity({ subject: adminId }).mutation(api.admin.updateBooking, {
      bookingId,
      date: "2026-12-02",
      slot: "08:00",
      guests: 25,
      fullName: "Big Group",
      phone: "09998887777",
    });
    booking = await t.run((ctx) => ctx.db.get(bookingId));
    expect(booking?.guests).toBe(25);
    expect(booking?.total).toBe(4500);
  });

  test("an invalid date is rejected and the booking is untouched", async () => {
    const { t, adminId, guestBookingId } = await setup();

    await expect(
      t.withIdentity({ subject: adminId }).mutation(api.admin.updateBooking, {
        bookingId: guestBookingId,
        date: "05/12/2026",
        slot: "13:00",
        guests: 2,
        fullName: "Test Guest",
        phone: "09171234567",
      }),
    ).rejects.toThrow(/valid activity date/i);

    const booking = await t.run((ctx) => ctx.db.get(guestBookingId));
    expect(booking?.date).toBe("2026-12-01");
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

describe("booking prices", () => {
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const draft = (tourSlug: string, guests: number, slot = "08:00") => ({
    tourSlug,
    date: tomorrow,
    slot,
    guests,
    fullName: "Test Guest",
    email: "guest@example.com",
    phone: "09171234567",
    paymentChoice: "cash" as const,
  });

  test("private transport is one price for the tour's capacity", async () => {
    const { t, guestId } = await setup();

    // The guest asks for 4 travellers on a 12-seat van: the booking records the
    // tour's capacity and the one flat price.
    const created = await t
      .withIdentity({ subject: guestId })
      .mutation(api.bookings.create, draft("private-transport", 4, "05:00"));

    expect(created).toMatchObject({ guests: 12, total: 4500 });
  });

  test("the Cebu City Tour charges every traveller the tour price", async () => {
    const { t, guestId } = await setup();

    const created = await t
      .withIdentity({ subject: guestId })
      .mutation(api.bookings.create, draft("cebu-city", 4));

    // The catalog price for the Cebu City Tour is 1850 per traveller.
    expect(created).toMatchObject({ guests: 4, total: 4 * 1850 });
  });

  test("a per-guest tour takes more travellers than its capacity note", async () => {
    const { t, guestId } = await setup();

    // The capacity of 12 is what the operator set for the tour; the guest may
    // still book a bigger group up to 999 travellers.
    const created = await t
      .withIdentity({ subject: guestId })
      .mutation(api.bookings.create, draft("cebu-city", 30));

    expect(created).toMatchObject({ guests: 30, total: 30 * 1850 });
  });

  test("one booking stops at 999 travellers", async () => {
    const { t, guestId } = await setup();

    await expect(
      t
        .withIdentity({ subject: guestId })
        .mutation(api.bookings.create, draft("cebu-city", 1000)),
    ).rejects.toThrow(/up to 999 travellers/i);
  });

  test("a per-traveller tour keeps the guest's own count", async () => {
    const { t, guestId } = await setup();

    const created = await t
      .withIdentity({ subject: guestId })
      .mutation(api.bookings.create, draft("moalboal", 8, "06:00"));

    // The catalog price for Moalboal is 2450 per traveller.
    expect(created).toMatchObject({ guests: 8, total: 8 * 2450 });
  });

  test("a per-traveller booking needs at least one traveller", async () => {
    const { t, guestId } = await setup();

    await expect(
      t
        .withIdentity({ subject: guestId })
        .mutation(api.bookings.create, draft("moalboal", 0, "06:00")),
    ).rejects.toThrow(/at least one traveller/i);
  });
});
