import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, Loader2, PartyPopper, Star } from "lucide-react";
import { toast } from "sonner";

/**
 * Shown on a completed booking: congratulates the guest on finishing the trip
 * and invites them to review their experience with Cosmos Compass Adventure
 * Philippines. One review per booking; the admin decides what reaches the
 * homepage.
 */
export function ReviewPrompt({
  bookingId,
  tourName,
  reviewed,
}: {
  bookingId: Id<"bookings">;
  tourName: string;
  reviewed: boolean;
}) {
  const submitReview = useMutation(api.reviews.create);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (reviewed || sent) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
        <div>
          <p className="text-[13px] font-semibold text-emerald-900">
            Thank you for your review
          </p>
          <p className="mt-1 text-[12px] leading-6 text-emerald-800/90">
            Your review will appear in the Adventurers&apos; Reviews on our
            homepage shortly. Until next time — adventure awaits!
          </p>
        </div>
      </div>
    );
  }

  async function handleSubmit() {
    if (rating === 0) {
      toast.error("Pick a star rating first — it only takes a tap.");
      return;
    }
    if (message.trim().length < 5) {
      toast.error("Please share a few words about your experience.");
      return;
    }
    setBusy(true);
    try {
      await submitReview({ bookingId, rating, message: message.trim() });
      setSent(true);
      toast.success("Review sent. Thank you for travelling with us!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not send your review.",
      );
    } finally {
      setBusy(false);
    }
  }

  const activeStars = hovered || rating;

  return (
    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-rose-50/60 p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
          <PartyPopper className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold text-slate-900">
            Adventure complete — you did it!
          </p>
          <p className="mt-1 text-[12.5px] leading-6 text-slate-700">
            You finished the {tourName} adventure. Thank you for exploring with
            Cosmos Compass Adventure Philippines. Would you share how it went?
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            disabled={busy}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            aria-pressed={rating === star}
            className="rounded-md p-0.5 transition-transform hover:scale-110 disabled:opacity-60"
          >
            <Star
              className={
                star <= activeStars
                  ? "size-6 fill-amber-400 text-amber-400"
                  : "size-6 text-amber-300"
              }
            />
          </button>
        ))}
        <span className="ml-1 text-[11.5px] font-medium text-slate-500">
          {rating > 0
            ? `${rating} of 5 stars`
            : "Tap a star to rate your trip"}
        </span>
      </div>

      <Textarea
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        rows={3}
        maxLength={1200}
        disabled={busy}
        placeholder="What did you enjoy most? Any tips for future adventurers?"
        className="mt-3 bg-white text-[12.5px]"
      />

      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={busy}
          className="h-9 gap-2 rounded-full px-4 text-[12.5px]"
        >
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : null}
          Send review
        </Button>
      </div>
    </div>
  );
}
