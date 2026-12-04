/** Default copy shown on the guest site before an administrator edits it. */
export const SITE_DEFAULTS = {
  heroHeadline: "See the Cebu everyone comes back for.",
  heroSubline:
    "Guided day tours across Cebu, Bohol, Siquijor and Negros, multi-island combo packages and private transport. Locally owned, small group, no hidden extras.",
  heroImage: "",
  welcomeTitle: "Welcome to Cosmos Compass Adventure Philippines",
  welcomeBody:
    `We are a Cebu-based tour operator running small-group day trips since 2025. Our guides grew up on these coasts, so you get the real route — the quiet lookout, the family-run lunch stop, and the departure time that beats the crowds.`,
  aboutEyebrow: "About Us",
  aboutTitle: "Local guides, real Cebu",
  aboutBody:
    `Cosmos Compass Adventure Philippines is a DOT-accredited operator based on Osmeña Boulevard in Cebu City. Every tour includes hotel pickup, a licensed guide, entrance fees and the small details that make a day on the water feel effortless. Groups are capped at twelve guests, and nothing is charged online until you choose to pay online.`,
  contactMobile: "0992 504 6957",
  contactWhatsApp: "+63 994 577 6089",
  contactEmail: "cosmoscompassadventure@gmail.com",
  contactFacebook: "Cosmos Compass Adventure Cebu",
  contactInstagram: "@cosmos_compass_adventure",
  contactTikTok: "@cosmoscompasadventure21",
  contactAddress: "Osmeña Blvd, Cebu City, Philippines",
  contactHours: "Daily, 6:00 AM – 9:00 PM (PHT)",
  logoText: "Cosmos Compass",
  logoUrl: "",
  slideshow: [] as string[],
  onlinePaymentQr: "",
  onlinePaymentInstructions:
    `Scan the QR code with your GCash, Maya, PayPal or bank app, then send your booking reference or a transaction screenshot to Customer Service. Our team verifies every online payment manually.`,
  paymentAccountName: "Cosmos Compass Adventure Philippines",
  paymentAccountNumber: "",
  paymentMethods: [] as { name: string; qrUrl: string }[],
  trustTitle: "Max guests",
  trustCopy: "Small or Big groups on every departure.",
  pickupTitle: "Hotel pickup",
  pickupCopy: "Free Pick up and Drop off within the agreement area.",
  paymentTitle: "Payment Method",
  paymentCopy:
    `Pay on the day of your activity or Pay Directly via QR Code and other Online Payment Method.`,
  whyEyebrow: "Why travellers pick us",
  whyTitle: "The small details that make a day out effortless",
  whyItems: [
    {
      title: "Real door-to-door timing",
      copy: "Departures are staggered so you reach each stop before the tour vans arrive.",
    },
    {
      title: "Guided by locals",
      copy: "Every guide was born and raised in Cebu, and knows the families who run the stops.",
    },
    {
      title: "Free cancellation",
      copy: "Guests may cancel their booking free of charge within 12 hours after booking.",
    },
    {
      title: "4.8 average rating",
      copy: "Almost 2,000 traveller reviews across our four Cebu day tours.",
    },
  ] as { title: string; copy: string }[],
  faqEyebrow: "Good to know",
  faqTitle: "Questions we answer every day",
  faqCopy:
    `Still unsure? Message Customer Support from the chat button and a real member of the team replies in the same thread.`,
  faqs: [
    {
      q: "How do I reserve a seat?",
      a: `Pick a tour, choose your date and departure slot, and confirm your details. Nothing is charged at booking — you can pay on the day in cash or send an online payment by QR once your seat is confirmed.`,
    },
    {
      q: "Where do you pick up?",
      a: `We collect guests from hotels in Cebu City, Mactan and, on south Cebu tours, from selected Moalboal, Badian and Oslob resorts. Enter your hotel when booking and the team confirms the pickup window.`,
    },
    {
      q: "What happens if it rains?",
      a: `Light tropical showers rarely affect the route. If the coast guard suspends boat trips for safety, the team contacts you the evening before to move your date or refund you in full.`,
    },
    {
      q: "Do you take private groups?",
      a: `Yes. Our vans take up to 12 guests, which means any two families travelling together can usually take the whole vehicle. Message Customer Support and we will quote the private rate.`,
    },
  ] as { q: string; a: string }[],
  heroEyebrow: "The Christmas collection",
  heroTitle: "Day tours, island escapes and private trips",
  heroBody:
    `Heritage streets in Cebu, sardines and turtles in the south, whale sharks at sunrise, then Bohol, Siquijor and Negros across the water. Pick one tour, take a combo package, or charter a van and write your own route.`,
  heroNote: "",
  legalEffectiveDate: "2025",
  legalEyebrow: "Legal",
  legalTitle: "Legal",
  legalTermsTitle: "Terms and Conditions",
  legalTermsBody: `Welcome to Cosmos Compass Adventure Philippines (the Company). By booking a tour or using this website, you agree to these Terms and Conditions. Please read them carefully.`,
  legalPrivacyTitle: "Privacy Policy",
  legalPrivacyBody:
    `This Privacy Policy explains how Cosmos Compass Adventure Philippines (the Company) collects, uses and protects personal information about guests and website visitors.`,
  legalRefundTitle: "Refund Policy",
  legalRefundBody:
    `No refunds. Once a booking is confirmed, no refunds are given for change of mind, personal reasons, missed pickup, late arrival, wrong guest details, optional add-ons not taken, or weather that does not cancel the tour. This applies to every tour, package and private trip booked through this website.

Refunds when the Company cancels. If the Company cancels, shortens or moves a tour for safety, weather, force majeure, government orders, low headcount, vehicle or guide issues, guests receive a full refund of any amount paid, or a new date or another tour instead. That choice is made by the Company.

Deposits and partial payments. If a deposit or partial payment is taken, it is part of the total for the tour and follows the same no-refund rule once the booking is confirmed. Amounts already paid are refunded only when the Company cancels the tour in full.

Requesting a refund or change. Refunds and changes are handled by Customer Service, not automatically by the website. Contact Customer Service as soon as possible, with your booking reference. Requests are reviewed in the order received and are subject to the rules above.

Online payments. If you paid online, the refund is arranged by the Company after the booking is reviewed. Do not expect an automatic reversal from your payment app.

Disputes. Any dispute about a refund is handled under the Terms and Conditions and the laws of the Philippines.`,
};

export type SiteSettings = typeof SITE_DEFAULTS;
