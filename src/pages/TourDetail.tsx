import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { FestivePill, Snowfall } from "@/components/christmas";
import { TourOfferCard } from "@/components/tour-offer-card";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import {
  flatPriceTravellerText,
  groupSizeLine,
  isFlatPriceOffer,
} from "@/convex/tourCatalog";
import { departureLine, longDate, peso, todayIso } from "@/lib/format";
import { jumpToTop } from "@/lib/scroll";
import { tourGradient } from "@/lib/tour-theme";
import { cn } from "@/lib/utils";
import { useSafeQuery, useSafeQueryState } from "@/hooks/use-safe-query";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  CreditCard,
  MapPin,
  ShieldCheck,
  Users,
  X,
  Coffee,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

/**
 * Pinned nudge for long tour pages. On a phone the highlights, inclusions and
 * policies push the booking card far below the fold, so this pill points guests
 * down to it and fades away as soon as the booking card comes into view (or the
 * guest has scrolled past it). Every tour page renders it, including tours the
 * owner adds later in the admin portal.
 */
function ScrollToBookPrompt({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    const target = document.getElementById("book-now");
    if (!target) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Beyond the booking card, there is nothing below to scroll to.
        const scrolledPast = entry.boundingClientRect.bottom < 0;
        setVisible(!entry.isIntersecting && !scrolledPast);
      },
      { threshold: 0.2 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-4 transition-all duration-300 motion-reduce:transition-none lg:hidden",
        visible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
      )}
    >
      <button
        type="button"
        tabIndex={visible ? 0 : -1}
        onClick={() =>
          document
            .getElementById("book-now")
            ?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
        className={cn(
          "pointer-events-auto inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[12.5px] font-semibold text-primary-foreground shadow-[0_16px_34px_-12px_rgba(8,60,100,0.65)] ring-2 ring-white/70 transition-transform active:scale-95",
          visible ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        Scroll down to book
        <ChevronDown className="size-4 animate-bounce motion-reduce:animate-none" />
      </button>
    </div>
  );
}

type Block = {
  bring?: string;
  wear?: string;
  reminders?: string;
  healthSafety?: string;
  ageRestrictions?: string;
  cancellationPolicy?: string;
  refundPolicy?: string;
  weatherPolicy?: string;
  additionalNotes?: string;
};

function label(
  title: string,
  block: Block,
): React.ReactNode {
  // Render each line only when the admin actually filled that field; keep the
  // surrounding section visible whenever at least one line is present, so a
  // partially-filled block still shows the section with its filled rows.
  const bring = block.bring?.trim() || null;
  const wear = block.wear?.trim() || null;
  const reminders = block.reminders?.trim() || null;
  const healthSafety = block.healthSafety?.trim() || null;
  const ageRestrictions = block.ageRestrictions?.trim() || null;
  const cancellationPolicy = block.cancellationPolicy?.trim() || null;
  const refundPolicy = block.refundPolicy?.trim() || null;
  const weatherPolicy = block.weatherPolicy?.trim() || null;
  const additionalNotes = block.additionalNotes?.trim() || null;

  const hasBring = bring != null;
  const hasWear = wear != null;
  const hasReminders = reminders != null;
  const hasHealthSafety = healthSafety != null;
  const hasAgeRestrictions = ageRestrictions != null;
  const hasCancellation = cancellationPolicy != null;
  const hasRefund = refundPolicy != null;
  const hasWeather = weatherPolicy != null;
  const hasAdditionalNotes = additionalNotes != null;

  const bringWearAny =
    hasBring || hasWear || hasReminders || hasHealthSafety || hasAgeRestrictions;
  const policiesAny =
    hasCancellation || hasRefund || hasWeather || hasAdditionalNotes;

  if (!bringWearAny && !policiesAny) return <></>;

  return (
    <>
      {bringWearAny && (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            {title}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {hasBring && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  What to bring
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {bring}
                </p>
              </div>
            )}
            {hasWear && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  What to wear
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {wear}
                </p>
              </div>
            )}
            {hasReminders && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Important reminders
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {reminders}
                </p>
              </div>
            )}
            {hasHealthSafety && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Health and safety
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {healthSafety}
                </p>
              </div>
            )}
            {hasAgeRestrictions && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Age restrictions
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {ageRestrictions}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
      {policiesAny && (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="mb-4 text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Policies
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {hasCancellation && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Cancellation policy
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {cancellationPolicy}
                </p>
              </div>
            )}
            {hasRefund && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Refund policy
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {refundPolicy}
                </p>
              </div>
            )}
            {hasWeather && (
              <div className="space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Weather policy
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {weatherPolicy}
                </p>
              </div>
            )}
            {hasAdditionalNotes && (
              <div className="sm:col-span-2 space-y-1.5">
                <p className="text-[11.5px] font-semibold text-slate-500">
                  Additional notes for guests
                </p>
                <p className="leading-relaxed text-[12.5px] text-slate-700">
                  {additionalNotes}
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}

export default function TourDetail() {
  const { slug = "" } = useParams();
  // Only the live tour is read here: the bundled catalogue still carries the
  // original prices, and the guest must see the price the admin set today.
  const tourState = useSafeQueryState(api.tours.get, slug ? { slug } : "skip");
  // The same live list the guest homepage renders, so other offers show the
  // identical photos, prices and visibility there and here.
  const liveTours = useSafeQuery(api.tours.list);

  // Open every tour at the top of its own page instead of keeping the scroll
  // position from the homepage, which used to drop guests into the related
  // tour offers further down.
  useEffect(() => {
    jumpToTop();
  }, [slug]);

  // A pending answer is not a missing tour: while the tour is still loading the
  // guest sees a skeleton, never "Tour not found".
  if (tourState.status === "pending") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-8">
          <div className="h-3 w-28 animate-pulse rounded-full bg-slate-200" />
          <div className="mt-6 aspect-[16/9] w-full animate-pulse rounded-3xl bg-slate-100" />
          <div className="mt-8 h-7 w-2/3 animate-pulse rounded-full bg-slate-200" />
          <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-slate-100" />
          <div className="mt-2.5 h-3 w-11/12 animate-pulse rounded-full bg-slate-100" />
          <div className="mt-2.5 h-3 w-9/12 animate-pulse rounded-full bg-slate-100" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (tourState.status === "error") {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-24 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#08243d]">
            We couldn&rsquo;t load this tour
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Check your connection, then try again. Nothing you booked is
            affected.
          </p>
          <Button
            className="mt-6 h-10 rounded-full px-5"
            onClick={() => window.location.reload()}
          >
            Reload
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const tour = tourState.data;

  if (!tour) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-24 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#08243d]">
            Tour not found
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            That route is not part of our Cebu collection.
          </p>
          <Button asChild className="mt-6 h-10 rounded-full px-5">
            <Link to="/#tours">See all tours</Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const related = (liveTours ?? [])
    .filter((item) => item.slug !== tour.slug && item.visible)
    .slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <Snowfall count={22} />

      {/* Cover photo only — no text sits on top of it. */}
      <section className="bg-white">
        {tour.photo ? (
          <img
            src={tour.photo}
            alt={tour.name}
            fetchPriority="high"
            decoding="async"
            className="mx-auto block h-auto max-h-[520px] w-full max-w-7xl object-contain"
          />
        ) : (
          <div
            className="mx-auto h-56 w-full max-w-7xl"
            style={{ backgroundImage: tourGradient(tour.slug) }}
          />
        )}
      </section>

      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="space-y-10">
            {/* Tour details, moved out of the photo and above “About this tour”. */}
            <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm sm:p-6">
              <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <Link to="/" className="hover:text-primary">
                  Home
                </Link>
                <span>/</span>
                <a href="/#tours" className="hover:text-primary">
                  Tours
                </a>
                <span>/</span>
                <span className="text-slate-700">{tour.shortName}</span>
              </nav>

              <FestivePill className="mt-4">
                Merry Christmas · Book a holiday escape
              </FestivePill>
              <p className="mt-3 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.18em] text-primary uppercase">
                <MapPin className="size-3.5" />
                {tour.region}
              </p>
              <h1 className="mt-2 text-balance text-[clamp(1.6rem,3.6vw,2.4rem)] leading-[1.1] font-bold tracking-tight text-[#08243d]">
                {tour.name}
              </h1>
              <p className="mt-2 max-w-2xl font-serif text-lg text-slate-600">
                {tour.tagline}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-sky-100 pt-4 text-[12.5px] text-slate-600">
                <span className="flex items-center gap-1.5">
                  <Clock3 className="size-4 text-primary" /> {tour.duration}
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="size-4 text-primary" />{" "}
                  {groupSizeLine(tour)}
                </span>
              </div>
            </section>

            {/* Overview */}
            <section>
              <h2 className="text-xl font-bold tracking-tight text-[#08243d]">
                About this tour
              </h2>
              <p className="mt-3 text-[14.5px] leading-7 text-slate-600">
                {tour.description}
              </p>

              <div className="mt-6 grid gap-2 sm:grid-cols-2">
                {tour.highlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-center gap-2 rounded-xl border border-sky-100 bg-white px-3.5 py-2.5 text-[12.5px] text-slate-700"
                  >
                    <Check className="size-4 shrink-0 text-primary" />
                    {highlight}
                  </div>
                ))}
              </div>
            </section>

            {/* Highlights, inclusions and exclusions */}
            <section className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-[13px] font-bold tracking-[0.12em] text-[#08243d] uppercase">
                  <span className="grid size-6 place-items-center rounded-full bg-amber-100 text-amber-600">
                    <Coffee className="size-3.5" />
                  </span>
                  Highlights
                </h3>
                <ul className="mt-4 space-y-2">
                  {tour.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-[12.5px] leading-6 text-slate-600"
                    >
                      <span className="mt-0.5 shrink-0 text-amber-500">
                        ▲
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid gap-4 sm:col-span-2">
                <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                  <h3 className="flex items-center gap-2 text-[13px] font-bold tracking-[0.12em] text-[#08243d] uppercase">
                    <span className="grid size-6 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                      <Check className="size-3.5" />
                    </span>
                    What&apos;s included
                  </h3>
                  <ul className="mt-4 space-y-2">
                    {tour.includes.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-[12.5px] leading-6 text-slate-600"
                      >
                        <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                  <h3 className="flex items-center gap-2 text-[13px] font-bold tracking-[0.12em] text-[#08243d] uppercase">
                    <span className="grid size-6 place-items-center rounded-full bg-rose-100 text-rose-500">
                      <X className="size-3.5" />
                    </span>
                    What&apos;s not included
                  </h3>
                  <ul className="mt-4 space-y-2">
                    {tour.excludes.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-[12.5px] leading-6 text-slate-600"
                      >
                        <X className="mt-0.5 size-3.5 shrink-0 text-rose-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>

            {/* What to bring and wear */}
            {label("What to bring and wear", {
              bring: tour.bring,
              wear: tour.wear,
              reminders: tour.reminders,
              healthSafety: tour.healthSafety,
              ageRestrictions: tour.ageRestrictions,
            })}

            {/* Policies */}
            {label("Policies", {
              cancellationPolicy: tour.cancellationPolicy,
              refundPolicy: tour.refundPolicy,
              weatherPolicy: tour.weatherPolicy,
              additionalNotes: tour.additionalNotes,
            })}

          </div>

          {/* Booking card */}
          <aside id="book-now" className="scroll-mt-24 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-[0_20px_44px_-28px_rgba(10,60,100,0.35)]">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                Price
              </p>
              {tour.discountPrice != null && tour.discountPrice > 0 ? (
                <div className="mt-1 space-y-1.5">
                  {/* Regular price, struck through in faded red with the save
                      badge beside it. */}
                  <div className="flex items-center gap-3">
                    <s className="text-xl line-through text-red-400">
                      {peso(tour.price)}
                    </s>
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-red-600">
                      Save {peso(tour.price - tour.discountPrice)}
                    </span>
                  </div>
                  {/* Discounted price — the figure guests should notice first,
                      kept in the site's oceanic blue. */}
                  <p className="text-3xl font-bold tracking-tight text-primary tabular-nums">
                    {peso(tour.discountPrice)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {isFlatPriceOffer(tour) ? "per booking" : "per guest"}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
                    Limited-time promotional offer!
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-3xl font-bold tracking-tight text-primary tabular-nums">
                    {peso(tour.price)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {isFlatPriceOffer(tour) ? "per booking" : "per guest"}
                  </p>
                </div>
              )}
              {isFlatPriceOffer(tour) && (
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  for up to {flatPriceTravellerText(tour)}
                </p>
              )}
              <p className="mt-1 text-[11.5px] text-slate-500">
                Pay on the day or online — nothing is charged at booking.
              </p>

              <dl className="mt-5 space-y-2.5 border-t border-sky-100 pt-4 text-[12.5px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <Clock3 className="size-3.5" /> Duration
                  </dt>
                  <dd className="font-medium">{tour.duration}</dd>
                </div>
                {tour.departure?.trim() && (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-slate-500">
                      <Clock3 className="size-3.5" /> Start / departure
                    </dt>
                    <dd className="text-right font-medium">
                      {tour.departure.trim()}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <CalendarDays className="size-3.5" /> Next departures
                  </dt>
                  <dd className="font-medium">{longDate(todayIso())}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-slate-500">
                    <Users className="size-3.5" /> Group size
                  </dt>
                  <dd className="font-medium">
                    {tour.groupLabel?.trim() || groupSizeLine(tour)}
                  </dd>
                </div>
              </dl>

              {tour.available ? (
                <Button
                  asChild
                  className="mt-5 h-11 w-full gap-2 rounded-full text-[13px]"
                >
                  <Link to={`/book?tour=${tour.slug}`}>
                    Book Now
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              ) : (
                <Button
                  disabled
                  className="mt-5 h-11 w-full rounded-full text-[13px]"
                >
                  Currently unavailable
                </Button>
              )}

              <ul className="mt-4 space-y-1.5 border-t border-sky-100 pt-4 text-[11px] text-slate-500">
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 shrink-0 text-primary" />
                  Free cancellation within 12 hours after booking
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="size-3.5 shrink-0 text-primary" />
                  Hotel Pickup
                </li>
                <li className="flex items-center gap-1.5">
                  <CreditCard className="size-3.5 shrink-0 text-primary" />
                  Online Payment or Pay on the day of your activity
                </li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Points guests on phones to the booking card above the long details. */}
        <ScrollToBookPrompt enabled={tour.available} />

        {/* Other Tour Offer — the same offer cards the guest homepage shows, so
            photos, prices and availability never differ between the two. */}
        <section className="mt-14 border-t border-sky-100 pt-10">
          <h2 className="text-xl font-bold tracking-tight text-[#08243d]">
            Other Tour Offer
          </h2>
          {related.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-sky-100 bg-white p-6 text-center text-[13px] text-slate-600">
              No other tours are published right now.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-8">
              {related.map((item) => (
                <TourOfferCard key={item.slug} tour={item} />
              ))}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <Button
              asChild
              variant="outline"
              className="h-11 gap-2 rounded-full border-sky-200 px-6 text-[12.5px]"
            >
              <Link to="/#tours">View other tours</Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
