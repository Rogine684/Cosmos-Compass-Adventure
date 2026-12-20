import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useConvex, useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TourPhoto } from "@/components/tour-photo";
import { CategoryCoverPanel } from "@/pages/admin/category-cover-panel";
import { compressImage } from "@/lib/image-compress";
import { departureLine, peso } from "@/lib/format";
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
import {
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { tourAreaSlug } from "@/convex/tourCatalog";

type TourItem = FunctionReturnType<typeof api.tours.adminList>[number];

const norm = (value?: string) => (value ?? "").trim().toLowerCase();

/** "moalboal" -> "Moalboal", "combo-package" -> "Combo Package" */
function humanize(slug: string) {
  return (
    slug
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ") || "Tour"
  );
}

/**
 * A tour belongs to an area when the admin filed it under that area, or when
 * the tour is the bundled catalog entry for that area (its slug is the area).
 */
function inCategory(tour: TourItem, categorySlug: string) {
  const target = norm(categorySlug);
  if (!target) return true;
  return (
    norm(tour.category) === target ||
    tour.slug === categorySlug ||
    tourAreaSlug(tour) === categorySlug
  );
}

function labelFor(tour: TourItem) {
  return tour.shortName || tour.name;
}

function VisibilityBadge({ visible }: { visible: boolean | undefined }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
        visible
          ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border border-rose-200 bg-rose-50 text-rose-700"
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${visible ? "bg-emerald-500" : "bg-rose-500"}`}
      />
      {visible ? "Published" : "Hidden"}
    </span>
  );
}

function OfferActions({
  tour,
  pending,
  onToggle,
  onEdit,
  onDeleteOpen,
}: {
  tour: TourItem;
  pending: string | null;
  onToggle: (slug: string, visible: boolean) => void;
  onEdit: (slug: string) => void;
  onDeleteOpen: (slug: string, name: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => onEdit(tour.slug)}
        className="h-10 flex-1 gap-1.5 rounded-full border-slate-200 px-4 text-[12.5px] sm:flex-none"
      >
        <Pencil className="size-3.5" />
        Edit
      </Button>

      <button
        type="button"
        onClick={() => onDeleteOpen(tour.slug, labelFor(tour))}
        aria-label={`Delete ${labelFor(tour)}`}
        title={`Delete ${labelFor(tour)}`}
        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-[12.5px] font-medium text-rose-600 transition-colors hover:bg-rose-100 sm:flex-none"
      >
        <Trash2 className="size-4" />
        Delete
      </button>

      <button
        type="button"
        onClick={() => onToggle(tour.slug, !tour.visible)}
        disabled={pending === tour.slug}
        aria-pressed={tour.visible}
        aria-label={
          tour.visible
            ? `Hide ${labelFor(tour)} from the guest homepage`
            : `Show ${labelFor(tour)} on the guest homepage`
        }
        title={
          tour.visible
            ? "Visible on the guest homepage — click to hide"
            : "Hidden from the guest homepage — click to show"
        }
        className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border px-4 text-[12.5px] font-medium transition-colors disabled:opacity-60 sm:flex-none ${
          tour.visible
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
        }`}
      >
        {pending === tour.slug ? (
          <Loader2 className="size-4 animate-spin" />
        ) : tour.visible ? (
          <Eye className="size-4" />
        ) : (
          <EyeOff className="size-4" />
        )}
        {tour.visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}

export default function TourManagementPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const convex = useConvex();

  const tours = useQuery(api.tours.adminList);
  const categoryTour = useQuery(api.tours.adminGet, slug ? { slug } : "skip");
  const update = useMutation(api.tours.update);
  const removeTour = useMutation(api.tours.remove);
  const create = useMutation(api.tours.create);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);

  const [pending, setPending] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toDelete, setToDelete] = useState<{ slug: string; name: string } | null>(
    null,
  );

  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addName, setAddName] = useState("");
  const [addPrice, setAddPrice] = useState("");
  const [addCapacity, setAddCapacity] = useState("");
  const [addGroupLabel, setAddGroupLabel] = useState("");
  const [addShortName, setAddShortName] = useState("");
  const [addRegion, setAddRegion] = useState("");
  const [addDuration, setAddDuration] = useState("");
  const [addDeparture, setAddDeparture] = useState("");
  const [addTagline, setAddTagline] = useState("");
  const [addDescription, setAddDescription] = useState("");
  const [addMeetingPoint, setAddMeetingPoint] = useState("");
  const [addPickupLocation, setAddPickupLocation] = useState("");
  const [addAdditionalFees, setAddAdditionalFees] = useState("");
  const [addDiscountPrice, setAddDiscountPrice] = useState("");
  const [addDeposit, setAddDeposit] = useState("");
  const [addHighlights, setAddHighlights] = useState("");
  const [addIncludes, setAddIncludes] = useState("");
  const [addExcludes, setAddExcludes] = useState("");
  const [addBring, setAddBring] = useState("");
  const [addWear, setAddWear] = useState("");
  const [addReminders, setAddReminders] = useState("");
  const [addHealthSafety, setAddHealthSafety] = useState("");
  const [addAgeRestrictions, setAddAgeRestrictions] = useState("");
  const [addCancellationPolicy, setAddCancellationPolicy] = useState("");
  const [addRefundPolicy, setAddRefundPolicy] = useState("");
  const [addWeatherPolicy, setAddWeatherPolicy] = useState("");
  const [addAdditionalNotes, setAddAdditionalNotes] = useState("");
  const [addPhoto, setAddPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);

  // "Moalboal Tour" -> "Moalboal", so the headings read "Moalboal Tours".
  const categoryLabel = useMemo(() => {
    const raw = categoryTour
      ? categoryTour.shortName || categoryTour.name
      : humanize(slug);
    return raw.replace(/\s+tours?$/i, "").trim() || humanize(slug);
  }, [categoryTour, slug]);

  const categoryOffers = useMemo(
    () => (tours ?? []).filter((tour) => inCategory(tour, slug)),
    [tours, slug],
  );

  const resetAddForm = () => {
    setAddName("");
    setAddPrice("");
    setAddCapacity("");
    setAddGroupLabel("");
    setAddRegion("");
    setAddDuration("");
    setAddDeparture("");
    setAddTagline("");
    setAddDescription("");
    setAddMeetingPoint("");
    setAddPickupLocation("");
    setAddAdditionalFees("");
    setAddDiscountPrice("");
    setAddDeposit("");
    setAddHighlights("");
    setAddIncludes("");
    setAddExcludes("");
    setAddBring("");
    setAddWear("");
    setAddReminders("");
    setAddHealthSafety("");
    setAddAgeRestrictions("");
    setAddCancellationPolicy("");
    setAddRefundPolicy("");
    setAddWeatherPolicy("");
    setAddAdditionalNotes("");
    setAddPhoto("");
  };

  const handleAddPhoto = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photos must be 5 MB or smaller.");
      return;
    }

    setPhotoBusy(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      const compressed = await compressImage(file);
      const body = compressed ?? file;
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": body.type || "application/octet-stream" },
        body,
      });
      if (!response.ok) throw new Error("Could not upload the photo.");

      const json = (await response.json()) as { storageId?: unknown };
      if (typeof json.storageId !== "string") {
        throw new Error("Could not upload the photo.");
      }

      const url = await convex.query(api.uploads.resolveUrl, {
        storageId: json.storageId,
      });
      if (!url) throw new Error("Could not read the uploaded photo.");
      setAddPhoto(url);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not upload the photo.",
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddTour = async () => {
    if (saving || !slug) return;
    if (addName.trim().length < 3) {
      toast.error("Enter a tour name of at least three characters.");
      return;
    }
    const price = Number(addPrice);
    if (!Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid price.");
      return;
    }

    const lines = (value: string) =>
      value
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
    const optionalNumber = (value: string) => {
      if (value.trim() === "") return undefined;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : undefined;
    };
    const discount = optionalNumber(addDiscountPrice);
    const parsedCapacity = Number(addCapacity);
    const capacity =
      Number.isInteger(parsedCapacity) && parsedCapacity >= 1 && parsedCapacity <= 999
        ? parsedCapacity
        : 12;

    setSaving(true);
    try {
      await create({
        name: addName.trim(),
        price,
        capacity,
        capacityLabel: addCapacity.trim() || undefined,
        groupLabel: addGroupLabel.trim() || undefined,
        // The area's own region keeps the new offer grouped with its neighbours
        // on the guest homepage.
        region: addRegion.trim() || categoryTour?.region,
        duration: addDuration.trim() || categoryTour?.duration,
        departure: addDeparture.trim() || categoryTour?.departure,
        description: addDescription.trim() || undefined,
        tagline: addTagline.trim() || undefined,
        meetingPoint: addMeetingPoint.trim() || undefined,
        pickupLocation: addPickupLocation.trim() || undefined,
        highlights: lines(addHighlights),
        includes: lines(addIncludes),
        excludes: lines(addExcludes),
        additionalFees: optionalNumber(addAdditionalFees),
        discountPrice: discount && discount > 0 ? discount : undefined,
        deposit: optionalNumber(addDeposit),
        bring: addBring.trim() || undefined,
        wear: addWear.trim() || undefined,
        reminders: addReminders.trim() || undefined,
        healthSafety: addHealthSafety.trim() || undefined,
        ageRestrictions: addAgeRestrictions.trim() || undefined,
        cancellationPolicy: addCancellationPolicy.trim() || undefined,
        refundPolicy: addRefundPolicy.trim() || undefined,
        weatherPolicy: addWeatherPolicy.trim() || undefined,
        additionalNotes: addAdditionalNotes.trim() || undefined,
        shortName: addShortName.trim() || addName?.trim() || "",
        photo: addPhoto || undefined,
        gallery: addPhoto ? [addPhoto] : undefined,
        visible: true,
        category: slug,
      });
      toast.success(`Added a new ${categoryLabel} tour offer.`);
      resetAddForm();
      setAdding(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create the tour.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (tourSlug: string, visible: boolean) => {
    setPending(tourSlug);
    try {
      await update({ slug: tourSlug, visible });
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
  };

  const handleDelete = async () => {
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
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
        <div className="min-w-0">
          <p className="text-[10.5px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
            Tour Offers / {categoryLabel}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {categoryLabel} Tours
            </h1>
            <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-[11.5px] font-semibold text-primary">
              Admin
            </span>
          </div>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Manage the individual tour offers in {categoryLabel}. Every offer here
            is its own tour, with its own photo, price and homepage switch.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => {
            setAdding(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="h-12 w-full gap-2 rounded-full text-[13.5px] font-semibold"
        >
          <Plus className="size-4" />
          Add New Tour
        </Button>
      </header>

      {/* The homepage cover belongs to this destination's card, not to a single
          offer, so it stays out of the way while a new tour is being added. */}
      {!adding && (
        <CategoryCoverPanel area={slug} categoryLabel={categoryLabel} />
      )}

      {adding && (
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                New tour offer
              </h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                This offer is added to{" "}
                <span className="font-medium text-slate-700">{categoryLabel}</span>{" "}
                only, and appears on the homepage with the rest of the{" "}
                {categoryLabel} offers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdding(false)}
              aria-label="Close the add tour form"
              className="grid size-8 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-5 grid gap-5">
            <div className="space-y-1.5">
              <Label htmlFor="add-photo">Tour photo</Label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-sky-100 bg-sky-50/60">
                  {addPhoto ? (
                    <img
                      src={addPhoto}
                      alt="Selected tour"
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center text-slate-400">
                      <ImagePlus className="size-5" />
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="add-photo"
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    {photoBusy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ImagePlus className="size-4" />
                    )}
                    {addPhoto ? "Replace photo" : "Upload photo"}
                  </label>
                  <input
                    id="add-photo"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={photoBusy}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleAddPhoto(file);
                      event.target.value = "";
                    }}
                  />
                  {addPhoto && (
                    <button
                      type="button"
                      onClick={() => setAddPhoto("")}
                      className="text-[12px] font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-[12.5px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                Basic information
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="add-name">Tour name</Label>
                  <Input
                    id="add-name"
                    value={addName}
                    onChange={(event) => setAddName(event.target.value)}
                    placeholder={`e.g. ${categoryLabel} Free Diving`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-price">Price in Philippine pesos</Label>
                  <Input
                    id="add-price"
                    value={addPrice}
                    onChange={(event) => setAddPrice(event.target.value)}
                    placeholder="e.g. 1500"
                    inputMode="decimal"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-capacity">Guest capacity</Label>
                  <Input
                    id="add-capacity"
                    value={addCapacity}
                    onChange={(event) => setAddCapacity(event.target.value)}
                    placeholder="e.g. 12 or Max 12 guests"
                  />
                  <p className="px-1 text-[11.5px] text-muted-foreground">
                    Type a number or any text — it shows on the tour exactly as
                    you write it.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-group-label">Group or private tour</Label>
                  <Input
                    id="add-group-label"
                    value={addGroupLabel}
                    onChange={(event) => setAddGroupLabel(event.target.value)}
                    placeholder="e.g. Private tour or Group · max 12 guests"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-region">Location</Label>
                  <Input
                    id="add-region"
                    value={addRegion}
                    onChange={(event) => setAddRegion(event.target.value)}
                    placeholder={categoryTour?.region ?? "e.g. South Cebu"}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-duration">Duration</Label>
                  <Input
                    id="add-duration"
                    value={addDuration}
                    onChange={(event) => setAddDuration(event.target.value)}
                    placeholder={categoryTour?.duration ?? "e.g. 4 hours"}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-departure">Start / departure time</Label>
                  <Input
                    id="add-departure"
                    value={addDeparture}
                    onChange={(event) => setAddDeparture(event.target.value)}
                    placeholder={categoryTour?.departure ?? "e.g. 08:00"}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-category">Category</Label>
                  <Input
                    id="add-category"
                    value={categoryLabel}
                    readOnly
                    disabled
                    className="bg-slate-50"
                  />
                  <p className="px-1 text-[11.5px] text-muted-foreground">
                    New offers always stay inside {categoryLabel}.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-[12.5px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                Description
              </h3>
              <div className="space-y-1.5">
                <Label htmlFor="add-tagline">Short description</Label>
                <Input
                  id="add-tagline"
                  value={addTagline}
                  onChange={(event) => setAddTagline(event.target.value)}
                  placeholder="One or two lines that sell the tour"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-description">Full description</Label>
                <Textarea
                  id="add-description"
                  rows={5}
                  value={addDescription}
                  onChange={(event) => setAddDescription(event.target.value)}
                  placeholder="Describe the route, the stops and what makes this tour special."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="add-meeting-point">Meeting point</Label>
                  <Input
                    id="add-meeting-point"
                    value={addMeetingPoint}
                    onChange={(event) => setAddMeetingPoint(event.target.value)}
                    placeholder="Airport, pier or hotel pickup"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-pickup-location">Pickup location</Label>
                  <Input
                    id="add-pickup-location"
                    value={addPickupLocation}
                    onChange={(event) => setAddPickupLocation(event.target.value)}
                    placeholder="Cebu City, Mactan or Moalboal"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="add-additional-fees">Additional fees</Label>
                  <Input
                    id="add-additional-fees"
                    value={addAdditionalFees}
                    onChange={(event) => setAddAdditionalFees(event.target.value)}
                    placeholder="e.g. 200"
                    inputMode="decimal"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-discount-price">Discount price</Label>
                  <Input
                    id="add-discount-price"
                    value={addDiscountPrice}
                    onChange={(event) => setAddDiscountPrice(event.target.value)}
                    placeholder="e.g. 1200"
                    inputMode="decimal"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-deposit">Deposit</Label>
                  <Input
                    id="add-deposit"
                    value={addDeposit}
                    onChange={(event) => setAddDeposit(event.target.value)}
                    placeholder="e.g. 500"
                    inputMode="decimal"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-[12.5px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                Highlights, inclusions and exclusions
              </h3>
              <div className="space-y-1.5">
                <Label htmlFor="add-highlights">Highlights</Label>
                <Textarea
                  id="add-highlights"
                  rows={4}
                  value={addHighlights}
                  onChange={(event) => setAddHighlights(event.target.value)}
                  placeholder={"Sardine run\nSea turtles\nPescador Island"}
                />
                <p className="px-1 text-[11.5px] text-muted-foreground">
                  One highlight per line.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="add-includes">What's included</Label>
                  <Textarea
                    id="add-includes"
                    rows={6}
                    value={addIncludes}
                    onChange={(event) => setAddIncludes(event.target.value)}
                    placeholder={"Round-trip transport\nSnorkel gear & life vest"}
                  />
                  <p className="px-1 text-[11.5px] text-muted-foreground">
                    One item per line.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-excludes">What's not included</Label>
                  <Textarea
                    id="add-excludes"
                    rows={6}
                    value={addExcludes}
                    onChange={(event) => setAddExcludes(event.target.value)}
                    placeholder={"Meals and drinks\nPersonal expenses"}
                  />
                  <p className="px-1 text-[11.5px] text-muted-foreground">
                    One item per line.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-[12.5px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                What to bring and wear
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="add-bring">What to bring</Label>
                  <Textarea
                    id="add-bring"
                    rows={3}
                    value={addBring}
                    onChange={(event) => setAddBring(event.target.value)}
                    placeholder="Sunscreen, hat and comfortable walking shoes"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-wear">What to wear</Label>
                  <Textarea
                    id="add-wear"
                    rows={3}
                    value={addWear}
                    onChange={(event) => setAddWear(event.target.value)}
                    placeholder="Light clothing, swimwear and a change of clothes"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="add-reminders">Important reminders</Label>
                  <Textarea
                    id="add-reminders"
                    rows={3}
                    value={addReminders}
                    onChange={(event) => setAddReminders(event.target.value)}
                    placeholder="Bring cash for souvenirs and extra water."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-health-safety">Health and safety</Label>
                  <Textarea
                    id="add-health-safety"
                    rows={3}
                    value={addHealthSafety}
                    onChange={(event) => setAddHealthSafety(event.target.value)}
                    placeholder="Not recommended for guests with limited mobility."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-age-restrictions">Age restrictions</Label>
                  <Input
                    id="add-age-restrictions"
                    value={addAgeRestrictions}
                    onChange={(event) => setAddAgeRestrictions(event.target.value)}
                    placeholder="e.g. Not suitable for children under 6"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <h3 className="text-[12.5px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                Policies
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="add-cancellation">Cancellation policy</Label>
                  <Textarea
                    id="add-cancellation"
                    rows={3}
                    value={addCancellationPolicy}
                    onChange={(event) =>
                      setAddCancellationPolicy(event.target.value)
                    }
                    placeholder="Free cancellation up to 24 hours before the tour."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-refund">Refund policy</Label>
                  <Textarea
                    id="add-refund"
                    rows={3}
                    value={addRefundPolicy}
                    onChange={(event) => setAddRefundPolicy(event.target.value)}
                    placeholder="Full refund if the tour is cancelled by the operator."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-weather">Weather policy</Label>
                  <Textarea
                    id="add-weather"
                    rows={3}
                    value={addWeatherPolicy}
                    onChange={(event) => setAddWeatherPolicy(event.target.value)}
                    placeholder="The tour runs in light rain. Severe weather may cause a reschedule."
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="add-notes">Additional notes for guests</Label>
                  <Textarea
                    id="add-notes"
                    rows={3}
                    value={addAdditionalNotes}
                    onChange={(event) => setAddAdditionalNotes(event.target.value)}
                    placeholder="Anything else guests should know before booking."
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                onClick={handleAddTour}
                disabled={saving || photoBusy}
                className="h-11 gap-1.5 rounded-full px-5 text-[13px] font-semibold"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  <>
                    <Plus className="size-4" />
                    Save tour offer
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdding(false)}
                disabled={saving}
                className="h-11 rounded-full px-5 text-[13px]"
              >
                Cancel
              </Button>
            </div>
          </div>
        </section>
      )}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            {categoryLabel} tour offers
          </h2>
          <span className="text-[12px] text-muted-foreground">
            {categoryOffers.length} offer{categoryOffers.length === 1 ? "" : "s"}
          </span>
        </div>

        {tours === undefined ? (
          <div className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white p-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading tours…
          </div>
        ) : categoryOffers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-sky-200 bg-white p-10 text-center">
            <Package className="size-8 text-slate-400" />
            <p className="text-[13px] text-slate-500">
              No {categoryLabel} tour offers yet.
            </p>
            <Button
              type="button"
              onClick={() => setAdding(true)}
              variant="outline"
              className="mt-1 h-10 gap-1.5 rounded-full px-4 text-[12.5px]"
            >
              <Plus className="size-4" />
              Add the first one
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {categoryOffers.map((tour) => (
              <article
                key={tour.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <TourPhoto
                  slug={tour.slug}
                  src={tour.photo}
                  alt={labelFor(tour)}
                  className="h-44 w-full"
                >
                  <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-semibold tracking-wide text-white backdrop-blur-sm">
                    {categoryLabel}
                  </span>
                </TourPhoto>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="text-[15.5px] font-semibold tracking-tight text-slate-900">
                      {labelFor(tour)}
                    </h3>
                    {tour.tagline && (
                      <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">
                        {tour.tagline}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] text-slate-600">
                        {tour.duration}
                        {departureLine(tour.departure, tour.slots[0])
                          ? ` · ${departureLine(tour.departure, tour.slots[0])}`
                          : ""}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                        {tour.region}
                      </p>
                    </div>
                    {tour.discountPrice != null && tour.discountPrice > 0 ? (
                      <div className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <s className="text-[12.5px] text-primary line-through decoration-red-600 tabular-nums">
                            {peso(tour.price)}
                          </s>
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                            Save {peso(tour.price - tour.discountPrice)}
                          </span>
                        </div>
                        <p className="text-[16px] font-extrabold tracking-tight text-red-600 tabular-nums">
                          {peso(tour.discountPrice)}
                          <span className="ml-1 text-[11px] font-normal text-slate-500">
                            / guest
                          </span>
                        </p>
                      </div>
                    ) : (
                      <p className="text-[16px] font-semibold tracking-tight text-slate-900">
                        {peso(tour.price)}
                        <span className="ml-1 text-[11px] font-normal text-slate-500">
                          / guest
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <VisibilityBadge visible={tour.visible} />
                  </div>

                  <div className="mt-auto border-t border-slate-100 pt-3">
                    <OfferActions
                      tour={tour}
                      pending={pending}
                      onToggle={handleToggleVisibility}
                      onEdit={(tourSlug) =>
                        navigate(`/admin/tours/${tourSlug}/editor`)
                      }
                      onDeleteOpen={(tourSlug, name) =>
                        setToDelete({ slug: tourSlug, name })
                      }
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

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
              This removes only this tour offer from {categoryLabel}, the
              homepage and the booking form. Bookings already made keep their
              tour details.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {deleting ? "Deleting…" : "Delete tour"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
