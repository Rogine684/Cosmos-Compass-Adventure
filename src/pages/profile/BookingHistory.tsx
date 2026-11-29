import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TourArt } from "@/components/tour-art";
import { FestivePanel } from "@/components/christmas";
import { longDate, slotLabel, todayIso, peso } from "@/lib/format";
import { CalendarDays, Clock3, Users, MapPin } from "lucide-react";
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
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus?:
    | "unpaid"
    | "pending"
    | "paid"
    | "paid_online"
    | "partial"
    | "refunded";
};

export default function BookingHistory() {
  const bookings = useQuery(api.bookings.listMine);
  const today = todayIso();
  const rows = (bookings ?? []) as BookingRow[];
  const history = rows.filter(
    (booking) => booking.status === "cancelled" || booking.date < today,
  );
  const confirmedPast = rows.filter(
    (booking) => booking.status === "confirmed" && booking.date < today,
  );
  const cancelled = rows.filter((booking) => booking.status === "cancelled");

  function TourCard({ booking }: { booking: BookingRow }) {
    const slug = booking.tourSlug || "cebu-city";

    return (
      <article className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-4 shadow-sm sm:flex-row sm:items-start sm:gap-4 sm:p-5">
        <TourArt
          slug={slug}
          compact
          className={`h-16 w-full shrink-0 rounded-xl sm:h-16 sm:w-20 ${
            booking.status === "cancelled" ? "opacity-60 grayscale-[0.35]" : ""
          }`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className={`rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase ${
                booking.status === "cancelled"
                  ? "bg-muted text-muted-foreground"
                  : "bg-emerald-500/10 text-emerald-700"
              }`}
            >
              {booking.status === "cancelled" ? "Cancelled" : "Completed"}
            </Badge>
            <Badge
              variant="secondary"
              className="rounded-full border-0 px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase"
            >
              {booking.date === today ? "Today" : ""}
            </Badge>
            <span className="text-muted-foreground text-[10px] font-medium tracking-[0.12em] uppercase">
              {booking.reference}
            </span>
          </div>
          <h3 className="mt-1 text-[14px] leading-snug font-semibold tracking-tight">
            {booking.tourName}
          </h3>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3" />
              {longDate(booking.date)}
            </span>
            <span className="flex items-center gap-1">
              <Clock3 className="size-3" />
              {slotLabel(booking.slot)}
            </span>
            <span className="flex items-center gap-1">
              <Users className="size-3" />
              {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
            </span>
            {booking.pickup && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3" />
                {booking.pickup}
              </span>
            )}
          </div>
        </div>
        <div className="sm:text-right sm:border-t sm:border-border/70 sm:pt-3">
          <p className="text-[13px] font-semibold tracking-tight">
            {peso(booking.total)}
          </p>
          <p className="text-muted-foreground text-[10px]">
            {booking.status === "cancelled" ? "released" : "completed trip"}
          </p>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <FestivePanel>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Booking History
        </h1>
        <p className="mt-1 text-sm text-rose-100/85">
          Past trips and cancelled bookings sit here.
        </p>
      </FestivePanel>

      {history.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-6 text-center sm:p-8">
          <div className="bg-muted text-muted-foreground mx-auto grid size-11 place-items-center rounded-full">
            <Clock3 className="size-5" />
          </div>
          <h3 className="mt-3 text-[14px] font-semibold">
            No booking history yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
            Past and cancelled trips will appear here after your first confirmed
            booking.
          </p>
        </Card>
      ) : (
        <Card>
          <CardContent className="space-y-3">
            {confirmedPast.length > 0 && (
              <>
                <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-2">
                  Completed trips
                </p>
                {confirmedPast.map((booking) => (
                  <TourCard key={booking._id} booking={booking} />
                ))}
              </>
            )}
            {cancelled.length > 0 && (
              <>
                <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-4">
                  Cancelled bookings
                </p>
                {cancelled.map((booking) => (
                  <TourCard key={booking._id} booking={booking} />
                ))}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {history.length > 0 && (
        <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground leading-relaxed">
          Your booking history is private to this account. If you need a copy of
          a confirmation, use the reference number above or contact us from Chat
          Support.
        </div>
      )}
    </div>
  );
}
