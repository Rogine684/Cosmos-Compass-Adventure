import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  bookingGuestLimit,
  isFlatPriceOffer,
  MAX_GUESTS_PER_BOOKING,
} from "@/convex/tourCatalog";
import { longDate, peso, slotLabel, todayIso } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Search,
  X,
} from "lucide-react";

type BookingStatus = "pending" | "confirmed" | "cancelled" | "complete";
type AdminPaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "paid_online"
  | "partial"
  | "refunded";

type AdminPaymentOptionKey =
  | "paid_via_gcash"
  | "paid_via_maya"
  | "paid_via_paypal"
  | "paid_via_bank_transfer";

function adminPaymentChoices() {
  return [
    ["paid_via_gcash", "Paid Via Gcash"],
    ["paid_via_maya", "Paid Via Maya"],
    ["paid_via_paypal", "Paid Via Paypal"],
    ["paid_via_bank_transfer", "Paid Via Bank Transfer"],
  ] as const;
}

const ONLINE_METHOD_LABELS: Record<AdminPaymentOptionKey, string> = {
  paid_via_gcash: "GCash",
  paid_via_maya: "Maya",
  paid_via_paypal: "PayPal",
  paid_via_bank_transfer: "Bank Transfer",
};

/** Turn the stored method name back into the dropdown option the admin chose. */
function paymentOptionForMethod(method?: string): AdminPaymentOptionKey | null {
  if (!method) return null;
  const match = (
    Object.entries(ONLINE_METHOD_LABELS) as [AdminPaymentOptionKey, string][]
  ).find(([, label]) => label.toLowerCase() === method.toLowerCase());
  return match ? match[0] : null;
}

/** The dropdown shows the exact option chosen: "Paid Via Gcash", not "Paid Online". */
function paymentSelection(row: Row): string {
  return paymentOptionForMethod(row.paymentMethod) ?? row.paymentStatus ?? "pending";
}

function asAdminPaymentOptionKey(value: string): value is AdminPaymentOptionKey {
  return [
    "paid_via_gcash",
    "paid_via_maya",
    "paid_via_paypal",
    "paid_via_bank_transfer",
  ].includes(value);
}

type Row = {
  _id: Id<"bookings">;
  reference: string;
  tourName: string;
  tourSlug: string;
  date: string;
  slot: string;
  guests: number;
  total: number;
  fullName: string;
  email: string;
  phone: string;
  pickup?: string;
  dropoff?: string;
  notes?: string;
  status: BookingStatus;
  paymentStatus?: AdminPaymentStatus;
  paymentMethod?: string;
  paymentChoice?: "cash" | "online";
  createdAt: number;
};

function StatusPill({ label, tone }: { label: string; tone: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold capitalize",
        tone,
      )}
    >
      {label}
    </span>
  );
}

function bookingTone(status: string) {
  if (status === "confirmed") return "bg-emerald-50 text-emerald-700";
  if (status === "complete") return "bg-sky-50 text-sky-700";
  if (status === "cancelled") return "bg-red-50 text-red-600";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

function paymentTone(status: string) {
  if (status === "paid" || status === "paid_online")
    return "bg-emerald-50 text-emerald-700";
  if (status === "partial") return "bg-sky-50 text-sky-700";
  if (status === "refunded") return "bg-slate-100 text-slate-600";
  if (status === "unpaid") return "bg-red-50 text-red-600";
  return "bg-amber-50 text-amber-700";
}

function paymentLabel(status?: string) {
  if (typeof status !== "string") {
    return "Pending";
  }
  if (status === "paid") {
    return "Paid";
  }
  if (status === "paid_online") {
    return "Paid Online";
  }
  if (status === "unpaid") {
    return "Unpaid";
  }
  if (status === "partial") {
    return "Part paid";
  }
  if (status === "refunded") {
    return "Refunded";
  }
  const mapped = adminPaymentChoices().find(([, label]) => label.toLowerCase().replace(/ /g, "") === status.toLowerCase().replace(/ /g, ""));
  if (mapped) {
    return mapped[1];
  }
  return "Pending";
}

/**
 * Edits a booking when the guest asks to move the activity date or time,
 * change the number of guests or update pickup details. Saving writes to the
 * booking the guest's account reads, so the change shows up there at once.
 */
function EditBookingForm({
  booking,
  onSaved,
}: {
  booking: Row;
  onSaved: (row: Row) => void;
}) {
  const updateBooking = useMutation(api.admin.updateBooking);
  // Staff edits stop at the same number the guest form and the backend use:
  // the capacity for a flat-price offer, 999 for a per-guest tour.
  const tourInfo = useQuery(api.tours.adminGet, { slug: booking.tourSlug });
  const priceIsFlat = isFlatPriceOffer(
    tourInfo ?? { slug: booking.tourSlug },
  );
  const maxGuests = bookingGuestLimit(
    tourInfo ?? { slug: booking.tourSlug },
  );
  // Staff can change the group size on any booking, even above a flat-price
  // offer's capacity. Extra travellers just need extra transport, and the desk
  // arranges that with the guest. The cap is the same 999 the guest form uses.
  const guestLimit = MAX_GUESTS_PER_BOOKING;
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(booking.date);
  const [slot, setSlot] = useState(booking.slot);
  const [guests, setGuests] = useState(String(booking.guests));
  const [fullName, setFullName] = useState(booking.fullName);
  const [phone, setPhone] = useState(booking.phone);
  const [pickup, setPickup] = useState(booking.pickup ?? "");
  const [dropoff, setDropoff] = useState(booking.dropoff ?? "");
  const [notes, setNotes] = useState(booking.notes ?? "");
  // The total starts at what the guest is charged now. Staff can type a new
  // amount, for example when they give the guest a special discount.
  const [totalAmount, setTotalAmount] = useState(String(booking.total));
  const [totalEdited, setTotalEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  // A group bigger than the offer covers needs extra transport, so warn staff.
  const overCapacity = (Number(guests) || 1) > maxGuests;

  async function save() {
    const guestCount = Number(guests);
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > guestLimit) {
      toast.error(`Enter a number of guests from 1 to ${guestLimit}.`);
      return;
    }
    setBusy(true);
    try {
      const updated = await updateBooking({
        bookingId: booking._id,
        date,
        slot,
        guests: guestCount,
        fullName,
        phone,
        pickup,
        dropoff: dropoff || undefined,
        notes,
        total:
          totalAmount.trim() === "" ? undefined : Number(totalAmount),
      });
      onSaved(updated as unknown as Row);
      setOpen(false);
      toast.success("Booking updated — the guest sees it in their account now.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the booking.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-white px-3.5 py-3">
        <div>
          <p className="text-[12.5px] font-semibold text-slate-900">
            Edit booking
          </p>
          <p className="text-muted-foreground text-[11px]">
            Change the date, time, guests, pickup or drop-off when the guest
            asks.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          className="h-9 rounded-full px-4 text-[12px]"
        >
          <Pencil className="size-3.5" /> Edit details
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/40 p-3.5">
      <p className="text-[12.5px] font-semibold text-slate-900">Edit booking</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="edit-date" className="text-[11.5px]">
            Activity date
          </Label>
          <Input
            id="edit-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="edit-slot" className="text-[11.5px]">
            Start time
          </Label>
          <Input
            id="edit-slot"
            type="time"
            value={slot}
            onChange={(event) => setSlot(event.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="edit-guests" className="text-[11.5px]">
            Guests
          </Label>
          <Input
            id="edit-guests"
            type="number"
            min={1}
            max={guestLimit}
            value={guests}
            onChange={(event) => {
              // Keep the digits exactly as typed. Do not push a number back in
              // while staff clear and retype it, or "2" becomes "12".
              const typed = event.target.value;
              setGuests(typed);
              // Keep the total in step with the group size until staff type
              // their own amount, so a discount is never lost by accident.
              const nextGuests = Number(typed);
              if (
                !totalEdited &&
                !priceIsFlat &&
                booking.guests > 0 &&
                Number.isInteger(nextGuests) &&
                nextGuests > 0
              ) {
                setTotalAmount(
                  String(
                    Math.round(
                      (booking.total / booking.guests) * nextGuests,
                    ),
                  ),
                );
              }
            }}
            className="h-9"
          />
          {overCapacity ? (
            <p className="text-[10.5px] leading-4 text-amber-700">
              {guests} travellers is above the {maxGuests} this offer covers.
              The total stays the same — arrange extra transport with the guest.
            </p>
          ) : (
            <p className="text-muted-foreground text-[10.5px] leading-4">
              {priceIsFlat
                ? `One price covers up to ${maxGuests} travellers.`
                : `Up to ${maxGuests} travellers per booking.`}
            </p>
          )}
        </div>
        <div className="space-y-1">
          <Label htmlFor="edit-phone" className="text-[11.5px]">
            Phone
          </Label>
          <Input
            id="edit-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="edit-name" className="text-[11.5px]">
            Guest name
          </Label>
          <Input
            id="edit-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="edit-pickup" className="text-[11.5px]">
            Pickup
          </Label>
          <Input
            id="edit-pickup"
            value={pickup}
            onChange={(event) => setPickup(event.target.value)}
            className="h-9"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="edit-dropoff" className="text-[11.5px]">
            Drop-off location{" "}
            <span className="text-muted-foreground font-normal">
              (private transfers)
            </span>
          </Label>
          <Input
            id="edit-dropoff"
            value={dropoff}
            onChange={(event) => setDropoff(event.target.value)}
            placeholder="e.g. Kawasan Falls, Badian"
            className="h-9"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="edit-notes" className="text-[11.5px]">
            Notes
          </Label>
          <Textarea
            id="edit-notes"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="edit-total" className="text-[11.5px]">
            Total amount (₱)
          </Label>
          <Input
            id="edit-total"
            type="number"
            min={0}
            step="1"
            inputMode="numeric"
            value={totalAmount}
            onChange={(event) => {
              setTotalEdited(true);
              setTotalAmount(event.target.value);
            }}
            className="h-9"
          />
          <p className="text-muted-foreground text-[10.5px] leading-4">
            Type the final amount to give a special discount. The guest sees
            this total in their account.
          </p>
        </div>
      </div>
      <p className="text-muted-foreground text-[11px]">
        The total follows the tour price when the number of guests changes,
        until you type your own amount. Leave it empty to recalculate.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOpen(false)}
          disabled={busy}
          className="h-9 rounded-full px-4 text-[12px]"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="h-9 gap-2 rounded-full px-4 text-[12px]"
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
          Save changes
        </Button>
      </div>
    </div>
  );
}

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const status = params.get("status") ?? "all";
  const date = params.get("date") ?? "";
  const createdOn = params.get("createdOn") ?? "";
  const [term, setTerm] = useState(search);
  const [selected, setSelected] = useState<Row | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Booking shows today's activity by default: bookings made today plus any
  // tour travelling today (even if it was booked earlier). Older ones stay in
  // Transaction History. An explicit search or travel-date filter looks across
  // all days so old references are still findable.
  const browsingAllDays = Boolean(search || date || createdOn);
  const activeOn = browsingAllDays ? undefined : todayIso();

  const rows = useQuery(api.admin.listBookings, {
    search: search || undefined,
    date: date || undefined,
    createdOn: createdOn || undefined,
    activeOn,
    status:
      status === "pending" ||
      status === "confirmed" ||
      status === "cancelled" ||
      status === "complete"
        ? status
        : undefined,
  }) as Row[] | undefined;
  const visible = rows;

  const setBookingStatus = useMutation(api.admin.setBookingStatus);
  const completeBooking = useMutation(api.bookings.complete);
  const setPaymentStatus = useMutation(api.AdminBackend.setPaymentStatus);

  function applyFilter(patch: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  }

  async function setStatus(row: Row, next: BookingStatus) {
    setBusyId(row._id);
    try {
      if (next === "complete") {
        await completeBooking({ bookingId: row._id });
      } else {
        await setBookingStatus({ bookingId: row._id, status: next });
      }
      toast.success(`${row.reference} ${next}.`);
      setSelected((current) =>
        current && current._id === row._id
          ? { ...current, status: next }
          : current,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update booking.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function updatePayment(
    row: Row,
    choice: AdminPaymentStatus | AdminPaymentOptionKey,
  ) {
    // "Paid Via GCash" and friends are payment methods, not statuses: the
    // booking is paid online and the method goes on the payment record. The
    // server rejects anything outside its status list, so normalise here.
    const viaMethod = asAdminPaymentOptionKey(choice)
      ? ONLINE_METHOD_LABELS[choice]
      : null;
    const status = (viaMethod ? "paid_online" : choice) as AdminPaymentStatus;
    setBusyId(row._id);
    try {
      const settled = status === "paid" || status === "paid_online";
      await setPaymentStatus({
        bookingId: row._id,
        status,
        amountPaid: settled ? row.total : 0,
        remainingBalance: settled ? 0 : row.total,
        method:
          viaMethod ??
          (status === "paid_online" || row.paymentChoice === "online"
            ? "Online Payment"
            : "Pay on the Day"),
        paidDate: Date.now(),
        notes: viaMethod
          ? `Paid via ${viaMethod} — set by administrator`
          : "Set by administrator",
      });
      toast.success(
        `${row.reference}: ${
          viaMethod
            ? `payment marked paid via ${viaMethod}`
            : `payment marked ${paymentLabel(status).toLowerCase()}`
        }.`,
      );
      setSelected((current) =>
        current && current._id === row._id
          ? {
              ...current,
              paymentStatus: status,
              paymentMethod: viaMethod ?? undefined,
            }
          : current,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not record payment.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Booking management
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
                        Today&apos;s activity — bookings made today plus tours travelling today. Older transactions live in Transaction History; search to look across all days.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter")
                applyFilter({ search: term, date: "", createdOn: "" });
            }}
            placeholder="Search reference…"
            className="h-10 w-full rounded-full bg-white sm:w-56"
          />
          <Button
            type="button"
            className="h-10 flex-1 gap-2 rounded-full px-4 sm:flex-none"
            onClick={() =>
              applyFilter({ search: term, date: "", createdOn: "" })
            }
          >
            <Search className="size-4" /> Search
          </Button>
          {(search || date || createdOn || status !== "all") && (
            <Button
              type="button"
              variant="ghost"
              className="h-10 rounded-full px-3 text-[12px]"
              onClick={() => {
                setTerm("");
                setParams(new URLSearchParams(), { replace: true });
              }}
            />
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {["pending", "confirmed", "complete", "cancelled"].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() =>
              applyFilter({
                status:
                  tab === "pending" ||
                  tab === "confirmed" ||
                  tab === "complete" ||
                  tab === "cancelled"
                    ? tab
                    : "",
              })
            }
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
              status === tab
                ? "bg-primary text-primary-foreground"
                : "bg-white text-slate-600 ring-1 ring-sky-100 hover:text-primary",
            )}
          >
            {tab === "complete"
              ? "Completed"
              : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
        {date && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-[12px] font-medium text-sky-700">
            <CalendarDays className="size-3.5" /> Travels {longDate(date)}
            <button
              type="button"
              onClick={() => applyFilter({ date: "" })}
              aria-label="Clear date"
            >
              <X className="size-3" />
            </button>
          </span>
        )}
        {createdOn && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[12px] font-medium text-emerald-700">
            <CalendarDays className="size-3.5" /> Booked {longDate(createdOn)}
            <button
              type="button"
              onClick={() => applyFilter({ createdOn: "" })}
              aria-label="Clear booking date"
            >
              <X className="size-3" />
            </button>
          </span>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
        {visible === undefined ? (
          <div className="flex items-center gap-2 px-4 py-10 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading bookings…
          </div>
        ) : visible.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
              <CalendarDays className="size-5" />
            </div>
            <p className="mt-3 text-[13px] font-semibold text-slate-900">
              No bookings match this filter
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Try a different reference or clear the filters.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[60rem] text-left text-[12.5px]">
                <thead className="bg-slate-50/80 text-[10.5px] font-semibold tracking-[0.1em] text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Guest</th>
                    <th className="px-4 py-2.5">Tour</th>
                    <th className="px-4 py-2.5">Travel date</th>
                    <th className="px-4 py-2.5">Guests</th>
                    <th className="px-4 py-2.5">Booking</th>
                    <th className="px-4 py-2.5">Payment</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-50">
                  {visible.map((row) => (
                    <tr key={row._id} className="hover:bg-sky-50/40">
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {row.reference}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">
                          {row.fullName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {row.email}
                        </p>
                        {(row.pickup || row.dropoff) && (
                          <p className="mt-0.5 text-[11px] leading-5 text-slate-600">
                            {row.pickup && <>Pickup: {row.pickup}</>}
                            {row.pickup && row.dropoff && " · "}
                            {row.dropoff && <>Drop-off: {row.dropoff}</>}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {row.tourName}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {longDate(row.date)}
                        <span className="block text-[11px] text-muted-foreground">
                          {slotLabel(row.slot)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{row.guests}</td>
                      <td className="px-4 py-3">
                        <StatusPill
                          label={row.status}
                          tone={bookingTone(row.status)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill
                          label={row.paymentStatus ?? "pending"}
                          tone={paymentTone(row.paymentStatus ?? "pending")}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1 rounded-full px-2.5 text-[11.5px]"
                            onClick={() => setSelected(row)}
                          >
                            <Eye className="size-3.5" /> View
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              busyId === row._id ||
                              row.status === "confirmed" ||
                              row.status === "complete"
                            }
                            className="h-8 gap-1 rounded-full border-emerald-200 px-2.5 text-[11.5px] text-emerald-700 hover:bg-emerald-50"
                            onClick={() => void setStatus(row, "confirmed")}
                          >
                            <Check className="size-3.5" /> Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={
                              busyId === row._id ||
                              row.status === "cancelled" ||
                              row.status === "complete"
                            }
                            className="h-8 gap-1 rounded-full border-rose-200 px-2.5 text-[11.5px] text-rose-600 hover:bg-rose-50"
                            onClick={() => void setStatus(row, "cancelled")}
                          >
                            <X className="size-3.5" /> Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={
                              busyId === row._id ||
                              row.status === "cancelled" ||
                              row.status === "complete"
                            }
                            className="h-8 gap-1 rounded-full text-[11.5px]"
                            onClick={() => void setStatus(row, "complete")}
                          >
                            <CheckCircle2 className="size-3.5" /> Complete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-sky-50 xl:hidden">
              {visible.map((row) => (
                <li key={row._id} className="space-y-2 px-4 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold text-slate-900">
                      {row.reference}
                    </span>
                    <StatusPill
                      label={row.status}
                      tone={bookingTone(row.status)}
                    />
                  </div>
                  <p className="text-[12px] text-slate-700">{row.fullName}</p>
                  <p className="text-[11.5px] text-muted-foreground">
                    {row.tourName} · {longDate(row.date)} · {row.guests} guest
                    {row.guests === 1 ? "" : "s"}
                  </p>
                  {(row.pickup || row.dropoff) && (
                    <p className="text-[11px] leading-5 text-slate-600">
                      {row.pickup && <>Pickup: {row.pickup}</>}
                      {row.pickup && row.dropoff && " · "}
                      {row.dropoff && <>Drop-off: {row.dropoff}</>}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <StatusPill
                      label={row.paymentStatus ?? "pending"}
                      tone={paymentTone(row.paymentStatus ?? "pending")}
                    />
                    <span className="text-[11.5px] font-medium text-slate-700">
                      {peso(row.total)}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-full text-[11.5px]"
                      onClick={() => setSelected(row)}
                    >
                      View
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        busyId === row._id ||
                        row.status === "confirmed" ||
                        row.status === "complete"
                      }
                      className="h-8 gap-1 rounded-full text-[11.5px]"
                      onClick={() => void setStatus(row, "confirmed")}
                    >
                      <Check className="size-3.5" /> Confirm
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={
                        busyId === row._id ||
                        row.status === "cancelled" ||
                        row.status === "complete"
                      }
                      className="h-8 gap-1 rounded-full border-rose-200 text-[11.5px] text-rose-600 hover:bg-rose-50"
                      onClick={() => void setStatus(row, "cancelled")}
                    >
                      <X className="size-3.5" /> Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        busyId === row._id ||
                        row.status === "cancelled" ||
                        row.status === "complete"
                      }
                      className="h-8 gap-1 rounded-full text-[11.5px]"
                      onClick={() => void setStatus(row, "complete")}
                    >
                      <CheckCircle2 className="size-3.5" /> Complete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <Dialog
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto bg-white sm:max-w-lg">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  {selected.reference}
                  <StatusPill
                    label={selected.status}
                    tone={bookingTone(selected.status)}
                  />
                </DialogTitle>
                <DialogDescription>{selected.tourName}</DialogDescription>
              </DialogHeader>

              <dl className="divide-y divide-sky-100 text-[12.5px]">
                {[
                  ["Guest name", selected.fullName],
                  ["Email", selected.email],
                  ["Phone", selected.phone],
                  [
                    "Travel date",
                    `${longDate(selected.date)} · ${slotLabel(selected.slot)}`,
                  ],
                  ["Guests", String(selected.guests)],
                  ["Pickup", selected.pickup || "To be confirmed"],
                  ...(selected.dropoff
                    ? ([["Drop-off", selected.dropoff]] as [string, string][])
                    : []),
                  ["Notes", selected.notes || "—"],
                  [
                    "Payment option",
                    selected.paymentChoice === "online"
                      ? "Online Payment"
                      : "Pay on the Day",
                  ],
                  ...(selected.paymentMethod
                    ? ([["Paid via", selected.paymentMethod]] as [string, string][])
                    : []),
                  ["Total", peso(selected.total)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-6 py-2.5"
                  >
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="max-w-[60%] text-right font-medium break-words text-slate-900">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <EditBookingForm
                key={`${selected._id}-${selected.date}-${selected.slot}-${selected.guests}`}
                booking={selected}
                onSaved={setSelected}
              />

              {/* Payment status — saving here updates the guest's record */}
              <div className="border-border/70 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-3.5 py-3">
                <div>
                  <p className="text-[12.5px] font-semibold text-slate-900">
                    Payment status
                  </p>
                  <p className="text-muted-foreground text-[11px]">
                    Reflects in the guest&apos;s payment record immediately.
                  </p>
                </div>
                <Select
                  value={paymentSelection(selected)}
                  onValueChange={(value) => {
                    if (asAdminPaymentOptionKey(value)) {
                      void updatePayment(selected, value as AdminPaymentStatus);
                      return;
                    }
                    void updatePayment(selected, value as AdminPaymentStatus);
                  }}
                  disabled={busyId === selected._id}
                >
                  <SelectTrigger className="h-9 w-[150px] rounded-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unpaid">Unpaid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="paid_online">Paid Online</SelectItem>
                    {adminPaymentChoices().map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  type="button"
                  className="h-10 flex-1 gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700"
                  disabled={
                    busyId === selected._id ||
                    selected.status === "confirmed" ||
                    selected.status === "complete"
                  }
                  onClick={() => void setStatus(selected, "confirmed")}
                >
                  <Check className="size-4" /> Confirm booking
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 flex-1 gap-2 rounded-full border-rose-200 text-rose-600 hover:bg-rose-50"
                  disabled={
                    busyId === selected._id ||
                    selected.status === "cancelled" ||
                    selected.status === "complete"
                  }
                  onClick={() => void setStatus(selected, "cancelled")}
                >
                  <X className="size-4" /> Cancel booking
                </Button>
                <Button
                  type="button"
                  className="h-10 flex-1 gap-2 rounded-full bg-sky-600 hover:bg-sky-700"
                  disabled={
                    busyId === selected._id ||
                    selected.status === "cancelled" ||
                    selected.status === "complete"
                  }
                  onClick={() => void setStatus(selected, "complete")}
                >
                  <Check className="size-4" /> Complete
                </Button>
              </div>

              <Link
                to={`/admin/chat`}
                className="text-center text-[12px] font-semibold text-primary hover:underline"
              >
                Open Customer Support
              </Link>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
