import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, X } from "lucide-react";

/**
 * Click-to-edit destination heading. The card shows the heading the guest
 * website uses; tapping it (or its pencil) opens a field with Save / Cancel.
 * Saving writes the heading itself, so no individual tour ever changes name.
 */
function HeadingTitleField({
  area,
  title,
}: {
  area: string;
  title: string;
}) {
  const rename = useMutation(api.tourTitles.rename);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [saving, setSaving] = useState(false);

  function startEditing() {
    setValue(title);
    setEditing(true);
  }

  async function save() {
    const next = value.trim();
    if (!next) {
      toast.error("A tour title cannot be empty.");
      return;
    }
    if (next === title) {
      setEditing(false);
      return;
    }

    setSaving(true);
    try {
      await rename({ area, title: next });
      toast.success("Tour title saved — the guest website shows it now.");
      setEditing(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not rename the tour title.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={startEditing}
        title="Click to rename this tour title"
        className="group -mx-1.5 flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-sky-50"
      >
        <span className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-slate-900">
          {title}
        </span>
        <Pencil className="size-3.5 shrink-0 text-slate-400 group-hover:text-primary" />
      </button>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") void save();
          if (event.key === "Escape") setEditing(false);
        }}
        aria-label={`New tour title for ${title}`}
        maxLength={60}
        className="h-9 min-w-0 flex-1 rounded-lg border border-primary bg-white px-2.5 text-[14px] font-semibold tracking-tight text-slate-900 outline-none focus:ring-2 focus:ring-primary/25"
      />
      <Button
        type="button"
        size="sm"
        onClick={() => void save()}
        disabled={saving}
        className="h-9 gap-1.5 rounded-lg px-3 text-[12px]"
      >
        {saving ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Check className="size-3.5" />
        )}
        Save
      </Button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        disabled={saving}
        aria-label="Cancel renaming"
        title="Cancel"
        className="grid size-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-50"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

/**
 * Tour Title: the main destination headings on the guest website. Renaming or
 * moving one only changes the heading — the individual tour cards under it are
 * managed inside their own sidebar category pages.
 */
export default function TourTitlePage() {
  const sections = useQuery(api.tourTitles.list);
  const reorder = useMutation(api.tourTitles.reorder);
  const [moving, setMoving] = useState<{
    area: string;
    direction: -1 | 1;
  } | null>(null);

  /** Swaps a heading one place up or down and saves the whole new order. */
  async function moveSection(area: string, direction: -1 | 1) {
    if (!sections) return;
    const areas = sections.map((section) => section.area);
    const from = areas.indexOf(area);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= areas.length) return;

    [areas[from], areas[to]] = [areas[to], areas[from]];
    const moved = sections.find((section) => section.area === area);
    setMoving({ area, direction });
    try {
      await reorder({ areas });
      toast.success(
        `${moved?.title ?? "Tour title"} moved ${direction === -1 ? "up" : "down"}.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not save the new order.",
      );
    } finally {
      setMoving(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Tour Title
          </h2>
          <p className="mt-1 max-w-3xl text-[13px] text-muted-foreground">
            These are the main destination headings on the guest website,             such as Cebu City Tour. Click a title to rename it, or use ↑ ↓ to change
            the order the headings appear in. Changes are saved right away.
            Individual tours are managed inside each tour category on the
            sidebar. Each category's own homepage cover photo is uploaded on
            that category's page, under "Homepage cover photo".
          </p>
        </div>
      </div>

      {sections === undefined ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading tour titles…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {sections.map((section, index) => (
            <article
              key={section.area}
              className="flex flex-col gap-3 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
            >
              <span
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-[12px] font-semibold text-primary tabular-nums"
                title="Position on the guest website"
              >
                {String(index + 1).padStart(2, "0")}
              </span>

              <div className="min-w-0 flex-1">
                <HeadingTitleField
                  key={section.title}
                  area={section.area}
                  title={section.title}
                />
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                  {section.tourCount} published tour
                  {section.tourCount === 1 ? "" : "s"} under this heading ·{" "}
                  <Link
                    to={`/admin/tours/${section.area}/manage`}
                    className="font-medium text-primary hover:underline"
                  >
                    Manage tours &amp; homepage cover
                  </Link>
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-0.5 self-end rounded-full border border-slate-200 bg-white p-0.5 sm:self-auto">
                <button
                  type="button"
                  onClick={() => void moveSection(section.area, -1)}
                  disabled={index === 0 || moving !== null}
                  aria-label={`Move ${section.title} up`}
                  title="Move up"
                  className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-sky-50 hover:text-primary disabled:opacity-25 disabled:hover:bg-transparent"
                >
                  {moving?.area === section.area &&
                  moving.direction === -1 ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowUp className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void moveSection(section.area, 1)}
                  disabled={index === sections.length - 1 || moving !== null}
                  aria-label={`Move ${section.title} down`}
                  title="Move down"
                  className="grid size-8 place-items-center rounded-full text-slate-500 transition-colors hover:bg-sky-50 hover:text-primary disabled:opacity-25 disabled:hover:bg-transparent"
                >
                  {moving?.area === section.area && moving.direction === 1 ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowDown className="size-4" />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <p className="rounded-2xl border border-sky-100 bg-white p-4 text-[12.5px] leading-6 text-slate-600 shadow-sm">
        Renaming or reordering a tour title never changes an individual tour
        name, photo, price or booking. Each heading collects the published tours
        of its destination, and their cards stay under the heading wherever it
        moves.
      </p>
    </div>
  );
}
