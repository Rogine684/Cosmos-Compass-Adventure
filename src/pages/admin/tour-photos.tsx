import { useId, useState } from "react";
import { useConvex, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Tour } from "@/convex/tourCatalog";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/image-upload";
import { compressImage } from "@/lib/image-compress";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

type OnAdd = (photos: string[]) => void;

/**
 * Landscape photo sheet for a tour. Uploaded files are stored in Convex exactly
 * as supplied — landscape frame, whole photo, no cropping or filters — and each
 * tour keeps a single gallery photo, so uploading again replaces it.
 */
export default function TourPhotosSheet({
  tour,
  onAdd,
}: {
  tour: Tour;
  onAdd: OnAdd;
}) {
  const convex = useConvex();
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const fileInputId = useId();
  const [draft, setDraft] = useState<typeof tour.gallery>(() =>
    Array.isArray(tour.gallery) ? tour.gallery.slice(0, 1) : [],
  );
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const photos = draft;

  async function upload(files: FileList) {
    const file = Array.from(files)[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error(`${file.name} is not an image.`);
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error(`${file.name} is larger than 5 MB.`);
      return;
    }

    setBusy(true);
    setUploading("Uploading photo…");
    try {
      const upload = await compressImage(file);
      const uploadUrl = await generateUploadUrl({});
      const response = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "Content-Type": upload.type || "application/octet-stream",
        },
        body: upload,
      });
      if (!response.ok) {
        toast.error(`${file.name} could not be uploaded.`);
        return;
      }
      const { storageId } = (await response.json()) as { storageId: string };
      const url = await convex.query(api.uploads.resolveUrl, { storageId });
      if (!url) {
        toast.error("Could not read the uploaded photo.");
        return;
      }

      setDraft([url]);
      onAdd([url]);
      toast.success(`Photo saved for ${tour.name || "the tour"}.`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not upload the photo.",
      );
    } finally {
      setUploading(null);
      setBusy(false);
    }
  }

  function remove() {
    setDraft([]);
    onAdd([]);
    toast.success("Photo removed.");
  }

  return (
    <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-bold tracking-[0.08em] text-slate-800 uppercase">
          Tour photo
        </h3>
        {photos.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={remove}
            className="h-8 rounded-full px-2.5 text-[11.5px] text-red-600 hover:bg-red-50"
            aria-label="Remove the tour photo"
          >
            <Trash2 className="size-3.5" />
            Remove
          </Button>
        )}
      </div>

      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
        Each tour keeps one gallery photo. Uploading a new one replaces it.
      </p>

      {photos.length > 0 && (
        <div className="mt-3 overflow-hidden rounded-xl bg-slate-100">
          <img
            src={photos[0]}
            alt={`${tour.name || "Tour"} photo`}
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </div>
      )}

      <div className="mt-3">
        <ImageUpload
          label={photos.length > 0 ? "Replace this photo" : "Upload a photo"}
          value=""
          onChange={(next) => {
            if (!next) return;
            setDraft([next]);
            onAdd([next]);
            toast.success("Photo updated.");
          }}
          previewClassName="aspect-video"
          hint="Uploading a new file replaces the current photo."
        />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <div className="relative overflow-hidden rounded-full border border-sky-200 bg-sky-50/60 p-0.5">
          <svg
            viewBox="0 0 24 14"
            className="mx-auto size-[2px_7px] fill-current text-sky-600"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="20" height="10" rx="2" />
            <rect x="4" y="4" width="4" height="6" rx="1" />
            <rect x="10" y="4" width="4" height="6" rx="1" />
            <rect x="16" y="4" width="4" height="6" rx="1" />
          </svg>
        </div>
        <span className="text-[11.5px] text-muted-foreground">
          Landscape frame — photos keep their own shape, no cropping.
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => document.getElementById(fileInputId)?.click()}
          className="h-10 gap-2 rounded-full border-slate-200 px-4 text-[12.5px]"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ImagePlus className="size-4" />
          )}
          {uploading ?? "Choose a photo"}
        </Button>
        <span className="text-[11.5px] text-muted-foreground">
          {busy ? "Uploading photo…" : "A single landscape photo per tour."}
        </span>
      </div>
      <input
        id={fileInputId}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const files = event.currentTarget.files;
          if (files && files.length > 0) void upload(files);
        }}
      />
    </div>
  );
}
