import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { TourOfferCard } from "@/components/tour-offer-card";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import {
  TOUR_AREA_ORDER,
  defaultTourTitle,
  tourAreaSlug,
} from "@/convex/tourCatalog";
import { useSafeQuery } from "@/hooks/use-safe-query";
import { ArrowLeft, MapPin } from "lucide-react";
import { Link, useParams } from "react-router";

/**
 * One tour category. It lists every published tour offer filed under the
 * category, using the same TourOfferCard as the rest of the guest website, so
 * photos, prices, "View Details" and "Book Now" behave exactly as before.
 * The category cover photo belongs to the homepage card only and is not shown
 * here, so it can never stand in for a tour's own photo.
 */
export default function ToursCategory() {
  const { area = "" } = useParams<{ area: string }>();
  const sections = useSafeQuery(api.tourTitles.list);
  const liveTours = useSafeQuery(api.tours.list);

  // Only published tours are listed, and only the ones filed under this
  // category — another category's offers never leak in. The bundled catalogue
  // is never drawn here: its stock photos are no longer the website's photos,
  // so a moment of placeholder beats flashing them at a guest.
  const loading = liveTours === undefined;
  const tours = (liveTours ?? []).filter(
    (tour) => tour.visible && tourAreaSlug(tour) === area,
  );
  const section = sections?.find((row) => row.area === area);
  const knownArea = TOUR_AREA_ORDER.includes(area);
  const title = section?.title || (knownArea ? defaultTourTitle(area) : "");
  const description = section?.description?.trim();

  return (
    <div className="flex min-h-screen flex-col bg-[#fdf8f6]">
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-b from-[#a11228] via-[#8b0f20] to-[#7a0f1c]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(255,209,102,0.22),transparent_70%)]"
          />
          <div className="relative mx-auto w-full max-w-7xl px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-16">
            <Link
              to="/#tours"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-rose-100/90 uppercase transition-colors hover:text-white"
            >
              <ArrowLeft className="size-3.5" />
              All tour categories
            </Link>

            <p className="mt-6 flex items-center gap-2 text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
              <MapPin className="size-3.5" />
              Tour category
            </p>
            <h1 className="mt-3 text-balance font-serif text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.08] text-white">
              {title || "Tour category"}
            </h1>
            {description && (
              <p className="mt-4 max-w-2xl text-[14.5px] leading-7 text-rose-50/90">
                {description}
              </p>
            )}
            {tours.length > 0 && (
              <p className="mt-4 text-[11.5px] font-semibold tracking-[0.14em] text-rose-100/80 uppercase">
                {tours.length} published tour{tours.length === 1 ? "" : "s"}
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
          {loading ? (
            <div className="space-y-6" aria-hidden="true">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-40 animate-pulse rounded-3xl border border-[#e6d8d4] bg-white"
                />
              ))}
            </div>
          ) : tours.length > 0 ? (
            <>
              <h2 className="text-[13px] font-bold tracking-[0.1em] text-[#08243d] uppercase">
                Available tour packages
              </h2>
              <div className="mt-5 grid grid-cols-1 gap-6">
                {tours.map((tour) => (
                  <TourOfferCard key={tour.slug} tour={tour} />
                ))}
              </div>
            </>
          ) : (
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3 rounded-3xl border border-[#e6d8d4] bg-white p-8 text-center shadow-sm">
              <MapPin className="size-8 text-[#c9a86a]" />
              <p className="text-[15px] font-semibold text-[#08243d]">
                {knownArea || section
                  ? "No tour packages are published in this category yet."
                  : "That tour category isn't available."}
              </p>
              <p className="text-[12.5px] leading-6 text-slate-500">
                Browse the other destinations on the homepage, or message the
                team and we will send you the routes we are running.
              </p>
              <Button asChild className="mt-2 h-11 rounded-full px-5 text-[12.5px]">
                <Link to="/#tours">Browse all tour categories</Link>
              </Button>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
