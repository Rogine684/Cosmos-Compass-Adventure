import { useMemo, useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { compressImage } from "@/lib/image-compress";
import { toast } from "sonner";
import { ImageIcon, ImagePlus, Loader2, Trash2 } from "lucide-react";

/** "combo-package" -> "Combo Package" */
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
 * The homepage cover photo editor for one tour category. It is shown on the
 * category's own management page and inside each tour offer editor, so the
 * owner can upload the cover from wherever they are already working.
 *
 * The cover is saved on the category (tourTitles) row and is only ever used by
 * the homepage category card. It never reads or writes a tour's photo.
 */
export function CategoryCoverPanel({
  area,
  categoryLabel,
}: {
  area: string;
  categoryLabel?: string;
}) {
  const convex = useConvex();
  const sections = useQuery(api.tourTitles.list);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const saveCategoryDetails = useMutation(api.tourTitles.updateDetails);

  const section = useMemo(
    () => sections?.find((row) => row.area === area),
    [sections, area],
  );
  const label =
    categoryLabel?.trim() ||
    section?.title?.replace(/\s+tours?$/i, "").trim() ||
    humanize(area);

  const [coverBusy, setCoverBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  // The saved values come from the query; the draft holds only unsaved edits.
  // Keying the draft on what is saved means a fresh value (another screen, or
  // this panel's own save) replaces the draft without an effect.
  const savedKey = `${area}|${section?.coverPhoto ?? ""}|${section?.description ?? ""}`;
  const [draft, setDraft] = useState<{
    key: string;
    cover: string;
    description: string;
  } | null>(null);
  const current =
    draft && draft.key === savedKey
      ? draft
      : {
          key: savedKey,
          cover: section?.coverPhoto ?? "",
          description: section?.description ?? "",
        };
  const coverDraft = current.cover;
  const descriptionDraft = current.description;
  const setCoverDraft = (cover: string) =>
    setDraft({ key: savedKey, cover, description: descriptionDraft });
  const setDescriptionDraft = (description: string) =>
    setDraft({ key: savedKey, cover: coverDraft, description });

  if (!area) return null;

  async function uploadCover(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Photos must be 5 MB or smaller.");
      return;
    }

    setCoverBusy(true);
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
      setCoverDraft(url);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not upload the photo.",
      );
    } finally {
      setCoverBusy(false);
    }
  }

  async function save() {
    if (saving || coverBusy) return;
    setSaving(true);
    try {
      await saveCategoryDetails({
        area,
        coverPhoto: coverDraft,
        description: descriptionDraft,
      });
      toast.success(
        `${label} homepage card saved. Tour photos were not changed.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the homepage card.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Homepage cover photo — {label}
          </h3>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-6 text-muted-foreground">
            The photo on the {label} card on the guest homepage. It is stored
            separately from every tour photo — replacing it never changes,
            replaces or hides a tour offer's own photo.
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
            coverDraft
              ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${coverDraft ? "bg-emerald-500" : "bg-slate-400"}`}
          />
          {coverDraft ? "Cover uploaded" : "No cover yet"}
        </span>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-sky-100 bg-sky-50/60">
          {coverDraft ? (
            <img
              src={coverDraft}
              alt={`${label} homepage cover preview`}
              className="size-full object-contain"
            />
          ) : (
            <div className="grid size-full place-items-center gap-1 text-center text-slate-400">
              <ImageIcon className="size-6" />
              <span className="text-[11px] font-medium">
                Homepage card photo
              </span>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={`category-cover-${area}`}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-4 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              {coverBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {coverDraft ? "Replace cover photo" : "Upload cover photo"}
            </label>
            <input
              id={`category-cover-${area}`}
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={coverBusy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadCover(file);
                event.target.value = "";
              }}
            />
            {coverDraft && (
              <button
                type="button"
                onClick={() => setCoverDraft("")}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-[12.5px] font-medium text-rose-600 transition-colors hover:bg-rose-100"
              >
                <Trash2 className="size-4" />
                Remove cover
              </button>
            )}
          </div>
          <p className="text-[11.5px] leading-5 text-muted-foreground">
            JPG or PNG, up to 5 MB. Landscape photos fit whole, with no cropping.
          </p>

          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            <Label htmlFor={`category-description-${area}`}>
              Category description{" "}
              <span className="font-normal text-slate-400">(optional)</span>
            </Label>
            <Textarea
              id={`category-description-${area}`}
              rows={3}
              value={descriptionDraft}
              onChange={(event) => setDescriptionDraft(event.target.value)}
              placeholder={`A short introduction shown at the top of the ${label} page.`}
              maxLength={400}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => void save()}
              disabled={saving || coverBusy}
              className="h-10 gap-1.5 rounded-full px-4 text-[12.5px] font-semibold"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              Save changes
            </Button>
            <span className="text-[11.5px] text-muted-foreground">
              Saved to the guest website right away.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
