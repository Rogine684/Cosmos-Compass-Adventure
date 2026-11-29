import { cn } from "@/lib/utils";

/**
 * Round guest photo for reviews. Falls back to the guest's initial when they
 * signed up without a picture.
 */
export function GuestAvatar({
  name,
  image,
  className,
}: {
  name: string;
  image?: string;
  className?: string;
}) {
  const initial = name.trim().slice(0, 1).toUpperCase() || "G";

  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] font-semibold text-white",
        className,
      )}
    >
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        initial
      )}
    </span>
  );
}
