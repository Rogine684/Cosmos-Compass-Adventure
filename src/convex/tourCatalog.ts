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

const photo = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&q=80`;

export const TOURS: Tour[] = [
  {
    slug: "cebu-city",
    name: "Cebu City Heritage & Skyline",
    shortName: "Cebu City Tour",
    region: "Cebu City",
    duration: "6 hours",
    departure: "Morning or afternoon",
    price: 1850,
    rating: 4.8,
    reviews: 412,
    capacity: 12,
    slots: ["08:00", "10:00", "13:00"],
    tagline: "Four centuries of history, then the whole city at your feet.",
    description:
      "Walk the old quarter with a local guide, step inside the country's oldest church, then climb to a hilltop lookout as the city lights come on below.",
    highlights: [
      "Magellan's Cross",
      "Basilica del Sto. Niño",
      "Fort San Pedro",
      "Tops Lookout",
      "Casa Gorordo",
    ],
    includes: [
      "Air-conditioned transport",
      "Licensed local guide",
      "Entrance fees",
      "Bottled water & snacks",
    ],
    excludes: [
      "Meals not mentioned in the itinerary",
      "Personal shopping and souvenirs",
      "Optional add-on attractions",
    ],
    meetingPoint: "Pickup from any Cebu City or Mactan hotel",
    photo: photo("photo-1567521464027-f127ff144326"),
    gallery: [
      photo("photo-1567521464027-f127ff144326"),
      photo("photo-1518509562904-e7ef99cdcc86"),
      photo("photo-1505228395891-9a51e7e86bf6"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "moalboal",
    name: "Moalboal Snorkeling Adventure",
    shortName: "Moalboal Tour",
    region: "South Cebu",
    duration: "10 hours",
    departure: "Early morning",
    price: 2450,
    rating: 4.9,
    reviews: 587,
    capacity: 12,
    slots: ["05:30", "06:00", "07:00"],
    tagline:
      "A million sardines, sea turtles, and the clearest blue you'll swim in.",
    description:
      "Head south at first light for Panagsama Beach, where sardine bait balls roll along the reef. Snorkel with sea turtles, then boat out to Pescador Island.",
    highlights: [
      "Sardine run snorkeling",
      "Sea turtle sanctuary",
      "Pescador Island",
      "Basdaku white sand",
    ],
    includes: [
      "Round-trip transport",
      "Snorkel gear & life vest",
      "Boat transfers",
      "Local lunch",
    ],
    excludes: [
      "Underwater camera rental",
      "Extra drinks beyond lunch",
      "Marine sanctuary tip (optional)",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or Moalboal",
    photo: photo("photo-1544551763-46a013bb70d5"),
    gallery: [
      photo("photo-1544551763-46a013bb70d5"),
      photo("photo-1559827260-dc66d52bef19"),
      photo("photo-1507525428034-b723cf961d3e"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "badian",
    name: "Badian Canyoneering Adventure",
    shortName: "Badian Tour",
    region: "Badian, South Cebu",
    duration: "9 hours",
    departure: "Sunrise start",
    price: 2950,
    rating: 4.9,
    reviews: 344,
    capacity: 12,
    slots: ["06:00", "07:00", "08:00"],
    tagline: "Canyon rivers, blue lagoons, and the roar of Kawasan Falls.",
    description:
      "Trek, swim and jump your way down the Matutinao canyon with certified guides, finishing at the turquoise pools of Kawasan Falls.",
    highlights: [
      "Kawasan Falls",
      "Canyoneering route",
      "Natural cliff jumps",
      "Terra Manna spring",
    ],
    includes: [
      "Certified canyoneering guides",
      "Helmet & life vest",
      "Entrance & environmental fees",
      "Lunch by the falls",
    ],
    excludes: [
      "Waterproof phone case",
      "Personal accident insurance",
      "Gratuities for guides",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or Badian",
    photo: photo("photo-1432405972618-c60b0225b8f9"),
    gallery: [
      photo("photo-1432405972618-c60b0225b8f9"),
      photo("photo-1519046904884-53103b34b206"),
      photo("photo-1518509562904-e7ef99cdcc86"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "oslob",
    name: "Oslob Whale Shark Watching",
    shortName: "Oslob Tour",
    region: "Oslob, South Cebu",
    duration: "12 hours",
    departure: "Dawn departure",
    price: 3450,
    rating: 4.8,
    reviews: 629,
    capacity: 12,
    slots: ["04:30", "05:00", "05:30"],
    tagline:
      "Sunrise with whale sharks, then a sandbar in the middle of the sea.",
    description:
      "Leave before dawn for Oslob's whale shark sanctuary, add Tumalog Falls and the Sumilon Island sandbar, and be back at your hotel before dinner.",
    highlights: [
      "Whale shark encounter",
      "Sumilon Island sandbar",
      "Tumalog Falls",
      "Cuartel Ruins",
    ],
    includes: [
      "Early hotel pickup",
      "Whale shark fees & briefing",
      "Boat to Sumilon",
      "Breakfast & lunch",
    ],
    excludes: [
      "GoPro rental for the encounter",
      "Environmental add-on fees",
      "Dinner after the tour",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or Oslob",
    photo: photo("photo-1559827260-dc66d52bef19"),
    gallery: [
      photo("photo-1559827260-dc66d52bef19"),
      photo("photo-1507525428034-b723cf961d3e"),
      photo("photo-1505228395891-9a51e7e86bf6"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "bohol",
    name: "Bohol Countryside & Chocolate Hills",
    shortName: "Bohol Tour",
    region: "Bohol",
    duration: "14 hours",
    departure: "Early morning ferry",
    price: 4250,
    rating: 0,
    reviews: 0,
    capacity: 12,
    slots: ["05:00", "06:00"],
    tagline: "Chocolate Hills, tarsiers and a river lunch on the Loboc.",
    description:
      "Cross to Bohol by fast ferry, walk the Chocolate Hills viewpoint before the crowds, meet a sanctuary tarsier, then drift down the Loboc River over lunch and finish at the Baclayon church.",
    highlights: [
      "Chocolate Hills",
      "Tarsier sanctuary",
      "Loboc River lunch cruise",
      "Baclayon Church",
      "Man-made forest",
    ],
    includes: [
      "Round-trip ferry tickets",
      "Air-conditioned transport in Bohol",
      "Licensed guide",
      "Entrance fees",
      "River cruise lunch",
    ],
    excludes: [
      "Dinner after the tour",
      "Personal shopping and souvenirs",
      "Optional ATV or zipline add-ons",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or the Cebu pier",
    photo: photo("photo-1518509562904-e7ef99cdcc86"),
    gallery: [
      photo("photo-1518509562904-e7ef99cdcc86"),
      photo("photo-1505228395891-9a51e7e86bf6"),
      photo("photo-1507525428034-b723cf961d3e"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "siquijor",
    name: "Siquijor Island Escape",
    shortName: "Siquijor Tour",
    region: "Siquijor",
    duration: "Full day",
    departure: "Dawn ferry",
    price: 3650,
    rating: 0,
    reviews: 0,
    capacity: 12,
    slots: ["05:00", "06:00"],
    tagline: "Waterfalls, cliff jumps and empty white sand on a quiet island.",
    description:
      "Take the morning crossing to Siquijor and circle the island: Cambugahay Falls, the old balete tree, Salagdoong cliff jumps and a long stop on Paliton Beach before the ferry back.",
    highlights: [
      "Cambugahay Falls",
      "Salagdoong Beach",
      "Old balete tree",
      "Paliton Beach",
      "Larena pier",
    ],
    includes: [
      "Round-trip ferry tickets",
      "Island transport",
      "Local guide",
      "Entrance fees",
      "Packed lunch",
    ],
    excludes: [
      "Cliff jump fees collected on site",
      "Extra drinks",
      "Snorkel gear rental",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or Dumaguete pier",
    photo: photo("photo-1507525428034-b723cf961d3e"),
    gallery: [
      photo("photo-1507525428034-b723cf961d3e"),
      photo("photo-1519046904884-53103b34b206"),
      photo("photo-1432405972618-c60b0225b8f9"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "negros",
    name: "Negros Oriental & Dumaguete",
    shortName: "Negros Tour",
    region: "Negros Oriental",
    duration: "2 days / 1 night",
    departure: "Morning departure",
    price: 5950,
    rating: 0,
    reviews: 0,
    capacity: 12,
    slots: ["06:00", "07:00"],
    tagline: "Apo Island turtles, Dumaguete boulevard and the Twin Lakes.",
    description:
      "Cross to Negros for two easy days: snorkel with turtles at Apo Island, walk the Dumaguete boulevard in the evening, then climb to the Twin Lakes and the forest above Valencia before heading home.",
    highlights: [
      "Apo Island turtles",
      "Dumaguete boulevard",
      "Balinsasayao Twin Lakes",
      "Valencia forest",
      "Silliman campus",
    ],
    includes: [
      "Round-trip ferry tickets",
      "One night hotel stay",
      "Breakfast and one lunch",
      "Apo Island boat and fees",
      "Licensed guide",
    ],
    excludes: [
      "Dinner on both days",
      "Snorkel gear rental",
      "Personal expenses",
    ],
    meetingPoint: "Pickup from Cebu City, Mactan or the Cebu pier",
    photo: photo("photo-1505228395891-9a51e7e86bf6"),
    gallery: [
      photo("photo-1505228395891-9a51e7e86bf6"),
      photo("photo-1544551763-46a013bb70d5"),
      photo("photo-1519046904884-53103b34b206"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "combo-package",
    name: "Combo Tour Package",
    shortName: "Combo Tour Package",
    region: "Cebu · Bohol · Siquijor",
    duration: "4 days / 3 nights",
    departure: "Flexible start date",
    price: 12900,
    rating: 0,
    reviews: 0,
    capacity: 12,
    slots: ["06:00"],
    tagline: "Three islands, one booking — the whole trip stitched together.",
    description:
      "Choose any three of our day tours and we handle the ferries, hotels and transfers between them. A host meets you on arrival day and the same guide team stays with your group for the whole route.",
    highlights: [
      "Any three signature tours",
      "3 nights hotel with breakfast",
      "All ferries and transfers",
      "Dedicated host on arrival",
      "Flexible start date",
    ],
    includes: [
      "Three guided day tours",
      "3 nights accommodation with breakfast",
      "All ferry and land transfers",
      "Entrance fees for included stops",
      "24/7 support number",
    ],
    excludes: [
      "International or domestic flights to Cebu",
      "Dinners and drinks",
      "Travel insurance",
    ],
    meetingPoint: "Airport, pier or hotel pickup in Cebu City or Mactan",
    photo: photo("photo-1519046904884-53103b34b206"),
    gallery: [
      photo("photo-1519046904884-53103b34b206"),
      photo("photo-1505228395891-9a51e7e86bf6"),
      photo("photo-1559827260-dc66d52bef19"),
    ],
    available: true,
    visible: true,
  },
  {
    slug: "private-transport",
    name: "Private Transportation",
    shortName: "Private Transportation",
    region: "Cebu and nearby islands",
    duration: "10 hours per day",
    departure: "Choose your own time",
    price: 4500,
    rating: 0,
    reviews: 0,
    capacity: 12,
    slots: ["05:00", "06:00", "08:00", "13:00"],
    tagline: "Your own van, driver and guide — go wherever the day takes you.",
    description:
      "Book a private air-conditioned van with a local driver for the day. Build your own route, add a guide, and keep the vehicle for hotel transfers, island hopping piers or a full south Cebu run.",
    highlights: [
      "Private air-conditioned van",
      "Local driver included",
      "Fuel and tolls included",
      "Optional guide add-on",
      "Any route within Cebu",
    ],
    includes: [
      "Vehicle and driver for 10 hours",
      "Fuel, tolls and parking",
      "Hotel pickup and drop-off",
      "Bottled water",
    ],
    excludes: [
      "Entrance fees and boat tickets",
      "Meals for guests and driver",
      "Overtime beyond 10 hours",
    ],
    meetingPoint: "Pickup from any Cebu City, Mactan or south Cebu hotel",
    photo: photo("photo-1544620347-c4fd4a3d5957"),
    gallery: [
      photo("photo-1544620347-c4fd4a3d5957"),
      photo("photo-1505228395891-9a51e7e86bf6"),
      photo("photo-1518509562904-e7ef99cdcc86"),
    ],
    available: true,
    visible: true,
  },
];

export const TOUR_BY_SLUG: Record<string, Tour> = TOURS.reduce(
  (acc, tour) => {
    acc[tour.slug] = tour;
    return acc;
  },
  {} as Record<string, Tour>,
);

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
