import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { requireAdmin } from "./guards";
import { TOURS } from "./tourCatalogData";
import {
  isTourSlug,
  tourAreaRank,
  type Tour,
} from "./tourCatalog";
// The bundled catalogue lives in its own module so the browser bundle never
// carries the catalogue's own prices; only the backend reads it.

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * The tour catalog guests and the backend actually use: the bundled defaults
 * with any administrator overrides applied. Prices shown to guests and the
 * price written into a booking both come from here, so a price change in the
 * admin portal is reflected immediately without touching old bookings.
 */
export async function getTours(ctx: QueryCtx): Promise<Tour[]> {
  const overrides = await ctx.db.query("tours").collect();
  const bySlug = new Map(overrides.map((row) => [row.slug, row]));
  const deleted = new Set(
    overrides.filter((row) => row.deleted).map((row) => row.slug),
  );

  const merged = TOURS.filter((base) => !deleted.has(base.slug)).map((base) => {
    const override = bySlug.get(base.slug);
    if (!override) return base;
    return {
      ...base,
      name: override.name ?? base.name,
      shortName: override.shortName ?? base.shortName,
      price: override.price ?? base.price,
      tagline: override.tagline ?? base.tagline,
      description: override.description ?? base.description,
      includes: override.includes ?? base.includes,
      excludes: override.excludes ?? base.excludes,
      photo: override.photo ?? base.photo,
      region: override.region ?? base.region,
      duration: override.duration ?? base.duration,
      departure: override.departure ?? base.departure,
      highlights: override.highlights ?? base.highlights,
      slots: override.slots ?? base.slots,
      gallery: override.gallery ?? base.gallery,
      capacity: override.capacity ?? base.capacity,
      capacityLabel: override.capacityLabel ?? base.capacityLabel,
      groupLabel: override.groupLabel ?? base.groupLabel,
      available: override.available ?? base.available,
      visible: override.visible ?? base.visible,
      category: override.category ?? base.category,
      pickupLocation: override.pickupLocation ?? base.pickupLocation,
      additionalFees: override.additionalFees ?? base.additionalFees,
      discountPrice: override.discountPrice ?? base.discountPrice,
      deposit: override.deposit ?? base.deposit,
      bring: override.bring ?? base.bring,
      wear: override.wear ?? base.wear,
      reminders: override.reminders ?? base.reminders,
      healthSafety: override.healthSafety ?? base.healthSafety,
      ageRestrictions: override.ageRestrictions ?? base.ageRestrictions,
      cancellationPolicy:
        override.cancellationPolicy ?? base.cancellationPolicy,
      refundPolicy: override.refundPolicy ?? base.refundPolicy,
      weatherPolicy: override.weatherPolicy ?? base.weatherPolicy,
      additionalNotes: override.additionalNotes ?? base.additionalNotes,
      requireGuestInfo: override.requireGuestInfo ?? base.requireGuestInfo,
      confirmationSettings:
        override.confirmationSettings ?? base.confirmationSettings,
      bookingAvailability:
        override.bookingAvailability ?? base.bookingAvailability,
      bookingLimitPerReservation:
        override.bookingLimitPerReservation ?? base.bookingLimitPerReservation,
      specialInstructions:
        override.specialInstructions ?? base.specialInstructions,
    };
  });

  // Tours created in the admin portal live only in the database. They are
  // placed in the collection next to the bundled tour they belong with (a new
  // Moalboal tour lands in the Moalboal area) instead of being appended after
  // the last offer on the page.
  const catalogSlugs = new Set(TOURS.map((tour) => tour.slug));
  const added = overrides
    .filter((row) => !catalogSlugs.has(row.slug) && !row.deleted)
    .sort((a, b) => (a.updatedAt ?? 0) - (b.updatedAt ?? 0))
    .map<Tour>((row) => ({
      slug: row.slug,
      name: row.name ?? row.slug,
      shortName: row.shortName ?? row.name ?? row.slug,
      region: row.region ?? "Cebu",
      duration: row.duration ?? "Day tour",
      departure: row.departure ?? "Morning",
      price: row.price ?? 0,
      rating: 0,
      reviews: 0,
      capacity: row.capacity ?? 12,
      capacityLabel: row.capacityLabel,
      groupLabel: row.groupLabel,
      slots: row.slots?.length ? row.slots : ["08:00"],
      tagline: row.tagline ?? "",
      description: row.description ?? "",
      highlights: row.highlights ?? [],
      includes: row.includes ?? [],
      excludes: row.excludes ?? [],
      meetingPoint: row.meetingPoint ?? "",
      // Photos are only shown once an administrator attaches them to the tour
      // in its own editor — nothing is picked up automatically.
      photo: row.photo ?? "",
      gallery: row.gallery ?? [],
      available: row.available ?? true,
      visible: row.visible ?? true,
      category: row.category,
      pickupLocation: row.pickupLocation,
      additionalFees: row.additionalFees,
      discountPrice: row.discountPrice,
      deposit: row.deposit,
      bring: row.bring,
      wear: row.wear,
      reminders: row.reminders,
      healthSafety: row.healthSafety,
      ageRestrictions: row.ageRestrictions,
      cancellationPolicy: row.cancellationPolicy,
      refundPolicy: row.refundPolicy,
      weatherPolicy: row.weatherPolicy,
      additionalNotes: row.additionalNotes,
      requireGuestInfo: row.requireGuestInfo,
      confirmationSettings: row.confirmationSettings,
      bookingAvailability: row.bookingAvailability,
      bookingLimitPerReservation: row.bookingLimitPerReservation,
      specialInstructions: row.specialInstructions,
    }));

  // Words that say nothing about which part of Cebu a tour belongs to.
  const IGNORED = new Set([
    "tour",
    "tours",
    "trip",
    "day",
    "days",
    "cebu",
    "private",
    "package",
    "combo",
    "transport",
    "transportation",
    "island",
    "islands",
    "hopping",
    "and",
    "the",
    "with",
  ]);

  const keywords = (value: string | undefined) =>
    (value ?? "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 3 && !IGNORED.has(word));

  // Where a tour should sit: right after the tour it shares a place with.
  function placementIndex(list: Tour[], tour: Tour) {
    const own = new Set([
      ...keywords(tour.name),
      ...keywords(tour.region),
      ...keywords(tour.category),
    ]);
    if (own.size === 0) return list.length;

    let bestIndex = list.length;
    let bestScore = 0;
    list.forEach((candidate, index) => {
      const shared = [
        ...keywords(candidate.name),
        ...keywords(candidate.shortName),
        ...keywords(candidate.region),
        ...keywords(candidate.category),
      ].filter((word) => own.has(word)).length;
      const regionMatch =
        (candidate.region ?? "").toLowerCase() ===
        (tour.region ?? "").toLowerCase();
      const score = shared * 2 + (regionMatch ? 3 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index + 1;
      }
    });

    return bestIndex;
  }

  const ordered = [...merged];
  for (const tour of added) {
    const index = placementIndex(ordered, tour);
    ordered.splice(index, 0, tour);
  }

  // The page always follows the same area sequence — Cebu City, Moalboal,
  // Badian, Oslob, Bohol, Siquijor, Negros, Combo, Private Transportation —
  // so a tour that was deleted and added again lands back inside its own area
  // instead of dropping to the bottom of the page. The position saved from the
  // admin portal orders the tours that share an area.
  const positioned = ordered.map((tour, index) => ({
    tour,
    index,
    rank: tourAreaRank(tour),
    position: bySlug.get(tour.slug)?.sortOrder,
  }));
  positioned.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    const aPosition = a.position ?? Number.POSITIVE_INFINITY;
    const bPosition = b.position ?? Number.POSITIVE_INFINITY;
    if (aPosition !== bPosition) return aPosition - bPosition;
    return a.index - b.index;
  });

  // Older tours were saved with an automatic "Short" suffix on their label
  // ("Moalboal Free Diving Short"). Strip it on the way out so every listing
  // and editor shows the real tour name, and the next save stores it clean.
  return positioned.map((row) => ({
    ...row.tour,
    shortName: cleanShortName(row.tour.shortName, row.tour.name),
  }));
}

function cleanShortName(value: string | undefined, fallback: string) {
  const cleaned = (value ?? "").replace(/\s+short$/i, "").trim();
  return cleaned || fallback;
}

export async function getTour(ctx: QueryCtx, slug: string) {
  const tours = await getTours(ctx);
  return tours.find((tour) => tour.slug === slug) ?? null;
}

/**
 * The same tour, with every price field removed, for a visitor who is not
 * signed in. Guest browsing stays open — name, photos, description and region
 * are all kept — but no real price is ever sent to the browser, so it cannot
 * be read from the page, the network response or the app's data.
 */
function withoutPrices(tour: Tour): Tour {
  return {
    ...tour,
    price: 0,
    discountPrice: undefined,
    additionalFees: undefined,
    deposit: undefined,
    priceHidden: true,
  };
}

/**
 * Public: the tours on offer, with the live prices and photos. A tour the
 * administrator hid ("Hidden" in the admin portal) is not offered to anyone —
 * it disappears from the homepage, the categories, the search, the footer and
 * the booking form — and only the administrator's own portal still receives
 * it, so it can be published again.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const tours = await getTours(ctx);
    // Hidden tours are hidden everywhere a guest or a customer can look —
    // including the administrator's own signed-in preview of the public site.
    // The admin portal reads adminList instead, so management still works.
    const offered = tours.filter((tour) => tour.visible !== false);
    const viewerId = await getAuthUserId(ctx);
    return viewerId ? offered : offered.map(withoutPrices);
  },
});

/**
 * Admin: the whole catalogue, hidden tours included, for the admin portal
 * only. Its visibility toggle reads this so a hidden tour can be published
 * again.
 */
export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await getTours(ctx);
  },
});

/** Public: one tour for its detail page. */
export const get = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const tour = await getTour(ctx, slug);
    if (!tour) return null;
    // A hidden tour has no public detail page at all, not even for the
    // administrator's signed-in preview; adminGet serves the editor instead.
    if (tour.visible === false) return null;
    const viewerId = await getAuthUserId(ctx);
    return viewerId ? tour : withoutPrices(tour);
  },
});

/** Admin: one tour, hidden ones included, for the tour editor. */
export const adminGet = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireAdmin(ctx);
    return await getTour(ctx, slug);
  },
});

/**
 * Admin: create a brand-new tour. The slug is generated from the name and
 * must be unique across both the bundled catalog and the tours table.
 */
export const create = mutation({
  args: {
    name: v.string(),
    shortName: v.string(),
    price: v.number(),
    capacity: v.number(),
    capacityLabel: v.optional(v.string()),
    groupLabel: v.optional(v.string()),
    region: v.optional(v.string()),
    duration: v.optional(v.string()),
    departure: v.optional(v.string()),
    description: v.optional(v.string()),
    tagline: v.optional(v.string()),
    highlights: v.optional(v.array(v.string())),
    photo: v.optional(v.string()),
    gallery: v.optional(v.array(v.string())),
    slots: v.optional(v.array(v.string())),
    visible: v.optional(v.boolean()),
    category: v.optional(v.string()),
    meetingPoint: v.optional(v.string()),
    pickupLocation: v.optional(v.string()),
    includes: v.optional(v.array(v.string())),
    excludes: v.optional(v.array(v.string())),
    additionalFees: v.optional(v.number()),
    discountPrice: v.optional(v.number()),
    deposit: v.optional(v.number()),
    bring: v.optional(v.string()),
    wear: v.optional(v.string()),
    reminders: v.optional(v.string()),
    healthSafety: v.optional(v.string()),
    ageRestrictions: v.optional(v.string()),
    cancellationPolicy: v.optional(v.string()),
    refundPolicy: v.optional(v.string()),
    weatherPolicy: v.optional(v.string()),
    additionalNotes: v.optional(v.string()),
    requireGuestInfo: v.optional(v.boolean()),
    confirmationSettings: v.optional(v.string()),
    bookingAvailability: v.optional(v.string()),
    bookingLimitPerReservation: v.optional(v.number()),
    specialInstructions: v.optional(v.string()),
    available: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const name = args.name.trim();
    if (name.length < 3) {
      throw new ConvexError("Enter a tour name of at least three characters.");
    }
    if (!Number.isFinite(args.price) || args.price < 0) {
      throw new ConvexError("Enter a valid price.");
    }
    if (
      !Number.isInteger(args.capacity) ||
      args.capacity < 1 ||
      args.capacity > 999
    ) {
      throw new ConvexError("Capacity must be between 1 and 999 guests.");
    }

    const rows = await ctx.db.query("tours").collect();
    const taken = new Set([
      ...TOURS.map((tour) => tour.slug),
      ...rows.map((row) => row.slug),
    ]);
        const base = slugify(name) || `tour-${Date.now()}`;
    let slug = base;
    let suffix = 2;
    while (taken.has(slug)) {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }

    // The label shown next to a tour is its own name, never the name with a
    // suffix tacked on the end.
    const shortName = args.shortName?.trim() || name;

    await ctx.db.insert("tours", {
      slug,
      name,
      shortName,
      region: args.region?.trim() || "Cebu",
      duration: args.duration?.trim() || "Day tour",
      departure: args.departure?.trim() || "Morning",
      description: args.description?.trim() || "",
      tagline: args.tagline?.trim() || "",
      highlights: args.highlights ?? [],
      price: args.price,
      capacity: args.capacity,
      capacityLabel: args.capacityLabel?.trim() || undefined,
      groupLabel: args.groupLabel?.trim() || undefined,
      photo: args.photo ?? "",
      gallery: args.gallery ?? [],
      slots: args.slots?.length ? args.slots : ["08:00"],
      visible: args.visible ?? true,
      available: args.available ?? true,
      category: args.category?.trim() || "Tour",
      meetingPoint: args.meetingPoint?.trim() || "",
      pickupLocation: args.pickupLocation?.trim() || "",
      includes: args.includes ?? [],
      excludes: args.excludes ?? [],
      additionalFees: args.additionalFees,
      discountPrice: args.discountPrice,
      deposit: args.deposit,
      bring: args.bring?.trim() || "",
      wear: args.wear?.trim() || "",
      reminders: args.reminders?.trim() || "",
      healthSafety: args.healthSafety?.trim() || "",
      ageRestrictions: args.ageRestrictions?.trim() || "",
      cancellationPolicy: args.cancellationPolicy?.trim() || "",
      refundPolicy: args.refundPolicy?.trim() || "",
      weatherPolicy: args.weatherPolicy?.trim() || "",
      additionalNotes: args.additionalNotes?.trim() || "",
      requireGuestInfo: args.requireGuestInfo ?? true,
      confirmationSettings: args.confirmationSettings?.trim() || "",
      bookingAvailability: args.bookingAvailability?.trim() || "",
      bookingLimitPerReservation: args.bookingLimitPerReservation,
      specialInstructions: args.specialInstructions?.trim() || "",
      updatedAt: Date.now(),
    });

    return { slug };
  },
});

/** Admin: save overrides for one tour. Empty strings clear a field. */
export const update = mutation({
  args: {
    slug: v.string(),
    name: v.optional(v.string()),
    shortName: v.optional(v.string()),
    region: v.optional(v.string()),
    duration: v.optional(v.string()),
    departure: v.optional(v.string()),
    highlights: v.optional(v.array(v.string())),
    slots: v.optional(v.array(v.string())),
    price: v.optional(v.number()),
    tagline: v.optional(v.string()),
    description: v.optional(v.string()),
    includes: v.optional(v.array(v.string())),
    excludes: v.optional(v.array(v.string())),
    photo: v.optional(v.string()),
    gallery: v.optional(v.array(v.string())),
    capacity: v.optional(v.number()),
    capacityLabel: v.optional(v.string()),
    groupLabel: v.optional(v.string()),
    available: v.optional(v.boolean()),
    visible: v.optional(v.boolean()),
    category: v.optional(v.string()),
    meetingPoint: v.optional(v.string()),
    pickupLocation: v.optional(v.string()),
    additionalFees: v.optional(v.number()),
    // null clears the discount, so the tour falls back to its normal price
    discountPrice: v.optional(v.union(v.number(), v.null())),
    deposit: v.optional(v.number()),
    bring: v.optional(v.string()),
    wear: v.optional(v.string()),
    reminders: v.optional(v.string()),
    healthSafety: v.optional(v.string()),
    ageRestrictions: v.optional(v.string()),
    cancellationPolicy: v.optional(v.string()),
    refundPolicy: v.optional(v.string()),
    weatherPolicy: v.optional(v.string()),
    additionalNotes: v.optional(v.string()),
    requireGuestInfo: v.optional(v.boolean()),
    confirmationSettings: v.optional(v.string()),
    bookingAvailability: v.optional(v.string()),
    bookingLimitPerReservation: v.optional(v.number()),
    specialInstructions: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const known =
      isTourSlug(args.slug) ||
      (await ctx.db
        .query("tours")
        .withIndex("by_slug", (q) => q.eq("slug", args.slug))
        .first()) !== null;
    if (!known) {
      throw new ConvexError("That tour does not exist.");
    }
    if (
      args.price !== undefined &&
      (!Number.isFinite(args.price) || args.price < 0)
    ) {
      throw new ConvexError("Enter a valid price.");
    }
    if (
      args.capacity !== undefined &&
      (!Number.isInteger(args.capacity) ||
        args.capacity < 1 ||
        args.capacity > 999)
    ) {
      throw new ConvexError("Capacity must be between 1 and 999 guests.");
    }

    // Only write the fields the caller actually sent, so saving visibility
    // never blanks out price, photos or copy. A cleared short name falls back
    // to the full tour name everywhere it is shown.
    const patch = {
      ...Object.fromEntries(
        Object.entries(args).filter(
          ([key, value]) =>
            key !== "slug" &&
            key !== "discountPrice" &&
            value !== undefined,
        ),
      ),
      // Always include shortName - if not provided, keep existing value
      ...(args.shortName !== undefined
        ? { shortName: args.shortName.trim() }
        : {}),
      // Clearing the discount field sends null (or a non-positive number):
      // write undefined so the override is dropped and the tour falls back to
      // its normal price.
      ...(args.discountPrice === undefined
        ? {}
        : args.discountPrice === null || args.discountPrice <= 0
          ? { discountPrice: undefined }
          : { discountPrice: args.discountPrice }),
      updatedAt: Date.now(),
    };

    const existing = await ctx.db
      .query("tours")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("tours", { slug: args.slug, ...patch });
    }
    return await getTour(ctx, args.slug);
  },
});

/**
 * Admin: save the order tours appear in, both in the admin list and on the
 * guest homepage. `slugs` is the whole list in its new order.
 */
export const reorder = mutation({
  args: { slugs: v.array(v.string()) },
  handler: async (ctx, { slugs }) => {
    await requireAdmin(ctx);
    const now = Date.now();

    for (const [position, slug] of slugs.entries()) {
      const existing = await ctx.db
        .query("tours")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          sortOrder: position,
          updatedAt: now,
        });
      } else {
        // Bundled catalog tours get a minimal override row that only stores
        // the position; every other field still falls back to the catalog.
        await ctx.db.insert("tours", {
          slug,
          sortOrder: position,
          updatedAt: now,
        });
      }
    }

    return await getTours(ctx);
  },
});

/**
 * Admin: delete a tour. Tours created in the admin portal are removed from the
 * database; bundled catalog tours are tombstoned (the catalog is compiled into
 * the app) and filtered out of every listing, the homepage and the booking
 * form. Existing bookings keep the tour name they were made with.
 */
export const remove = mutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireAdmin(ctx);

    const existing = await ctx.db
      .query("tours")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    const bundled = isTourSlug(slug);

    if (!bundled) {
      if (!existing) {
        throw new ConvexError("That tour does not exist.");
      }
      await ctx.db.delete(existing._id);
      return { slug };
    }

    if (existing) {
      await ctx.db.patch(existing._id, {
        deleted: true,
        visible: false,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("tours", {
        slug,
        deleted: true,
        visible: false,
        updatedAt: Date.now(),
      });
    }

    return { slug };
  },
});
