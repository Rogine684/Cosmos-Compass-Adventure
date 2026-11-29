import { BookingPrice } from "@/components/booking-price";
import { CompassMark, SiteHeader } from "@/components/site-chrome";
import { TourArt } from "@/components/tour-art";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

import { useAuth } from "@/hooks/use-auth";
import { initials, longDate, slotLabel, todayIso } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { format } from "date-fns";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Compass,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link, useNavigate } from "react-router";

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
  paymentStatus?: "unpaid" | "pending" | "paid" | "paid_online" | "refunded";
  paymentMethod?: string;
};

function paymentBadge(booking: BookingRow) {
  if (booking.status === "cancelled") {
    return { label: "Void", className: "bg-muted text-muted-foreground" };
  }
  if (
    booking.paymentStatus === "paid" ||
    booking.paymentStatus === "paid_online"
  ) {
    return {
      label: booking.paymentMethod
        ? `Paid via ${booking.paymentMethod}`
        : booking.paymentStatus === "paid_online"
          ? "Paid online"
          : "Paid",
      className: "bg-emerald-500/10 text-emerald-700",
    };
  }
  if (booking.paymentStatus === "unpaid") {
    return { label: "Unpaid", className: "bg-red-500/10 text-red-600" };
  }
  if (booking.paymentStatus === "refunded") {
    return {
      label: "Refunded",
      className: "bg-sky-500/10 text-sky-700",
    };
  }
  return {
    label: booking.status === "pending" ? "Pending confirmation" : "Pending",
    className: "bg-amber-500/10 text-amber-700",
  };
}

type TourRow = FunctionReturnType<typeof api.tours.list>[number];

function BookingCard({
  booking,
  tour,
}: {
  booking: BookingRow;
  tour?: TourRow;
}) {
  const slug: string = booking.tourSlug ? booking.tourSlug : "cebu-city";
  const photo = tour?.photo;
  const cancelled = booking.status === "cancelled";
  const payment = paymentBadge(booking);

  return (
    <article className="surface flex flex-col gap-4 overflow-hidden rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5">
      {photo ? (
        <img
          src={photo}
          alt={booking.tourName}
          loading="lazy"
          decoding="async"
          className={cn(
            "h-24 w-full shrink-0 rounded-xl object-cover sm:h-24 sm:w-32",
            cancelled && "opacity-60 grayscale-[0.35]",
          )}
        />
      ) : (
        <TourArt
          slug={slug}
          compact
          className={cn(
            "h-24 w-full shrink-0 rounded-xl sm:h-24 sm:w-32",
            cancelled && "opacity-60 grayscale-[0.35]",
          )}
        />
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="secondary"
            className={cn(
              "rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase",
              cancelled
                ? "bg-muted text-muted-foreground"
                : "bg-emerald-500/10 text-emerald-700",
            )}
          >
            {cancelled ? "Cancelled" : "Confirmed"}
          </Badge>
          <Badge
            variant="secondary"
            className={cn(
              "rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase",
              payment.className,
            )}
          >
            {payment.label}
          </Badge>
          <span className="text-muted-foreground text-[10px] font-medium tracking-[0.12em] uppercase">
            {booking.reference}
          </span>
        </div>

        <h3 className="mt-2 text-[15px] leading-snug font-semibold tracking-tight">
          {booking.tourName}
        </h3>

        <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[11.5px]">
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

      <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
        <div className="sm:text-right">
          <BookingPrice
            booking={booking}
            tour={tour}
            note={cancelled ? "released" : "due on the day"}
          />
        </div>
      </div>
    </article>
  );
}

export default function GuestProfile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const bookings = useQuery(api.bookings.listMine);
  const tours = useQuery(api.tours.list);


  const today = todayIso();
  const rows = (bookings ?? []) as BookingRow[];
  const upcoming = rows.filter(
    (booking) => booking.status !== "cancelled" && booking.date >= today,
  );
  const history = rows.filter(
    (booking) => !(booking.status !== "cancelled" && booking.date >= today),
  );
  const confirmed = rows.filter((booking) => booking.status === "confirmed");
  const guestCount = confirmed.reduce(
    (sum, booking) => sum + booking.guests,
    0,
  );
  const memberSince = user?._creationTime
    ? format(new Date(user._creationTime), "MMM yyyy")
    : "—";

  async function handleSignOut() {
    await signOut();
    navigate("/", { replace: true });
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          <div className="space-y-6">
            {/* Profile identity */}
            <section className="surface relative overflow-hidden rounded-3xl p-6 sm:p-7">
              <CompassMark className="text-primary/6 pointer-events-none absolute -top-14 -right-10 size-56" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className="bg-primary text-primary-foreground grid size-14 shrink-0 place-items-center rounded-2xl text-[16px] font-semibold shadow-sm overflow-hidden">
                    {user?.image ? (
                      <img
                        alt={user.name || `${user.email} avatar`}
                        className="size-full object-cover"
                        src={user.image}
                      />
                    ) : (
                      <span className="size-full flex items-center justify-center">
                        {initials(user?.name, user?.email) || "G"}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-muted-foreground text-[10.5px] font-semibold tracking-[0.18em] uppercase">
                      Guest profile
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                      {user?.name || "Traveller"}
                    </h1>
                    <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-[12px]">
                      <Mail className="size-3.5" />
                      {user?.email || "—"}
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  className="h-10 shrink-0 gap-2 rounded-full px-4 text-[13px]"
                >
                  <Link to="/book">
                    <Plus className="size-4" />
                    Book a tour
                  </Link>
                </Button>
              </div>

              <dl className="relative mt-6 grid grid-cols-2 gap-4 border-t border-border/70 pt-5 sm:grid-cols-4">
                {[
                  { label: "Member since", value: memberSince },
                  { label: "Upcoming trips", value: String(upcoming.length) },
                  { label: "Total bookings", value: String(rows.length) },
                  { label: "Guests hosted", value: String(guestCount) },
                ].map((item) => (
                  <div key={item.label}>
                    <dt className="text-muted-foreground text-[10px] font-semibold tracking-[0.12em] uppercase">
                      {item.label}
                    </dt>
                    <dd className="mt-1 text-[14px] font-semibold tracking-tight">
                      {bookings === undefined ? "—" : item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* My bookings */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold tracking-tight">
                  My bookings
                </h2>
                <span className="text-muted-foreground text-[11px]">
                  {upcoming.length} upcoming
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {bookings === undefined ? (
                  <div className="border-border bg-card/60 text-muted-foreground flex items-center gap-3 rounded-2xl border border-dashed px-5 py-10 text-sm">
                    <Loader2 className="size-4 animate-spin" />
                    Loading your bookings…
                  </div>
                ) : upcoming.length === 0 ? (
                  <div className="surface relative overflow-hidden rounded-2xl px-6 py-10 text-center">
                    <div className="bg-accent text-accent-foreground relative mx-auto grid size-11 place-items-center rounded-full">
                      <Compass className="size-5" strokeWidth={1.6} />
                    </div>
                    <h3 className="relative mt-3 text-[14px] font-semibold">
                      No upcoming trips
                    </h3>
                    <p className="text-muted-foreground relative mx-auto mt-1.5 max-w-sm text-[12.5px] leading-6">
                      Pick one of our four signature routes and hold your seats
                      in about a minute.
                    </p>
                    <Button
                      asChild
                      className="relative mt-4 h-9 gap-2 rounded-full px-4 text-[12.5px]"
                    >
                      <Link to="/book">
                        Browse tours
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                ) : (
                  upcoming.map((booking) => (
                    <BookingCard
                      key={booking._id}
                      booking={booking}
                      tour={tours?.find(
                        (tour) => tour.slug === booking.tourSlug,
                      )}
                    />
                  ))
                )}
              </div>
            </section>

            {/* Booking history */}
            <section>
              <div className="flex items-baseline justify-between">
                <h2 className="text-[15px] font-semibold tracking-tight">
                  Booking history
                </h2>
                <span className="text-muted-foreground text-[11px]">
                  {history.length} record{history.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {bookings !== undefined && history.length === 0 ? (
                  <p className="text-muted-foreground border-border rounded-2xl border border-dashed px-5 py-6 text-[12.5px] leading-6">
                    Past and cancelled trips will appear here.
                  </p>
                ) : (
                  history.map((booking) => (
                    <BookingCard
                      key={booking._id}
                      booking={booking}
                      tour={tours?.find(
                        (tour) => tour.slug === booking.tourSlug,
                      )}
                    />
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Account settings */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="surface rounded-2xl p-5">
              <h2 className="text-[14px] font-semibold tracking-tight">
                Account settings
              </h2>

              <dl className="mt-4 space-y-3 text-[12px]">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Gmail</dt>
                  <dd className="max-w-[62%] truncate text-right font-medium">
                    {user?.email || "—"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Password</dt>
                  <dd className="font-medium tracking-[0.2em]">••••••••</dd>
                </div>
                {user?.image && (
                  <div className="flex items-start justify-between gap-4 rounded-lg border border-border/70 bg-muted/30 p-3">
                    <div className="min-w-0">
                      <p className="text-muted-foreground">Profile photo</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        You can change it on your profile page.
                      </p>
                    </div>
                    <img
                      alt={user.name || `${user.email} photo`}
                      className="size-8 rounded-full object-cover shrink-0"
                      src={user.image}
                    />
                  </div>
                )}
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Account status</dt>
                  <dd className="flex items-center gap-1 font-medium text-emerald-700">
                    <ShieldCheck className="size-3.5" />
                    Verified
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2 border-t border-border/70 pt-4">
                <Button
                  asChild
                  variant="outline"
                  className="bg-card h-10 w-full gap-2 rounded-full text-[12.5px]"
                >
                  <Link to="/forgot-password">
                    <KeyRound className="size-3.5" />
                    Change password
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  onClick={handleSignOut}
                  className="text-muted-foreground hover:text-destructive h-10 w-full gap-2 rounded-full text-[12.5px]"
                >
                  <LogOut className="size-3.5" />
                  Log out
                </Button>
              </div>
            </section>

            <section className="surface rounded-2xl p-5">
              <h2 className="text-[14px] font-semibold tracking-tight">
                Need a hand?
              </h2>
              <p className="text-muted-foreground mt-2 text-[12px] leading-6">
                Reply to your confirmation email or message the team and
                we&apos;ll move your departure at no cost.
              </p>
              <p className="text-muted-foreground mt-3 text-[12px] font-medium">
                +63 32 512 4408
              </p>
              <p className="text-muted-foreground text-[11px]">
                Daily, 6:00 AM – 9:00 PM (PHT)
              </p>
            </section>

            <p className="text-muted-foreground flex items-start gap-2 px-1 text-[10.5px] leading-5">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
              Your bookings are private to this account. Always log out on a
              shared device.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
