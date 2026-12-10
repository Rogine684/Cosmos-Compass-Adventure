import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SITE_DEFAULTS } from "@/lib/site-defaults";
import { useSite } from "@/hooks/use-site";
import { ImageUpload } from "@/components/image-upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export default function AdminLogo() {
  const settings = useSite();
  const update = useMutation(api.siteContent.update);
  const [text, setText] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const value = settings ?? SITE_DEFAULTS;
  const logoText = text ?? value.logoText;
  const logoUrl = url ?? value.logoUrl;

  async function save() {
    setBusy(true);
    try {
      await update({ logoText: logoText.trim(), logoUrl: logoUrl.trim() });
      toast.success("Logo updated across the header and footer.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the logo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Logo management
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            The company name and mark shown in the header, footer and sidebars.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="h-10 gap-2 rounded-full px-5 text-[12.5px]"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save logo
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Brand settings
          </h3>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="logoText">Company name</Label>
              <Input
                id="logoText"
                value={logoText}
                onChange={(event) => setText(event.target.value)}
              />
            </div>
            <ImageUpload
              label="Logo image (optional)"
              value={logoUrl}
              onChange={setUrl}
              hint="Uploaded exactly as-is: no cropping, rounding, shadow or filters. A square PNG with a transparent or white background works best."
            />
          </div>
        </section>

        <aside className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
            Preview
          </p>
          <div className="mt-3 flex items-center gap-3">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={logoText}
                className="h-12 w-auto max-w-[120px] object-contain object-left"
              />
            ) : (
              <img
                src="/icons/icon-512.png?v=2"
                alt={logoText}
                className="size-10 object-contain"
              />
            )}
            <span className="leading-none">
              <span className="block text-[14px] font-semibold tracking-tight">
                {logoText || "Cosmos Compass"}
              </span>
              <span className="mt-1 block text-[9px] font-semibold tracking-[0.22em] text-muted-foreground uppercase">
                Adventure Philippines
              </span>
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
