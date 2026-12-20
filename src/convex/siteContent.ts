import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { requireAdmin } from "./guards";
import { SITE_DEFAULTS, type SiteSettings } from "../lib/site-defaults";

export type { SiteSettings };

/** Public: newest verified guests for the homepage Live guests strip. */
export const liveGuests = query({
  args: {},
  handler: async (ctx) => {
    // Only the newest few are ever rendered, so cap the payload.
    const recent = await ctx.db.query("users").order("desc").take(40);
    const verified = recent.filter(
      (user) =>
        Boolean(user.emailVerificationTime) &&
        (user.name != null || user.email != null),
    );
    return {
      liveGuests: verified.slice(0, 12).map((user) => ({
        id: user._id,
        name: user.name ?? null,
        email: user.email ?? null,
        image: user.image ?? null,
        createdAt: user._creationTime ?? 0,
      })),
    };
  },
});

/** Public: editable website content and payment details. */
export const get = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "main"))
      .first();
    if (!row) return SITE_DEFAULTS as unknown as SiteSettings;

    const record = row as unknown as {
      [K in keyof SiteSettings]?: SiteSettings[K];
    };
    const stored: Partial<SiteSettings> = {
      heroHeadline: record.heroHeadline,
      heroSubline: record.heroSubline,
      heroImage: record.heroImage,
      welcomeTitle: record.welcomeTitle,
      welcomeBody: record.welcomeBody,
      aboutEyebrow: record.aboutEyebrow,
      aboutTitle: record.aboutTitle,
      aboutBody: record.aboutBody,
      contactMobile: record.contactMobile,
      contactWhatsApp: record.contactWhatsApp,
      contactEmail: record.contactEmail,
      contactFacebook: record.contactFacebook,
      contactInstagram: record.contactInstagram,
      contactTikTok: record.contactTikTok,
      contactAddress: record.contactAddress,
      contactHours: record.contactHours,
      logoText: record.logoText,
      logoUrl: record.logoUrl,
      slideshow: record.slideshow,
      onlinePaymentQr: record.onlinePaymentQr,
      onlinePaymentInstructions: record.onlinePaymentInstructions,
      paymentAccountName: record.paymentAccountName,
      paymentAccountNumber: record.paymentAccountNumber,
      paymentMethods: record.paymentMethods,
      trustTitle: record.trustTitle,
      trustCopy: record.trustCopy,
      pickupTitle: record.pickupTitle,
      pickupCopy: record.pickupCopy,
      paymentTitle: record.paymentTitle,
      paymentCopy: record.paymentCopy,
      whyEyebrow: record.whyEyebrow,
      whyTitle: record.whyTitle,
      whyItems: record.whyItems,
      faqEyebrow: record.faqEyebrow,
      faqTitle: record.faqTitle,
      faqCopy: record.faqCopy,
      faqs: record.faqs,
      legalEffectiveDate: record.legalEffectiveDate,
      legalEyebrow: record.legalEyebrow,
      legalTitle: record.legalTitle,
      legalTermsTitle: record.legalTermsTitle,
      legalTermsBody: record.legalTermsBody,
      legalPrivacyTitle: record.legalPrivacyTitle,
      legalPrivacyBody: record.legalPrivacyBody,
      legalRefundTitle: record.legalRefundTitle,
      legalRefundBody: record.legalRefundBody,
      legalGuestTitle: record.legalGuestTitle,
      legalGuestBody: record.legalGuestBody,
      legalIncidentTitle: record.legalIncidentTitle,
      legalIncidentBody: record.legalIncidentBody,
    };

    const merged: Partial<SiteSettings> = {
      ...SITE_DEFAULTS,
      ...stored,
    };

    return merged as unknown as SiteSettings;
  },
});

async function settingsRow(ctx: MutationCtx) {
  return await ctx.db
    .query("siteSettings")
    .withIndex("by_key", (q) => q.eq("key", "main"))
    .first();
}

/** Admin: save any subset of website content. */
export const update = mutation({
  args: {
    heroHeadline: v.optional(v.string()),
    heroSubline: v.optional(v.string()),
    heroImage: v.optional(v.string()),
    welcomeTitle: v.optional(v.string()),
    welcomeBody: v.optional(v.string()),
    aboutEyebrow: v.optional(v.string()),
    aboutTitle: v.optional(v.string()),
    aboutBody: v.optional(v.string()),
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
    whyEyebrow: v.optional(v.string()),
    whyTitle: v.optional(v.string()),
    whyItems: v.optional(
      v.array(v.object({ title: v.string(), copy: v.string() })),
    ),
    faqEyebrow: v.optional(v.string()),
    faqTitle: v.optional(v.string()),
    faqCopy: v.optional(v.string()),
    faqs: v.optional(v.array(v.object({ q: v.string(), a: v.string() }))),
    heroEyebrow: v.optional(v.string()),
    heroTitle: v.optional(v.string()),
    heroBody: v.optional(v.string()),
    heroNote: v.optional(v.string()),
    legalEffectiveDate: v.optional(v.string()),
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
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);

    const patch = {
      ...Object.fromEntries(
        Object.entries(args).filter(([, value]) => value !== undefined),
      ),
      updatedAt: Date.now(),
    };

    const existing = await settingsRow(ctx);
    if (existing) {
      await ctx.db.patch(existing._id, patch);
    } else {
      await ctx.db.insert("siteSettings", { key: "main", ...patch });
    }
    return { ok: true };
  },
});
