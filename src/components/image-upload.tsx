import { useConvex, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { useId, useState } from "react";
import { compressImage } from "@/lib/image-compress";

export function ImageUpload({
  label,
  value,
  onChange,
  hint,
  previewClassName = "aspect-square",
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  hint?: string;
  previewClassName?: string;
}) {
  const inputId = useId();
  const convex = useConvex();
  const generateUploadUrl = useMutation(api.uploads.generateUploadUrl);
  const [busy, setBusy] = useState(false);

  async function uploadFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }

    setBusy(true);
    try {
      // Resize/re-encode before uploading so the page stays light on every visit.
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
        throw new Error("The upload failed. Please try again.");
      }

      const { storageId } = (await response.json()) as { storageId: string };
      const url = await convex.query(api.uploads.resolveUrl, {
        storageId,
      });
      onChange(url);
      toast.success("Photo uploaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label}</Label>

      <div className="flex items-start gap-3">
        <div
          className={cn(
            "grid w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-sky-200 bg-sky-50/50",
            previewClassName,
          )}
        >
          {value ? (
            <img
              src={value}
              alt={`${label} preview`}
              className="size-full object-contain"
            />
          ) : (
            <ImagePlus className="size-5 text-slate-300" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              className="h-8 gap-1.5 rounded-full text-[11.5px]"
              onClick={() =>
                document.getElementById(`${inputId}-file`)?.click()
              }
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Upload className="size-3.5" />
              )}
              {busy ? "Uploading…" : "Upload photo"}
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5 rounded-full text-[11.5px] text-red-600 hover:bg-red-50"
                onClick={() => onChange("")}
              >
                <Trash2 className="size-3.5" /> Remove
              </Button>
            )}
          </div>
          {hint && (
            <p className="text-[11px] leading-5 text-muted-foreground">
              {hint}
            </p>
          )}
        </div>
      </div>

      <input
        id={`${inputId}-file`}
        type="file"
        accept="image/png,image/jpeg"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void uploadFile(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
