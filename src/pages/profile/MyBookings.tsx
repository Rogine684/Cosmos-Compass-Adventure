import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingPrice } from "@/components/booking-price";
import { Card, CardContent } from "@/components/ui/card";
import { TourArt } from "@/components/tour-art";
import { ReviewPrompt } from "@/components/review-prompt";
import { FestivePanel } from "@/components/christmas";
import { longDate, slotLabel, todayIso } from "@/lib/format";
import type { FunctionReturnType } from "convex/server";
import {
  AlertCircle,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Clock3,
  Users,
  MapPin,
  Loader2,
} from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";

type BookingRow = {
  _id: Id<"bookings">;
  reference: string;
  tourSlug: string;
  tourName: string;
  date: string;
  slot: string;
  guests: number;
  total: number;
  pickup?: string;
  notes?: string;
  status: "pending" | "confirmed" | "cancelled" | "complete";
  paymentMethod?: string;
  amountPaid?: number;
  paidAt?: number;
  paymentStatus?:
    | "unpaid"
    | "pending"
    | "paid"
    | "paid_online"
    | "partial"
    | "refunded";
};

function PaymentBadge({ booking }: { booking: BookingRow }) {
  if (booking.status === "cancelled") {
    return (
      <Badge
        variant="secondary"
        className="bg-muted text-muted-foreground border-0"
      >
        <CalendarX2 className="size-3.5 mr-1" />
        Void
      </Badge>
    );
  }
  if (
    booking.paymentStatus === "paid" ||
    booking.paymentStatus === "paid_online"
  ) {
    return (
      <Badge
        variant="secondary"
        className="bg-emerald-500/10 text-emerald-700 border-0"
      >
        <CheckCircle2 className="size-3.5 mr-1" />
        {booking.paymentMethod
          ? `Paid via ${booking.paymentMethod}`
          : booking.paymentStatus === "paid_online"
            ? "Paid online"
            : "Paid"}
      </Badge>
    );
  }
  if (booking.paymentStatus === "unpaid") {
    return (
      <Badge
        variant="secondary"
        className="bg-red-500/10 text-red-600 border-0"
      >
        <AlertCircle className="size-3.5 mr-1" />
        Unpaid
      </Badge>
    );
  }
  if (booking.paymentStatus === "partial") {
    return (
      <Badge
        variant="secondary"
        className="bg-amber-500/10 text-amber-700 border-0"
      >
        <AlertCircle className="size-3.5 mr-1" />
        Part paid
      </Badge>
    );
  }
  if (booking.paymentStatus === "refunded") {
    return (
      <Badge
        variant="secondary"
        className="bg-sky-500/10 text-sky-700 border-0"
      >
        <AlertCircle className="size-3.5 mr-1" />
        Refunded
      </Badge>
    );
  }
  return (
    <Badge
      variant="secondary"
      className="bg-amber-500/10 text-amber-700 border-0"
    >
      <Clock3 className="size-3.5 mr-1" />
      Pending
    </Badge>
  );
}

type TourRow = FunctionReturnType<typeof api.tours.list>[number];

function BookingCard({
  booking,
  tour,
}: {
  booking: BookingRow;
  tour?: TourRow;
}) {
  const slug = booking.tourSlug || "cebu-city";
  const photo = tour?.photo;
  const cancelled = booking.status === "cancelled";
  const completed = booking.status === "complete";
  const payment = PaymentBadge({ booking });
  const priceNote = cancelled
    ? "released"
    : booking.paymentStatus === "paid" ||
        booking.paymentStatus === "paid_online"
      ? booking.paymentMethod
        ? `paid via ${booking.paymentMethod}`
        : "settled"
      : booking.paymentStatus === "unpaid"
        ? "unpaid"
        : "due on the day";

  return (
    <article className="flex flex-col gap-4 overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-5 shadow-sm sm:flex-row sm:items-start sm:gap-5">
      {photo ? (
        <img
          src={photo}
          alt={booking.tourName}
          loading="lazy"
          decoding="async"
          className={`h-24 w-full shrink-0 rounded-xl object-cover sm:h-24 sm:w-32 ${
            cancelled ? "opacity-60 grayscale-[0.35]" : ""
          }`}
        />
      ) : (
        <TourArt
          slug={slug}
          compact
          className={`h-24 w-full shrink-0 rounded-xl sm:h-24 sm:w-32 ${
            cancelled ? "opacity-60 grayscale-[0.35]" : ""
          }`}
        />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="secondary"
            className={`rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase ${
              cancelled
                ? "bg-muted text-muted-foreground"
                : completed
                  ? "bg-sky-500/10 text-sky-700"
                  : booking.status === "pending"
                    ? "bg-amber-500/10 text-amber-700"
                    : "bg-emerald-500/10 text-emerald-700"
            }`}
          >
            {cancelled
              ? "Cancelled"
              : completed
                ? "Completed"
                : booking.status === "pending"
                  ? "Pending confirmation"
                  : "Confirmed"}
          </Badge>
          {payment}
          <span className="text-muted-foreground text-[10px] font-medium tracking-[0.12em] uppercase">
            {booking.reference}
          </span>
        </div>
        <h3 className="mt-2 text-[15px] leading-snug font-semibold tracking-tight">
          {booking.tourName}
        </h3>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            {longDate(booking.date)}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="size-3.5" />
            {slotLabel(booking.slot)}
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="size-3.5" />
            {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
          </span>
          {booking.pickup && (
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              {booking.pickup}
            </span>
          )}
        </div>
      </div>
      <div className="sm:text-right sm:border-t sm:border-border/70 sm:pt-3">
        <BookingPrice booking={booking} tour={tour} note={priceNote} />
      </div>
    </article>
  );
}

export default function MyBookings() {
  const { user } = useAuth();
  const bookings = useQuery(api.bookings.listMine);
  const tours = useQuery(api.tours.list);
  const myReviews = useQuery(api.reviews.listMine);

  const today = todayIso();
  const rows = (bookings ?? []) as BookingRow[];
  const upcoming = rows.filter(
    (booking) =>
      booking.status !== "cancelled" &&
      booking.status !== "complete" &&
      booking.date >= today,
  );
  const completedTrips = rows.filter(
    (booking) => booking.status === "complete",
  );
  const reviewedBookings = new Set(
    (myReviews ?? []).map((review) => review.bookingId),
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <FestivePanel>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-rose-100/85">
              Your active and upcoming trips sit here.
            </p>
          </div>
          {user?.email && (
            <div className="min-w-0 sm:text-right">
              <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
                Signed in as
              </p>
              <p className="truncate text-sm font-medium text-white sm:max-w-[220px]">
                {user.email}
              </p>
            </div>
          )}
        </div>
      </FestivePanel>

      <section aria-label="Upcoming trips">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold tracking-tight">
            Upcoming trips
          </h2>
          <span className="text-muted-foreground text-[11px]">
            {upcoming.length} trip{upcoming.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {bookings === undefined ? (
            <Card className="border-dashed">
              <CardContent className="flex items-center gap-3 rounded-2xl border px-5 py-10 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading your trips…
              </CardContent>
            </Card>
          ) :           upcoming.length === 0 ? (
            <Card className="overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-6 text-center sm:p-8">
              <h3 className="text-[14px] font-semibold">
                No bookings yet? Click Browse Tour Offer.
              </h3>
              <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
                Pick one of our four signature routes and hold your seats in
                about a minute.
              </p>
              <Button
                className="mt-4 h-9 rounded-full px-4 text-[12.5px]"
                asChild
              >
                <a href="/#tours">
                  Browse Tour Offer
                  <CalendarDays className="ml-1.5 size-3.5" />
                </a>
              </Button>
            </Card>
          ) : (
            upcoming.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                tour={tours?.find((tour) => tour.slug === booking.tourSlug)}
              />
            ))
          )}
        </div>
      </section>

      {completedTrips.length > 0 && (
        <section aria-label="Completed adventures">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[15px] font-semibold tracking-tight">
              Completed adventures
            </h2>
            <span className="text-muted-foreground text-[11px]">
              {completedTrips.length} trip
              {completedTrips.length === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            Thank you for travelling with Cosmos Compass Adventure Philippines.
            Tell us how it went — your review helps future adventurers.
          </p>

          <div className="mt-4 space-y-3">
            {completedTrips.map((booking) => (
              <div key={booking._id} className="space-y-3">
                <BookingCard
                  booking={booking}
                  tour={tours?.find((tour) => tour.slug === booking.tourSlug)}
                />
                <ReviewPrompt
                  bookingId={booking._id}
                  tourName={booking.tourName}
                  reviewed={reviewedBookings.has(booking._id)}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="All bookings">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold tracking-tight">
            All bookings
          </h2>
          <span className="text-muted-foreground text-[11px]">
            {rows.length} record{rows.length === 1 ? "" : "s"}
          </span>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          This includes cancelled and past trips as well as upcoming ones.
        </p>
      </section>
    </div>
  );
}
