import FloatingCustomerChat from "@/components/floating-chat";
import {
  ChristmasGarland,
  ChristmasTrees,
  FestivePill,
  GiftPile,
  GlowLights,
  HangingOrnaments,
  HollyDivider,
  Snowfall,
  Sparkles,
} from "@/components/christmas";
import { AdventurerReviews } from "@/components/adventurer-reviews";
import { HeroTourSlideshow } from "@/components/hero-tour-slideshow";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import {
  HomeTourSearch,
  TourCategoryCard,
  TourCategorySkeleton,
  type TourCategorySummary,
} from "@/components/tour-categories";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { api } from "@/convex/_generated/api";
import {
  TOUR_AREA_ORDER,
  defaultTourTitle,
  tourAreaSlug,
} from "@/convex/tourCatalog";
import { useSafeQuery } from "@/hooks/use-safe-query";
import { useSite } from "@/hooks/use-site";
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Clock3,
  MapPin,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from "lucide-react";
import { contactChannels } from "@/lib/contact";
import { initials } from "@/lib/format";
import { Link } from "react-router";

const TRUST = [
  {
    icon: BadgeCheck,
    title: "DOT-accredited",
    copy: "Licensed operator, insured vehicles, certified guides.",
  },
  {
    icon: Users,
    title: "Max guests",
    copy: "Small or Big groups on every departure.",
  },
  {
    icon: MapPin,
    title: "Hotel pickup",
    copy: "Free Pick up and Drop off within the agreement area.",
  },
  {
    icon: Wallet,
    title: "Payment Method",
    copy: "Pay on the day of your activity or Pay Directly via QR Code and other Online Payment Method.",
  },
];

/** Card icons stay fixed by position; the copy comes from the admin editor. */
const WHY_ICONS = [Clock3, ShieldCheck, CalendarCheck, Star];

export default function Landing() {
  const site = useSite();
  // `useSafeQuery` keeps the homepage on screen with the bundled tours and
  // default headings if the backend cannot answer, instead of letting one
  // failed query replace the whole page with an error screen.
  const liveTours = useSafeQuery(api.tours.list);
  // Main destination headings, renamed and ordered from the admin Tour Title
  // screen. They are independent of the tours listed underneath them.
  const titleSections = useSafeQuery(api.tourTitles.list);
  const liveGuests = useSafeQuery(api.siteContent.liveGuests);
  // Guests only see tours the admin has switched on with the eye icon.
  const tours = (liveTours ?? []).filter((tour) => tour.visible);
  // Every tour is grouped by the area it belongs to, in the fixed page order
  // (Cebu City, Moalboal, Badian, Oslob, Bohol, Siquijor, Negros, Combo,
  // Private Transportation). The first tour of an area carries its numbered
  // title panel, so a tour added in the admin portal sits under that area's
  // panel instead of at the end of the page — even when the bundled tour for
  // that area was deleted.
  const byArea = new Map<string, (typeof tours)[number][]>();
  for (const tour of tours) {
    const key = tourAreaSlug(tour) ?? `solo:${tour.slug}`;
    const list = byArea.get(key);
    if (list) list.push(tour);
    else byArea.set(key, [tour]);
  }
  const titleByArea = new Map(
    (titleSections ?? []).map((section) => [section.area, section.title]),
  );
  const orderByArea = new Map(
    (titleSections ?? []).map((section) => [section.area, section.sortOrder]),
  );
  const tourGroups: {
    area: string;
    title: string;
    lead: (typeof tours)[number];
    offers: (typeof tours)[number][];
  }[] = [...byArea.entries()]
    .sort(
      ([a], [b]) =>
        (orderByArea.get(a) ?? TOUR_AREA_ORDER.length) -
        (orderByArea.get(b) ?? TOUR_AREA_ORDER.length),
    )
    .map(([area, offers]) => ({
      area,
      // The heading always comes from the admin Tour Title settings, never
      // from the name of one of the tours under it.
      title:
        titleByArea.get(area) ??
        (area.startsWith("solo:") ? offers[0].name : defaultTourTitle(area)),
      lead: offers[0],
      offers,
    }));

  // The homepage shows one card per tour category instead of every single
  // offer. The title, order and cover photo come from the admin Tour Title
  // settings; only categories with at least one published tour appear. Until a
  // cover photo is uploaded, the first published tour's own photo stands in —
  // it is only ever shown on this card.
  const categories: TourCategorySummary[] =
    titleSections && titleSections.length > 0
      ? titleSections
          .filter((section) => section.tourCount > 0)
          .map((section) => ({
            area: section.area,
            title: section.title,
            description: section.description,
            coverPhoto: section.coverPhoto,
            tourCount: section.tourCount,
          }))
      : tourGroups.map((group) => ({
          area: group.area,
          title: group.title,
          tourCount: group.offers.length,
        }));

  // Nothing photo-bearing is drawn until the live catalogue answers: the
  // bundled fallback still carries the original stock photos, and flashing
  // them on a slow connection made guests think the old tours were back.
  const catalogueReady =
    liveTours !== undefined && titleSections !== undefined;

  const liveGuestsList = liveGuests?.liveGuests ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-[#7a0f1c]">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#a11228] via-[#8b0f20] to-[#7a0f1c]">
          {/* Cover the hero with the photo, letterboxed inside the box so there are no white
              gaps above or below while the photo itself is never cropped. */}
          {site.heroImage && (
            <div
              className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
              aria-hidden="true"
            >
              <div className="mx-auto aspect-[16/10] max-h-[min(100%,56rem)] w-full overflow-hidden bg-sky-100">
                <img
                  src={site.heroImage}
                  alt=""
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                />
              </div>
            </div>
          )}
          {/* A red scrim keeps the white hero copy readable over any photo. */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#4d0712]/85 via-[#7a0f1c]/55 to-[#7a0f1c]/25"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_100%_at_50%_0%,rgba(255,209,102,0.22),transparent_70%)]"
            aria-hidden="true"
          />
          <ChristmasTrees className="pointer-events-none absolute right-2 bottom-0 hidden w-[300px] opacity-90 lg:block xl:w-[360px]" />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#7a0f1c] to-transparent"
            aria-hidden="true"
          />
          <ChristmasGarland className="opacity-95" />
          <GlowLights count={18} />
          <Sparkles count={18} />
          <GiftPile
            width={170}
            className="christmas-float pointer-events-none absolute right-2 bottom-4 hidden opacity-95 sm:block"
          />
          <Snowfall contained count={38} />
          {/* On a phone the hero is one column, so the greeting pill and the
              photo slideshow are pulled above the headline with a negative
              order: guests see the photos right under the greeting. The
              wrapper is `contents` below `lg`, which puts pill and slideshow
              in the hero grid itself, and back to a normal block on desktop,
              where the slideshow keeps its place in the right column. */}
          <div className="pointer-events-auto relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-6 px-5 pt-16 pb-12 sm:px-8 sm:pt-20 sm:pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:pt-24 lg:pb-20">
            <div className="contents min-w-0 lg:block">
              <FestivePill className="order-[-2] mb-3 w-fit lg:order-none">
                Merry Christmas · Season of Cebu adventures
              </FestivePill>
              {/* `w-fit` keeps the chip narrow: below `lg` the hero children are
                  grid items, and a grid item stretches to the full row by
                  default. */}
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-200/80 bg-white/80 px-3 py-1 text-[10.5px] font-semibold tracking-[0.16em] text-primary uppercase shadow-sm">
                <MapPin className="size-3.5 -ml-0.5" />
                Cebu · Philippines
              </p>

              <h1 className="mt-5 text-balance text-[clamp(2.1rem,5.2vw,3.65rem)] leading-[1.04] font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.35)]">
                {site.heroHeadline}
              </h1>

              <p className="mt-4 max-w-xl text-[14.5px] leading-7 text-rose-50/90 sm:text-[15.5px]">
                {site.heroSubline}
              </p>

              <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
                <Button
                  asChild
                  className="h-12 w-full gap-2 rounded-full px-6 text-[13.5px] shadow-lg shadow-sky-900/15 sm:w-auto"
                >
                  <a href="#tours">Browse Tour Offer</a>
                </Button>
              </div>

              <a
                href="#tours"
                className="mx-auto mt-6 flex w-fit flex-col items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] text-rose-100/90 uppercase transition-colors hover:text-white"
                aria-label="Scroll down to the tour offers"
              >
                <span>Scroll down</span>
                <ArrowDown
                  className="size-4 animate-bounce"
                  aria-hidden="true"
                />
              </a>

              <dl className="mt-9 grid max-w-lg grid-cols-4 gap-3 border-t border-white/25 pt-6">
                <div className="min-w-0">
                  <dt className="text-[10px] font-semibold tracking-[0.14em] text-rose-100/90 uppercase">
                    Since
                  </dt>
                  <dd className="mt-1 text-lg font-bold tracking-tight text-white">
                    2025
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] font-semibold tracking-[0.14em] text-rose-100/90 uppercase">
                    Guests hosted
                  </dt>
                  <dd className="mt-1 text-[15px] font-bold tracking-tight whitespace-nowrap text-white sm:text-lg">
                    18,400+
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] font-semibold tracking-[0.14em] text-rose-100/90 uppercase">
                    Rating
                  </dt>
                  <dd className="mt-1 flex items-center gap-1 text-lg font-bold tracking-tight text-white">
                    4.8
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-[10px] font-semibold tracking-[0.14em] text-rose-100/90 uppercase">
                    Live guests
                  </dt>
                  <dd className="mt-1 flex items-center gap-2 text-lg font-bold tracking-tight text-white">
                    <LiveGuests avatars={liveGuestsList} />
                    {liveGuestsList.length > 0 ? liveGuestsList.length : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="order-[-1] min-w-0 lg:order-none">
              <HeroTourSlideshow />
            </div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="relative overflow-hidden border-y border-white/15 bg-[#6f0d1a]">
          <Sparkles count={8} />
          <Snowfall contained count={10} />
          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-5 py-8 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:gap-8">
            {TRUST.map((item) => (
              <div key={item.title} className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-300 shadow-[0_0_18px_rgba(255,209,102,0.25)]">
                  <item.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-5 text-rose-100/90">
                    {item.copy}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tours */}
        <section
          id="tours"
          className="relative scroll-mt-24 overflow-hidden border-y border-white/10 bg-gradient-to-b from-[#8b0f20] to-[#7a0f1c]"
        >
          <ChristmasGarland />
          <GlowLights count={12} />
          <Snowfall contained count={26} />
          <div className="relative mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
                  {site.heroEyebrow}
                </p>
                <h2 className="mt-3 text-balance text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1] font-bold tracking-tight text-white">
                  {site.heroTitle}
                </h2>
                <p className="mt-3 max-w-2xl text-[14.5px] leading-7 text-rose-100/90">
                  {site.heroBody}
                </p>
              </div>
            </div>

            {!catalogueReady ? (
              <TourCategorySkeleton />
            ) : (
              <>
                <HomeTourSearch categories={categories} tours={tours} />

                {categories.length === 0 ? (
              <p className="mt-8 rounded-2xl border border-sky-100 bg-white p-6 text-center text-[13px] text-slate-600">
                No tours are published right now. Message Customer Support and
                the team will send you the latest routes.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <TourCategoryCard
                    key={category.area}
                    category={category}
                  />
                ))}
              </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Adventurers' Reviews — sits directly below the last tour offer */}
        <AdventurerReviews />

        {/* Why book with us */}
        <section className="relative overflow-hidden bg-transparent">
          <Sparkles count={10} />
          <Snowfall contained count={16} />
          <div className="relative mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
                {site.whyEyebrow}
              </p>
              <h2 className="mt-3 text-balance text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1] font-bold tracking-tight text-white">
                {site.whyTitle}
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {site.whyItems.map((item, index) => {
                const Icon = WHY_ICONS[index % WHY_ICONS.length];
                return (
                  <div
                    key={`${index}-${item.title}`}
                    className="card-lift flex min-w-0 items-start gap-4 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] text-white">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-semibold tracking-tight text-[#08243d]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[12.5px] leading-6 text-slate-600">
                        {item.copy}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Christmas greeting band */}
        <section className="christmas-frost relative overflow-hidden border-y border-amber-300/30 bg-gradient-to-r from-[#9c1124] via-[#8b0f20] to-[#5f0a14]">
          <HangingOrnaments
            colors={["gold", "red", "emerald", "gold", "plum", "ice", "red"]}
          />
          <GlowLights count={14} />
          <Sparkles count={14} />
          <Snowfall contained count={18} />
          <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-5 py-10 text-center sm:px-8 sm:py-12">
            <FestivePill>
              Merry Christmas from Cosmos Compass Adventure Philippines
            </FestivePill>
            <p className="max-w-2xl text-balance text-[14px] leading-7 text-rose-100/90">
              Give the gift of an island day. Every tour below can be booked as
              a holiday surprise for someone you love — pickup, guide and lunch
              included.
            </p>
            <div className="flex items-end justify-center gap-2 sm:gap-5">
              <GiftPile
                width={132}
                className="christmas-float hidden sm:block"
              />
              <ChristmasTrees className="pointer-events-none w-44 opacity-95 sm:w-52" />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="relative overflow-hidden bg-transparent">
          <GlowLights count={8} />
          <Snowfall contained count={12} />
          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div className="min-w-0">
              <HollyDivider className="mb-6 max-w-xs" />
              <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
                {site.faqEyebrow}
              </p>
              <h2 className="mt-3 text-balance text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1] font-bold tracking-tight text-white">
                {site.faqTitle}
              </h2>
              <p className="mt-3 text-[14px] leading-7 text-rose-100/90">
                {site.faqCopy}
              </p>
            </div>

            <Accordion type="single" collapsible className="w-full min-w-0">
              {site.faqs.map((faq, index) => (
                <AccordionItem key={`${index}-${faq.q}`} value={`faq-${index}`}>
                  <AccordionTrigger className="text-left text-[13.5px] font-semibold text-white">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-[13px] leading-7 text-rose-100/90">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Contact */}
        <section
          id="contact"
          className="relative scroll-mt-24 overflow-hidden bg-[#4a0611] text-white"
        >
          <GlowLights count={12} />
          <Sparkles count={10} />
          <Snowfall contained count={14} />
          <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-16">
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
                Contact
              </p>
              <h2 className="mt-3 text-balance text-[clamp(1.8rem,3.6vw,2.6rem)] leading-[1.1] font-bold tracking-tight">
                Ready when you are — talk to a human in Cebu
              </h2>
              <p className="mt-3 max-w-xl text-[14px] leading-7 text-white/85">
                Office hours are {site.contactHours}. Send a message any time
                and the team picks it up the next morning, or reserve your seat
                now and we confirm the pickup window by email.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  asChild
                  className="h-12 w-full gap-2 rounded-full bg-white px-6 text-[13.5px] text-[#08243d] hover:bg-white/90 sm:w-auto"
                >
                  <Link to="/book">
                    Book Now
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="h-12 w-full rounded-full border-white/25 bg-transparent px-6 text-[13.5px] text-white hover:bg-white/10 hover:text-white sm:w-auto"
                >
                  <Link to="/profile/chat">Message support</Link>
                </Button>
              </div>
            </div>

            <ul className="min-w-0 space-y-3 rounded-2xl border border-white/15 bg-white/5 p-5 backdrop-blur-sm">
              {contactChannels(site).map(({ key, label, value, href, Icon }) => {
                const row = (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-300">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold tracking-[0.16em] text-white/75 uppercase">
                        {label}
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-medium break-words">
                        {value}
                      </p>
                    </div>
                  </>
                );

                return (
                  <li key={key}>
                    {href ? (
                      <a
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={
                          href.startsWith("http") ? "noreferrer" : undefined
                        }
                        className="flex items-start gap-3 transition-opacity hover:opacity-80"
                      >
                        {row}
                      </a>
                    ) : (
                      <div className="flex items-start gap-3">{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />

      <div className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
        <FloatingCustomerChat />
      </div>
    </div>
  );
}

function LiveGuests({
  avatars,
}: {
  avatars: Array<{ name?: string | null; image?: string | null }>;
}) {
  const visible = avatars.slice(0, 5);
  const more = avatars.length > 5;

  return (
    <div className="flex items-center gap-1.5">
      {visible.map((guest, index) => (
        <span
          key={`${guest.name ?? guest.image ?? "guest"}-${index}`}
          className="flex size-8 items-center justify-center rounded-full bg-amber-300/20 ring-1 ring-amber-300/40 text-[10px] font-semibold leading-none text-amber-100"
          aria-label={guest.name ?? "Live guest"}
        >
          {guest.image ? (
            <img
              src={guest.image}
              alt={guest.name ?? "Live guest"}
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            initials(guest.name ?? "")
          )}
        </span>
      ))}
      {more && (
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[10px] font-semibold text-white/70">
          +
        </span>
      )}
    </div>
  );
}
