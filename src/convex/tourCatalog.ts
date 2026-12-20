/**
 * Single source of truth for the tours Cosmos Compass sells.
 * Imported by the Convex backend (validation + pricing) and by the UI.
 *
 * Everything here is a DEFAULT. Administrators can override price, copy,
 * inclusions/exclusions, photos and availability from the admin portal, and
 * those overrides live in the `tours` table (see convex/tours.ts).
 */

export const TOUR_SLUGS = [
  "cebu-city",
  "moalboal",
  "badian",
  "oslob",
  "bohol",
  "siquijor",
  "negros",
  "combo-package",
  "private-transport",
] as const;

export type TourSlug = (typeof TOUR_SLUGS)[number];

/**
 * The fixed sequence the tour areas appear in on the guest homepage and in the
 * admin tour list. Every tour sits inside its own area, so adding, deleting and
 * adding a tour again puts it back in this sequence instead of at the end.
 */
export const TOUR_AREA_ORDER: readonly string[] = TOUR_SLUGS;

/**
 * Default main destination heading for each area. These are the section
 * titles on the guest homepage, managed separately from the individual tours
 * that sit underneath them (see convex/tourTitles.ts).
 */
export const TOUR_AREA_TITLES: Record<string, string> = {
  "cebu-city": "Cebu City Tour",
  moalboal: "Moalboal Tour",
  badian: "Badian Tour",
  oslob: "Oslob Tour",
  bohol: "Bohol Tour",
  siquijor: "Siquijor Tour",
  negros: "Negros Tour",
  "combo-package": "Combo Tour Package",
  "private-transport": "Private Transportation",
};

/** "moalboal" -> "Moalboal Tour", "whale-watching" -> "Whale Watching" */
export function defaultTourTitle(area: string): string {
  const known = TOUR_AREA_TITLES[area];
  if (known) return known;
  return (
    area
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "Tours"
  );
}

/** Words that point at a particular area. Matched against slug, category and
 * the tour names — never the region, since several areas share "Cebu". */
const AREA_KEYWORDS: Record<string, string[]> = {
  "cebu-city": ["cebu city", "heritage", "city tour", "magellan", "sirao"],
  moalboal: ["moalboal", "sardine", "turtle", "pescador", "diving", "snorkel"],
  badian: ["badian", "kawasan", "canyoneer", "canyon"],
  oslob: ["oslob", "whale", "tumalog", "sumilon"],
  bohol: ["bohol", "chocolate hill", "tarsier", "loboc"],
  siquijor: ["siquijor"],
  negros: ["negros", "dumaguete", "apo island", "twin lake", "manjuyod"],
  "combo-package": ["combo"],
  "private-transport": [
    "private transport",
    "transportation",
    "charter",
    "van rental",
    "airport transfer",
  ],
};

const normalizeAreaText = (value?: string) =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** The area whose keywords appear most often in `text`, if any. */
function keywordArea(text: string): string | null {
  let best: { area: string; score: number } | null = null;
  for (const area of TOUR_AREA_ORDER) {
    const score = (AREA_KEYWORDS[area] ?? []).filter((keyword) =>
      text.includes(keyword),
    ).length;
    if (score > 0 && (best === null || score > best.score)) {
      best = { area, score };
    }
  }
  return best?.area ?? null;
}

/** Area slugs compared the same way the keyword lists are, so "combo-package",
 * "combo package" and "Combo Tour Package" all point at the same area. */
const AREA_BY_KEY = new Map(
  TOUR_AREA_ORDER.map((area) => [normalizeAreaText(area), area]),
);

/**
 * The area a tour belongs to. The category an administrator picked in the
 * admin portal wins outright: a Combo Tour Package offer named "Moalboal-Badian"
 * stays in Combo Tour Package instead of being pulled into the Moalboal section
 * by the destination words in its name. Only when no category is set does the
 * slug and then the tour's names decide.
 */
export function tourAreaSlug(tour: {
  slug: string;
  name?: string;
  shortName?: string;
  category?: string;
}): string | null {
  const categoryKey = normalizeAreaText(tour.category);
  if (categoryKey) {
    const bySlug = AREA_BY_KEY.get(categoryKey);
    if (bySlug) return bySlug;

    // Human-readable categories such as "City Tour/ Heritage" or
    // "Combo Tour Package" are matched by their words.
    const byKeyword = keywordArea(categoryKey);
    if (byKeyword) return byKeyword;
  }

  const slugKey = normalizeAreaText(tour.slug);
  const byTourSlug = AREA_BY_KEY.get(slugKey);
  if (byTourSlug) return byTourSlug;

  return keywordArea(
    normalizeAreaText([tour.slug, tour.name, tour.shortName].filter(Boolean).join(" ")),
  );
}

/** Where a tour sits in the fixed area sequence; unknown areas go last. */
export function tourAreaRank(tour: {
  slug: string;
  name?: string;
  shortName?: string;
  category?: string;
}): number {
  const area = tourAreaSlug(tour);
  return area ? TOUR_AREA_ORDER.indexOf(area) : TOUR_AREA_ORDER.length;
}

export type Tour = {
  /** Catalog slugs are fixed; tours added in the admin portal get their own. */
  slug: string;
  name: string;
  shortName: string;
  region: string;
  duration: string;
  departure: string;
  price: number;
  /**
   * Set on tours sent to a visitor who is not signed in: the price fields are
   * stripped from the response, so the guest UI shows "₱ ----" instead. It is
   * never set for a signed-in guest or for the admin portal.
   */
  priceHidden?: boolean;
  rating: number;
  reviews: number;
  capacity: number;
  /** Optional free-text capacity shown to guests instead of "Max N". */
  capacityLabel?: string;
  /** Optional free-text group line, e.g. "Private tour". */
  groupLabel?: string;
  slots: string[];
  tagline: string;
  description: string;
  highlights: string[];
  includes: string[];
  excludes: string[];
  meetingPoint: string;
  photo: string;
  gallery: string[];
  available: boolean;
  /** Shown on the guest homepage when true. Toggled per tour in the admin portal. */
  visible: boolean;

  // Extra details collected by the Add Tour form and editable later.
  category?: string;
  pickupLocation?: string;
  additionalFees?: number;
  discountPrice?: number;
  deposit?: number;
  bring?: string;
  wear?: string;
  reminders?: string;
  healthSafety?: string;
  ageRestrictions?: string;
  cancellationPolicy?: string;
  refundPolicy?: string;
  weatherPolicy?: string;
  additionalNotes?: string;
  requireGuestInfo?: boolean;
  confirmationSettings?: string;
  bookingAvailability?: string;
  bookingLimitPerReservation?: number;
  specialInstructions?: string;
};

export function isTourSlug(value: string): value is TourSlug {
  return (TOUR_SLUGS as readonly string[]).includes(value);
}

/**
 * Every tour sold at one flat price per booking, whatever the group size: the
 * private van rental. The one price covers up to the tour's capacity — the same
 * limit the booking form, the backend and the admin dialog enforce. Offers an
 * administrator adds to Private Transportation are covered by their category
 * (see `isFlatPriceOffer`), not by a slug here. Every other tour, the Cebu City
 * Tour included, is priced per traveller.
 */
export const FIXED_PRICE_SLUGS = ["private-transport"] as const;

export function hasFixedTotalPrice(slug: string): boolean {
  return (FIXED_PRICE_SLUGS as readonly string[]).includes(slug);
}

/**
 * The capacity the operator set for a tour in the admin portal. It is shown on
 * the tour, covers a flat-price booking and sizes the group line.
 */
export function travellerLimit(tour?: { capacity?: number } | null): number {
  return Math.max(1, Math.floor(tour?.capacity ?? 12));
}

/** The most travellers a guest can put on one per-guest booking. */
export const MAX_GUESTS_PER_BOOKING = 999;

/**
 * The most travellers one booking may hold. A flat-price offer is sold for the
 * group its one price covers, so it stops at the tour's capacity; every
 * per-guest tour, the Cebu City Tour included, accepts up to 999 travellers in
 * one booking and the desk confirms feasibility afterwards.
 */
export function bookingGuestLimit(tour: {
  slug: string;
  category?: string;
  capacity?: number;
}): number {
  return isFlatPriceOffer(tour)
    ? travellerLimit(tour)
    : MAX_GUESTS_PER_BOOKING;
}

/** The most travellers one flat price covers. */
export function flatPriceGuestLimit(
  tour?: { capacity?: number } | null,
): number {
  return travellerLimit(tour);
}

/**
 * Private transportation offers (van rental, charters, airport transfers). For
 * these the guest always tells us both where to pick them up and where they are
 * going, so the driver can plan the route — there is no station meet-up option.
 */
export function isPrivateTransferTour(tour: {
  slug: string;
  category?: string;
}): boolean {
  // Only offers that actually sit in Private Transportation qualify — matched
  // by the category the administrator picked, or the catalog slug. Tour names
  // and keywords are deliberately ignored so no other area can pick this up.
  const isPrivateTransport = (value?: string) =>
    normalizeAreaText(value).startsWith("private transport");
  return (
    isPrivateTransport(tour.category) || isPrivateTransport(tour.slug)
  );
}

/**
 * Offers sold as one price for the whole group: the van rental and every other
 * Private Transportation offer, including ones an administrator added — for
 * those the category is what marks it, not the slug. The price covers up to the
 * tour's capacity and the operator sets the group size, so guests never pick a
 * traveller count. Every other tour, the Cebu City Tour included, is priced per
 * traveller.
 */
export function isFlatPriceOffer(tour: {
  slug: string;
  category?: string;
}): boolean {
  return hasFixedTotalPrice(tour.slug) || isPrivateTransferTour(tour);
}

/** "12 travellers" — the group one flat price covers. */
export function flatPriceTravellerText(
  tour?: { capacity?: number } | null,
): string {
  return `${flatPriceGuestLimit(tour)} travellers`;
}

/** "Up to 12 travellers" — the group one flat price covers. */
export function flatPriceGroupLine(
  tour?: { capacity?: number } | null,
): string {
  return `Up to ${flatPriceTravellerText(tour)}`;
}

/**
 * The group line guests see for an offer. A flat-price booking always covers
 * the tour's whole capacity, so that number is stated plainly; the operator's
 * free-text capacity note describes who the tour suits ("Solo/Friends/Family/
 * Partner") and would read wrongly after "for up to". A per-guest tour keeps
 * that note exactly as the operator wrote it.
 */
export function groupSizeLine(tour: {
  slug: string;
  category?: string;
  capacity?: number;
  capacityLabel?: string;
}): string {
  if (isFlatPriceOffer(tour)) return flatPriceGroupLine(tour);
  return tour.capacityLabel?.trim() || `Max ${tour.capacity ?? 12} guests`;
}
