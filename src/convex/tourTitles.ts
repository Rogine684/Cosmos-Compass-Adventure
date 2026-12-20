import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./guards";
import {
  TOUR_AREA_ORDER,
  defaultTourTitle,
  tourAreaSlug,
} from "./tourCatalog";
import { getTours } from "./tours";

function cleanTitle(value: string) {
  const title = value.replace(/\s+/g, " ").trim();
  if (!title) {
    throw new ConvexError("A tour title cannot be empty.");
  }
  if (title.length > 60) {
    throw new ConvexError("Keep the tour title under 60 characters.");
  }
  return title;
}

function fallbackOrder(area: string) {
  const index = TOUR_AREA_ORDER.indexOf(area);
  return index >= 0 ? index : TOUR_AREA_ORDER.length;
}

/**
 * Public: the main destination headings in the order the administrator saved,
 * with the number of published tours sitting under each one. The guest homepage
 * renders its tour sections from here, so a rename or a move shows up straight
 * away.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("tourTitles").collect();
    const byArea = new Map(rows.map((row) => [row.area, row]));

    // Only published tours count toward a heading's card total.
    const counts = new Map<string, number>();
    for (const tour of await getTours(ctx)) {
      const area = tourAreaSlug(tour);
      if (!area) continue;
      if (!tour.visible) continue;
      counts.set(area, (counts.get(area) ?? 0) + 1);
    }

    const areas = [...TOUR_AREA_ORDER];
    for (const row of rows) {
      if (!areas.includes(row.area)) areas.push(row.area);
    }

    return areas
      .map((area, index) => {
        const row = byArea.get(area);
        return {
          area,
          title: row?.title?.trim() || defaultTourTitle(area),
          // The homepage cover photo and the short description belong to the
          // category card itself. They are saved on this row and are never
          // read from, or written to, an individual tour.
          coverPhoto: row?.coverPhoto?.trim() || "",
          description: row?.description?.trim() || "",
          sortOrder: row?.sortOrder ?? index,
          tourCount: counts.get(area) ?? 0,
        };
      })
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.title.localeCompare(b.title),
      );
  },
});

/** Admin: rename one main destination heading. Individual tours are untouched. */
export const rename = mutation({
  args: { area: v.string(), title: v.string() },
  handler: async (ctx, { area, title }) => {
    await requireAdmin(ctx);
    const next = cleanTitle(title);
    const now = Date.now();

    const existing = await ctx.db
      .query("tourTitles")
      .withIndex("by_area", (q) => q.eq("area", area))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { title: next, updatedAt: now });
    } else {
      await ctx.db.insert("tourTitles", {
        area,
        title: next,
        sortOrder: fallbackOrder(area),
        updatedAt: now,
      });
    }

    return { area, title: next };
  },
});

/**
 * Admin: save the homepage cover photo and the description of one category.
 * Only the category card on the guest homepage reads the cover photo; the
 * individual tour offers inside the category keep their own photos and are
 * never touched here. An empty cover photo clears it back to the fallback.
 */
export const updateDetails = mutation({
  args: {
    area: v.string(),
    coverPhoto: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, { area, coverPhoto, description }) => {
    await requireAdmin(ctx);
    const now = Date.now();
    const trimmedDescription = description
      ?.replace(/\s+/g, " ")
      .trim()
      .slice(0, 400);

    const patch: {
      updatedAt: number;
      coverPhoto?: string;
      description?: string;
    } = { updatedAt: now };
    if (coverPhoto !== undefined) patch.coverPhoto = coverPhoto.trim();
    if (description !== undefined) {
      patch.description = trimmedDescription || "";
    }

    const existing = await ctx.db
      .query("tourTitles")
      .withIndex("by_area", (q) => q.eq("area", area))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("tourTitles", {
        area,
        title: defaultTourTitle(area),
        sortOrder: fallbackOrder(area),
        ...patch,
      });
    }

    return { area };
  },
});

/**
 * Admin: save the order of the main destination headings. `areas` is every
 * heading in its new order, top to bottom.
 */
export const reorder = mutation({
  args: { areas: v.array(v.string()) },
  handler: async (ctx, { areas }) => {
    await requireAdmin(ctx);
    const now = Date.now();

    for (const [position, area] of areas.entries()) {
      const existing = await ctx.db
        .query("tourTitles")
        .withIndex("by_area", (q) => q.eq("area", area))
        .first();

      if (existing) {
        await ctx.db.patch(existing._id, {
          sortOrder: position,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("tourTitles", {
          area,
          title: defaultTourTitle(area),
          sortOrder: position,
          updatedAt: now,
        });
      }
    }

    return areas;
  },
});
