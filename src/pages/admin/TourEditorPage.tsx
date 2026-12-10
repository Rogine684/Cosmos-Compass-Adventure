import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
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
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  TriangleAlert,
} from "lucide-react";

export default function TourEditorPage() {
  const { slug = "" } = useParams<{ slug: string }>();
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

  return <TourEditor tour={tour} />;
}

function TourEditor({ tour }: { tour: Tour }) {
  const update = useMutation(api.tours.update);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const convex = useConvex();
  const navigate = useNavigate();

  const [draftName, setDraftName] = useState(tour.name);
  const [draftRegion, setDraftRegion] = useState(tour.region);
  const [draftShortName, setDraftShortName] = useState(tour.shortName || '');
  const [draftDuration, setDraftDuration] = useState(tour.duration);
  const [draftDeparture, setDraftDeparture] = useState(tour.departure);
  const [draftPrice, setDraftPrice] = useState(String(tour.price));
  const [draftCapacity, setDraftCapacity] = useState(
    tour.capacityLabel?.trim() || String(tour.capacity),
  );
  const [draftGroupLabel, setDraftGroupLabel] = useState(tour.groupLabel ?? "");
  const [draftTagline, setDraftTagline] = useState(tour.tagline);
  const [draftDescription, setDraftDescription] = useState(tour.description);
  const [draftHighlights, setDraftHighlights] = useState(tour.highlights.join("\n"));
  const [draftIncludes, setDraftIncludes] = useState(tour.includes.join("\n"));
  const [draftExcludes, setDraftExcludes] = useState(tour.excludes.join("\n"));
  const [draftSlots] = useState(tour.slots.join("\n"));
  const [draftPhoto, setDraftPhoto] = useState(tour.photo);
  const activePhoto = draftPhoto || tour.photo || "";
  const [draftAvailable] = useState(tour.available);
  const [draftVisible] = useState(tour.visible);
  const [draftCategory, setDraftCategory] = useState(tour.category ?? "");
  const [draftMeetingPoint, setDraftMeetingPoint] = useState(tour.meetingPoint ?? "");
  const [draftAdditionalFees, setDraftAdditionalFees] = useState(
    tour.additionalFees === undefined ? "" : String(tour.additionalFees),
  );
  const [draftPickupLocation, setDraftPickupLocation] = useState(
    tour.pickupLocation ?? "",
  );
  const [draftDiscountPrice, setDraftDiscountPrice] = useState(
    tour.discountPrice && tour.discountPrice > 0
      ? String(tour.discountPrice)
      : "",
  );
  const [draftDeposit, setDraftDeposit] = useState(
    tour.deposit === undefined ? "" : String(tour.deposit),
  );
  const [draftBring, setDraftBring] = useState(tour.bring ?? "");
  const [draftWear, setDraftWear] = useState(tour.wear ?? "");
  const [draftReminders, setDraftReminders] = useState(tour.reminders ?? "");
  const [draftHealthSafety, setDraftHealthSafety] = useState(tour.healthSafety ?? "");
  const [draftAgeRestrictions, setDraftAgeRestrictions] = useState(
    tour.ageRestrictions ?? "",
  );
  const [draftCancellationPolicy, setDraftCancellationPolicy] = useState(
    tour.cancellationPolicy ?? "",
  );
  const [draftRefundPolicy, setDraftRefundPolicy] = useState(tour.refundPolicy ?? "");
  const [draftWeatherPolicy, setDraftWeatherPolicy] = useState(tour.weatherPolicy ?? "");
  const [draftAdditionalNotes, setDraftAdditionalNotes] = useState(
    tour.additionalNotes ?? "",
  );

  const [uploadReviewUrl, setUploadReviewUrl] = useState<string | null>(null);
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null);
  const [uploadedStorageUrl, setUploadedStorageUrl] = useState<string | null>(null);
  const [uploadInFlight, setUploadInFlight] = useState(false);
  const [saveInFlight, setSaveInFlight] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");

  const [photoInputId] = useState(() => `tour-photo-${tour.slug}-${Date.now()}`);

  const pendingPhotoUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) return null;
    if (file.size > 5 * 1024 * 1024) return null;

    setUploadInFlight(true);
    try {
      const uploadUrl = await generateUploadUrl({});
      if (!uploadUrl) {
        const preview = URL.createObjectURL(file);
        setUploadPreviewUrl(preview);
        return preview;
      }
      const compressed = await compressImage(file);
      if (!compressed) {
        const preview = URL.createObjectURL(file);
        setUploadPreviewUrl(preview);
        return preview;
      }

      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Type": compressed.type || "application/octet-stream",
        },
        body: compressed,
      });
      if (!response.ok) {
        const preview = URL.createObjectURL(file);
        setUploadPreviewUrl(preview);
        return preview;
      }

      const json = await response.json();
      const storageId =
        typeof json === "object" && json !== null
          ? (json as { storageId?: unknown }).storageId
          : undefined;
      if (typeof storageId !== "string") {
        const preview = URL.createObjectURL(file);
        setUploadPreviewUrl(preview);
        return preview;
      }

      const resolved = await convex.query(api.uploads.resolveUrl, { storageId });
      if (resolved) {
        setUploadedStorageUrl(resolved);
        setUploadReviewUrl(resolved);
        return resolved;
      }

      const preview = URL.createObjectURL(file);
      setUploadPreviewUrl(preview);
      return preview;
    } catch {
      return null;
    } finally {
      setUploadInFlight(false);
    }
  };

  const updatePhoto = async (file: File) => {
    const url = await pendingPhotoUpload(file);
    if (url) {
      setDraftPhoto(url);
      if (url.startsWith("blob:")) {
        setUploadPreviewUrl(url);
      }
    }
  };

  const resetDraftPhoto = () => {
    setDraftPhoto("");
    setUploadReviewUrl(null);
    setUploadedStorageUrl(null);
    setUploadPreviewUrl(null);
  };

  const lines = (value: string) =>
    value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

  const draft = useMemo(() => {
    let capacityNumber = Number(draftCapacity);
    if (!Number.isInteger(capacityNumber) || capacityNumber < 1 || capacityNumber > 999) {
      capacityNumber = tour.capacity;
    } else if (capacityNumber === tour.capacity && draftCapacity.includes(String(tour.capacity))) {
      capacityNumber = tour.capacity;
    }

    return {
      name: draftName.trim(),
      shortName: draftShortName?.trim() || "",
      region: draftRegion.trim(),
      duration: draftDuration.trim(),
      departure: draftDeparture.trim(),
      price: Number(draftPrice),
      capacity: capacityNumber,
      capacityLabel: draftCapacity.trim(),
      groupLabel: draftGroupLabel.trim(),
      tagline: draftTagline.trim(),
      description: draftDescription.trim(),
      highlights: lines(draftHighlights),
      includes: lines(draftIncludes),
      excludes: lines(draftExcludes),
      slots: lines(draftSlots),
      photo: draftPhoto.trim(),
      available: draftAvailable,
      visible: draftVisible,
      category: draftCategory.trim(),
      meetingPoint: draftMeetingPoint.trim(),
      pickupLocation: draftPickupLocation.trim(),
      additionalFees: draftAdditionalFees.trim() === "" ? undefined : Number(draftAdditionalFees),
      deposit: draftDeposit.trim() === "" ? undefined : Number(draftDeposit),
      discountPrice: draftDiscountPrice.trim() === "" ? undefined : Number(draftDiscountPrice),
      bring: draftBring.trim(),
      wear: draftWear.trim(),
      reminders: draftReminders.trim(),
      healthSafety: draftHealthSafety.trim(),
      ageRestrictions: draftAgeRestrictions.trim(),
      cancellationPolicy: draftCancellationPolicy.trim(),
      refundPolicy: draftRefundPolicy.trim(),
      weatherPolicy: draftWeatherPolicy.trim(),
      additionalNotes: draftAdditionalNotes.trim(),
      gallery: draftPhoto ? [draftPhoto] : [],
    };
  }, [
    draftName,
    draftRegion,
    draftDuration,
    draftDeparture,
    draftPrice,
    draftCapacity,
    draftGroupLabel,
    draftTagline,
    draftDescription,
    draftHighlights,
    draftIncludes,
    draftExcludes,
    draftSlots,
    draftPhoto,
    draftAvailable,
    draftVisible,
    draftCategory,
    draftMeetingPoint,
    draftAdditionalFees,
    draftPickupLocation,
    draftDeposit,
    draftDiscountPrice,
    draftBring,
    draftWear,
    draftReminders,
    draftHealthSafety,
    draftAgeRestrictions,
    draftCancellationPolicy,
    draftRefundPolicy,
    draftWeatherPolicy,
    draftAdditionalNotes,
    tour.capacity,
  ]);

  const lastSavedRef = useRef(JSON.stringify(draft));
  const valid = Number.isFinite(draft.price) && draft.price >= 0;

  useEffect(() => {
    if (!valid) return;
    const payload = JSON.parse(JSON.stringify(draft));
    payload.discountPrice = draft.discountPrice;
    const serializedNow = JSON.stringify(payload);

    if (serializedNow === lastSavedRef.current) return;

    const timer = setTimeout(async () => {
      try {
        setSaveInFlight(true);
        setSaveStatus("saving");

        const patch: Record<string, unknown> = { ...payload };
        delete patch.gallery;
        patch.name = payload.name || tour.name;
        patch.region = payload.region || tour.region;
        patch.duration = payload.duration || tour.duration;
        patch.departure = payload.departure || tour.departure;
        // Always send the discount: null clears it, so the tour returns to its
        // normal price as soon as the field is emptied.
        patch.discountPrice = payload.discountPrice ?? null;
        if (payload.deposit != null) patch.deposit = payload.deposit;
        else delete patch.deposit;
        if (payload.additionalFees != null) patch.additionalFees = payload.additionalFees;
        else delete patch.additionalFees;
        patch.photo = payload.photo || "";
        // The label is the tour's own name; nothing is appended to it.
    patch.shortName = draft.shortName?.trim() || payload.name || tour.name;

        await update({ slug: tour.slug, ...patch });
        lastSavedRef.current = serializedNow;
        setSaveStatus("saved");
      } catch (error) {
        setSaveStatus("error");
        toast.error(
          error instanceof Error ? error.message : "Could not save the tour.",
        );
      } finally {
        setSaveInFlight(false);
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [
    draft,
    tour.slug,
    tour.name,
    tour.region,
    tour.duration,
    tour.departure,
    tour.photo,
    update,
    valid,
  ]);

  const handleSave = async () => {
    try {
      setSaveInFlight(true);
      const savedPhoto = uploadedStorageUrl ?? draftPhoto;
      const patch: Record<string, unknown> = {
        photo: savedPhoto || "",
        name: draft.name || tour.name,
        region: draft.region || tour.region,
        duration: draft.duration || tour.duration,
        departure: draft.departure || tour.departure,
        price: draft.price,
        capacity: draft.capacity,
        capacityLabel: draft.capacityLabel,
        groupLabel: draft.groupLabel,
        tagline: draft.tagline,
        description: draft.description,
        highlights: draft.highlights,
        includes: draft.includes,
        excludes: draft.excludes,
        slots: draft.slots,
        available: draft.available,
        visible: draft.visible,
        category: draft.category || undefined,
        meetingPoint: draft.meetingPoint || undefined,
        pickupLocation: draft.pickupLocation || undefined,
        additionalFees: draft.additionalFees,
        deposit: draft.deposit,
        discountPrice: draft.discountPrice ?? null,
        bring: draft.bring,
        wear: draft.wear,
        reminders: draft.reminders,
        healthSafety: draft.healthSafety,
        ageRestrictions: draft.ageRestrictions,
        cancellationPolicy: draft.cancellationPolicy,
        refundPolicy: draft.refundPolicy,
        weatherPolicy: draft.weatherPolicy,
        additionalNotes: draft.additionalNotes,
        shortName: draft.shortName ?? tour.shortName,
        gallery: savedPhoto ? [savedPhoto] : [],
      };
      for (const key of ["additionalFees", "deposit"]) {
        if (patch[key] === undefined) delete patch[key];
      }

      await update({ slug: tour.slug, ...patch });
      lastSavedRef.current = JSON.stringify(draft);
      setSaveStatus("saved");
      toast.success("Saved.");
      // Return to this offer's category. The category can be a free-text label
      // such as "City Tour/ Heritage", which would build a URL no admin route
      // matches (the app would then fall through to the guest homepage), so
      // resolve it to the area slug first.
      const area =
        tourAreaSlug({ ...tour, category: draft.category || tour.category }) ??
        tour.slug;
      navigate(`/admin/tours/${area}/manage`, { replace: true });
    } catch (error) {
      setSaveStatus("error");
      toast.error(
        error instanceof Error ? error.message : "Could not save the tour.",
      );
    } finally {
      setSaveInFlight(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {tour.shortName}
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Edits save back to this tour only. Photos belong to this tour, not the category above it.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saveInFlight}
          className="rounded-full px-5 text-[13px] font-semibold"
        >
          {saveInFlight ? (
            <>
              <Loader2 className="mr-1.5 size-4 animate-spin" />
              Saving…
            </>
          ) : (
            <>
              <Save className="mr-1.5 size-4" />
              Save tour
            </>
          )}
        </Button>
      </header>

      <div className="flex flex-col lg:flex-row">
        <div className="flex flex-col gap-5 lg:min-w-0 lg:flex-1">
          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Tour photo
              <span className="ml-2 text-[10px] font-normal text-slate-400 normal-case">
                (optional)
              </span>
            </h3>
            <div className="mt-4 flex flex-col gap-3">
              {uploadReviewUrl ? (
                <div className="relative overflow-hidden rounded-xl">
                  <img
                    src={uploadReviewUrl}
                    alt="New photo preview"
                    className="h-48 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={resetDraftPhoto}
                    className="absolute right-2 top-2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[11.5px] font-medium text-slate-600 shadow-sm backdrop-blur-sm hover:bg-white"
                  >
                    Remove
                  </button>
                </div>
              ) : draftPhoto ? (
                <div className="relative overflow-hidden rounded-xl">
                  <img
                    src={draftPhoto}
                    alt="Current tour photo"
                    className="h-48 w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
                  <p className="text-[11.5px] text-muted-foreground">
                    No photo yet
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <label
                  htmlFor={photoInputId}
                  className={`inline-flex cursor-pointer rounded-full border border-slate-200 bg-white px-4 py-2 text-[12px] font-medium text-slate-700 transition-colors hover:bg-slate-50 ${
                    uploadInFlight ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  {uploadInFlight ? (
                    <>
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <Plus className="mr-1.5 size-4" />
                      Upload photo
                    </>
                  )}
                </label>
                <input
                  id={photoInputId}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) updatePhoto(file);
                  }}
                  disabled={uploadInFlight}
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetDraftPhoto}
                  className="h-9 text-[12px]"
                >
                  Remove photo
                </Button>
              </div>

              {uploadPreviewUrl && (
                <div className="mt-1 rounded-lg border border-sky-100 bg-sky-50/60 p-3 text-[12px] text-slate-600">
                  Preview uploaded. Save to attach it to this tour.
                </div>
              )}
            </div>
          </section>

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
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="region">Location</Label>
                <Input
                  id="region"
                  value={draftRegion}
                  onChange={(event) => setDraftRegion(event.target.value)}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  value={draftDuration}
                  onChange={(event) => setDraftDuration(event.target.value)}
                  placeholder="e.g. 4 hours"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="departure">Start / departure time</Label>
                <Input
                  id="departure"
                  value={draftDeparture}
                  onChange={(event) => setDraftDeparture(event.target.value)}
                  placeholder="e.g. 08:00 or 8 AM"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price">
                  Price in Philippine pesos
                </Label>
                <Input
                  id="price"
                  value={draftPrice}
                  onChange={(event) => setDraftPrice(event.target.value)}
                  placeholder="e.g. 1500"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="capacity">Guest capacity</Label>
                <Input
                  id="capacity"
                  value={draftCapacity}
                  onChange={(event) => setDraftCapacity(event.target.value)}
                  placeholder="e.g. 12 or Max 12 guests"
                />
                <p className="text-[11.5px] text-muted-foreground px-1">
                  Type a number or any text — it shows on the tour exactly as you write it.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="groupLabel">Group or private tour</Label>
                <Input
                  id="groupLabel"
                  value={draftGroupLabel}
                  onChange={(event) => setDraftGroupLabel(event.target.value)}
                  placeholder="e.g. Private tour or Group · max 12 guests"
                />
                <p className="text-[11.5px] text-muted-foreground px-1">
                  Shown on the tour card. Leave it blank to show “Group” with the guest capacity above.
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
                  value={draftTagline}
                  onChange={(event) => setDraftTagline(event.target.value)}
                  placeholder="One or two lines that sell the tour"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="description">Full description</Label>
                <Textarea
                  id="description"
                  rows={6}
                  value={draftDescription}
                  onChange={(event) => setDraftDescription(event.target.value)}
                  placeholder="Describe the route, the stops and what makes this tour special."
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={draftCategory}
                    onChange={(event) => setDraftCategory(event.target.value)}
                    placeholder="e.g. Heritage"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="meetingPoint">Meeting point</Label>
                  <Input
                    id="meetingPoint"
                    value={draftMeetingPoint}
                    onChange={(event) => setDraftMeetingPoint(event.target.value)}
                    placeholder="Airport, pier or hotel pickup"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pickupLocation">Pickup location</Label>
                <Input
                  id="pickupLocation"
                  value={draftPickupLocation}
                  onChange={(event) => setDraftPickupLocation(event.target.value)}
                  placeholder="Cebu City, Mactan or Moalboal"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="additionalFees">Additional fees</Label>
                  <Input
                    id="additionalFees"
                    value={draftAdditionalFees}
                    onChange={(event) => setDraftAdditionalFees(event.target.value)}
                    placeholder="e.g. 200"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="discountPrice">Discount price</Label>
                  <Input
                    id="discountPrice"
                    value={draftDiscountPrice}
                    onChange={(event) => setDraftDiscountPrice(event.target.value)}
                    placeholder="e.g. 1200"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="deposit">Deposit</Label>
                <Input
                  id="deposit"
                  value={draftDeposit}
                  onChange={(event) => setDraftDeposit(event.target.value)}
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
                  value={draftHighlights}
                  onChange={(event) => setDraftHighlights(event.target.value)}
                  placeholder={"Whale shark encounter\\nSumilon sandbar"}
                />
                <p className="text-[11.5px] text-muted-foreground px-1">One highlight per line.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="includes">What's included</Label>
                  <Textarea
                    id="includes"
                    rows={6}
                    value={draftIncludes}
                    onChange={(event) => setDraftIncludes(event.target.value)}
                    placeholder={"Round-trip transport\\nSnorkel gear & life vest"}
                  />
                  <p className="text-[11.5px] text-muted-foreground px-1">One item per line.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="excludes">What's not included</Label>
                  <Textarea
                    id="excludes"
                    rows={6}
                    value={draftExcludes}
                    onChange={(event) => setDraftExcludes(event.target.value)}
                    placeholder={"Meals and drinks\\nPersonal expenses"}
                  />
                  <p className="text-[11.5px] text-muted-foreground px-1">One item per line.</p>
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
                  value={draftBring}
                  onChange={(event) => setDraftBring(event.target.value)}
                  placeholder="Sunscreen, hat and comfortable walking shoes"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wear">What to wear</Label>
                <Textarea
                  id="wear"
                  rows={3}
                  value={draftWear}
                  onChange={(event) => setDraftWear(event.target.value)}
                  placeholder="Light clothing, swimwear and a change of clothes"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="reminders">Important reminders</Label>
                <Textarea
                  id="reminders"
                  rows={3}
                  value={draftReminders}
                  onChange={(event) => setDraftReminders(event.target.value)}
                  placeholder="Bring cash for souvenirs and extra water."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="healthSafety">Health and safety</Label>
                <Textarea
                  id="healthSafety"
                  rows={3}
                  value={draftHealthSafety}
                  onChange={(event) => setDraftHealthSafety(event.target.value)}
                  placeholder="Not recommended for guests with limited mobility."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ageRestrictions">Age restrictions</Label>
                <Input
                  id="ageRestrictions"
                  value={draftAgeRestrictions}
                  onChange={(event) => setDraftAgeRestrictions(event.target.value)}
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
                  value={draftCancellationPolicy}
                  onChange={(event) => setDraftCancellationPolicy(event.target.value)}
                  placeholder="Free cancellation up to 24 hours before the tour."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="refundPolicy">Refund policy</Label>
                <Textarea
                  id="refundPolicy"
                  rows={3}
                  value={draftRefundPolicy}
                  onChange={(event) => setDraftRefundPolicy(event.target.value)}
                  placeholder="Full refund if the tour is cancelled by the operator."
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weatherPolicy">Weather policy</Label>
                <Textarea
                  id="weatherPolicy"
                  rows={3}
                  value={draftWeatherPolicy}
                  onChange={(event) => setDraftWeatherPolicy(event.target.value)}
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
                  value={draftAdditionalNotes}
                  onChange={(event) => setDraftAdditionalNotes(event.target.value)}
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
              src={activePhoto}
              alt={draftName || tour.name}
              fit="contain"
              className="w-full"
            >
                      <div className="pointer-events-none absolute inset-0 flex items-end p-4">
          <div>
                                                  <p className="text-[10px] font-semibold tracking-[0.14em] text-white/75 uppercase">
                {draftRegion || "Location"}
              </p>
              <p className="font-serif text-lg leading-tight text-white">
                {draftName.trim() || tour.shortName}
              </p>
          </div>
        </div>
            </TourPhoto>
            <div className="p-4">
              <p className="text-[11px] text-muted-foreground">From</p>
              <p className="text-xl font-semibold text-primary">
                {peso(Number(draftPrice) || 0)}
              </p>
              <p className="mt-1 line-clamp-3 text-[11.5px] leading-5 text-slate-600">
                {draftTagline || "Short description"}
              </p>
              {!draftAvailable && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700">
                  Currently unavailable to guests
                </p>
              )}
              <p
                className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                  draftVisible
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {draftVisible ? (
                  <Eye className="size-3.5" />
                ) : (
                  <EyeOff className="size-3.5" />
                )}
                {draftVisible ? "On the guest homepage" : "Hidden from homepage"}
              </p>
            </div>
          </div>
          <p className="text-[11px] leading-5 text-slate-500">
            Edits save to this tour only. Switch the eye on the list to hide this tour from the guest homepage.
          </p>
        </aside>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {saveStatus === "saving" && (
          <>
            <Loader2 className="size-3.5 animate-spin" />
            Saving…
          </>
        )}
        {saveStatus === "saved" && valid && (
          <>
            <CheckCircle2 className="size-3.5" />
            All changes saved
          </>
        )}
        {saveStatus === "error" && (
          <>
            <TriangleAlert className="size-3.5" />
            Save failed
          </>
        )}
      </div>
    </div>
  );
}
