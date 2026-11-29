import { useId, useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SITE_DEFAULTS } from "@/lib/site-defaults";
import { useSite } from "@/hooks/use-site";
import { ImageUpload } from "@/components/image-upload";
import { compressImage } from "@/lib/image-compress";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ImagePlus, Loader2, Save, Trash2 } from "lucide-react";

/**
 * Homepage hero slideshow photos. Each photo is uploaded as a file and shown
 * exactly as supplied — landscape frame, whole image, no cropping or filters.
 */
export default function AdminSlideshow() {
  const settings = useSite();
  const update = useMutation(api.siteContent.update);
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const convex = useConvex();
  const fileInputId = useId();
  const [draft, setDraft] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  const slides = draft ?? settings?.slideshow ?? SITE_DEFAULTS.slideshow;

  /** Upload as many photos as the admin selects in one go, then save them. */
  async function uploadMany(files: FileList) {
    const list = Array.from(files);
    if (list.length === 0) return;

    setBusy(true);
    const added: string[] = [];
    try {
      for (const [index, file] of list.entries()) {
        if (!file.type.startsWith("image/")) {
          toast.error(`${file.name} is not an image and was skipped.`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 5 MB and was skipped.`);
          continue;
        }

        setUploading(`Uploading ${index + 1} of ${list.length}…`);
        const upload = await compressImage(file);
        const uploadUrl = await generateUploadUrl({});
        const response = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": upload.type || "application/octet-stream" },
          body: upload,
        });
        if (!response.ok) {
          toast.error(`${file.name} could not be uploaded.`);
          continue;
        }
        const { storageId } = (await response.json()) as { storageId: string };
        const url = await convex.query(api.uploads.resolveUrl, { storageId });
        if (url) added.push(url);
      }

      if (added.length === 0) return;
      const next = [...slides, ...added];
      setDraft(next);
      await update({ slideshow: next });
      toast.success(
        added.length === 1
          ? "Photo added to the slideshow."
          : `${added.length} photos added to the slideshow.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not upload the photos.",
      );
    } finally {
      setUploading(null);
      setBusy(false);
    }
  }

  function replace(index: number, url: string) {
    setDraft(slides.map((slide, i) => (i === index ? url : slide)));
  }

  function remove(index: number) {
    setDraft(slides.filter((_, i) => i !== index));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    setDraft(next);
  }

  async function save() {
    setBusy(true);
    try {
      await update({ slideshow: slides.filter(Boolean) });
      toast.success("Slideshow updated on the guest homepage.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the slideshow.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Slideshow editor
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Landscape photos for the hero section of the guest homepage. Upload a
            photo — it appears exactly as uploaded, no cropping or resizing.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="h-10 shrink-0 gap-2 rounded-full px-5 text-[12.5px]"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save slideshow
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Slides ({slides.length})
          </h3>

          {slides.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 py-6 text-center text-[12px] text-slate-500">
              No slideshow photos yet. Upload one below — until then the homepage
              shows the tour photos.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {slides.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="rounded-2xl border border-sky-100 bg-sky-50/30 p-3"
                >
                  <div className="aspect-video w-full overflow-hidden rounded-xl border border-sky-100 bg-white">
                    <img
                      src={url}
                      alt={`Slideshow photo ${index + 1}`}
                      className="size-full object-contain"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] font-semibold text-slate-600">
                      Slide {index + 1}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                        className="h-8 rounded-full px-2.5 text-[11.5px]"
                        aria-label={`Move slide ${index + 1} earlier`}
                      >
                        Move up
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={index === slides.length - 1}
                        onClick={() => move(index, 1)}
                        className="h-8 rounded-full px-2.5 text-[11.5px]"
                        aria-label={`Move slide ${index + 1} later`}
                      >
                        Move down
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => remove(index)}
                        className="h-8 gap-1 rounded-full px-2.5 text-[11.5px] text-red-600 hover:bg-red-50"
                        aria-label={`Delete slide ${index + 1}`}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2">
                    <ImageUpload
                      label="Replace this photo"
                      value={url}
                      onChange={(next) => replace(index, next)}
                      previewClassName="aspect-video"
                      hint="Uploading a new file replaces this slide."
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/30 p-3">
            <p className="text-[12.5px] font-semibold text-slate-800">
              Add slideshow photos
            </p>
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
              Select as many photos as you like at once — there is no limit on
              the number of slides. Each photo must be 5 MB or smaller.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => document.getElementById(fileInputId)?.click()}
              className="mt-3 h-10 gap-2 rounded-full border-slate-200 px-4 text-[12.5px]"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {uploading ?? "Upload photos"}
            </Button>
            <input
              id={fileInputId}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = event.currentTarget.files;
                if (files && files.length > 0) void uploadMany(files);
                event.currentTarget.value = "";
              }}
            />
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
              Photos are uploaded and saved to the slideshow immediately, in the
              order you selected them.
            </p>
          </div>
        </section>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
            What the guest sees
          </p>
          <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
            <div className="aspect-video w-full bg-slate-900">
              {slides[0] ? (
                <img
                  src={slides[0]}
                  alt="Homepage slideshow preview"
                  className="size-full object-contain"
                />
              ) : (
                <div className="grid size-full place-items-center px-3 text-center text-[11px] text-white/60">
                  Tour photos are shown until you add a slide
                </div>
              )}
            </div>
            <div className="p-4">
              <p className="text-[12px] font-semibold text-slate-800">
                Homepage hero
              </p>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">
                The hero panel is landscape (16:9). Portrait photos will appear
                letterboxed rather than cropped, so wide photos look best.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
