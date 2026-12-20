import { useSite } from "@/hooks/use-site";
import { useQuery } from "convex/react";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Tour } from "@/convex/tourCatalog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

function tourPhotos(tours: readonly Tour[] | null | undefined): string[] {
  const out: string[] = [];
  for (const tour of tours ?? []) {
    if (
      typeof tour !== "object" ||
      tour === null ||
      typeof tour.visible !== "boolean" ||
      !tour.visible ||
      typeof tour.photo !== "string" ||
      tour.photo.length === 0
    ) {
      continue;
    }
    out.push(tour.photo);
  }
  return out;
}

/**
 * Landscape hero slideshow. Only the photos in site.slideshow are played, and
 * a photo uploaded in a tour editor never enters that list. The tour photos
 * show in the hero only while the admin slideshow is empty, as a fallback.
 */
export function HeroTourSlideshow() {
  const site = useSite();
  const tours = useQuery(api.tours.list);

  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [embla, setEmbla] = useState<CarouselApi | null>(null);

  // The slideshow is exactly what the admin saved in site.slideshow. Tour
  // photos are only a fallback for the empty state, so uploading a tour photo
  // never adds a slide.
  const slides = useMemo(() => {
    const admin = (site.slideshow ?? []).filter(
      (p): p is string => typeof p === "string" && p.length > 0,
    );
    return admin.length > 0 ? admin : tourPhotos(tours);
  }, [site.slideshow, tours]);

  // Every hook above runs on every render, so the hook count never changes
  // while the tour query is still loading.
  const slideCount = slides.length;

  // Keep the highlighted dot in range when the photo list changes.
  const active = index < slideCount ? index : 0;

  useEffect(() => {
    if (!embla) return;
    const sync = () => setIndex(embla.selectedScrollSnap());
    sync();
    embla.on("select", sync);
    embla.on("reInit", sync);
    return () => {
      embla.off("select", sync);
      embla.off("reInit", sync);
    };
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.reInit();
  }, [embla, slideCount]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Autoplay must not depend on the pointer. On desktop the photo sits under
  // the mouse most of the time, and pausing on hover made the slideshow look
  // frozen. With "reduce motion" on, the photo still changes, but it jumps
  // instead of sliding.
  useEffect(() => {
    if (!embla || slideCount < 2) return;
    const timer = window.setInterval(() => {
      if (reduceMotion) {
        const next = (embla.selectedScrollSnap() + 1) % slideCount;
        embla.scrollTo(next, true);
      } else {
        embla.scrollNext();
      }
    }, 5200);
    return () => window.clearInterval(timer);
  }, [embla, reduceMotion, slideCount]);

  if (slideCount === 0) return null;

  return (
    <div
      className="relative w-full max-w-full min-w-0 overflow-hidden rounded-[1.75rem] border border-white/70 bg-white shadow-[0_1px_2px_rgba(10,45,75,0.06),0_36px_70px_-34px_rgba(10,60,100,0.45)]"
    >
      <Carousel
        setApi={setEmbla}
        opts={{ loop: true, align: "start" }}
        aria-label="Tour photos"
      >
        <CarouselContent className="ml-0">
          {slides.map((src, i) => (
            <CarouselItem key={`slide-${i}`} className="pl-0">
              <div className="aspect-video w-full bg-slate-900">
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  className="size-full object-contain"
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      {/* The dot stays small, but the button around it is a finger-sized
          target — a 6px dot is impossible to tap on a phone. */}
      {slideCount > 1 && (
        <div className="absolute right-3 bottom-1 flex items-center">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === active ? "true" : undefined}
              onClick={() => embla?.scrollTo(i)}
              className="flex h-11 w-8 items-center justify-center"
            >
              <span
                className={
                  i === active
                    ? "h-1.5 w-6 rounded-full bg-white transition-all"
                    : "h-1.5 w-1.5 rounded-full bg-white/50 transition-all hover:bg-white/80"
                }
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
