import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      role: v.optional(roleValidator), // role of the user. do not remove

      // set from the admin Guest Control panel; blocked guests cannot book or
      // chat until an administrator lifts the block
      blocked: v.optional(v.boolean()),
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // single-use codes for new-guest email verification
    authOtps: defineTable({
      email: v.string(),
      codeHash: v.string(),
      purpose: v.literal("signup"),
      attempts: v.number(),
      expiresAt: v.number(),
      usedAt: v.optional(v.number()),
      createdAt: v.number(),
    }).index("by_email_purpose", ["email", "purpose"]),

    // tour reservations made through the booking flow
    bookings: defineTable({
      userId: v.id("users"),
      reference: v.string(),
      tourSlug: v.string(),
      tourName: v.string(),
      date: v.string(), // YYYY-MM-DD
      slot: v.string(), // HH:mm, tour departure time
      guests: v.number(),
      total: v.number(), // in PHP
      fullName: v.string(),
      email: v.string(),
      phone: v.string(),
      pickup: v.optional(v.string()),
      /** Where the guest is going — collected for private transfers/vans. */
      dropoff: v.optional(v.string()),
      notes: v.optional(v.string()),
      // A new booking starts as "pending" until an administrator confirms it.
      status: v.union(
        v.literal("pending"),
        v.literal("confirmed"),
        v.literal("complete"),
        v.literal("cancelled"),
      ),
      paymentStatus: v.optional(
        v.union(
          v.literal("unpaid"),
          v.literal("pending"),
          v.literal("paid"),
          v.literal("paid_online"),
          v.literal("partial"),
          v.literal("refunded"),
        ),
      ),
      // how the guest chose to settle the balance
      paymentChoice: v.optional(
        v.union(v.literal("cash"), v.literal("online")),
      ),
      // latest payment recorded by the team, mirrored here so the guest's
      // booking card can name the method (GCash, Maya, cash, …)
      paymentMethod: v.optional(v.string()),
      amountPaid: v.optional(v.number()),
      paidAt: v.optional(v.number()),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_reference", ["reference"])
      .index("by_slot", ["tourSlug", "date", "slot"])
      .index("by_tour_date", ["tourSlug", "date"])
      .index("by_created", ["createdAt"])
      .index("by_date", ["date"]),

    // payment records tracked against each booking
    payments: defineTable({
      bookingId: v.id("bookings"),
      reference: v.string(),
      amountPaid: v.number(), // in PHP
      remainingBalance: v.number(), // in PHP
      amountPaidBy: v.string(),
      paymentMethod: v.string(),
      paymentDate: v.number(),
      status: v.union(
        v.literal("unpaid"),
        v.literal("pending"),
        v.literal("paid"),
        v.literal("paid_online"),
        v.literal("partial"),
        v.literal("refunded"),
      ),
      notes: v.optional(v.string()),
      createdAt: v.number(),
    })
      .index("by_booking", ["bookingId"])
      .index("by_reference", ["reference"])
      .index("by_status", ["status"]),

    // guest reviews of completed trips. Only reviews the admin switches on
    // with the eye icon are shown on the homepage.
    reviews: defineTable({
      bookingId: v.id("bookings"),
      userId: v.id("users"),
      guestName: v.string(),
      tourSlug: v.string(),
      tourName: v.string(),
      rating: v.number(), // 1 to 5 stars
      message: v.string(),
      featured: v.boolean(),
      // new reviews raise the star badge on the admin dashboard until the
      // Guest Reviews panel is opened
      seenByAdmin: v.optional(v.boolean()),
      createdAt: v.number(),
    })
      .index("by_booking", ["bookingId"])
      .index("by_user", ["userId"])
      .index("by_featured", ["featured"])
      .index("by_created", ["createdAt"]),

    // notifications sent to guests from the operator and admin console
    notifications: defineTable({
      userId: v.id("users"),
      type: v.string(),
      title: v.string(),
      body: v.string(),
      link: v.optional(v.string()),
      metadata: v.optional(v.string()),
      read: v.boolean(),
      createdAt: v.number(),
    })
      .index("by_user_read", ["userId", "read"])
      .index("by_user_created", ["userId", "createdAt"])
      .index("by_created", ["createdAt"]),

    // web-push endpoints so alerts reach the phone's notification bar
    pushSubscriptions: defineTable({
      userId: v.id("users"),
      endpoint: v.string(),
      p256dh: v.string(),
      auth: v.string(),
      createdAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_endpoint", ["endpoint"]),

    // guest ↔ admin chat thread; one row per message
    chatMessages: defineTable({
      userId: v.id("users"),
      senderType: v.union(v.literal("guest"), v.literal("admin")),
      text: v.string(),
      // optional photo attached to the message (Convex storage URL)
      imageUrl: v.optional(v.string()),
      // up to 5 photos attached in one message (Convex storage URLs)
      imageUrls: v.optional(v.array(v.string())),
      status: v.union(
        v.literal("sent"),
        v.literal("delivered"),
        v.literal("read"),
      ),
      createdAt: v.number(),
    })
      .index("by_user_created", ["userId", "createdAt"])
      .index("by_created", ["createdAt"]),

    // admin overrides layered on top of the bundled tour catalog
    tours: defineTable({
      slug: v.string(),
      name: v.optional(v.string()),
      // title used in tour lists and the homepage title panel
      shortName: v.optional(v.string()),
      price: v.optional(v.number()),
      tagline: v.optional(v.string()),
      description: v.optional(v.string()),
      includes: v.optional(v.array(v.string())),
      excludes: v.optional(v.array(v.string())),
      region: v.optional(v.string()),
      duration: v.optional(v.string()),
      departure: v.optional(v.string()),
      highlights: v.optional(v.array(v.string())),
      slots: v.optional(v.array(v.string())),
      photo: v.optional(v.string()),
      gallery: v.optional(v.array(v.string())),
      meetingPoint: v.optional(v.string()),
      capacity: v.optional(v.number()),
      // free-text guest capacity shown to guests, e.g. "Max 12" or "12 adults"
      capacityLabel: v.optional(v.string()),
      // free-text group line shown on the tour card, e.g. "Private tour"
      groupLabel: v.optional(v.string()),
      available: v.optional(v.boolean()),
      visible: v.optional(v.boolean()),
      // position in the admin-ordered list; lower numbers are shown first
      sortOrder: v.optional(v.number()),
      // bundled catalog tours cannot be removed from the compiled catalog, so
      // deleting one is recorded here and filtered out of every listing
      deleted: v.optional(v.boolean()),
      category: v.optional(v.string()),
      pickupLocation: v.optional(v.string()),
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
      updatedAt: v.number(),
    }).index("by_slug", ["slug"]),

    // main destination headings shown above each group of tour offers on the
    // guest homepage, managed from the admin Tour Title screen. Keeping them
    // in their own table means renaming a heading never touches a tour.
    tourTitles: defineTable({
      area: v.string(), // area slug, e.g. "cebu-city" or "moalboal"
      title: v.string(),
      // position of the heading on the guest homepage; lower numbers first
      sortOrder: v.number(),
      // cover photo of this category's card on the guest homepage, uploaded
      // separately in the admin portal. It is never used as a tour photo and
      // never replaces the photo of an individual tour offer.
      coverPhoto: v.optional(v.string()),
      // optional introduction shown at the top of the category page
      description: v.optional(v.string()),
      updatedAt: v.number(),
    }).index("by_area", ["area"]),

    // singleton document holding editable website content, logo and
    // online-payment details
    siteSettings: defineTable({
      key: v.string(),
      heroHeadline: v.optional(v.string()),
      heroSubline: v.optional(v.string()),
      heroImage: v.optional(v.string()),
      welcomeTitle: v.optional(v.string()),
      welcomeBody: v.optional(v.string()),
      aboutEyebrow: v.optional(v.string()),
      aboutTitle: v.optional(v.string()),
      aboutBody: v.optional(v.string()),
      heroEyebrow: v.optional(v.string()),
      heroTitle: v.optional(v.string()),
      heroBody: v.optional(v.string()),
      heroNote: v.optional(v.string()),
      // Legacy landline field, replaced by contactMobile on the guest site.
      contactPhone: v.optional(v.string()),
      contactMobile: v.optional(v.string()),
      contactWhatsApp: v.optional(v.string()),
      contactEmail: v.optional(v.string()),
      contactFacebook: v.optional(v.string()),
      contactInstagram: v.optional(v.string()),
      contactTikTok: v.optional(v.string()),
      contactAddress: v.optional(v.string()),
      contactHours: v.optional(v.string()),
      logoText: v.optional(v.string()),
      logoUrl: v.optional(v.string()),
      slideshow: v.optional(v.array(v.string())),
      onlinePaymentQr: v.optional(v.string()),
      onlinePaymentInstructions: v.optional(v.string()),
      paymentAccountName: v.optional(v.string()),
      paymentAccountNumber: v.optional(v.string()),
      paymentMethods: v.optional(
        v.array(v.object({ name: v.string(), qrUrl: v.string() })),
      ),
      trustTitle: v.optional(v.string()),
      trustCopy: v.optional(v.string()),
      pickupTitle: v.optional(v.string()),
      pickupCopy: v.optional(v.string()),
      paymentTitle: v.optional(v.string()),
      paymentCopy: v.optional(v.string()),
      // Legal pages shown in the footer, profile menu and profile Legal tab.
      legalEyebrow: v.optional(v.string()),
      legalTitle: v.optional(v.string()),
      legalTermsTitle: v.optional(v.string()),
      legalTermsBody: v.optional(v.string()),
      legalPrivacyTitle: v.optional(v.string()),
      legalPrivacyBody: v.optional(v.string()),
      legalRefundTitle: v.optional(v.string()),
      legalRefundBody: v.optional(v.string()),
      legalGuestTitle: v.optional(v.string()),
      legalGuestBody: v.optional(v.string()),
      legalIncidentTitle: v.optional(v.string()),
      legalIncidentBody: v.optional(v.string()),
      legalEffectiveDate: v.optional(v.string()),
      // Homepage "Why travellers pick us" and "Good to know" blocks.
      whyEyebrow: v.optional(v.string()),
      whyTitle: v.optional(v.string()),
      whyItems: v.optional(
        v.array(v.object({ title: v.string(), copy: v.string() })),
      ),
      faqEyebrow: v.optional(v.string()),
      faqTitle: v.optional(v.string()),
      faqCopy: v.optional(v.string()),
      faqs: v.optional(v.array(v.object({ q: v.string(), a: v.string() }))),
      updatedAt: v.number(),
    }).index("by_key", ["key"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
