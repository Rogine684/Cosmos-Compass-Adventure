import { Button } from "@/components/ui/button";
import {
  flatPriceTravellerText,
  groupSizeLine,
  isFlatPriceOffer,
  type Tour,
} from "@/convex/tourCatalog";
import { peso } from "@/lib/format";
import { gateHref, HIDDEN_PRICE } from "@/lib/guest";
import { tourGradient } from "@/lib/tour-theme";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "react-router";
import {
  ArrowUpRight,
  Clock3,
  MapPin,
  Users,
} from "lucide-react";

/**
 * Panel B of a tour on the guest homepage: the offer itself — cover photo,
 * name, price, short description, destination, duration, inclusions and both
 * actions. It always sits directly underneath that tour's title panel.
 */
export function TourOfferCard({ tour }: { tour: Tour }) {
  const priceIsFlat = isFlatPriceOffer(tour);
  const unit = priceIsFlat ? "per booking" : "per guest";
  const { isAuthenticated } = useAuth();
  // Guests can read the card; opening the full details or starting a booking
  // sends them to the existing sign-in / registration portal first, and that
  // portal brings them straight back to the page they picked.
  const detailsHref = gateHref(isAuthenticated, `/tours/${tour.slug}`);
  const bookHref = gateHref(isAuthenticated, `/book?tour=${tour.slug}`);

  return (
    <article className="group card-lift overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        <Link
          to={detailsHref}
          className="relative block min-h-[150px] lg:min-h-full"
          aria-label={`Open ${tour.name}`}
        >
          {/* The photo keeps its own proportions and fits the frame exactly:
              full width, natural height, never cropped or stretched. */}
          <div
            className="relative flex min-h-[150px] w-full items-center justify-center overflow-hidden bg-slate-100 lg:h-full"
            style={{ backgroundImage: tourGradient(tour.slug) }}
          >
            {tour.photo && (
              <img
                src={tour.photo}
                alt={`${tour.name} — ${tour.region}`}
                loading="lazy"
                decoding="async"
                className="block h-auto w-full lg:h-full lg:object-contain"
              />
            )}
            {!tour.available && (
              <span className="absolute top-4 right-4 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-700 uppercase">
                Unavailable
              </span>
            )}
          </div>
        </Link>

        <div className="flex min-w-0 flex-col p-5 sm:p-6">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-xl font-semibold tracking-tight text-foreground sm:text-[1.35rem]">
              {/* The individual tour's own name — never the destination
                  heading that sits above the cards. */}
              {tour.name || tour.shortName}
            </h3>

            <div className="mt-2">
              <p className="text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Price
              </p>
              {tour.priceHidden ? (
                <div className="mt-1">
                  <p className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
                    {HIDDEN_PRICE}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Sign in to see the price
                  </p>
                </div>
              ) : tour.discountPrice != null && tour.discountPrice > 0 ? (
                <div className="mt-1 space-y-1.5">
                  {/* Regular price, struck through in the oceanic blue, with
                      the red save badge beside it. */}
                  <div className="flex items-center gap-3">
                    <s className="text-xl line-through decoration-red-600 text-primary tabular-nums">
                      {peso(tour.price)}
                    </s>
                    <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                      Save {peso(tour.price - tour.discountPrice)}
                    </span>
                  </div>
                  {/* Discounted price — the figure guests should notice first,
                      in bold promo red. */}
                  <p className="text-3xl font-extrabold tracking-tight text-red-600 tabular-nums">
                    {peso(tour.discountPrice)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{unit}</p>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-red-600">
                    Limited-Time Offer!
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-2xl font-semibold tracking-tight text-primary tabular-nums">
                    {peso(tour.price)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">{unit}</p>
                </div>
              )}
              {priceIsFlat && !tour.priceHidden && (
                <p className="text-[11px] text-muted-foreground">
                  for up to {flatPriceTravellerText(tour)}
                </p>
              )}
            </div>
          </div>

          <p className="mt-3 line-clamp-2 text-[13.5px] leading-6 text-muted-foreground">
            {tour.tagline}
          </p>

          <dl className="mt-4 grid gap-x-6 gap-y-1.5 text-[12px] text-muted-foreground sm:grid-cols-2">
            <div className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <dt className="sr-only">Destination</dt>
              <dd className="truncate">{tour.region}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock3 className="size-3.5 shrink-0 text-primary" />
              <dt className="sr-only">Duration</dt>
              <dd>{tour.duration}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="size-3.5 shrink-0 text-primary" />
              <dt className="sr-only">Group size</dt>
              <dd>
                {tour.groupLabel?.trim() ||
                  `Group · ${groupSizeLine(tour)}`}
              </dd>
            </div>
          </dl>

          <div className="mt-auto grid grid-cols-2 gap-2 pt-4 sm:gap-3">
            <Button
              asChild
              variant="outline"
              className="h-11 w-full rounded-full px-4 text-[12.5px]"
            >
              <Link to={detailsHref}>View Details</Link>
            </Button>
            <Button
              asChild
              className="h-11 w-full gap-1.5 rounded-full px-4 text-[12.5px]"
            >
              <Link to={bookHref}>
                Book Now
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
