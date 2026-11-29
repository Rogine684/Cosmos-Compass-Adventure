import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { GlowLights, Snowfall } from "@/components/christmas";
import { GuestAvatar } from "@/components/guest-avatar";
import { Button } from "@/components/ui/button";
import { Plus, Star } from "lucide-react";

/** Reviews shown before the "Show more" button appears. */
const VISIBLE_REVIEWS = 4;

/**
 * Homepage social proof, sitting directly below the last tour offer. Only
 * reviews an administrator has switched on in the Guest Reviews panel appear.
 */
export function AdventurerReviews() {
  const reviews = useQuery(api.reviews.featured);
  const [showAll, setShowAll] = useState(false);

  if (!reviews || reviews.length === 0) return null;

  const average =
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  const visible = showAll ? reviews : reviews.slice(0, VISIBLE_REVIEWS);
  const remaining = reviews.length - VISIBLE_REVIEWS;

  return (
    <section
      id="reviews"
      aria-label="Adventurers' reviews"
      className="relative scroll-mt-24 overflow-hidden bg-transparent"
    >
      <GlowLights count={8} />
      <Snowfall contained count={12} />
      <div className="relative mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
              Adventurers&apos; Reviews
            </p>
            <h2 className="mt-3 text-balance text-[clamp(1.7rem,3.4vw,2.5rem)] leading-[1.1] font-bold tracking-tight text-white">
              Words from guests who explored with us
            </h2>
            <p className="mt-3 text-[14px] leading-7 text-rose-100/90">
              Real trips, real memories. These are reviews guests left after
              travelling with Cosmos Compass Adventure Philippines.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 backdrop-blur-sm">
            <span className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={
                    star <= Math.round(average)
                      ? "size-3.5 fill-amber-300 text-amber-300"
                      : "size-3.5 text-white/40"
                  }
                />
              ))}
            </span>
            <span className="text-[11.5px] font-semibold text-white">
              {average.toFixed(1)} / 5
            </span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visible.map((review) => (
            <figure
              key={review._id}
              className="card-lift flex min-w-0 flex-col items-center gap-2.5 rounded-2xl border border-white/20 bg-white p-5 text-center shadow-sm"
            >
              <GuestAvatar
                name={review.guestName}
                image={review.guestImage}
                className="size-14 text-[18px] ring-2 ring-sky-100"
              />
              <figcaption className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-slate-900">
                  {review.guestName}
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                  {review.tourName}
                </span>
              </figcaption>
              <span
                className="flex items-center gap-0.5"
                aria-label={`${review.rating} out of 5 stars`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={
                      star <= review.rating
                        ? "size-3.5 fill-amber-400 text-amber-400"
                        : "size-3.5 text-slate-300"
                    }
                  />
                ))}
              </span>
              <blockquote className="mt-auto text-[12.5px] leading-6 text-slate-700">
                “{review.message}”
              </blockquote>
            </figure>
          ))}
        </div>

        {/* Appears under the last visible review; one tap reveals them all. */}
        {!showAll && remaining > 0 && (
          <div className="mt-8 flex justify-center">
            <Button
              type="button"
              onClick={() => setShowAll(true)}
              className="h-11 gap-2 rounded-full bg-white px-6 text-[13px] font-semibold text-[#08243d] hover:bg-white/90"
            >
              Show more {remaining} review{remaining === 1 ? "" : "s"}
              <Plus className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
