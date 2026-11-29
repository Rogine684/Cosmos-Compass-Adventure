import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { Link } from "react-router";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { longDate, peso, slotLabel } from "@/lib/format";
import { CalendarDays, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";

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

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    confirmed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-red-50 text-red-600",
    pending: "bg-amber-50 text-amber-700",
    complete: "bg-sky-50 text-sky-700",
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

export default function AdminUpcomingTrips() {
  const data = useQuery(api.admin.upcomingTrips);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");

  const today = data?.today ?? "";
  const allTrips = data?.trips ?? [];

  const trips = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return allTrips;
    return allTrips.filter((trip) =>
      [trip.reference, trip.guestName, trip.tourName]
        .join(" ")
        .toLowerCase()
        .includes(needle),
    );
  }, [allTrips, term]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof trips>();
    for (const trip of trips) {
      const list = map.get(trip.travelDate) ?? [];
      list.push(trip);
      map.set(trip.travelDate, list);
    }
    return Array.from(map.entries());
  }, [trips]);

  if (data === undefined) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading upcoming trips…
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Upcoming trips
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Every scheduled activity from today onwards, grouped by travel date.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setTerm(query);
        }}
        className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-white p-3 shadow-sm sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name, reference or tour…"
            aria-label="Search upcoming trips"
            autoComplete="off"
            className="h-11 pl-9 text-[13px]"
          />
        </div>
        <Button
          type="submit"
          disabled={!query.trim() && !term}
          className="h-11 shrink-0 gap-2 rounded-xl px-5 text-[12.5px]"
        >
          <Search className="size-4" />
          Search
        </Button>
      </form>

      {trips.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-white px-6 py-10 text-center shadow-sm">
          <div className="grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
            {term ? (
              <Search className="size-5" />
            ) : (
              <CalendarDays className="size-5" />
            )}
          </div>
          <p className="text-[13px] font-semibold text-slate-900">
            {term ? "No matching trips" : "No upcoming trips yet"}
          </p>
          <p className="text-[12px] text-muted-foreground">
            {term
              ? "Try another guest name or booking reference."
              : "Trips appear here as soon as guests book a date from today onwards."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {grouped.map(([date, dayTrips]) => {
            const guestTotal = dayTrips.reduce(
              (sum, trip) => sum + trip.guests,
              0,
            );
            return (
              <section
                key={date}
                className="overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 bg-sky-50/40 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                        dayChipClass(date, today),
                      )}
                    >
                      {relativeDayLabel(date, today)}
                    </span>
                    <span className="text-[12.5px] font-semibold text-slate-900">
                      {longDate(date)}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {dayTrips.length} trip{dayTrips.length === 1 ? "" : "s"} ·{" "}
                    {guestTotal} guest{guestTotal === 1 ? "" : "s"}
                  </span>
                </div>

                <ul className="divide-y divide-border/60">
                  {dayTrips.map((trip) => (
                    <li
                      key={trip.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[12.5px] font-semibold text-slate-900">
                          {trip.reference}
                        </p>
                        <p className="mt-0.5 text-[12px] text-slate-700">
                          Name:{" "}
                          <span className="font-medium text-slate-900">
                            {trip.guestName}
                          </span>{" "}
                          · {trip.guests} guest{trip.guests === 1 ? "" : "s"}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {trip.tourName} · {slotLabel(trip.slot)} ·{" "}
                          {peso(trip.total)}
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
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
