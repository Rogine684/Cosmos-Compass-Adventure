import type { Tour } from "@/convex/tourCatalog";
import { MapPin } from "lucide-react";

/**
 * A destination heading on the guest homepage. Its text comes from the admin
 * Tour Title screen, so it stays separate from every individual tour shown
 * underneath it. The offer cards for the area sit directly below.
 */
export function TourTitlePanel({
  tour,
  title,
  index,
}: {
  tour: Tour;
  /** Admin-managed heading; falls back to the tour's own title. */
  title?: string;
  index: number;
}) {
  // Tours added in the admin portal carry the area slug as their category, so
  // "moalboal" is shown as "Moalboal" instead of the raw value.
  const categoryLabel = (tour.category ?? "")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  return (
    <header className="group relative overflow-hidden rounded-2xl border border-sky-100 bg-white px-5 py-4 shadow-sm">
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#0b6f9e] to-[#22b8cf]"
      />
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pl-2">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.18em] text-primary uppercase">
            Tour {String(index + 1).padStart(2, "0")}
            {categoryLabel ? ` · ${categoryLabel}` : ""}
          </p>
          <h3 className="mt-1 truncate font-serif text-[1.3rem] leading-tight text-[#08243d]">
            {title || tour.shortName || tour.name}
          </h3>
        </div>

        {/* Forced onto its own line on phones, exactly where the location sat
            before the duration was removed. */}
        <div className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-slate-500 sm:w-auto">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">{tour.region}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
