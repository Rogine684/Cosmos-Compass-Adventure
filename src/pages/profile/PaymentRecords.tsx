import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { TourArt } from "@/components/tour-art";
import { FestivePanel } from "@/components/christmas";
import { CompassMark } from "@/components/site-chrome";
import { useSite } from "@/hooks/use-site";
import { longDate, slotLabel, todayIso, peso } from "@/lib/format";
import {
  CalendarDays,
  Clock3,
  Users,
  MapPin,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  CreditCard,
  Banknote,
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
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus?:
    | "unpaid"
    | "pending"
    | "paid"
    | "paid_online"
    | "partial"
    | "refunded";
  paymentChoice?: "cash" | "online";
  paymentMethod?: string;
  amountPaid?: number;
  paidAt?: number;
};

function StatusBadge({ booking }: { booking: BookingRow }) {
  if (booking.status === "cancelled") {
    return (
      <Badge
        variant="secondary"
        className="bg-muted text-muted-foreground border-0 gap-1"
      >
        <CreditCard className="size-3.5" />
        Void
      </Badge>
    );
  }
  switch (booking.paymentStatus) {
    case "paid":
      return (
        <Badge
          variant="secondary"
          className="bg-emerald-500/10 text-emerald-700 border-0 gap-1"
        >
          <CheckCircle2 className="size-3.5" />
          Paid in full
        </Badge>
      );
    case "paid_online":
      return (
        <Badge
          variant="secondary"
          className="bg-emerald-500/10 text-emerald-700 border-0 gap-1"
        >
          <CheckCircle2 className="size-3.5" />
          {booking.paymentMethod
            ? `Paid via ${booking.paymentMethod}`
            : "Paid online"}
        </Badge>
      );
    case "unpaid":
      return (
        <Badge
          variant="secondary"
          className="bg-red-500/10 text-red-600 border-0 gap-1"
        >
          <AlertCircle className="size-3.5" />
          Unpaid
        </Badge>
      );
    case "partial":
      return (
        <Badge
          variant="secondary"
          className="bg-amber-500/10 text-amber-700 border-0 gap-1"
        >
          <AlertCircle className="size-3.5" />
          Part paid
        </Badge>
      );
    case "refunded":
      return (
        <Badge
          variant="secondary"
          className="bg-sky-500/10 text-sky-700 border-0 gap-1"
        >
          <Banknote className="size-3.5" />
          Refunded
        </Badge>
      );
    case "pending":
      return (
        <Badge
          variant="secondary"
          className="bg-amber-500/10 text-amber-700 border-0 gap-1"
        >
          <DollarSign className="size-3.5" />
          Payment pending
        </Badge>
      );
    default:
      return (
        <Badge
          variant="secondary"
          className="bg-amber-500/10 text-amber-700 border-0 gap-1"
        >
          <DollarSign className="size-3.5" />
          {booking.paymentChoice === "online"
            ? "Online payment pending"
            : "Pay on the day"}
        </Badge>
      );
  }
}

function PaymentRow({ booking }: { booking: BookingRow }) {
  const slug = booking.tourSlug || "cebu-city";

  return (
    <article className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-4 shadow-sm sm:flex-row sm:items-start sm:gap-4 sm:p-5">
      <TourArt
        slug={slug}
        compact
        className={`h-14 w-full shrink-0 rounded-xl sm:h-14 sm:w-16 ${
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
            {booking.status === "cancelled" ? "Cancelled" : "Confirmed"}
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
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold tracking-tight">
            {peso(booking.total)}
          </p>
          <StatusBadge booking={booking} />
        </div>
        <p className="mt-0.5 text-[10.5px] text-muted-foreground">
          {booking.status === "cancelled"
            ? "released"
            : booking.paymentStatus === "paid" ||
                booking.paymentStatus === "paid_online"
              ? booking.paymentMethod
                ? `paid via ${booking.paymentMethod}`
                : "settled"
              : booking.paymentStatus === "refunded"
                ? "refunded"
                : booking.paymentStatus === "unpaid"
                  ? "unpaid"
                  : "due on the day"}
        </p>
        {booking.paidAt ? (
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Recorded {longDate(new Date(booking.paidAt).toISOString().slice(0, 10))}
          </p>
        ) : null}
      </div>
    </article>
  );
}

export default function PaymentRecords() {
  const bookings = useQuery(api.bookings.listMine);
  const site = useSite();
  const today = todayIso();
  const rows = (bookings ?? []) as BookingRow[];
  const active = rows.filter(
    (booking) => booking.status !== "cancelled" && booking.date >= today,
  );
  const recent = rows.filter(
    (booking) => booking.status !== "cancelled" && booking.date < today,
  );

  function summaryLine(label: string, value: string) {
    return (
      <div className="flex items-center justify-between py-2 text-[11.5px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
    );
  }

  const paidCount = rows.filter(
    (booking) =>
      booking.status !== "cancelled" &&
      (booking.paymentStatus === "paid" ||
        booking.paymentStatus === "paid_online"),
  ).length;
  const pendingCount = rows.filter(
    (booking) =>
      booking.status !== "cancelled" &&
      (booking.paymentStatus === "pending" ||
        booking.paymentStatus === "unpaid" ||
        booking.paymentStatus === undefined),
  ).length;
  const partialCount = rows.filter(
    (booking) =>
      booking.status === "confirmed" && booking.paymentStatus === "partial",
  ).length;
  const refundedCount = rows.filter(
    (booking) =>
      booking.status === "confirmed" && booking.paymentStatus === "refunded",
  ).length;
  const cancelledCount = rows.filter(
    (booking) => booking.status === "cancelled",
  ).length;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <FestivePanel>
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          Payment Records
        </h1>
        <p className="mt-1 text-sm text-rose-100/85">
          Your receipts and balances sit here. Payments are settled with your
          guide on the day.
        </p>
      </FestivePanel>

      <Card>
        <CardContent className="space-y-4">
          <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">
            Summary
          </p>
          <div className="grid grid-cols-1 gap-0 border-y border-border/70 divide-y divide-border/70">
            {summaryLine(
              "Booked trips",
              `${rows.filter((b) => b.status !== "cancelled").length} trip${
                rows.filter((b) => b.status !== "cancelled").length === 1
                  ? ""
                  : "s"
              }`,
            )}
            {summaryLine(
              "Paid in full",
              `${paidCount} trip${paidCount === 1 ? "" : "s"}`,
            )}
            {summaryLine(
              "Part paid",
              `${partialCount} trip${partialCount === 1 ? "" : "s"}`,
            )}
            {summaryLine(
              "Pay on the day",
              `${pendingCount} trip${pendingCount === 1 ? "" : "s"}`,
            )}
            {summaryLine(
              "Refunded",
              `${refundedCount} trip${refundedCount === 1 ? "" : "s"}`,
            )}
          </div>
        </CardContent>
      </Card>

      <section aria-label="Online payment">
        <h2 className="text-[15px] font-semibold tracking-tight">
          Online payment
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Scan the QR code below, then send your booking reference or a
          transaction screenshot to Customer Service.
        </p>

        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {site.onlinePaymentQr ? (
              <img
                src={site.onlinePaymentQr}
                alt="Online payment QR code"
                className="size-40 shrink-0 rounded-xl border border-amber-200 bg-white object-contain p-2"
              />
            ) : (
              <div className="grid size-40 shrink-0 place-items-center rounded-xl border border-dashed border-amber-300 bg-white p-3 text-center text-[11px] leading-5 text-amber-700">
                QR code is provided by Customer Service
              </div>
            )}
            <div className="min-w-0 text-[12px] leading-6 text-amber-900">
              <p>{site.onlinePaymentInstructions}</p>
              <p className="mt-2">
                <span className="font-semibold">Account name:</span>{" "}
                {site.paymentAccountName || "Cosmos Compass Adventure Philippines"}
              </p>
              <p>
                <span className="font-semibold">Amount:</span> {peso(0)}
              </p>
            </div>
          </div>
          {site.paymentMethods.length > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {site.paymentMethods.map((method, index) => (
                <div
                  key={`${method.name}-${index}`}
                  className="flex items-center gap-3 rounded-xl border border-amber-200 bg-white p-2.5"
                >
                  {method.qrUrl ? (
                    <img
                      src={method.qrUrl}
                      alt={`${method.name} QR code`}
                      className="size-16 shrink-0 rounded-lg border border-amber-100 bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="grid size-16 shrink-0 place-items-center rounded-lg border border-dashed border-amber-300 text-[10px] text-amber-700">
                      QR
                    </div>
                  )}
                  <p className="min-w-0 text-[11.5px] leading-5 font-semibold break-words text-amber-900">
                    {method.name}
                  </p>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 rounded-lg bg-amber-200/70 px-3 py-2.5 text-[11.5px] leading-5 font-semibold text-amber-950">
            PLEASE BE NOTED: Online payment methods may have a service charge added
            by your app or bank. After scanning and completing your payment, please
            send your booking reference number and payment transaction screenshot
            to Customer Service for Online Payment Confirmation.
          </p>
        </div>
      </section>

      <section aria-label="Trip payments">
        <h2 className="text-[15px] font-semibold tracking-tight">
          Trip payments
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Each booking shows its current payment status. A separate cash or
          on-site settlement is handled with your guide.
        </p>

        <Card className="mt-4">
          <CardContent className="space-y-3">
            {rows.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-dashed px-5 py-8 text-sm text-muted-foreground">
                <CompassMark className="size-4" />
                No payment records yet. Book a tour to see your receipts here.
              </div>
            ) : active.length === 0 &&
              recent.length === 0 &&
              refundedCount === 0 &&
              cancelledCount === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-dashed px-5 py-8 text-sm text-muted-foreground">
                <CompassMark className="size-4" />
                No payment records yet.
              </div>
            ) : (
              <>
                {active.length > 0 && (
                  <>
                    <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-2">
                      Active trips
                    </p>
                    {active.map((booking) => (
                      <PaymentRow key={booking._id} booking={booking} />
                    ))}
                  </>
                )}
                {recent.length > 0 && (
                  <>
                    <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-4">
                      Recent trips
                    </p>
                    {recent.map((booking) => (
                      <PaymentRow key={booking._id} booking={booking} />
                    ))}
                  </>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </section>

      <div className="rounded-2xl border border-border/70 bg-muted/30 p-4 text-xs text-muted-foreground leading-relaxed">
        All amounts are in Philippine pesos. If your booking shows{" "}
        <strong className="text-foreground">Pay on the day</strong>, settle with
        your guide at pickup. For refunds or adjustments, contact us from
        Customer Support with your booking reference.
      </div>
    </div>
  );
}
