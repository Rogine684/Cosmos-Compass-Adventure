import { useSite } from "@/hooks/use-site";
import { cn } from "@/lib/utils";

/**
 * The company logo, rendered exactly as supplied.
 *
 * When an administrator uploads a logo image it is displayed untouched: no
 * cropping, no rounding, no shadow, no filters or colour treatment — just the
 * original file. Without an upload, the built-in compass emblem is used.
 */
export function BrandLogo({
  className,
  alt,
}: {
  className?: string;
  alt?: string;
}) {
  const site = useSite();
  const label = alt || site.logoText || "Cosmos Compass Adventure Philippines";

  if (site.logoUrl) {
    return (
      <img
        src={site.logoUrl}
        alt={label}
        className={cn("h-10 w-auto object-contain object-left sm:h-11", className)}
      />
    );
  }

  return (
    <img
      src="/icons/icon-512.png?v=2"
      alt={label}
      className={cn("size-10 object-contain sm:size-11", className)}
    />
  );
}
