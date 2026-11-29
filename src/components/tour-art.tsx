import { cn } from "@/lib/utils";
import { tourGradient, tourTheme } from "@/lib/tour-theme";

/**
 * Duotone "poster" artwork for a tour: layered gradient, compass rings and a
 * faint route line. Deliberately photo-free so it always renders instantly.
 */
export function TourArt({
  slug,
  className,
  meta,
  label,
  compact = false,
  plain = false,
}: {
  slug: string;
  className?: string;
  meta?: string;
  label?: string;
  compact?: boolean;
  /** Artwork only — no labels, coordinates, icon or caption. */
  plain?: boolean;
}) {
  const theme = tourTheme(slug);
  const Icon = theme.icon;

  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      style={{ backgroundImage: tourGradient(slug) }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        className="pointer-events-none absolute -top-14 -right-12 size-60 text-white/25"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="100" cy="100" r="96" strokeWidth="0.7" />
        <circle cx="100" cy="100" r="74" strokeWidth="0.7" />
        <circle cx="100" cy="100" r="52" strokeWidth="0.7" />
        <path d="M100 2v196M2 100h196" strokeWidth="0.5" />
        <path d="M100 26l8 66 66 8-66 8-8 66-8-66-66-8 66-8 8-66z" strokeWidth="0.5" />
      </svg>

      <svg
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 w-full text-white/35"
        fill="none"
        stroke="currentColor"
      >
        <path
          d="M-10 148C70 118 118 132 170 100S282 26 412 52"
          strokeWidth="1"
          strokeDasharray="2 7"
        />
      </svg>

      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_0%,rgba(255,255,255,0.26),transparent_58%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />

      {plain ? null : compact ? (
        <div className="relative grid h-full w-full place-items-center text-white/85">
          <Icon className="size-5" strokeWidth={1.3} />
        </div>
      ) : (
        <div className="relative flex h-full flex-col justify-between gap-3 p-5 text-white">
          <div className="flex items-center justify-between gap-3 text-[10px] font-medium tracking-[0.22em] text-white/70 uppercase">
            <span className="truncate">{label ?? theme.label}</span>
            <span className="shrink-0 tabular-nums">{theme.coords}</span>
          </div>
          <Icon className="size-8 text-white/85" strokeWidth={1.2} />
          {meta && (
            <p className="line-clamp-2 max-w-[16rem] font-serif text-xl leading-tight text-white">
              {meta}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
