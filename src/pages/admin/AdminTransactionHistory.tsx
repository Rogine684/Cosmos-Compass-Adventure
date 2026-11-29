import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarDays, Search, X } from "lucide-react";
import { useState } from "react";
import type { Id } from "@/convex/_generated/dataModel";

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

type TransactionRow = {
  id: Id<"bookings">;
  reference: string;
  guestName: string;
  email: string;
  tourName: string;
  bookedAt: number;
  guests: number;
  status: string;
};

function statusPillClass(status: string) {
  return cn(
    "inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold capitalize",
    {
      "bg-emerald-50 text-emerald-700": status === "confirmed",
      "bg-red-50 text-red-600": status === "cancelled",
      "bg-amber-50 text-amber-700": status === "pending",
      "bg-sky-50 text-sky-700": status === "complete",
    },
    status !== "confirmed" &&
      status !== "cancelled" &&
      status !== "pending" &&
      status !== "complete"
      ? "bg-slate-100 text-slate-600"
      : "",
  );
}

function TransactionDetail({
  row,
  onClose,
}: {
  row: TransactionRow | null;
  onClose: () => void;
}) {
  if (!row) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-border/70 px-4 py-3.5">
          <div>
            <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-900">
              Booking details
            </h3>
            <p className="text-[11.5px] text-muted-foreground">
              {row.reference}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="divide-y divide-border/60 px-4 py-4">
          <div className="grid gap-2 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Guest</span>
              <span className="font-medium text-slate-900">{row.guestName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="text-slate-700">{row.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tour</span>
              <span className="font-medium text-slate-900">{row.tourName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Booked</span>
              <span className="text-slate-700">{formatBookedAt(row.bookedAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Guests</span>
              <span className="text-slate-700">
                {row.guests} guest{row.guests === 1 ? "" : "s"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className={statusPillClass(row.status)}>{row.status}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-t border-border/70 px-4 py-3.5">
          <Button
            type="button"
            className="h-10 flex-1 gap-2 rounded-full text-[12.5px]"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AdminTransactionHistory() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const data = useQuery(api.admin.transactionHistory, {
    search: term.trim() || undefined,
  });
  const safeRows =
    data && Array.isArray(data.transactions)
      ? (data.transactions as TransactionRow[])
      : [];
  const search = term.trim().toLowerCase();
  // Server already filtered; this keeps the list instant while the query lands.
  const rows = search
    ? safeRows.filter(
        (r) =>
          r.guestName.toLowerCase().includes(search) ||
          r.email.toLowerCase().includes(search) ||
          r.reference.toLowerCase().includes(search) ||
          r.tourName.toLowerCase().includes(search),
      )
    : safeRows;
  const [openRowId, setOpenRowId] = useState<Id<"bookings"> | null>(null);

  return (
    <div className="flex w-full flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Transaction History
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Every booking is refreshed daily. Search by guest name to find past and
          current transactions.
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
            placeholder="Search by guest name…"
            aria-label="Search transaction history by guest name"
            autoComplete="off"
            className="h-11 pr-9 pl-9 text-[13px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTerm("");
              }}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-slate-100 p-0.5 text-slate-500 hover:bg-slate-200"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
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

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/70 bg-white px-6 py-10 text-center shadow-sm">
          <div className="grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
            {term ? (
              <Search className="size-5" />
            ) : (
              <CalendarDays className="size-5" />
            )}
          </div>
          <p className="text-[13px] font-semibold text-slate-900">
            {term ? "No matching transactions" : "No transactions yet"}
          </p>
          <p className="text-[12px] text-muted-foreground">
            {term
              ? "Try a different guest name or booking reference."
              : "Completed and cancelled bookings will appear here once they happen."}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 px-4 py-3.5">
            <div>
              <h3 className="text-[13.5px] font-semibold tracking-tight text-slate-900">
                Recent transactions
              </h3>
              <p className="text-[11.5px] text-muted-foreground">
                Most recent booking activity first.
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
              {rows.length} result
              {rows.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="divide-y divide-border/60">
            {rows.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-start justify-between gap-2 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">
                      {row.reference}
                    </p>
                    <span className={statusPillClass(row.status)}>
                      Status: {row.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-slate-700">
                    Name:{" "}
                    <span className="font-medium text-slate-900">
                      {row.guestName}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {row.tourName}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {formatBookedAt(row.bookedAt)} · {row.guests} guest
                    {row.guests === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1.5 rounded-full text-[11.5px] text-primary hover:bg-primary/10"
                    onClick={() => setOpenRowId(row.id)}
                  >
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {openRowId && (
        <TransactionDetail
          row={safeRows.find((row) => row.id === openRowId) ?? null}
          onClose={() => setOpenRowId(null)}
        />
      )}
    </div>
  );
}
