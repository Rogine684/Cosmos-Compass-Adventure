import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { tourAreaRank } from "@/convex/tourCatalog";
import { TourPhoto } from "@/components/tour-photo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { peso, slotLabel } from "@/lib/format";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type TourItem = FunctionReturnType<typeof api.tours.list>[number];

/**
 * Tours swap places only with a tour in the same area: the areas themselves
 * keep their fixed sequence on the guest homepage.
 */
function sameArea(a: TourItem | undefined, b: TourItem | undefined) {
  return Boolean(a && b && tourAreaRank(a) === tourAreaRank(b));
}

/**
 * Click-to-edit tour title. The card shows a plain heading; tapping the title
 * (or its pencil) opens a bordered field with Save / Cancel. Saving writes the
 * title override the live tour query reads, so the homepage title panel and
 * tour cards update on their own.
 */
function TourTitleField({ slug, title }: { slug: string; title: string }) {
  const update = useMutation(api.tours.update);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [saving, setSaving] = useState(false);

  function startEditing() {
    setValue(title);
    setEditing(true);
  }

  async function save() {
    const next = value.trim();
    if (!next) {
      toast.error("A tour title cannot be empty.");
      return;
    }
    if (next === title) {
      setEditing(false);
      return;
    }

    setSaving(true);
    try {
      await update({ slug, shortName: next });
      toast.success("Tour title saved — the homepage shows it now.");
      setEditing(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not rename the tour.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={startEditing}
        title="Click to rename this tour"
        className="group -mx-1.5 flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-sky-50"
      >
        <span className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-slate-900">
          {title}
        </span>
        <Pencil className="size-3.5 shrink-0 text-slate-400 group-hover:text-primary" />
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void save();
          if (event.key === "Escape") setEditing(false);
        }}
        aria-label={`New tour title for ${title}`}
        maxLength={60}
        className="h-9 min-w-0 flex-1 rounded-lg border border-primary bg-white px-2.5 text-[14px] font-semibold tracking-tight text-slate-900 outline-none focus:ring-2 focus:ring-primary/25"
      />
      <Button
        type="button"
        size="sm"
        onClick={() => void save()}
        disabled={saving}
        className="h-9 gap-1.5 rounded-lg px-3 text-[12px]"
      >
        {saving ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Check className="size-3.5" />
        )}
        Save
      </Button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        disabled={saving}
        aria-label="Cancel renaming"
        title="Cancel"
        className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/**
 * Inline new-tour form shown as a panel inside the Tour List screen. The tour
 * title is edited right here in the panel so adding a tour never leaves the
 * Moalboal tour list, and the tour is created with a real slug so its own
 * editor can be opened from the list afterward.
 */
function NewTourPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  interface FieldState {
    name: string;
    region: string;
    duration: string;
    departure: string;
    price: string;
    capacity: string;
    tagline: string;
    description: string;
    highlights: string;
    includes: string;
    excludes: string;
    slots: string;
    category: string;
    meetingPoint: string;
    pickupLocation: string;
    additionalFees: string;
    discountPrice: string;
    deposit: string;
    bring: string;
    wear: string;
    reminders: string;
    healthSafety: string;
    ageRestrictions: string;
    cancellationPolicy: string;
    refundPolicy: string;
    weatherPolicy: string;
    additionalNotes: string;
  }

  const initialState: FieldState & { visible: boolean } = {
    name: "",
    region: "",
    duration: "",
    departure: "",
    price: "",
    capacity: "12",
    tagline: "",
    description: "",
    highlights: "",
    includes: "",
    excludes: "",
    slots: "",
    category: "",
    meetingPoint: "",
    pickupLocation: "",
    additionalFees: "",
    discountPrice: "",
    deposit: "",
    bring: "",
    wear: "",
    reminders: "",
    healthSafety: "",
    ageRestrictions: "",
    cancellationPolicy: "",
    refundPolicy: "",
    weatherPolicy: "",
    additionalNotes: "",
    visible: true,
  };

  const [form, setForm] = useState<typeof initialState>(initialState);
  const create = useMutation(api.tours.create);
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [titleEditing, setTitleEditing] = useState(false);
  const [titleValue, setTitleValue] = useState("");

  const set =
    (field: keyof FieldState) =>
    (event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >) =>
      setForm((prev) => ({
        ...prev,
        [field]: event.target.value,
      }));

  function startTitle() {
    setTitleValue(form.name);
    setTitleEditing(true);
  }

  async function saveTitle() {
    const next = titleValue.trim();
    if (!next) {
      toast.error("A tour title cannot be empty.");
      return;
    }
    if (next === form.name && next.length >= 3) {
      setTitleEditing(false);
      return;
    }
    setForm((prev) => ({ ...prev, name: next }));
    setTitleEditing(false);
  }

  const DISCOUNT_PLACEHOLDER = "e.g. 1200";
  const discountValue =
    form.discountPrice === DISCOUNT_PLACEHOLDER ? "" : form.discountPrice;

  async function handleCreate() {
    if (creating) return;

    const name = form.name.trim();
    if (name.length < 3) {
      toast.error("Enter a tour name of at least three characters.");
      return;
    }
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid price.");
      return;
    }
    const capacityRaw = parseInt(form.capacity, 10);
    const capacity =
      Number.isInteger(capacityRaw) && capacityRaw >= 1 && capacityRaw <= 60
        ? capacityRaw
        : 12;

    setCreating(true);
    try {
      const { slug } = await create({
        name,
        price,
        capacity,
        region: form.region.trim() || undefined,
        duration: form.duration.trim() || undefined,
        departure: form.departure.trim() || undefined,
        description: form.description.trim() || undefined,
        tagline: form.tagline.trim() || undefined,
        slots: form.slots.trim()
          ? form.slots
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
          : undefined,
        visible: form.visible,
        category: form.category.trim() || undefined,
        meetingPoint: form.meetingPoint.trim() || undefined,
        pickupLocation: form.pickupLocation.trim() || undefined,
        additionalFees: form.additionalFees.trim()
          ? Number(form.additionalFees)
          : undefined,
        discountPrice: discountValue.trim()
          ? Number(discountValue)
          : undefined,
        deposit: form.deposit.trim()
          ? Number(form.deposit)
          : undefined,
        bring: form.bring.trim() || undefined,
        wear: form.wear.trim() || undefined,
        reminders: form.reminders.trim() || undefined,
        healthSafety: form.healthSafety.trim() || undefined,
        ageRestrictions: form.ageRestrictions.trim() || undefined,
        cancellationPolicy: form.cancellationPolicy.trim() || undefined,
        refundPolicy: form.refundPolicy.trim() || undefined,
        weatherPolicy: form.weatherPolicy.trim() || undefined,
        additionalNotes: form.additionalNotes.trim() || undefined,
      });
      toast.success("Tour created.");
      onClose();
      navigate(`/admin/tours/${slug}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create the tour.",
      );
    } finally {
      setCreating(false);
    }
  }

  if (!open) return null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              New tour
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Add a tour on this same list. You can edit everything else later
              from the tour’s own editor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold ${
                creating
                  ? "bg-sky-50 text-primary"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {creating ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Creating…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" /> Ready to add
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        <div className="flex flex-col gap-5 lg:min-w-0 lg:flex-1">
          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Basic information
              <span className="ml-2 text-[10px] font-normal text-slate-400 normal-case">
                (required)
              </span>
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-name">Tour title</Label>
                {titleEditing ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      autoFocus
                      id="new-name"
                      value={titleValue}
                      onChange={(event) => setTitleValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") void saveTitle();
                        if (event.key === "Escape") setTitleEditing(false);
                      }}
                      maxLength={60}
                      className="h-9 min-w-0 flex-1 rounded-lg border border-primary bg-white px-2.5 text-[14px] font-semibold tracking-tight text-slate-900 outline-none focus:ring-2 focus:ring-primary/25"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void saveTitle()}
                      disabled={creating}
                      className="h-9 gap-1.5 rounded-lg px-3 text-[12px]"
                    >
                      <Check className="size-3.5" />
                      Save title
                    </Button>
                    <button
                      type="button"
                      onClick={() => setTitleEditing(false)}
                      disabled={creating}
                      aria-label="Cancel renaming"
                      title="Cancel"
                      className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={startTitle}
                    title="Click to set the tour title"
                    className="group -mx-1.5 flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-sky-50"
                  >
                    <span className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-slate-900">
                      {form.name || "Tour title"}
                    </span>
                    <Pencil className="size-3.5 shrink-0 text-slate-400 group-hover:text-primary" />
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-region">Location</Label>
                <Input
                  id="new-region"
                  value={form.region}
                  onChange={set("region")}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-duration">Duration</Label>
                <Input
                  id="new-duration"
                  value={form.duration}
                  onChange={set("duration")}
                  placeholder="e.g. 4 hours"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-departure">Start / departure time</Label>
                <Input
                  id="new-departure"
                  value={form.departure}
                  onChange={set("departure")}
                  placeholder="e.g. 08:00 or 8 AM"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-price">Price in Philippine pesos</Label>
                <Input
                  id="new-price"
                  value={form.price}
                  onChange={set("price")}
                  placeholder="e.g. 1500"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-capacity">Guest capacity</Label>
                <Input
                  id="new-capacity"
                  value={form.capacity}
                  onChange={set("capacity")}
                  placeholder="e.g. 12 or 12 adults"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Description
            </h3>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-tagline">Short description</Label>
                <Input
                  id="new-tagline"
                  value={form.tagline}
                  onChange={set("tagline")}
                  placeholder="One or two lines that sell the tour"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-description">Full description</Label>
                <Textarea
                  id="new-description"
                  rows={6}
                  value={form.description}
                  onChange={set("description")}
                  placeholder="Describe the route, the stops and what makes this tour special."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-category">Category</Label>
                  <Input
                    id="new-category"
                    value={form.category}
                    onChange={set("category")}
                    placeholder="e.g. Heritage"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-meetingPoint">Meeting point</Label>
                  <Input
                    id="new-meetingPoint"
                    value={form.meetingPoint}
                    onChange={set("meetingPoint")}
                    placeholder="Airport, pier or hotel pickup"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pickupLocation">Pickup location</Label>
                <Input
                  id="new-pickupLocation"
                  value={form.pickupLocation}
                  onChange={set("pickupLocation")}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="new-additionalFees">Additional fees</Label>
                  <Input
                    id="new-additionalFees"
                    value={form.additionalFees}
                    onChange={set("additionalFees")}
                    placeholder="e.g. 200"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-discountPrice">Discount price</Label>
                  <Input
                    id="new-discountPrice"
                    value={form.discountPrice}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        discountPrice: event.target.value,
                      }))
                    }
                    placeholder={DISCOUNT_PLACEHOLDER}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-deposit">Deposit</Label>
                <Input
                  id="new-deposit"
                  value={form.deposit}
                  onChange={set("deposit")}
                  placeholder="e.g. 500"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              What to bring and wear
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-bring">What to bring</Label>
                <Textarea
                  id="new-bring"
                  rows={3}
                  value={form.bring}
                  onChange={set("bring")}
                  placeholder="Sunscreen, hat and comfortable walking shoes"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-wear">What to wear</Label>
                <Textarea
                  id="new-wear"
                  rows={3}
                  value={form.wear}
                  onChange={set("wear")}
                  placeholder="Light clothing, swimwear and a change of clothes"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="new-reminders">Important reminders</Label>
                <Textarea
                  id="new-reminders"
                  rows={3}
                  value={form.reminders}
                  onChange={set("reminders")}
                  placeholder="Bring cash for souvenirs and extra water."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-healthSafety">Health and safety</Label>
                <Textarea
                  id="new-healthSafety"
                  rows={3}
                  value={form.healthSafety}
                  onChange={set("healthSafety")}
                  placeholder="Not recommended for guests with limited mobility."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-ageRestrictions">Age restrictions</Label>
                <Input
                  id="new-ageRestrictions"
                  value={form.ageRestrictions}
                  onChange={set("ageRestrictions")}
                  placeholder="e.g. Not suitable for children under 6"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Policies
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="new-cancellationPolicy">
                  Cancellation policy
                </Label>
                <Textarea
                  id="new-cancellationPolicy"
                  rows={3}
                  value={form.cancellationPolicy}
                  onChange={set("cancellationPolicy")}
                  placeholder="Free cancellation up to 24 hours before the tour."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-refundPolicy">Refund policy</Label>
                <Textarea
                  id="new-refundPolicy"
                  rows={3}
                  value={form.refundPolicy}
                  onChange={set("refundPolicy")}
                  placeholder="Full refund if the tour is cancelled by the operator."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-weatherPolicy">Weather policy</Label>
                <Textarea
                  id="new-weatherPolicy"
                  rows={3}
                  value={form.weatherPolicy}
                  onChange={set("weatherPolicy")}
                  placeholder="The tour runs in light rain. Severe weather may cause a reschedule."
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="new-additionalNotes">
                  Additional notes for guests
                </Label>
                <Textarea
                  id="new-additionalNotes"
                  rows={3}
                  value={form.additionalNotes}
                  onChange={set("additionalNotes")}
                  placeholder="Anything else guests should know before booking."
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Start times
              <span className="text-[11px] font-normal text-muted-foreground normal-case">
                You can edit these after the tour is created.
              </span>
            </h3>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="new-slots">Start times</Label>
                <Textarea
                  id="new-slots"
                  rows={6}
                  value={form.slots}
                  onChange={set("slots")}
                  placeholder="09:00&#10;13:00&#10;17:00"
                />
              </div>
              <p className="text-[11.5px] text-muted-foreground px-1">
                List each start time on its own line. Guests pick from these
                once the tour is live.
              </p>
            </div>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
            Guest preview
          </p>
          <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
            <div className="relative flex min-h-[220px] items-center justify-center bg-[linear-gradient(180deg,#f0fdf4_0%,#eef2ff_100%)] p-6">
              <div className="pointer-events-none absolute inset-0 flex items-end p-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-white/75 uppercase">
                    {form.region || "Location"}
                  </p>
                  <p className="font-serif text-lg leading-tight text-white">
                    {titleEditing
                      ? titleValue || "Tour title"
                      : form.name || "Tour title"}
                  </p>
                </div>
              </div>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-24 w-full bg-[linear-gradient(180deg,#f8fafc_0%,#e2e8f0_100%)]" />
              </div>
              <div className="relative z-10 mx-auto mt-2 max-w-[240px] text-center">
                <p className="text-[11px] text-muted-foreground">From</p>
                <p className="text-xl font-semibold text-primary">
                  {form.price ? `₱${Number(form.price).toLocaleString()}` : "—"}
                </p>
                <p className="mt-1 line-clamp-3 text-[11.5px] leading-5 text-slate-600">
                  {form.tagline || "Short description"}
                </p>
                <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
                  {form.visible ? "On the guest homepage" : "Hidden from homepage"}
                </p>
              </div>
            </div>
          </div>
          <p className="px-1 text-[11px] leading-5 text-slate-500">
            We set this tour to visible automatically when you create it. You can
            hide it again from the tour list if you need more time.
          </p>
        </aside>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
        <Button asChild variant="ghost" className="rounded-full px-4 text-slate-700">
          <Link to="/admin/tours" onClick={onClose}>
            Cancel
          </Link>
        </Button>
        <Button
          onClick={handleCreate}
          disabled={creating}
          className="rounded-full px-4"
        >
          {creating ? (
            <span className="flex items-center gap-1.5">
              <svg
                className="size-4 animate-spin text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Creating…
            </span>
          ) : (
            "Add Tour"
          )}
        </Button>
      </div>
    </div>
  );
}

/**
 * One card per existing tour. The eye toggles whether that tour appears on the
 * guest homepage; Edit opens that tour's own editor page.
 */
export default function AdminTours() {
  const tours = useQuery(api.tours.list);
  const update = useMutation(api.tours.update);
  const removeTour = useMutation(api.tours.remove);
  const reorder = useMutation(api.tours.reorder);
  const [pending, setPending] = useState<string | null>(null);
  const [reordering, setReordering] = useState<{
    slug: string;
    direction: -1 | 1;
  } | null>(null);
  const [toDelete, setToDelete] = useState<{
    slug: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [adding, setAdding] = useState(false);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await removeTour({ slug: toDelete.slug });
      toast.success(`${toDelete.name} was deleted.`);
      setToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the tour.",
      );
    } finally {
      setDeleting(false);
    }
  }

  /** Swaps a tour one place up or down and saves the whole new order. */
  async function moveTour(slug: string, direction: -1 | 1) {
    if (!tours) return;
    const slugs = tours.map((tour) => tour.slug);
    const from = slugs.indexOf(slug);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= slugs.length) return;

    [slugs[from], slugs[to]] = [slugs[to], slugs[from]];
    const moved = tours.find((tour) => tour.slug === slug);
    setReordering({ slug, direction });
    try {
      await reorder({ slugs });
      toast.success(
        `${moved?.shortName ?? "Tour"} moved ${direction === -1 ? "up" : "down"} in its area.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the new order.",
      );
    } finally {
      setReordering(null);
    }
  }

  async function toggleVisibility(slug: string, visible: boolean) {
    setPending(slug);
    try {
      await update({ slug, visible });
      toast.success(
        visible
          ? "Tour is now visible on the guest homepage."
          : "Tour is now hidden from the guest homepage.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not change visibility.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Tour Management
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Click a tour title to rename it, then press Save. The new title
            appears in this list, the homepage title panel and the tour cards.
            Use the eye to choose which tours appear on the guest homepage. The
            areas always run Cebu City, Moalboal, Badian, Oslob, Bohol,
            Siquijor, Negros, Combo, Private Transportation; the ↑ ↓ buttons
            order the tours inside one area.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => setAdding(true)}
          className="h-10 shrink-0 gap-1.5 rounded-full px-4 text-[12.5px]"
        >
          <Plus className="size-4" />
          Add Tour
        </Button>
      </div>

      {tours === undefined ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading tours…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {tours.map((tour, index) => (
            <article
              key={tour.slug}
              className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm"
            >
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <TourPhoto
                  slug={tour.slug}
                  src={tour.photo}
                  alt={tour.name}
                  className="h-36 w-full shrink-0 rounded-xl sm:h-24 sm:w-36"
                />

                <div className="min-w-0 flex-1">
                  <TourTitleField
                    key={tour.shortName}
                    slug={tour.slug}
                    title={tour.shortName || tour.name}
                  />
                  <p className="mt-0.5 line-clamp-1 text-[12px] text-muted-foreground">
                    {tour.tagline}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-600">
                    <span className="font-semibold text-primary">
                      {peso(tour.price)}
                      <span className="font-normal text-slate-500">
                        {" "}
                        / guest
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5 text-slate-400" />
                      {tour.capacityLabel?.trim() || `${tour.capacity} guests`} per
                      departure
                    </span>
                    <span className="text-slate-500">
                      {tour.duration} · {slotLabel(tour.slots[0] ?? "")}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <div className="flex items-center gap-0.5 rounded-full border border-slate-200 bg-white p-0.5">
                    <span
                      className="min-w-6 text-center text-[11px] font-semibold text-slate-400 tabular-nums"
                      title="Position on the guest homepage"
                    >
                      {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => void moveTour(tour.slug, -1)}
                      disabled={
                        !sameArea(tours[index - 1], tour) ||
                        reordering !== null
                      }
                      aria-label={`Move ${tour.shortName} earlier`}
                      title="Move up"
                      className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-sky-50 hover:text-primary disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      {reordering?.slug === tour.slug &&
                      reordering.direction === -1 ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ArrowUp className="size-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveTour(tour.slug, 1)}
                      disabled={
                        !sameArea(tour, tours[index + 1]) ||
                        reordering !== null
                      }
                      aria-label={`Move ${tour.shortName} later`}
                      title="Move down"
                      className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-sky-50 hover:text-primary disabled:opacity-25 disabled:hover:bg-transparent"
                    >
                      {reordering?.slug === tour.slug &&
                      reordering.direction === 1 ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <ArrowDown className="size-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleVisibility(tour.slug, !tour.visible)
                    }
                    disabled={pending === tour.slug}
                    aria-pressed={tour.visible}
                    aria-label={
                      tour.visible
                        ? `Hide ${tour.shortName} from the guest homepage`
                        : `Show ${tour.shortName} on the guest homepage`
                    }
                    title={
                      tour.visible
                        ? "Visible on the guest homepage"
                        : "Hidden from the guest homepage"
                    }
                    className={`inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[12.5px] font-medium transition-colors ${
                      tour.visible
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                    }`}
                  >
                    {pending === tour.slug ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : tour.visible ? (
                      <Eye className="size-4" />
                    ) : (
                      <EyeOff className="size-4" />
                    )}
                    {tour.visible ? "Visible" : "Hidden"}
                  </button>

                  <Button
                    asChild
                    variant="outline"
                    className="h-10 gap-1.5 rounded-full border-slate-200 px-4 text-[12.5px]"
                  >
                    <Link to={`/admin/tours/${tour.slug}`}>
                      <Pencil className="size-3.5" />
                      Edit Tour
                    </Link>
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      setToDelete({ slug: tour.slug, name: tour.shortName })
                    }
                    aria-label={`Delete ${tour.shortName}`}
                    title={`Delete ${tour.shortName}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-rose-200 bg-rose-50 px-4 text-[12.5px] font-medium text-rose-600 transition-colors hover:bg-rose-100"
                  >
                    <Trash2 className="size-4" />
                    Delete
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setAdding(true)}
                    className="h-10 gap-1.5 rounded-full px-4 text-[12.5px] text-primary hover:bg-sky-50"
                  >
                    <Plus className="size-3.5" />
                    Add tour
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <AlertDialog
        open={Boolean(toDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The tour disappears from the homepage, the booking form and this
              list. Bookings already made keep their tour details. This cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Deleting…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" /> Delete tour
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <NewTourPanel
        open={adding}
        onClose={() => setAdding(false)}
      />
    </div>
  );
}
