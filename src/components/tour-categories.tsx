import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, ImageIcon, MapPin, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Tour } from "@/convex/tourCatalog";
import { useAuth } from "@/hooks/use-auth";
import { explorePackagesLabel } from "@/lib/explore-packages";
import { gateHref } from "@/lib/guest";
import { tourGradient } from "@/lib/tour-theme";

/**
 * One tour category as the guest homepage shows it: the heading the admin
 * renamed, the number of published tour offers inside it and the cover photo
 * uploaded for the category card itself.
 */
export type TourCategorySummary = {
  area: string;
  title: string;
  description?: string;
  coverPhoto?: string;
  tourCount: number;
};

/**
 * A destination card on the guest homepage. It opens the category page, which
 * lists that category's own tour offers with their existing cards.
 *
 * The photo in a landscape frame never crops the upload (object-contain), so an
 * admin's cover photo always shows whole. A category without a cover photo gets
 * a branded placeholder — it deliberately never borrows a tour's own photo, so
 * the card can't be mistaken for one of the offers inside it.
 */
export function TourCategoryCard({
  category,
}: {
  category: TourCategorySummary;
}) {
  const cover = category.coverPhoto?.trim();

  return (
    <Link
      to={`/tours/category/${category.area}`}
      className="group card-lift flex flex-col overflow-hidden rounded-3xl border border-white/20 bg-white shadow-lg shadow-black/10"
      aria-label={`${category.title} — ${explorePackagesLabel(category.tourCount)}`}
    >
      <div
        className="relative aspect-[16/9] w-full overflow-hidden bg-[#f4ece7]"
        style={cover ? undefined : { backgroundImage: tourGradient(category.area) }}
      >
        {cover ? (
          <img
            src={cover}
            alt={`${category.title} — Cebu tour category`}
            loading="lazy"
            decoding="async"
            className="size-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid size-full place-items-center gap-1.5 text-center text-white/90">
            <ImageIcon className="size-8" />
            <span className="text-[10.5px] font-semibold tracking-[0.14em] uppercase">
              Cover photo coming soon
            </span>
          </div>
        )}
        <span className="absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10.5px] font-semibold tracking-wide text-white backdrop-blur-sm">
          {category.tourCount} tour{category.tourCount === 1 ? "" : "s"}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-[1.3rem] leading-tight text-[#08243d]">
          {category.title}
        </h3>
        {/* How many published tour packages sit inside this category. */}
        <span className="mt-auto mb-1.5 text-[12px] font-semibold text-slate-500">
          {category.tourCount} tour package{category.tourCount === 1 ? "" : "s"} offered
        </span>

        {/* CTA button. */}
        <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[13px] font-semibold text-primary">
          {explorePackagesLabel(category.tourCount)}
        </span>
      </div>
    </Link>
  );
}

/**
 * Placeholder cards shown while the live catalogue is still loading. They keep
 * the page's shape without ever flashing a bundled fallback photo, which used
 * to show guests photographs that are no longer on the website.
 */
export function TourCategorySkeleton() {
  return (
    <div
      className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <div
          key={index}
          className="overflow-hidden rounded-3xl border border-white/20 bg-white shadow-lg shadow-black/10"
        >
          <div className="aspect-[16/9] w-full animate-pulse bg-[#e9dcd6]" />
          <div className="space-y-3 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded-full bg-slate-200" />
            <div className="h-4 w-1/2 animate-pulse rounded-full bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

const normalize = (value?: string) =>
  (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Homepage search. Guests type a destination or activity and press Search (or
 * Enter) — or tap a category chip — to see results. It filters the categories
 * and tour offers the admin already publishes, never sample data. A category
 * result opens the category page; a tour result opens that tour.
 */
export function HomeTourSearch({
  categories,
  tours,
}: {
  categories: TourCategorySummary[];
  tours: Tour[];
}) {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { isAuthenticated } = useAuth();
  const term = normalize(query);
  const searching = submitted && term.length >= 2;

  /**
   * Live suggestions while the guest is still typing: only what the site
   * actually sells — our tour categories and our tour packages. Nothing else
   * is offered, so every row a guest can tap is a real offer of ours.
   */
  const suggestions = useMemo(() => {
    if (term.length === 0) return null;

    // Prefix matches always win and come first; the looser "contains" match
    // only joins in once the guest has typed three letters, so a single "b"
    // does not offer every name with a b inside it.
    const startsWith = (value?: string) => normalize(value).startsWith(term);
    const matches = (values: (string | undefined)[]) =>
      values.some(startsWith) ||
      (term.length >= 3 &&
        values.some((value) => normalize(value).includes(term)));
    const prefixFirst = <T,>(
      items: T[],
      values: (item: T) => (string | undefined)[],
    ) =>
      [...items].sort(
        (a, b) =>
          Number(!values(a).some(startsWith)) -
          Number(!values(b).some(startsWith)),
      );

    const categoryHits = prefixFirst(
      categories.filter((category) => matches([category.title, category.area])),
      (category) => [category.title, category.area],
    )
      .slice(0, 3)
      .map((category) => ({
        key: `category-${category.area}`,
        label: category.title,
        hint: `Tour category · ${category.tourCount} tour${category.tourCount === 1 ? "" : "s"}`,
        to: `/tours/category/${category.area}`,
        photo: undefined as string | undefined,
      }));

    // A tour also surfaces when the guest names something it includes ("buwakan",
    // "kawasan"), and that row still opens the real package — never the sight.
    const sightOf = (tour: Tour) => {
      if ([tour.name, tour.shortName].some((v) => normalize(v).includes(term))) {
        return undefined;
      }
      return [tour.tagline, ...(tour.highlights ?? [])]
        .filter(Boolean)
        .map((line) => line.replace(/^[^A-Za-z0-9]+/, "").trim())
        // Only a short, readable sight is worth showing; a whole paragraph
        // would just be cut off in the row.
        .find((line) => normalize(line).includes(term) && line.length <= 28);
    };

    const tourHits = prefixFirst(
      tours.filter(
        (tour) =>
          matches([tour.name, tour.shortName]) ||
          // Sightseeing notes are only usable from three letters on, so a lone
          // letter does not pull in every tour that mentions it.
          (term.length >= 3 &&
            [tour.tagline, ...(tour.highlights ?? [])]
              .filter(Boolean)
              .some((line) => normalize(line).includes(term))),
      ),
      (tour) => [tour.name, tour.shortName],
    )
      .slice(0, 5)
      .map((tour) => {
        const sight = sightOf(tour);
        return {
          key: `tour-${tour.slug}`,
          label: tour.name || tour.shortName,
          hint: sight
            ? `Tour package · includes ${sight}`
            : `Tour package · ${tour.region}`,
          to: gateHref(isAuthenticated, `/tours/${tour.slug}`),
          photo: tour.photo as string | undefined,
        };
      });

    if (!categoryHits.length && !tourHits.length) return null;

    return [...categoryHits, ...tourHits];
  }, [term, categories, tours, isAuthenticated]);

  const results = useMemo(() => {
    if (!searching) return null;

    const categoryHits = categories
      .filter((category) =>
        normalize(`${category.title} ${category.area}`).includes(term),
      )
      .slice(0, 4);

    // Search results may also match what a tour includes (its tagline and the
    // sights an admin listed on it), so "buwakan" still finds the Cebu City
    // Tour that visits it. The suggestions dropdown above stays offers-only.
    const tourHits = tours
      .filter((tour) =>
        normalize(
          [
            tour.name,
            tour.shortName,
            tour.tagline,
            tour.region,
            tour.category,
            ...(tour.highlights ?? []),
          ]
            .filter(Boolean)
            .join(" "),
        ).includes(term),
      )
      .slice(0, 8);

    return { categoryHits, tourHits };
  }, [searching, term, categories, tours]);

  const empty =
    results !== null &&
    results.categoryHits.length === 0 &&
    results.tourHits.length === 0;

  function reset() {
    setQuery("");
    setSubmitted(false);
  }

  return (
    <div className="mt-8 rounded-3xl border border-white/20 bg-white/95 p-4 shadow-lg sm:p-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
        className="flex flex-col gap-2"
      >
        <label
          htmlFor="home-tour-search"
          className="text-[13px] font-semibold tracking-tight text-[#08243d]"
        >
          Where would you like to go?
        </label>

        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <Search className="size-4 shrink-0 text-slate-400" />
          <input
            id="home-tour-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (event.target.value.trim() === "") setSubmitted(false);
            }}
            placeholder="Search your dream adventure..."
            autoComplete="off"
            enterKeyHint="search"
            className="h-9 min-w-0 flex-1 bg-transparent text-[13.5px] text-slate-900 outline-none placeholder:text-slate-400"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={reset}
              aria-label="Clear the search"
              className="grid size-7 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-4" />
            </button>
          )}
          <Button
            type="submit"
            className="h-9 shrink-0 gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold"
          >
            <Search className="size-3.5" />
            <span>Search</span>
          </Button>
        </div>

        {submitted && term.length > 0 && term.length < 2 && (
          <p className="px-1 text-[11.5px] text-slate-500">
            Type at least two letters to search.
          </p>
        )}
      </form>

      {/* Suggestions appear as the guest types, before pressing Search. */}
      {!results && suggestions && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 bg-white">
          <p className="border-b border-slate-100 px-4 py-2 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Suggestions
          </p>
          <ul className="divide-y divide-slate-100">
            {suggestions.map((suggestion) => (
              <li key={suggestion.key}>
                <Link
                  to={suggestion.to}
                  onClick={reset}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sky-50/70"
                >
                  {suggestion.photo ? (
                    <span className="size-9 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      <img
                        src={suggestion.photo}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-primary">
                      <MapPin className="size-4" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-[#08243d]">
                      {suggestion.label}
                    </span>
                    <span className="block truncate text-[11.5px] text-slate-500">
                      {suggestion.hint}
                    </span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {results && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-slate-100 bg-white">
          {empty ? (
            <p className="px-4 py-5 text-center text-[12.5px] text-slate-500">
              No tours found. Try another destination or activity.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.categoryHits.map((category) => (
                <li key={`category-${category.area}`}>
                  <Link
                    to={`/tours/category/${category.area}`}
                    onClick={reset}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sky-50/70"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-primary">
                      <MapPin className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-[#08243d]">
                        {category.title}
                      </span>
                      <span className="block text-[11.5px] text-slate-500">
                        Tour category · {category.tourCount} tour
                        {category.tourCount === 1 ? "" : "s"}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
              {results.tourHits.map((tour) => (
                <li key={`tour-${tour.slug}`}>
                  <Link
                    to={gateHref(isAuthenticated, `/tours/${tour.slug}`)}
                    onClick={reset}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sky-50/70"
                  >
                    <span className="size-9 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      {tour.photo ? (
                        <img
                          src={tour.photo}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-[#08243d]">
                        {tour.name || tour.shortName}
                      </span>
                      <span className="block truncate text-[11.5px] text-slate-500">
                        Tour package · {tour.region}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
