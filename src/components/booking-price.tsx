import { hasFixedTotalPrice } from "@/convex/tourCatalog";
import { peso } from "@/lib/format";

type BookingLike = { total: number; guests: number; tourSlug: string };
type TourLike = { slug: string; price: number; discountPrice?: number };

/**
 * What the tour's limited-time offer means for one booking: the regular price
 * the guest would have paid, the offer price for the same guests, and whether
 * this particular booking was made with the discount or at full price.
 */
function bookingDiscount(booking: BookingLike, tour?: TourLike | null) {
  if (!tour) return null;
  const offerUnit = tour.discountPrice ?? 0;
  if (!(offerUnit > 0) || offerUnit >= tour.price) return null;

  // Some tours are priced per booking, not per guest (private transport and
  // the Cebu City Tour), so the group size never multiplies their price.
  const units = hasFixedTotalPrice(tour.slug)
    ? 1
    : Math.max(1, booking.guests);
  const regularTotal = tour.price * units;
  const offerTotal = offerUnit * units;

  return {
    regularTotal,
    offerTotal,
    paidTotal: booking.total,
    // Booked after the offer went live.
    gotOffer: booking.total <= offerTotal + 0.5,
    // Regular price minus what this guest actually pays.
    saved: Math.max(0, regularTotal - booking.total),
    // What they would save today, for a booking made at the regular price.
    offeredSaving: Math.max(0, booking.total - offerTotal),
  };
}

/**
 * The price line on a guest's booking card. When the tour is on offer it shows
 * the regular price struck through in the oceanic blue with the red save badge,
 * and for a booking made before the offer it shows what the same trip costs now
 * so the guest can see the difference.
 */
export function BookingPrice({
  booking,
  tour,
  note,
}: {
  booking: BookingLike;
  tour?: TourLike | null;
  note: string;
}) {
  const discount = bookingDiscount(booking, tour);

  if (!discount) {
    return (
      <>
        <p className="text-[14px] font-semibold tracking-tight tabular-nums">
          {peso(booking.total)}
        </p>
        <p className="text-muted-foreground text-[10.5px]">{note}</p>
      </>
    );
  }

  if (discount.gotOffer) {
    return (
      <>
        <s className="text-[12.5px] font-medium text-primary line-through decoration-red-600 tabular-nums">
          {peso(discount.regularTotal)}
        </s>
        <p className="text-[14px] font-bold tracking-tight text-red-600 tabular-nums">
          {peso(discount.paidTotal)}
        </p>
        <p className="text-muted-foreground text-[10.5px]">{note}</p>
        <p className="mt-1 inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.08em] text-white uppercase">
          Save {peso(discount.saved)}
        </p>
      </>
    );
  }

  return (
    <>
      <p className="text-[14px] font-semibold tracking-tight tabular-nums">
        {peso(discount.paidTotal)}
      </p>
      <p className="text-muted-foreground text-[10.5px]">{note}</p>
      <p className="mt-1 text-[10.5px] font-semibold text-red-600">
        Limited-time offer: {peso(discount.offerTotal)} — save{" "}
        {peso(discount.offeredSaving)}
      </p>
    </>
  );
}
