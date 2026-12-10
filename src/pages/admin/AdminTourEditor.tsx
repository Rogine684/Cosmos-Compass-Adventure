import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { tourAreaSlug, type Tour } from "@/convex/tourCatalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TourPhoto } from "@/components/tour-photo";
import { compressImage } from "@/lib/image-compress";
import { peso } from "@/lib/format";
import { toast } from "sonner";
import { useConvex } from "convex/react";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  TriangleAlert,
} from "lucide-react";
import TourPhotosSheet from "@/pages/admin/tour-photos";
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

export default function AdminTourEditor() {
  const { slug = "" } = useParams();
  const tour = useQuery(api.tours.adminGet, slug ? { slug } : "skip");

  if (tour === undefined) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading tour…
      </div>
    );
  }

  if (tour === null) {
    return (
      <div className="rounded-2xl border border-sky-100 bg-white p-8 text-center text-sm text-slate-600">
        Tour not found.
      </div>
    );
  }

  return (
    <TourForm tour={tour} />
  );
}

/**
 * Guest capacity can be typed as a plain number ("12") or as free text
 * ("Max 12", "12 adults"). The number keeps seat limits working while the
 * text is what guests actually read on the tour.
 */
function parseCapacity(text: string, fallback: number) {
  const trimmed = text.trim();
  const direct = Number(trimmed);
  if (Number.isInteger(direct) && direct >= 1 && direct <= 60) {
    return { capacity: direct, label: "" };
  }
  const digits = trimmed.match(/\d+/);
  const found = digits ? Number(digits[0]) : NaN;
  const capacity =
    Number.isInteger(found) && found >= 1 && found <= 60 ? found : fallback;
  return { capacity, label: trimmed };
}

function TourForm({ tour }: { tour: Tour }) {
  const update = useMutation(api.tours.update);

  const [name, setName] = useState(tour.name);
  const [region, setRegion] = useState(tour.region);
  const [duration, setDuration] = useState(tour.duration);
  const [departure, setDeparture] = useState(tour.departure);
  const [price, setPrice] = useState(String(tour.price));
  const [capacity, setCapacity] = useState(
    tour.capacityLabel?.trim() || String(tour.capacity),
  );
  const [groupLabel, setGroupLabel] = useState(tour.groupLabel ?? "");
  const [tagline, setTagline] = useState(tour.tagline);
  const [description, setDescription] = useState(tour.description);
  const [highlights, setHighlights] = useState(tour.highlights.join("\n"));
  const [includes, setIncludes] = useState(tour.includes.join("\n"));
  const [excludes, setExcludes] = useState(tour.excludes.join("\n"));
  const [slots] = useState(tour.slots.join("\n"));
  const [photo, setPhoto] = useState(tour.photo);
  void setPhoto;
  const [available, setAvailable] = useState(tour.available);
  void setAvailable;
  const [visible, setVisible] = useState(tour.visible);
  void setVisible;
  const [category, setCategory] = useState(tour.category ?? "");
  void setCategory;
  const [meetingPoint, setMeetingPoint] = useState(tour.meetingPoint ?? "");
  const [additionalFees, setAdditionalFees] = useState(
    tour.additionalFees === undefined ? "" : String(tour.additionalFees),
  );
  const [pickupLocation, setPickupLocation] = useState(
    tour.pickupLocation ?? "",
  );
  const DISCOUNT_PLACEHOLDER = "e.g. 1200";
  const [discountPrice, setDiscountPrice] = useState(
    tour.discountPrice === undefined ? DISCOUNT_PLACEHOLDER : String(tour.discountPrice),
  );
  // Treat the editor's placeholder text as "empty" so clearing the numeric
  // value does not accidentally re-save the placeholder as a real discount.
  const discountPriceValue =
    discountPrice === DISCOUNT_PLACEHOLDER ? "" : discountPrice;
  const [deposit, setDeposit] = useState(
    tour.deposit === undefined ? "" : String(tour.deposit),
  );

  // Inline Add Tour panel lives on this same tour editor screen. The new entry
  // is created through this tour context so it is added at this offer, not as a
  // detached new-tour page.
  const [adding, setAdding] = useState(false);
  const create = useMutation(api.tours.create);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const convex = useConvex();

  async function uploadPanelPhoto(file: File): Promise<string | null> {
    if (!file.type.startsWith("image/")) return null;
    if (file.size > 5 * 1024 * 1024) return null;
    const uploadUrl = await generateUploadUrl({});
    if (!uploadUrl) return null;
    const compressed = await compressImage(file);
    if (!compressed) return null;
    try {
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Type": compressed.type ||
            "application/octet-stream",
        },
        body: compressed,
      });
      if (!response.ok) return null;
      const json = await response.json();
      const storageId =
        typeof json === "object" && json !== null
          ? (json as { storageId?: unknown }).storageId
          : undefined;
      if (typeof storageId !== "string") return null;
      const resolved = await convex.query(
        api.uploads.resolveUrl,
        { storageId },
      );
      return resolved ?? null;
    } catch {
      return null;
    }
  }
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  // Fields for the inline Add Tour panel. They are separate from the tour editor
  // draft so the new tour is created from its own panel state.
  const [
    panelFile,
    setPanelFile,
  ] = useState<File | null>(null);
  const [
    panelPhotoUrl,
    setPanelPhotoUrl,
  ] = useState<string | null>(null);
  const [
    panelUploadedPhoto,
    setPanelUploadedPhoto,
  ] = useState<string | null>(null);
  const [
    panelUploading,
    setPanelUploading,
  ] = useState(false);
  const [
    formName,
    setFormName,
  ] = useState("");
  const [
    formRegion,
    setFormRegion,
  ] = useState("");
  const [
    formDuration,
    setFormDuration,
  ] = useState("");
  const [
    formDeparture,
    setFormDeparture,
  ] = useState("");
  const [
    formPrice,
    setFormPrice,
  ] = useState("");
  const [
    formTagline,
    setFormTagline,
  ] = useState("");
  const [
    formDescription,
    setFormDescription,
  ] = useState("");
  const [
    formCapacity,
    setFormCapacity,
  ] = useState("12");
  const [
    formCategory,
    setFormCategory,
  ] = useState("");
  const [
    formMeetingPoint,
    setFormMeetingPoint,
  ] = useState("");
  const [
    formPickupLocation,
    setFormPickupLocation,
  ] = useState("");
  const [
    formAdditionalFees,
    setFormAdditionalFees,
  ] = useState("");
  const [
    formDiscountPrice,
    setFormDiscountPrice,
  ] = useState("");
  const discountPlaceholder = "e.g. 1200";
  const formDiscountValue =
    formDiscountPrice === discountPlaceholder ? "" : formDiscountPrice;
  const [
    formDeposit,
    setFormDeposit,
  ] = useState("");
  const [
    formBring,
    setFormBring,
  ] = useState("");
  const [
    formWear,
    setFormWear,
  ] = useState("");
  const [
    formReminders,
    setFormReminders,
  ] = useState("");
  const [
    formHealthSafety,
    setFormHealthSafety,
  ] = useState("");
  const [
    formAgeRestrictions,
    setFormAgeRestrictions,
  ] = useState("");
  const [
    formCancellationPolicy,
    setFormCancellationPolicy,
  ] = useState("");
  const [
    formRefundPolicy,
    setFormRefundPolicy,
  ] = useState("");
  const [
    formWeatherPolicy,
    setFormWeatherPolicy,
  ] = useState("");
  const [
    formAdditionalNotes,
    setFormAdditionalNotes,
  ] = useState("");

  async function handleAddTour() {
    if (creating) return;

        let price: number | undefined;
    if (formPrice.trim()) {
      const parsed = Number(formPrice);
      if (!Number.isFinite(parsed) || parsed < 0) {
        toast.error("Enter a valid price.");
        return;
      }
      price = parsed;
    }
    const capacityRaw = parseInt(formCapacity, 10);
    const capacity =
      Number.isInteger(capacityRaw) && capacityRaw >= 1 && capacityRaw <= 999
        ? capacityRaw
        : tour.capacity;

    setCreating(true);
    try {
      const { slug } = await create({
        name: formName.trim() || tour.name,
        price: price ?? tour.price,
        capacity,
        // The tour's label is simply its name — no suffix is added.
        shortName: formName.trim() || tour.name,
        region: formRegion.trim() || undefined,
        duration: formDuration.trim() || undefined,
        departure: formDeparture.trim() || undefined,
        description: formDescription.trim() || undefined,
        tagline: formTagline.trim() || undefined,
        visible: true,
        category: formCategory.trim() || undefined,
        meetingPoint: formMeetingPoint.trim() || undefined,
        pickupLocation: formPickupLocation.trim() || undefined,
        additionalFees: formAdditionalFees.trim()
          ? Number(formAdditionalFees)
          : undefined,
        discountPrice: formDiscountValue.trim()
          ? Number(formDiscountValue)
          : undefined,
        deposit: formDeposit.trim()
          ? Number(formDeposit)
          : undefined,
        bring: formBring.trim() || undefined,
        wear: formWear.trim() || undefined,
        reminders: formReminders.trim() || undefined,
        healthSafety: formHealthSafety.trim() || undefined,
        ageRestrictions: formAgeRestrictions.trim() || undefined,
        cancellationPolicy: formCancellationPolicy.trim() || undefined,
        refundPolicy: formRefundPolicy.trim() || undefined,
        weatherPolicy: formWeatherPolicy.trim() || undefined,
        additionalNotes: formAdditionalNotes.trim() || undefined,
        photo: panelUploadedPhoto ?? undefined,
        gallery: panelUploadedPhoto ? [panelUploadedPhoto] : undefined,


      });
      toast.success("Added to the Moalboal Tour panel.");
      setAdding(false);
      setFormRegion("");
      setFormDuration("");
      setFormDeparture("");
      setFormPrice("");
      setFormTagline("");
      setFormDescription("");
      setFormCategory("");
      setFormMeetingPoint("");
      setFormPickupLocation("");
      setFormAdditionalFees("");
      setFormDiscountPrice("");
      setFormDeposit("");
      setFormBring("");
      setFormWear("");
      setFormReminders("");
      setFormHealthSafety("");
      setFormAgeRestrictions("");
      setFormCancellationPolicy("");
      setFormRefundPolicy("");
      setFormWeatherPolicy("");
      setFormAdditionalNotes("");
      setFormCapacity("12");
      setFormName("");
      // Stay inside the category this offer was added to, using a URL-safe
      // area slug instead of the raw category text.
      navigate(`/admin/tours/${tourAreaSlug(tour) ?? tour.slug}/manage`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create the tour.",
      );
    } finally {
      setCreating(false);
    }
  }
  const [bring, setBring] = useState(tour.bring ?? "");
  const [wear, setWear] = useState(tour.wear ?? "");
  const [reminders, setReminders] = useState(tour.reminders ?? "");
  const [healthSafety, setHealthSafety] = useState(tour.healthSafety ?? "");
  const [ageRestrictions, setAgeRestrictions] = useState(
    tour.ageRestrictions ?? "",
  );
  const [cancellationPolicy, setCancellationPolicy] = useState(
    tour.cancellationPolicy ?? "",
  );
  const [refundPolicy, setRefundPolicy] = useState(tour.refundPolicy ?? "");
  const [weatherPolicy, setWeatherPolicy] = useState(tour.weatherPolicy ?? "");
  const [additionalNotes, setAdditionalNotes] = useState(
    tour.additionalNotes ?? "",
  );
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved");

  const lines = (value: string) =>
    value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

  const draft = useMemo(() => {
    const parsedCapacity = parseCapacity(capacity, tour.capacity);

    return {
      name: name.trim(),
      region: region.trim(),
      duration: duration.trim(),
      departure: departure.trim(),
      price: Number(price),
      capacity: parsedCapacity.capacity,
      capacityLabel: parsedCapacity.label,
      groupLabel: groupLabel.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      highlights: lines(highlights),
      includes: lines(includes),
      excludes: lines(excludes),
      slots: lines(slots),
      photo: photo.trim(),
      available,
      visible,
      category: category.trim(),
      meetingPoint: meetingPoint.trim(),
      pickupLocation: pickupLocation.trim(),
      additionalFees:
        additionalFees.trim() === "" ? undefined : Number(additionalFees),
      deposit:
        deposit.trim() === "" ? undefined : Number(deposit),
      discountPrice:
        discountPriceValue.trim() === "" ? undefined : Number(discountPriceValue),
      bring: bring.trim(),
      wear: wear.trim(),
      reminders: reminders.trim(),
      healthSafety: healthSafety.trim(),
      ageRestrictions: ageRestrictions.trim(),
      cancellationPolicy: cancellationPolicy.trim(),
      refundPolicy: refundPolicy.trim(),
      weatherPolicy: weatherPolicy.trim(),
      additionalNotes: additionalNotes.trim(),
      // Gallery is handled by the photos sheet below; the form no longer
      // carries its own duplicate card or local gallery state.
    };
  }, [
      name,
      region,
      duration,
      departure,
      price,
      capacity,
      tour.capacity,
      groupLabel,
      tagline,
      description,
      highlights,
      includes,
      excludes,
      slots,
      photo,
      available,
      visible,
      category,
      meetingPoint,
      pickupLocation,
      additionalFees,
      discountPrice,
      deposit,
      bring,
      wear,
      reminders,
      healthSafety,
      ageRestrictions,
      cancellationPolicy,
      refundPolicy,
      weatherPolicy,
      additionalNotes,
    ],
  );

  async function onPhotosChanged(photos: string[]) {
    // Persist the photo on the tour itself, so every guest view (including the
    // homepage hero) picks it up as soon as Convex pushes the change. The
    // slideshow list in site.slideshow is never touched here.
    const next = photos[0] ?? "";
    setPhoto(next);
    try {
      await update({ slug: tour.slug, photo: next, gallery: photos });
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the tour photo.",
      );
    }
  }

  const serialized = JSON.stringify(draft);
  const lastSaved = useRef(serialized);
  const valid =
    Number.isFinite(draft.price) && draft.price >= 0;

  useEffect(() => {
    if (serialized === lastSaved.current || !valid) return;

    const payload = JSON.parse(serialized) as typeof draft;
    const timer = window.setTimeout(async () => {
      try {
        setStatus("saving");

        await update({
          slug: tour.slug,
          ...payload,
          name: payload.name || tour.name,
          region: payload.region || tour.region,
          duration: payload.duration || tour.duration,
          departure: payload.departure || tour.departure,
          // Only send the discount when the admin has actually typed one.
          // Sending the stored value again would re-add a discount the admin
          // just cleared out of the field.
          ...(payload.discountPrice != null
            ? { discountPrice: payload.discountPrice }
            : {}),
          ...(payload.deposit != null
            ? { deposit: payload.deposit }
            : {}),
          // Send the photo exactly as the form has it: falling back to the
          // current tour photo would put a just-removed photo back.
          photo: payload.photo,
        });
        lastSaved.current = serialized;
        setStatus("saved");
      } catch (error: unknown) {
        setStatus("error");
        toast.error(
          error instanceof Error ? error.message : "Could not save the tour.",
        );
      }
    }, 650);

    return () => window.clearTimeout(timer);
  }, [
    serialized,
    valid,
    tour.slug,
    tour.name,
    tour.region,
    tour.duration,
          tour.departure,
      tour.photo,
      discountPrice,
      deposit,
      photo,
    update,
  ]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {tour.shortName || tour.name}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Everything below saves automatically to this tour only. Guests see
              updates immediately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold ${
                !valid || status === "error"
                  ? "bg-red-50 text-red-700"
                  : status === "saving"
                    ? "bg-sky-50 text-primary"
                    : "bg-emerald-50 text-emerald-700"
              }`}
              role="status"
              aria-live="polite"
            >
              {!valid || status === "error" ? (
                <>
                  <TriangleAlert className="size-3.5" /> Check the price
                </>
              ) : status === "saving" ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" /> All changes saved
                </>
              )}
            </span>
            <Button
              type="button"
              variant="outline"
              className="h-10 gap-1.5 rounded-full border-slate-200 px-4 text-[12.5px]"
              onClick={() => setAdding(true)}
            >
              <Plus className="size-4" />
              Add tour
            </Button>
          </div>
                </div>

      </div>

      <div className="flex flex-col lg:flex-row">
        <div className="flex flex-col gap-5 lg:min-w-0 lg:flex-1">
          <TourPhotosSheet tour={tour} onAdd={onPhotosChanged} />

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Basic information
              <span className="ml-2 text-[10px] font-normal text-slate-400 normal-case">
                (required)
              </span>
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Tour name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="region">Location</Label>
                <Input
                  id="region"
                  value={region}
                  onChange={(event) => setRegion(event.target.value)}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  placeholder="e.g. 4 hours"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="departure">Start / departure time</Label>
                <Input
                  id="departure"
                  value={departure}
                  onChange={(event) => setDeparture(event.target.value)}
                  placeholder="e.g. 08:00 or 8 AM"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">
                  Price in Philippine pesos
                </Label>
                <Input
                  id="price"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="e.g. 1500"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="capacity">Guest capacity</Label>
                <Input
                  id="capacity"
                  value={capacity}
                  onChange={(event) => setCapacity(event.target.value)}
                  placeholder="e.g. 12 or Max 12 guests"
                />
                <p className="text-[11.5px] text-muted-foreground px-1">
                  Type a number or any text — it shows on the tour exactly as
                  you write it.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="groupLabel">Group or private tour</Label>
                <Input
                  id="groupLabel"
                  value={groupLabel}
                  onChange={(event) => setGroupLabel(event.target.value)}
                  placeholder="e.g. Private tour or Group · max 12 guests"
                />
                <p className="text-[11.5px] text-muted-foreground px-1">
                  Shown on the tour card. Leave it blank to show
                  &ldquo;Group&rdquo; with the guest capacity above.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Description
            </h3>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="tagline">Short description</Label>
                <Input
                  id="tagline"
                  value={tagline}
                  onChange={(event) => setTagline(event.target.value)}
                  placeholder="One or two lines that sell the tour"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Full description</Label>
                <Textarea
                  id="description"
                  rows={6}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the route, the stops and what makes this tour special."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    placeholder="e.g. Heritage"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="meetingPoint">Meeting point</Label>
                  <Input
                    id="meetingPoint"
                    value={meetingPoint}
                    onChange={(event) => setMeetingPoint(event.target.value)}
                    placeholder="Airport, pier or hotel pickup"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pickupLocation">Pickup location</Label>
                <Input
                  id="pickupLocation"
                  value={pickupLocation}
                  onChange={(event) => setPickupLocation(event.target.value)}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="additionalFees">Additional fees</Label>
                  <Input
                    id="additionalFees"
                    value={additionalFees}
                    onChange={(event) => setAdditionalFees(event.target.value)}
                    placeholder="e.g. 200"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="discountPrice">Discount price</Label>
                  <Input
                    id="discountPrice"
                    value={discountPrice}
                    onChange={(event) => setDiscountPrice(event.target.value)}
                    placeholder={DISCOUNT_PLACEHOLDER}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deposit">Deposit</Label>
                <Input
                  id="deposit"
                  value={deposit}
                  onChange={(event) => setDeposit(event.target.value)}
                  placeholder="e.g. 500"
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Highlights, inclusions and exclusions
            </h3>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="highlights">Highlights</Label>
                <Textarea
                  id="highlights"
                  rows={4}
                  value={highlights}
                  onChange={(event) => setHighlights(event.target.value)}
                  placeholder={"Whale shark encounter\nSumilon sandbar"}
                />
                <p className="text-[11.5px] text-muted-foreground px-1">
                  One highlight per line.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="includes">What's included</Label>
                  <Textarea
                    id="includes"
                    rows={6}
                    value={includes}
                    onChange={(event) => setIncludes(event.target.value)}
                    placeholder={"Round-trip transport\nSnorkel gear & life vest"}
                  />
                  <p className="text-[11.5px] text-muted-foreground px-1">
                    One item per line.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="excludes">What's not included</Label>
                  <Textarea
                    id="excludes"
                    rows={6}
                    value={excludes}
                    onChange={(event) => setExcludes(event.target.value)}
                    placeholder={"Meals and drinks\nPersonal expenses"}
                  />
                  <p className="text-[11.5px] text-muted-foreground px-1">
                    One item per line.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              What to bring and wear
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="bring">What to bring</Label>
                <Textarea
                  id="bring"
                  rows={3}
                  value={bring}
                  onChange={(event) => setBring(event.target.value)}
                  placeholder="Sunscreen, hat and comfortable walking shoes"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wear">What to wear</Label>
                <Textarea
                  id="wear"
                  rows={3}
                  value={wear}
                  onChange={(event) => setWear(event.target.value)}
                  placeholder="Light clothing, swimwear and a change of clothes"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="reminders">Important reminders</Label>
                <Textarea
                  id="reminders"
                  rows={3}
                  value={reminders}
                  onChange={(event) => setReminders(event.target.value)}
                  placeholder="Bring cash for souvenirs and extra water."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="healthSafety">Health and safety</Label>
                <Textarea
                  id="healthSafety"
                  rows={3}
                  value={healthSafety}
                  onChange={(event) => setHealthSafety(event.target.value)}
                  placeholder="Not recommended for guests with limited mobility."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ageRestrictions">Age restrictions</Label>
                <Input
                  id="ageRestrictions"
                  value={ageRestrictions}
                  onChange={(event) => setAgeRestrictions(event.target.value)}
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
                <Label htmlFor="cancellationPolicy">Cancellation policy</Label>
                <Textarea
                  id="cancellationPolicy"
                  rows={3}
                  value={cancellationPolicy}
                  onChange={(event) => setCancellationPolicy(event.target.value)}
                  placeholder="Free cancellation up to 24 hours before the tour."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="refundPolicy">Refund policy</Label>
                <Textarea
                  id="refundPolicy"
                  rows={3}
                  value={refundPolicy}
                  onChange={(event) => setRefundPolicy(event.target.value)}
                  placeholder="Full refund if the tour is cancelled by the operator."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weatherPolicy">Weather policy</Label>
                <Textarea
                  id="weatherPolicy"
                  rows={3}
                  value={weatherPolicy}
                  onChange={(event) => setWeatherPolicy(event.target.value)}
                  placeholder="The tour runs in light rain. Severe weather may cause a reschedule."
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="additionalNotes">
                  Additional notes for guests
                </Label>
                <Textarea
                  id="additionalNotes"
                  rows={3}
                  value={additionalNotes}
                  onChange={(event) => setAdditionalNotes(event.target.value)}
                  placeholder="Anything else guests should know before booking."
                />
              </div>
            </div>
          </section>

        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
            Guest preview
          </p>
          <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
            <TourPhoto
              slug={tour.slug}
              src={photo}
              alt={name}
              fit="contain"
              className="w-full"
            >
              <div className="pointer-events-none absolute inset-0 flex items-end p-4">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-white/75 uppercase">
                    {region}
                  </p>
                  <p className="font-serif text-lg leading-tight text-white">
                    {tour.shortName}
                  </p>
                </div>
              </div>
            </TourPhoto>
            <div className="p-4">
              <p className="text-[11px] text-muted-foreground">From</p>
              <p className="text-xl font-semibold text-primary">
                {peso(Number(price) || 0)}
              </p>
              <p className="mt-1 line-clamp-3 text-[11.5px] leading-5 text-slate-600">
                {tagline}
              </p>
              {!available && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700">
                  Currently unavailable to guests
                </p>
              )}
              <p
                className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                  visible
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {visible ? (
                  <Eye className="size-3.5" />
                ) : (
                  <EyeOff className="size-3.5" />
                )}
                {visible ? "On the guest homepage" : "Hidden from homepage"}
              </p>
            </div>
          </div>
          <p className="px-1 text-[11px] leading-5 text-slate-500">
            Edits save automatically. Switch the eye on the Tour List to hide
            this tour from the guest homepage.
          </p>
        </aside>
      </div>

      {/*
       * Add Tour opens as a panel on this same Moalboal editing screen. The
       * new entry is created from here so it is added at the Moalboal offer,
       * not on a separate new-tour page.
       */}
      {adding && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  Add tour
                </h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Add one more card on this same Moalboal Tour panel. The title is set
                  here, and the new card is added under the Moalboal Tour offer, not on
                  a separate page.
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
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="add-tourName">Tour name</Label>
                    <Input
                      id="add-tourName"
                      value={formName}
                      onChange={(event) => setFormName(event.target.value)}
                      placeholder="e.g. Free Diving"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-region">Location</Label>
                    <Input
                      id="add-region"
                      value={formRegion}
                      onChange={(event) => setFormRegion(event.target.value)}
                      placeholder="Cebu City, Mactan or Moalboal"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-duration">Duration</Label>
                    <Input
                      id="add-duration"
                      value={formDuration}
                      onChange={(event) => setFormDuration(event.target.value)}
                      placeholder="e.g. 4 hours"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-departure">Start / departure time</Label>
                    <Input
                      id="add-departure"
                      value={formDeparture}
                      onChange={(event) => setFormDeparture(event.target.value)}
                      placeholder="e.g. 08:00 or 8 AM"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-price">Price per guest</Label>
                    <div className="flex flex-col gap-1">
                      <Input
                        id="add-price"
                        value={formPrice}
                        onChange={(event) => setFormPrice(event.target.value)}
                        placeholder="e.g. 1500"
                      />
                      <p className="text-[10.5px] text-muted-foreground">
                        Leave empty to use this tour's price.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-capacity">Guest capacity</Label>
                    <Input
                      id="add-capacity"
                      value={formCapacity}
                      onChange={(event) => setFormCapacity(event.target.value)}
                      placeholder="e.g. 12 or 12 adults"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="add-category">Category</Label>
                      <Input
                        id="add-category"
                        value={formCategory}
                        onChange={(event) => setFormCategory(event.target.value)}
                        placeholder="e.g. Heritage"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="add-meetingPoint">Meeting point</Label>
                      <Input
                        id="add-meetingPoint"
                        value={formMeetingPoint}
                        onChange={(event) => setFormMeetingPoint(event.target.value)}
                        placeholder="Airport, pier or hotel pickup"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-pickupLocation">Pickup location</Label>
                    <Input
                      id="add-pickupLocation"
                      value={formPickupLocation}
                      onChange={(event) => setFormPickupLocation(event.target.value)}
                      placeholder="Cebu City, Mactan or Moalboal"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="add-additionalFees">Additional fees</Label>
                      <Input
                        id="add-additionalFees"
                        value={formAdditionalFees}
                        onChange={(event) => setFormAdditionalFees(event.target.value)}
                        placeholder="e.g. 200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="add-discountPrice">Discount price</Label>
                      <Input
                        id="add-discountPrice"
                        value={formDiscountPrice}
                        onChange={(event) => setFormDiscountPrice(event.target.value)}
                        placeholder="e.g. 1200"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-deposit">Deposit</Label>
                    <Input
                      id="add-deposit"
                      value={formDeposit}
                      onChange={(event) => setFormDeposit(event.target.value)}
                      placeholder="e.g. 500"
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
                    <Label htmlFor="add-tagline">Short description</Label>
                    <Input
                      id="add-tagline"
                      value={formTagline}
                      onChange={(event) => setFormTagline(event.target.value)}
                      placeholder="One or two lines that sell the tour"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-description">Full description</Label>
                    <Textarea
                      id="add-description"
                      rows={6}
                      value={formDescription}
                      onChange={(event) => setFormDescription(event.target.value)}
                      placeholder="Describe the route, the stops and what makes this tour special."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-additionalNotes">
                      Additional notes for guests
                    </Label>
                    <Textarea
                      id="add-additionalNotes"
                      rows={3}
                      value={formAdditionalNotes}
                      onChange={(event) => setFormAdditionalNotes(event.target.value)}
                      placeholder="Anything else guests should know before booking."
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
                    <Label htmlFor="add-bring">What to bring</Label>
                    <Textarea
                      id="add-bring"
                      rows={3}
                      value={formBring}
                      onChange={(event) => setFormBring(event.target.value)}
                      placeholder="Sunscreen, hat and comfortable walking shoes"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-wear">What to wear</Label>
                    <Textarea
                      id="add-wear"
                      rows={3}
                      value={formWear}
                      onChange={(event) => setFormWear(event.target.value)}
                      placeholder="Light clothing, swimwear and a change of clothes"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="add-reminders">Important reminders</Label>
                    <Textarea
                      id="add-reminders"
                      rows={3}
                      value={formReminders}
                      onChange={(event) => setFormReminders(event.target.value)}
                      placeholder="Bring cash for souvenirs and extra water."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-healthSafety">Health and safety</Label>
                    <Textarea
                      id="add-healthSafety"
                      rows={3}
                      value={formHealthSafety}
                      onChange={(event) => setFormHealthSafety(event.target.value)}
                      placeholder="Not recommended for guests with limited mobility."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-ageRestrictions">Age restrictions</Label>
                    <Input
                      id="add-ageRestrictions"
                      value={formAgeRestrictions}
                      onChange={(event) => setFormAgeRestrictions(event.target.value)}
                      placeholder="e.g. Not suitable for children under 6"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                  Policies
                </h3>
                <div className="mt-4 space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="add-cancellationPolicy">Cancellation policy</Label>
                    <Textarea
                      id="add-cancellationPolicy"
                      rows={3}
                      value={formCancellationPolicy}
                      onChange={(event) => setFormCancellationPolicy(event.target.value)}
                      placeholder="Free cancellation up to 24 hours before the tour."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-refundPolicy">Refund policy</Label>
                    <Textarea
                      id="add-refundPolicy"
                      rows={3}
                      value={formRefundPolicy}
                      onChange={(event) => setFormRefundPolicy(event.target.value)}
                      placeholder="Full refund if the tour is cancelled by the operator."
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="add-weatherPolicy">Weather policy</Label>
                    <Textarea
                      id="add-weatherPolicy"
                      rows={3}
                      value={formWeatherPolicy}
                      onChange={(event) => setFormWeatherPolicy(event.target.value)}
                      placeholder="The tour runs in light rain. Severe weather may cause a reschedule."
                    />
                  </div>
                </div>
              </section>
            </div>

                          <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                      New tour photo
                      <span className="ml-2 text-[10px] font-normal text-slate-400 normal-case">
                        (optional)
                      </span>
                    </h3>
                    <p className="mt-2 text-[11.5px] text-muted-foreground">
                      Pick a photo for the new tour. Uploading replaces its current photo.
                    </p>
                  </div>
                  {panelPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setPanelPhotoUrl("")}
                      className="rounded-full border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="mt-4">
                  {panelPhotoUrl ? (
                    <div className="relative overflow-hidden rounded-xl">
                      <img
                        src={panelPhotoUrl}
                        alt="New tour photo"
                        className="h-40 w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
                      <p className="text-[11.5px] text-muted-foreground">
                        No photo yet
                      </p>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        id="add-panel-photo-input"
                        onChange={async (event) => {
                          const input = event.currentTarget;
                          const file = input.files?.[0] ?? null;
                          if (!file) return;
                          if (!file.type.startsWith("image/")) {
                            input.value = "";
                            return;
                          }
                          if (file.size > 5 * 1024 * 1024) {
                            input.value = "";
                            return;
                          }
                          const preview = URL.createObjectURL(file);
                          setPanelPhotoUrl(preview);
                          if (panelUploading) return;
                          setPanelUploading(true);
                          try {
                            const uploadUrl =
                              await generateUploadUrl({});
                            if (!uploadUrl) {
                              setPanelPhotoUrl(preview);
                              return;
                            }
                            const compressed =
                              await compressImage(file);
                            if (!compressed) {
                              setPanelPhotoUrl(preview);
                              return;
                            }
                            const response = await fetch(uploadUrl, {
                              method: "POST",
                              headers: {
                                "Content-Type":
                                  compressed.type ||
                                  "application/octet-stream",
                              },
                              body: compressed,
                            });
                            if (!response.ok) {
                              setPanelPhotoUrl(preview);
                              return;
                            }
                            const json = await response.json();
                            const storageId =
                              typeof json === "object" &&
                              json !== null
                                ? (json as {
                                    storageId?: unknown;
                                  }).storageId
                                : undefined;
                            if (typeof storageId !== "string") {
                              setPanelPhotoUrl(preview);
                              return;
                            }
                            const resolved =
                              await convex.query(
                                api.uploads.resolveUrl,
                                { storageId },
                              );
                            if (resolved) {
                              setPanelPhotoUrl(resolved);
                              setPanelUploadedPhoto(resolved);
                            } else {
                              setPanelPhotoUrl(preview);
                            }
                          } finally {
                            setPanelUploading(false);
                            URL.revokeObjectURL(preview);
                          }
                        }}
                      />
                      <label
                        htmlFor="add-panel-photo-input"
                        className="mt-3 cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {panelUploading
                          ? "Uploading…"
                          : "Choose photo"}
                      </label>
                      {panelUploading && (
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          Uploading photo…
                        </p>
                      )}
                    </div>
                  )}
                </div>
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
                          {formRegion || "Location"}
                        </p>
                        <p className="font-serif text-lg leading-tight text-white">
                          {formName.trim() || tour.name}
                        </p>
                      </div>
                    </div>
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      {panelPhotoUrl ? (
                        <img
                          src={panelPhotoUrl}
                          alt="New tour photo"
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <div className="h-24 w-full bg-[linear-gradient(180deg,#f8fafc_0%,#e2e8f0_100%)]" />
                      )}
                    </div>
                    <div className="relative z-10 mx-auto mt-2 max-w-[240px] text-center">
                      <p className="text-[11px] text-muted-foreground">From</p>
                      <p className="text-xl font-semibold text-primary">
                        {formPrice.trim() ? `₱${Number(formPrice).toLocaleString()}` : `₱${Number(tour.price).toLocaleString()}`}
                      </p>
                      <p className="mt-1 line-clamp-3 text-[11.5px] leading-5 text-slate-600">
                        {formTagline || "Short description"}
                      </p>
                      <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700">
                      Same Moalboal Tour
                    </p>
                    </div>
                  </div>
                </div>
                <p className="px-1 text-[11px] leading-5 text-slate-500">
                  We set this tour to visible automatically when you create it. You
                  can hide it again from the tour list if you need more time.
                </p>
              </aside>
                    </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
            <Button
              type="button"
              variant="ghost"
              className="rounded-full px-4 text-slate-700"
              onClick={() => {
                setAdding(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddTour}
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
      )}
    </div>
  );
}


