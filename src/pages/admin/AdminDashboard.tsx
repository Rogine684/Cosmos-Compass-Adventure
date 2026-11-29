import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link, useNavigate } from "react-router";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAlarmSound } from "@/hooks/use-alarm-sound";
import { toast } from "sonner";
import {
  BellRing,
  Check,
  CheckCheck,
  MessageSquare,
  Star,
  Clock3,
  Loader2,
  CalendarDays,
  CheckCircle2,
  Search,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { longDate, peso, slotLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const MANILA = "Asia/Manila";

function formatBookedAt(value: number) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: MANILA,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function relativeDayLabel(dateIso: string, today: string) {
  if (dateIso === today) return "Today";
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);
  if (dateIso === tomorrow) return "Tomorrow";
  return longDate(dateIso);
}

function dayChipClass(dateIso: string, today: string) {
  if (dateIso === today) return "bg-emerald-50 text-emerald-700";
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000)
    .toISOString()
    .slice(0, 10);
  if (dateIso === tomorrow) return "bg-amber-50 text-amber-700";
  return "bg-sky-50 text-sky-700";
}

function formatToday(isoDate: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: MANILA,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${isoDate}T12:00:00Z`));
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-red-50 text-red-600",
    pending: "bg-amber-50 text-amber-700",
    completed: "bg-sky-50 text-sky-700",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold capitalize",
        styles[status] ?? "bg-slate-100 text-slate-600",
      )}
    >
      {status}
    </span>
  );
}

export default function AdminDashboard() {
  const data = useQuery(api.admin.dashboard);
  const dataStable = useQuery(api.admin.dashboard);
  const upcoming = useQuery(api.admin.upcomingTrips);
  const unreadMessages = useQuery(api.adminSupport.unreadCount);
  const unseenReviews = useQuery(api.reviews.unseenCount);
  const setBookingStatus = useMutation(api.admin.setBookingStatus);
  const navigate = useNavigate();
  const [reference, setReference] = useState("");
  const [inFlightIds, setInFlightIds] = useState<Set<string>>(new Set());
  const [lastActionError, setLastActionError] = useState<string | null>(null);
  const [forceRefresh, setForceRefresh] = useState(0);

  // Force a fresh server read after a confirm/cancel so the queue and alarm
  // recompute immediately instead of waiting on the next poll.
  const effectiveData =
    forceRefresh > 0 ? dataStable : data;
  const effectiveRequests = effectiveData?.requests ?? [];
  const effectivePendingCount = effectiveRequests.filter(
    (row) => row.status === "pending",
  ).length;

  const { blocked: alarmBlocked, unlock: unlockAlarm } = useAlarmSound(
    effectivePendingCount > 0,
  );

  useEffect(() => {
    if (effectivePendingCount > 0) {
      unlockAlarm();
    }
  }, [effectivePendingCount, unlockAlarm]);

  function isInFlight(id: Id<"bookings">) {
    return inFlightIds.has(id.toString());
  }

  async function decide(
    bookingId: Id<"bookings">,
    status: "pending" | "confirmed" | "cancelled",
  ) {
    const key = bookingId.toString();
    if (isInFlight(bookingId)) return;
    setInFlightIds((prev) => new Set(prev).add(key));
    setLastActionError(null);
    try {
      await setBookingStatus({ bookingId, status });
      toast.success(
        status === "confirmed"
          ? "Booking confirmed and moved to Booking."
          : status === "cancelled"
            ? "Booking request cancelled."
            : "Booking moved back to Pending.",
      );
      setForceRefresh((prev) => prev + 1);
      setInFlightIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    } catch (error) {
      setInFlightIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
      const message =
        error instanceof Error ? error.message : "Could not update that booking.";
      toast.error(message);
      setLastActionError(message);
    } finally {
      setInFlightIds((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  function searchReference(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = reference.trim();
    if (!value) return;
    navigate(`/admin/bookings?search=${encodeURIComponent(value)}`);
  }

  if (data === undefined) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading today&apos;s
        bookings…
      </div>
    );
  }

  const today = data.today;
  const cards = [
    {
      label: "Today's Booking",
      value: data.stats.today,
      icon: CalendarDays,
      href: `/admin/bookings?createdOn=${today}&status=all`,
      tone: "bg-primary/10 text-primary",
    },
    {
      label: "Confirmed",
      value: data.stats.confirmed,
      icon: CheckCircle2,
      href: `/admin/bookings?createdOn=${today}&status=confirmed`,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Pending",
      value: data.stats.pending,
      icon: Clock3,
      href: `/admin/bookings?createdOn=${today}&status=pending`,
      tone: "bg-amber-50 text-amber-600",
    },
    {
      label: "Cancelled",
      value: data.stats.cancelled,
      icon: XCircle,
      href: `/admin/bookings?createdOn=${today}&status=cancelled`,
      tone: "bg-red-50 text-red-600",
    },
    {
      label: "Complete",
      value: data.stats.complete,
      icon: CheckCheck,
      href: `/admin/bookings?createdOn=${today}&status=complete`,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Today&apos;s overview
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {formatToday(today)} · Philippines time
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/admin/reviews"
            aria-label={
              (unseenReviews ?? 0) > 0
                ? `Guest reviews: ${unseenReviews} new review${unseenReviews === 1 ? "" : "s"}`
                : "Guest reviews"
            }
            className="relative grid size-11 place-items-center rounded-full border border-sky-100 bg-white text-slate-600 shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Star className="size-5" />
            {(unseenReviews ?? 0) > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid min-w-[20px] place-items-center rounded-full bg-red-500 px-1 py-0.5 text-[10.5px] leading-none font-bold text-white shadow-sm">
                {unseenReviews! > 99 ? "99+" : unseenReviews}
              </span>
            )}
          </Link>

          <Link
            to="/admin/chat"
            aria-label={
              unreadMessages
                ? `Customer support: ${unreadMessages} unread message${unreadMessages === 1 ? "" : "s"}`
                : "Customer support messages"
            }
            className="relative grid size-11 place-items-center rounded-full border border-sky-100 bg-white text-slate-600 shadow-sm transition-colors hover:border-primary/40 hover:text-primary"
          >
            <MessageSquare className="size-5" />
            {(unreadMessages ?? 0) > 0 && (
              <span className="absolute -top-1.5 -right-1.5 grid min-w-[20px] place-items-center rounded-full bg-red-500 px-1 py-0.5 text-[10.5px] leading-none font-bold text-white shadow-sm">
                {unreadMessages! > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </Link>
        </div>
      </div>

      <form
        onSubmit={searchReference}
        className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Search booking reference number…"
            aria-label="Booking reference number"
            autoComplete="off"
            className="h-11 pl-9 text-[13px]"
          />
        </div>
        <Button
          type="submit"
          disabled={!reference.trim()}
          className="h-11 shrink-0 gap-2 rounded-xl px-5 text-[12.5px]"
        >
          <Search className="size-4" />
          Search
        </Button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-amber-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/40 px-4 py-3.5">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-900">
              Booking requests
            </h3>
            <p className="text-[11.5px] text-muted-foreground">
              Confirm or cancel — confirmed bookings move straight into Booking.
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            {effectivePendingCount} waiting
          </span>
        </div>

                 {effectiveRequests.filter((row) => row.status === "pending").length === 0 ? (
          <div className="flex items-center gap-2 px-4 py-4 text-[12px] text-muted-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
            No booking requests waiting. New ones pop up here automatically.
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {effectiveRequests
              .filter((row) => row.status === "pending")
              .map((row) => {
                const inFlight = isInFlight(row.id);
                return (
                  <li
                    key={row.id}
                    className={cn(
                      "px-4 py-3.5",
                      inFlight && "opacity-60",
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-slate-900">
                          {row.reference}
                        </p>
                        <p className="mt-0.5 text-[12px] text-slate-700">
                          {row.guestName} · {row.guests} guest
                          {row.guests === 1 ? "" : "s"}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {row.tourName} · {longDate(row.travelDate)} ·{" "}
                          {slotLabel(row.slot)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Requested {formatBookedAt(row.bookedAt)} ·{" "}
                          {peso(row.total)}
                        </p>
                      </div>
                      <StatusPill status="pending" />
                    </div>
                    <div className="mt-2.5 flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={inFlight}
                          onClick={() => void decide(row.id, "confirmed")}
                          className={cn(
                            "h-9 gap-1.5 rounded-full px-3.5 text-[12px]",
                            inFlight &&
                              "bg-white border border-slate-200 text-slate-500 cursor-not-allowed",
                          )}
                        >
                          {inFlight ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <>
                              <Check className="size-3.5" />
                              Confirm
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={inFlight}
                          onClick={() => void decide(row.id, "cancelled")}
                          className={cn(
                            "h-9 shrink-0 gap-1.5 rounded-full border-slate-200 px-3.5 text-[12px] text-red-600 hover:bg-red-50",
                            inFlight &&
                              "bg-white border-slate-200 text-slate-500 cursor-not-allowed",
                          )}
                        >
                          {inFlight ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <>
                              <X className="size-3.5" />
                              Cancel
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          disabled={inFlight}
                          onClick={() => void decide(row.id, "pending")}
                          className={cn(
                            "h-9 gap-1.5 rounded-full border-amber-200 bg-amber-50 px-3.5 text-[12px] text-amber-700 shadow-sm",
                            inFlight &&
                              "bg-amber-100 border-amber-200 text-amber-600 cursor-not-allowed",
                          )}
                        >
                          {inFlight ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <>
                              <Clock3 className="size-3.5"/>
                              Pending
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-sky-200/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 bg-sky-50/40 px-4 py-3.5">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-900">
              Upcoming trips
            </h3>
            <p className="text-[11.5px] text-muted-foreground">
              Activity dates from today onwards, soonest first.
            </p>
          </div>
          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-800">
            {upcoming?.trips.length ?? 0} trip
            {(upcoming?.trips.length ?? 0) === 1 ? "" : "s"}
          </span>
        </div>

        {(upcoming?.trips.length ?? 0) === 0 ? (
          <div className="flex items-center gap-2 px-4 py-4 text-[12px] text-muted-foreground">
            <CalendarDays className="size-4 shrink-0 text-sky-500" />
            No upcoming trips scheduled yet.
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {(upcoming?.trips ?? []).slice(0, 5).map((trip) => (
              <li
                key={trip.id}
                className="flex flex-wrap items-start justify-between gap-2 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                        dayChipClass(trip.travelDate, today),
                      )}
                    >
                      {relativeDayLabel(trip.travelDate, today)}
                    </span>
                    <span className="text-[12.5px] font-semibold text-slate-900">
                      {trip.reference}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-slate-700">
                    Name:{" "}
                    <span className="font-medium text-slate-900">
                      {trip.guestName}
                    </span>{" "}
                    · {trip.guests} guest{trip.guests === 1 ? "" : "s"}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {trip.tourName} · {longDate(trip.travelDate)} ·{" "}
                    {slotLabel(trip.slot)}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                  <StatusPill status={trip.status} />
                  <Link
                    to={`/admin/bookings?search=${encodeURIComponent(trip.reference)}`}
                    className="text-[11.5px] font-semibold text-primary hover:underline"
                  >
                    View
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        {(upcoming?.trips.length ?? 0) > 5 && (
          <div className="border-t border-border/60 px-4 py-3">
            <Link
              to="/admin/upcoming-trips"
              className="flex items-center justify-between gap-2 text-[12px] font-semibold text-primary hover:underline"
            >
              <span>See more</span>
              <span className="text-[11px] font-medium text-muted-foreground">
                {(upcoming?.trips.length ?? 0) - 5} more trip
                {(upcoming?.trips.length ?? 0) - 5 === 1 ? "" : "s"}
              </span>
            </Link>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.href}
              className="group rounded-2xl border border-border/70 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-xl",
                    card.tone,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="text-[10.5px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  Today
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </p>
              <p className="text-[12.5px] font-medium text-muted-foreground">
                {card.label}
              </p>
            </Link>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3.5">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-900">
              Today&apos;s booking transactions
            </h3>
            <p className="text-[11.5px] text-muted-foreground">
              Bookings received today, Philippines time.
            </p>
          </div>
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
            {data.transactions.length} record
            {data.transactions.length === 1 ? "" : "s"}
          </span>
        </div>

        {data.transactions.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
              <CalendarDays className="size-5" />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-slate-900">
              No bookings yet today
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              New guest reservations will appear here as soon as they are made.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[52rem] text-left text-[12.5px]">
                <thead className="bg-slate-50/80 text-[10.5px] font-semibold tracking-[0.1em] text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Guest</th>
                    <th className="px-4 py-2.5">Tour</th>
                    <th className="px-4 py-2.5">Booking date &amp; time</th>
                    <th className="px-4 py-2.5">Guests</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.transactions.map((row) => (
                    <tr key={row.id} className="hover:bg-sky-50/50">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {row.reference}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {row.guestName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {row.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {row.tourName}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {formatBookedAt(row.bookedAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{row.guests}</td>
                      <td className="px-4 py-3">
                        <StatusPill status={row.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/admin/bookings?search=${encodeURIComponent(row.reference)}`}
                          className="text-[12px] font-semibold text-primary hover:underline"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border/60 xl:hidden">
              {data.transactions.map((row) => (
                <li key={row.id} className="space-y-2 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-slate-900">
                      {row.reference}
                    </span>
                    <StatusPill status={row.status} />
                  </div>
                  <p className="text-[12px] text-slate-700">{row.guestName}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {row.tourName}
                  </p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {formatBookedAt(row.bookedAt)} · {row.guests} guest
                    {row.guests === 1 ? "" : "s"}
                  </p>
                  <Link
                    to={`/admin/bookings?search=${encodeURIComponent(row.reference)}`}
                    className="inline-block text-[12px] font-semibold text-primary hover:underline"
                  >
                    View Details
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {/* Urgent alarm strip — visible and audible, and it keeps ringing until the
          booking is confirmed or cancelled. It is an in-page strip, so the rest of
          the dashboard stays usable while it rings. */}
      {(() => {
        const pendingList = effectiveRequests.filter(
          (row) => row.status === "pending",
        );
        const nextPending = pendingList[0] ?? null;
        if (
          !nextPending ||
          nextPending.status !== "pending" ||
          isInFlight(nextPending.id)
        ) {
          return null;
        }
        return (
          <section className="rounded-2xl border border-red-200 bg-red-50/90 px-4 py-3.5 shadow-sm sm:col-span-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <BellRing className="shrink-0 size-5 text-red-600" />
                  <span className="text-[10.5px] font-semibold tracking-[0.16em] text-red-600 uppercase">
                    New booking request
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-semibold text-slate-900">
                  {nextPending.reference}
                </p>
                <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] text-slate-600">
                  <div>
                    <dt className="font-semibold text-slate-500">Guest</dt>
                    <dd>
                      {nextPending.guestName} · {nextPending.guests} guest
                      {nextPending.guests === 1 ? "" : "s"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Total</dt>
                    <dd>{peso(nextPending.total)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="font-semibold text-slate-500">Tour</dt>
                    <dd>
                      {nextPending.tourName} · {longDate(nextPending.travelDate)} · {slotLabel(nextPending.slot)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-500">Requested</dt>
                    <dd>{formatBookedAt(nextPending.bookedAt)}</dd>
                  </div>
                </dl>
                {effectiveRequests.length > 1 && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {effectiveRequests.length - 1} more request
                    {effectiveRequests.length - 1 === 1 ? "" : "s"} waiting after this one.
                  </p>
                )}
                {lastActionError && (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                    <span className="font-semibold">Action failed:</span> {lastActionError}
                    <button
                      type="button"
                      className="ml-2 font-semibold underline underline-offset-2"
                      onClick={() => {
                        setLastActionError(null);
                        void decide(nextPending.id, "confirmed");
                      }}
                    >
                      Try confirm again
                    </button>
                  </div>
                )}
                {isInFlight(nextPending.id) && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    This request is being updated.
                  </p>
                )}
                {alarmBlocked && (
                  <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                    <Volume2 className="shrink-0 size-3.5" />
                    <span className="ml-1.5">The alarm may be muted by the browser until you click anywhere on this page.</span>
                  </div>
                )}
              </div>

                            <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    disabled={isInFlight(nextPending.id)}
                    onClick={() => {
                      setLastActionError(null);
                      void decide(nextPending.id, "confirmed");
                    }}
                    className={cn(
                      "h-10 shrink-0 gap-1.5 rounded-full text-[12.5px]",
                      isInFlight(nextPending.id) &&
                        "bg-white border border-slate-200 text-slate-500 cursor-not-allowed",
                    )}
                  >
                    {isInFlight(nextPending.id) ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <Check className="size-4" />
                        Confirm
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isInFlight(nextPending.id)}
                    onClick={() => void decide(nextPending.id, "cancelled")}
                    className={cn(
                      "h-10 shrink-0 gap-1.5 rounded-full border-slate-200 text-[12.5px] text-red-600 hover:bg-red-50",
                      isInFlight(nextPending.id) &&
                        "bg-white border-slate-200 text-slate-500 cursor-not-allowed",
                    )}
                  >
                    {isInFlight(nextPending.id) ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        <X className="size-4" />
                        Cancel
                      </>
                    )}
                  </Button>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isInFlight(nextPending.id)}
                  onClick={() => void decide(nextPending.id, "pending")}
                  className={cn(
                    "h-9 gap-1.5 rounded-full border-amber-200 bg-amber-50 px-3.5 text-[11px] text-amber-700 shadow-sm",
                    isInFlight(nextPending.id) &&
                      "bg-amber-100 border-amber-200 text-amber-600 cursor-not-allowed",
                  )}
                >
                  {isInFlight(nextPending.id) ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Clock3 className="size-3.5"/>
                      Pending
                    </>
                  )}
                </Button>
              </div>
            </div>
          </section>
        );
      })()}
    </div>
  );
}
