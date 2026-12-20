import { PaymentChoice } from "@/components/payment-choice";
import { SiteHeader } from "@/components/site-chrome";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import {
  bookingGuestLimit,
  isFlatPriceOffer,
  isPrivateTransferTour,
} from "@/convex/tourCatalog";
import { useAuth } from "@/hooks/use-auth";
import { useSite } from "@/hooks/use-site";
import { isoDate, longDate, peso, slotLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { useSafeQuery } from "@/hooks/use-safe-query";
import { PickupOptionRow as PickupOption } from "@/components/pickup-option";
import { ConvexError } from "convex/values";
import {
  addDays,
  addMonths,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Users,
  Hotel,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";

type ConfirmedBooking = {
  _id: Id<"bookings">;
  reference: string;
  tourSlug: string;
  tourName: string;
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
  status: "confirmed" | "cancelled";
  paymentChoice?: "cash" | "online";
};

function useTourSelection() {
  const [params] = useSearchParams();
  const requested = params.get("tour") ?? "";
  const initialSlug: string = requested || "cebu-city";
  return initialSlug;
}

/** What a guest actually pays per traveller: the promo price when there is one. */
function unitPriceOf(tour: { price: number; discountPrice?: number }) {
  return tour.discountPrice && tour.discountPrice > 0
    ? tour.discountPrice
    : tour.price;
}

function Step({
  index,
  title,
  hint,
  children,
}: {
  index: number;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface rounded-2xl p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="bg-primary text-primary-foreground mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold tabular-nums">
          {index}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-tight">
              {title}
            </h2>
            {hint && (
              <span className="text-muted-foreground text-[11px]">{hint}</span>
            )}
          </div>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default function Book() {
  const initialSlug = useTourSelection();
  const [searchParams] = useSearchParams();
  // A Book Now button carries ?tour=, so there is nothing to choose — the page
  // opens straight on the booking form.
  const hasPreselectedTour = Boolean(searchParams.get("tour"));

  // Open at the top of the form, whatever the visitor's scroll position was.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);
  const { user } = useAuth();
  const site = useSite();
  const liveTours = useSafeQuery(api.tours.list);
  // Booking is only ever offered from the live catalogue, so the price the
  // guest pays is the price the admin set — never an older bundled default.
  const catalog = liveTours ?? [];

  const [slug, setSlug] = useState<string>(initialSlug);
  const [date, setDate] = useState(() => isoDate(new Date()));
  // Empty until the guest picks a time, so the field can start on the tour's
  // own first time without locking the guest to it.
  const [timeChoice, setTime] = useState("");
  const [pickupHotel, setPickupHotel] = useState<string>("");
  const [pickupMeet, setPickupMeet] = useState<string>("");
  const [dropoffLocation, setDropoffLocation] = useState<string>("");
  const [pickupMode, setPickupMode] = useState<"hotel" | "meet">("hotel");
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [guestChoice, setGuests] = useState(2);
  // The form is a two-stage flow: details, then the final payment step.
  const [stage, setStage] = useState<"details" | "payment">("details");
  const [paymentChoice, setPaymentChoice] = useState<"cash" | "online" | null>(
    null,
  );
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmedBooking | null>(
    null,
  );

  // A tour that was hidden in the admin portal (or deleted) after a link was
  // shared must not quietly turn into a different tour: the first offer is
  // only used when the guest arrived without picking one.
  const requestedTour = catalog.find((item) => item.slug === slug) ?? null;
  const tour =
    requestedTour ?? (hasPreselectedTour ? null : (catalog[0] ?? null));
  // The guest can start at any time they want. Their own pick always wins;
  // the tour's first time is only the starting value of the field, used while
  // the guest has not picked one yet (or after they clear it).
  const time = timeChoice || tour?.slots[0] || "08:00";
  const createBooking = useMutation(api.bookings.create);

  const todayIso = isoDate(new Date());
  const monthStart = startOfMonth(month);
  const canGoBack = monthStart.getTime() > startOfMonth(new Date()).getTime();
  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
    return Array.from({ length: 42 }, (_, index) => addDays(start, index));
  }, [month]);
  // Private vans and charters need both ends of the trip, so the pickup /
  // meet-up choice is replaced by a pickup and a drop-off field.
  const privateTransfer = tour ? isPrivateTransferTour(tour) : false;
  // Flat-price offers are one price per booking, so the operator sets the
  // group size (the tour's capacity) and the guest never picks a traveller
  // count. The price covers up to that capacity, and the admin adjusts the
  // real count on the booking afterwards.
  const priceIsFlat = tour ? isFlatPriceOffer(tour) : false;
  // A flat-price offer is booked for the whole group its one price covers; a
  // per-guest tour takes up to 999 travellers on one booking.
  const maxGuests = tour ? bookingGuestLimit(tour) : 1;
  const clampGuests = (value: number) =>
    Math.min(Math.max(Math.round(value) || 1, 1), maxGuests);
  // Every tour other than Private Transportation is priced per traveller: the
  // guest says how many they are and the price follows.
  const guests = priceIsFlat ? maxGuests : clampGuests(guestChoice);
  const unitPrice = tour ? unitPriceOf(tour) : 0;
  const total = tour ? (priceIsFlat ? unitPrice : unitPrice * guests) : 0;
  // The undiscounted price, so a promo booking can show the original total and
  // exactly how much the guest saved.
  const listTotal = tour ? (priceIsFlat ? tour.price : tour.price * guests) : 0;
  const discountAmount = Math.max(0, listTotal - total);
  const confirmationListTotal =
    confirmation && tour
      ? priceIsFlat
        ? tour.price
        : tour.price * confirmation.guests
      : 0;
  const confirmationDiscount = confirmation
    ? Math.max(0, confirmationListTotal - confirmation.total)
    : 0;

  const dateStep = hasPreselectedTour ? 1 : 2;
  const travellerStep = hasPreselectedTour ? 2 : 3;

  function selectTour(next: string) {
    setSlug(next);
    // A new tour starts again from its own first time, so a time picked for a
    // different tour is never carried over.
    setTime("");
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    // "Next" leaves the details steps and opens the final payment step.
    if (stage === "details") {
      setStage("payment");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (!paymentChoice) {
      setError("Choose how you'd like to pay to continue.");
      return;
    }
    if (!agreed) {
      setError("Please agree to the terms and conditions to confirm.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const fullName = String(data.get("fullName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const pickup = privateTransfer
      ? pickupHotel.trim() || undefined
      : pickupMode === "meet"
        ? pickupMeet.trim() || undefined
        : pickupHotel.trim() || undefined;
    const dropoff = privateTransfer
      ? dropoffLocation.trim() || undefined
      : undefined;
    const notes = String(data.get("notes") ?? "").trim();

    setSubmitting(true);
    try {
      const booking = await createBooking({
        tourSlug: slug,
        date,
        slot: time,
        guests,
        fullName,
        email,
              phone,
      pickup,
      dropoff,
      notes: notes || undefined,
      paymentChoice,
    });
      setPickupHotel("");
      setPickupMeet("");
      setDropoffLocation("");
      setConfirmation(booking as ConfirmedBooking);
      toast.success(
        "Booking received. Our team will confirm it and send your pickup details.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const message =
        err instanceof ConvexError
          ? String(err.data)
          : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const firstName = confirmation.fullName.split(" ")[0];
    const chosenPayment = confirmation.paymentChoice ?? "cash";

    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl px-5 py-14 sm:px-8">
          <div className="surface overflow-hidden rounded-3xl">
            <div className="relative overflow-hidden border-b border-border/70 bg-[radial-gradient(120%_120%_at_50%_-20%,oklch(0.94_0.035_185),transparent_65%)] px-6 py-10 text-center sm:px-10">
              <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-500/12 text-emerald-600">
                <Check className="size-6" strokeWidth={2.5} />
              </div>
              <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                Booking received, {firstName}.
              </h1>
              <p className="text-muted-foreground mx-auto mt-2 max-w-sm text-[13.5px] leading-6">
                Your seats are held while our team reviews the booking. The
                confirmation and pickup window will be sent to{" "}
                {confirmation.email}.
              </p>
              <div className="bg-card mt-5 inline-flex items-center gap-2 rounded-full border border-border/80 px-3.5 py-1.5 text-[12px]">
                <span className="text-muted-foreground">Reference</span>
                <span className="font-semibold tracking-[0.06em]">
                  {confirmation.reference}
                </span>
              </div>
            </div>

            <div className="px-6 py-6 sm:px-10">
              <div className="text-center">
                <p className="text-sm font-semibold tracking-tight">
                  {confirmation.tourName}
                </p>
                <p className="text-muted-foreground mt-1 text-[12px]">
                  {longDate(confirmation.date)} · {slotLabel(confirmation.slot)}{" "}
                  start
                </p>
              </div>

              {/* Payment method — chosen here, only after the booking is in */}
              <div className="mt-6 text-left">
                <p className="text-[10.5px] font-bold tracking-[0.16em] text-slate-700 uppercase">
                  Payment method
                </p>
                <div className="mt-3">
                  <PaymentChoice
                    value={chosenPayment}
                    site={site}
                    amount={confirmation.total}
                    reference={confirmation.reference}
                    readOnly
                  />
                </div>
              </div>

              <dl className="divide-border/70 border-border/70 mt-6 divide-y border-y text-[13px]">
                {[
                  ["Lead traveller", confirmation.fullName],
                  [
                    "Travellers",
                    priceIsFlat ? `Up to ${maxGuests}` : `${confirmation.guests}`,
                  ],
                  ["Phone", confirmation.phone],
                  [
                    "Pickup",
                    confirmation.pickup || "Hotel pickup — to be confirmed",
                  ],
                  ...(confirmation.dropoff
                    ? ([["Drop-off", confirmation.dropoff]] as [
                        string,
                        string,
                      ][])
                    : []),
                  [
                    "Payment option",
                    chosenPayment === "online"
                      ? "Online Payment"
                      : "Pay on the Day",
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-start justify-between gap-6 py-3"
                  >
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
                <div className="flex items-start justify-between gap-6 py-3">
                  <dt className="text-muted-foreground">Total</dt>
                  <dd className="text-right font-medium">
                    <div className="flex items-baseline justify-end gap-2">
                      {confirmationDiscount > 0 && (
                        <s className="text-primary text-[12.5px] line-through decoration-red-600 tabular-nums">
                          {peso(confirmationListTotal)}
                        </s>
                      )}
                      <span className="tabular-nums">
                        {peso(confirmation.total)}
                      </span>
                    </div>
                    {confirmationDiscount > 0 && (
                      <p className="mt-0.5 text-[11.5px] font-semibold text-red-600 tabular-nums">
                        Discount −{peso(confirmationDiscount)}
                      </p>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="text-muted-foreground mt-5 flex items-start gap-2 text-[12px] leading-5">
                <ShieldCheck className="text-primary mt-0.5 size-4 shrink-0" />
                Free cancellation within 12 hours after booking.
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <Button
                  asChild
                  className="h-10 flex-1 gap-2 rounded-full text-[13px]"
                >
                  <Link to="/profile/bookings">My Bookings</Link>
                </Button>
                <Button
                  asChild
                  className="h-10 flex-1 gap-2 rounded-full text-[13px]"
                >
                  <Link to="/">Homepage</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!tour) {
    const stillLoading = liveTours === undefined;
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-5 text-center">
          <p className="text-[13px] text-muted-foreground">
            {stillLoading
              ? "Loading the tour you picked…"
              : "This tour isn’t available right now."}
          </p>
          {!stillLoading && (
            <Button asChild className="h-9 rounded-full px-4 text-[13px]">
              <Link to="/#tours">Browse the available tours</Link>
            </Button>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-12">
        <Link
          to="/#tours"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Back to tours
        </Link>

        <header className="mt-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-[2.25rem]">
              {hasPreselectedTour
                ? `Book your ${tour.name} tour`
                : "Book your tour"}
            </h1>
            <p className="text-muted-foreground mt-2 max-w-lg text-[13.5px] leading-6">
              {hasPreselectedTour
                ? `You selected ${tour.name} · ${tour.region}. Choose your date and preferred start time, add traveller details, then confirm. Pay on the day of the activity or pay online.`
                : "Choose your date and preferred start time, add traveller details, then confirm. Pay on the day of the activity or pay online."}
            </p>
          </div>
        </header>

        <form
          id="booking-form"
          onSubmit={handleSubmit}
          className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_352px] lg:items-start"
        >
          <div className="space-y-4">
            <div className={stage === "payment" ? "hidden" : "space-y-4"}>
              {!hasPreselectedTour && (
                <Step
                  index={1}
                  title="Choose your tour"
                  hint={`${catalog.length} routes`}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="tour-select">Tour</Label>
                    <Select value={slug} onValueChange={selectTour}>
                      <SelectTrigger id="tour-select" className="h-11 w-full">
                        <SelectValue placeholder="Select a tour" />
                      </SelectTrigger>
                      <SelectContent>
                        {catalog.map((option) => (
                          <SelectItem key={option.slug} value={option.slug}>
                            {option.name} — {peso(unitPriceOf(option))}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-muted-foreground text-[11.5px] leading-5">
                      {tour.tagline} · {tour.duration} · {tour.region} ·{" "}
                      {peso(unitPrice)}{" "}
                      {priceIsFlat ? "per booking" : "per traveller"}
                    </p>
                  </div>
                </Step>
              )}

              <Step index={dateStep} title="Pick a date & start time">
                <div className="border-border/70 bg-card rounded-xl border p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setMonth((current) => addMonths(current, -1))
                      }
                      disabled={!canGoBack}
                      aria-label="Previous month"
                      className="border-border hover:bg-muted grid size-8 place-items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <p className="text-[13px] font-semibold tracking-tight">
                      {format(month, "MMMM yyyy")}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setMonth((current) => addMonths(current, 1))
                      }
                      aria-label="Next month"
                      className="border-border hover:bg-muted grid size-8 place-items-center rounded-full border transition-colors"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-7 gap-y-1.5 text-center">
                    {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
                      <span
                        key={`${label}-${index}`}
                        className="text-muted-foreground text-[10px] font-semibold tracking-[0.1em] uppercase"
                      >
                        {label}
                      </span>
                    ))}
                    {monthDays.map((day) => {
                      const iso = isoDate(day);
                      const selected = iso === date;
                      const past = iso < todayIso;
                      return (
                        <button
                          key={iso}
                          type="button"
                          disabled={past}
                          onClick={() => setDate(iso)}
                          aria-pressed={selected}
                          aria-label={format(day, "EEEE d MMMM yyyy")}
                          className={cn(
                            "mx-auto grid size-9 place-items-center rounded-full text-[12.5px] tabular-nums transition-colors",
                            selected
                              ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                              : "hover:bg-primary/10",
                            !selected &&
                              !isSameMonth(day, month) &&
                              "text-muted-foreground/45",
                            !selected &&
                              iso === todayIso &&
                              "ring-primary/40 ring-1",
                            past &&
                              "cursor-not-allowed opacity-30 hover:bg-transparent",
                          )}
                        >
                          {format(day, "d")}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="text-muted-foreground mt-4 mb-2 flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase">
                  <Clock3 className="size-3.5" />
                  Preferred start time
                </p>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Input
                    id="start-time"
                    type="time"
                    step={900}
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    className="h-11 w-full text-[14px] sm:max-w-[190px]"
                  />
                  <p className="text-muted-foreground text-[11.5px] leading-5">
                    Pick the time you want to start — your guide confirms it
                    with you before the tour.
                  </p>
                </div>

                {priceIsFlat ? (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-100 bg-sky-50/60 px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">
                        Fixed price for up to {maxGuests} travellers
                      </p>
                      <p className="text-muted-foreground mt-0.5 text-[11px]">
                        The group size is set by the operator, so there is no
                        traveller count to choose — one price covers the
                        booking.
                      </p>
                    </div>
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums text-primary">
                      {peso(unitPrice)}
                    </span>
                  </div>
                ) : (
                  <div className="mt-5 border-t border-border/70 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium">Travellers</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Input
                          type="number"
                          min={1}
                          max={maxGuests}
                          value={guests}
                          onChange={(event) =>
                            setGuests(
                              clampGuests(Number(event.target.value) || 1),
                            )
                          }
                          className="h-9 w-20 rounded-full border text-center text-[15px] font-semibold tabular-nums"
                          aria-label="Traveller count"
                        />
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8 rounded-full"
                            onClick={() =>
                              setGuests((value) => clampGuests(value - 1))
                            }
                            disabled={guests <= 1}
                            aria-label="Remove a traveller"
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8 rounded-full"
                            onClick={() =>
                              setGuests((value) => clampGuests(value + 1))
                            }
                            disabled={guests >= maxGuests}
                            aria-label="Add a traveller"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Step>

              <Step
                index={travellerStep}
                title="Booking form"
                hint="Traveller details for your pickup confirmation"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input
                      id="fullName"
                      name="fullName"
                      required
                      autoComplete="name"
                      defaultValue={user?.name ?? ""}
                      placeholder="Maria Santos"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="nationality">Nationality</Label>
                    <Input
                      id="nationality"
                      name="nationality"
                      type="text"
                      required
                      autoComplete="country-name"
                      placeholder="Your nationality"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      defaultValue={user?.email ?? ""}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">
                      Mobile number / Whatsapp number
                    </Label>
                    <Input
                      id="phone"
                      name="phone"
                      required
                      autoComplete="tel"
                      placeholder="+63 917 000 0000"
                    />
                  </div>
                                        <PickupOption
                        pickupHotel={pickupHotel}
                        pickupMeet={pickupMeet}
                        pickupMode={pickupMode}
                        onPickupModeChange={setPickupMode}
                        onPickupHotel={setPickupHotel}
                        onPickupMeet={setPickupMeet}
                        privateTransfer={privateTransfer}
                        dropoff={dropoffLocation}
                        onDropoff={setDropoffLocation}
                      />
                      <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="notes">
                      Anything we should know?{" "}
                      <span className="text-muted-foreground font-normal">
                        (optional)
                      </span>
                    </Label>
                    <Textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      placeholder="Dietary needs, mobility requests, travelling with kids…"
                    />
                  </div>
                </div>
              </Step>
            </div>

            {stage === "payment" && (
              <Step
                index={travellerStep + 1}
                title="Payment method"
                hint="Final step"
              >
                <PaymentChoice
                  value={paymentChoice}
                  onChange={setPaymentChoice}
                  site={site}
                  amount={total}
                />

                {!paymentChoice && (
                  <p className="text-muted-foreground mt-4 text-[12px]">
                    Choose Cash on the Day of Activity or Online Payment to
                    continue.
                  </p>
                )}

                {paymentChoice && (
                  <div className="border-border/70 bg-muted/20 mt-4 rounded-xl border p-3.5">
                    <label className="flex cursor-pointer items-start gap-2.5">
                      <Checkbox
                        checked={agreed}
                        onCheckedChange={(checked) =>
                          setAgreed(checked === true)
                        }
                        className="mt-0.5"
                      />
                      <span className="text-[11.5px] leading-5">
                        <span className="font-semibold">
                          I have read and agree to the booking terms and
                          conditions.
                        </span>
                        <span className="mt-2 block">
                          <span className="font-semibold">
                            Cancellation Policy:
                          </span>{" "}
                          Free cancellation within 12 hours after booking.
                        </span>
                        <span className="mt-2 block">
                          <span className="font-semibold">
                            Cash on the Day:
                          </span>{" "}
                          If I choose Cash on the Day of Activity, I agree to
                          pay directly to my tour guide at the start of the
                          tour.
                        </span>
                        <span className="mt-2 block">
                          <span className="font-semibold">
                            No-Show Policy:
                          </span>{" "}
                          If I choose Cash on the Day of Activity and fail to
                          show up without prior notice, I may be subject to
                          booking cancellation, account suspension, or
                          restrictions on future bookings.
                        </span>
                        <span className="mt-2 block">
                          <span className="font-semibold">
                            No Refund Policy:
                          </span>{" "}
                          All payments made are non-refundable.
                        </span>
                      </span>
                    </label>
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="bg-destructive/8 text-destructive mt-3 rounded-lg px-3 py-2 text-[11.5px] leading-5"
                  >
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  disabled={
                    submitting ||
                    !paymentChoice ||
                    !agreed
                  }
                  className="mt-4 h-11 w-full gap-2 rounded-full text-[13px]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Confirming…
                    </>
                  ) : (
                    <>
                      Confirm Booking
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </Button>

                </Step>
            )}
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24">
            <div className="surface rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-semibold">
                    {tour.shortName}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-[11px]">
                    {tour.duration} · {tour.region}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 text-[12.5px]">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground flex items-center gap-2">
                    <CalendarDays className="size-3.5" /> Date
                  </dt>
                  <dd className="font-medium">{longDate(date)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground flex items-center gap-2">
                    <Clock3 className="size-3.5" /> Start time
                  </dt>
                  <dd className="font-medium">{slotLabel(time)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground flex items-center gap-2">
                    <Users className="size-3.5" /> Travellers
                  </dt>
                  <dd className="font-medium">
                    {guests} {guests === 1 ? "traveller" : "travellers"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground flex items-center gap-2">
                    {privateTransfer || pickupMode === "hotel" ? (
                      <Hotel className="mt-0.5 size-3.5 shrink-0" />
                    ) : (
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                    )}
                    <span className="text-[12.5px] font-medium">
                      {privateTransfer
                        ? "Pickup at"
                        : pickupMode === "hotel"
                          ? "Pickup at"
                          : "Meet up at"}
                    </span>
                  </dt>
                  <dd className="max-w-[62%] text-right text-[11.5px] leading-5 font-medium">
                    {privateTransfer || pickupMode === "hotel"
                      ? pickupHotel
                        ? pickupHotel
                        : "—"
                      : pickupMeet
                        ? pickupMeet
                        : "—"}
                  </dd>
                </div>
                {privateTransfer && (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-muted-foreground flex items-center gap-2">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                      <span className="text-[12.5px] font-medium">
                        Drop off at
                      </span>
                    </dt>
                    <dd className="max-w-[62%] text-right text-[11.5px] leading-5 font-medium">
                      {dropoffLocation ? dropoffLocation : "—"}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5 space-y-1.5 border-t border-border/70 pt-4">
                <div className="text-muted-foreground flex items-center justify-between text-[12.5px]">
                  <span>
                    {priceIsFlat
                      ? `Fixed price · up to ${maxGuests} travellers`
                      : `${peso(unitPrice)} × ${guests}`}
                  </span>
                  <span className="tabular-nums">{peso(total)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-1">
                  <span className="text-[12.5px] font-medium">Total</span>
                  <span className="flex items-baseline gap-2">
                    {discountAmount > 0 && (
                      <s className="text-primary text-[13px] line-through decoration-red-600 tabular-nums">
                        {peso(listTotal)}
                      </s>
                    )}
                    <span className="text-xl font-semibold tracking-tight tabular-nums">
                      {peso(total)}
                    </span>
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex items-center justify-between text-[12.5px] font-semibold text-red-600">
                    <span>Discount</span>
                    <span className="tabular-nums">−{peso(discountAmount)}</span>
                  </div>
                )}
              </div>

              {stage === "details" ? (
                <Button
                  type="submit"
                  form="booking-form"
                  className="mt-4 h-11 w-full gap-2 rounded-full text-[13px]"
                >
                  Next
                </Button>
              ) : (
                <>
                  <div className="mt-4 flex flex-col gap-2">
                    <Button
                      asChild
                      className="h-10 flex-1 gap-2 rounded-full text-[13px]"
                    >
                      <Link to="/">
                        Go to Homepage
                      </Link>
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setStage("details");
                      setError(null);
                    }}
                    className="mt-1 h-9 w-full gap-2 rounded-full text-[12px]"
                  >
                    <ArrowLeft className="size-3.5" />
                    Back to details
                  </Button>
                </>
              )}



              {stage === "details" && error && (
                <p
                  role="alert"
                  className="bg-destructive/8 text-destructive mt-3 rounded-lg px-3 py-2 text-[11.5px] leading-5"
                >
                  {error}
                </p>
              )}

              <ul className="text-muted-foreground mt-4 space-y-1.5 border-t border-border/70 pt-4 text-[11px]">
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="text-primary size-3.5 shrink-0" />
                  Free cancellation within 12 hours after booking
                </li>
              </ul>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
}
