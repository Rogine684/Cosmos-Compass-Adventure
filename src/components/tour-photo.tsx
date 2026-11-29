import { useState } from "react";
import { cn } from "@/lib/utils";
import { tourGradient } from "@/lib/tour-theme";

/**
 * A tour photograph with a graceful fallback: if the remote image cannot load,
 * the branded duotone gradient underneath is shown instead, so the layout and
 * contrast never break.
 */
export function TourPhoto({
  slug,
  src,
  alt,
  className,
  scrim = true,
  fit = "cover",
  children,
}: {
  slug: string;
  src?: string;
  alt: string;
  className?: string;
  /** Dark-to-transparent overlay for legible white text on top. */
  scrim?: boolean;
  /** "contain" shows an uploaded photo whole, with no cropping or stretching. */
  fit?: "cover" | "contain";
  children?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      style={{ backgroundImage: tourGradient(slug) }}
    >
      {src && !failed &&
        (fit === "contain" ? (
          // The photo sets the height of the frame, so it fills the box edge to
          // edge with no letterbox gaps and is never cropped or stretched.
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="block h-auto w-full"
          />
        ) : (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 size-full object-cover transition-transform duration-500 will-change-transform"
          />
        ))}
      {scrim && (
        <div className="photo-scrim pointer-events-none absolute inset-0" />
      )}
      {children}
    </div>
  );
}
