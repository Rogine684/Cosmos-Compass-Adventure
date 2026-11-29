import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { GuestAvatar } from "@/components/guest-avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Eye, EyeOff, Loader2, MessageSquare, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

type ReviewRow = {
  _id: Id<"reviews">;
  guestName: string;
  guestImage?: string;
  tourName: string;
  rating: number;
  message: string;
  featured: boolean;
  createdAt: number;
};

function reviewDate(timestamp: number) {
  return new Date(timestamp).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Guest Reviews: every review left after a completed trip. The eye icon decides
 * whether a review appears in the Adventurers' Reviews on the homepage, and the
 * delete button removes it for good.
 */
export default function AdminReviews() {
  const reviews = useQuery(api.reviews.listAll);
  const setFeatured = useMutation(api.reviews.setFeatured);
  const removeReview = useMutation(api.reviews.remove);
  const markAllSeen = useMutation(api.reviews.markAllSeen);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ReviewRow | null>(null);

  const rows = (reviews ?? []) as ReviewRow[];
  const posted = rows.filter((row) => row.featured).length;

  // Opening this panel clears the star badge on the dashboard.
  useEffect(() => {
    void markAllSeen({}).catch(() => {
      // A failed mark is harmless: the badge simply stays until next visit.
    });
  }, [markAllSeen]);

  async function togglePosted(review: ReviewRow) {
    setBusyId(review._id);
    try {
      await setFeatured({ reviewId: review._id, featured: !review.featured });
      toast.success(
        review.featured
          ? `${review.guestName}'s review is hidden from the homepage.`
          : `${review.guestName}'s review is now posted on the homepage.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the review.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setBusyId(pendingDelete._id);
    try {
      await removeReview({ reviewId: pendingDelete._id });
      toast.success(`${pendingDelete.guestName}'s review was deleted.`);
      setPendingDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete the review.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Guest Reviews
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Reviews guests left after their trips. Tap the eye icon to show a
            review in the Adventurers&apos; Reviews on the homepage, or delete
            one you do not want to keep.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
            {rows.length} review{rows.length === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            {posted} on homepage
          </span>
        </div>
      </div>

      {reviews === undefined ? (
        <div className="flex items-center gap-2 rounded-2xl border border-sky-100 bg-white px-4 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading reviews…
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-sky-100 bg-white px-4 py-12 text-center">
          <div className="mx-auto grid size-11 place-items-center rounded-full bg-slate-100 text-slate-400">
            <MessageSquare className="size-5" />
          </div>
          <p className="mt-3 text-[13px] font-semibold text-slate-900">
            No reviews yet
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            When you mark a booking as complete, the guest is invited to review
            the experience and it appears here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-sky-50 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
          {rows.map((review) => (
            <li key={review._id} className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <GuestAvatar
                    name={review.guestName}
                    image={review.guestImage}
                    className="size-9 text-[12px]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-slate-900">
                      {review.guestName}
                    </p>
                    <p className="truncate text-[11.5px] text-slate-500">
                      {review.tourName} · {reviewDate(review.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      review.featured
                        ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-700"
                        : "rounded-full bg-slate-100 px-2.5 py-1 text-[10.5px] font-semibold text-slate-600"
                    }
                  >
                    {review.featured ? "Posted on homepage" : "Hidden"}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busyId === review._id}
                    onClick={() => void togglePosted(review)}
                    aria-pressed={review.featured}
                    title={
                      review.featured
                        ? "Hide this review from the homepage"
                        : "Show this review on the homepage"
                    }
                    className="h-9 gap-1.5 rounded-full px-3.5 text-[12px]"
                  >
                    {busyId === review._id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : review.featured ? (
                      <EyeOff className="size-3.5" />
                    ) : (
                      <Eye className="size-3.5" />
                    )}
                    {review.featured ? "Hide" : "Show"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busyId === review._id}
                    onClick={() => setPendingDelete(review)}
                    className="h-9 gap-1.5 rounded-full px-3.5 text-[12px] text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={
                      star <= review.rating
                        ? "size-3.5 fill-amber-400 text-amber-400"
                        : "size-3.5 text-slate-300"
                    }
                  />
                ))}
                <span className="ml-1 text-[11px] font-medium text-slate-500">
                  {review.rating} of 5
                </span>
              </div>

              <p className="text-[12.5px] leading-6 text-slate-700">
                {review.message}
              </p>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `${pendingDelete.guestName}'s review of ${pendingDelete.tourName} is removed permanently, including from the homepage.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void confirmDelete()}
              className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
            >
              Delete review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
