import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router";
import {
  BellRing,
  CalendarHeart,
  Loader2,
  MessageCircleHeart,
  TicketCheck,
} from "lucide-react";
import { toast } from "sonner";
import { usePushAlerts } from "@/hooks/use-push-alerts";
import { useAuth } from "@/hooks/use-auth";
import { ADMIN_EMAIL } from "@/convex/config";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Dismissing the invite hides it for a week instead of nagging on every page. */
const SNOOZE_KEY = "cosmos-alert-invite-snoozed-until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;

function isSnoozed() {
  try {
    const until = Number(localStorage.getItem(SNOOZE_KEY) || 0);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

function snooze() {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {
    // Storage can be blocked; the dialog simply returns on the next visit.
  }
}

const PERKS = [
  {
    icon: TicketCheck,
    title: "Booking confirmed",
    copy: "The moment your seats are locked in, you are the first to know.",
  },
  {
    icon: CalendarHeart,
    title: "A reminder before you travel",
    copy: "A friendly nudge the afternoon before your trip, with your departure time.",
  },
  {
    icon: MessageCircleHeart,
    title: "Replies from our team",
    copy: "Every answer from Customer Support, delivered straight to your phone.",
  },
];

/**
 * Invites a signed-in guest to receive trip alerts. Browser permission prompts
 * only work from a tap, so this asks in plain words first and requests the
 * permission from the button. A device that already allowed notifications is
 * re-subscribed silently, which covers guests who opted in on an earlier visit.
 */
export function NotificationPrompt() {
  const { isAuthenticated, user } = useAuth();
  const { pathname } = useLocation();
  const isGuest =
    isAuthenticated &&
    !!user &&
    user.email?.toLowerCase() !== ADMIN_EMAIL &&
    !pathname.startsWith("/admin");

  const { status, busy, enable, sync } = usePushAlerts(isGuest);
  const [open, setOpen] = useState(false);

  // Returning guest with permission already granted: no prompt, just make sure
  // this device is on the list again (e.g. after clearing site data).
  useEffect(() => {
    if (!isGuest || status !== "granted") return;
    void sync();
  }, [isGuest, status, sync]);

  useEffect(() => {
    if (!isGuest || status !== "default" || open) return;
    if (isSnoozed()) return;

    // Let the page settle (and the launch screen finish) before interrupting.
    const timer = window.setTimeout(() => setOpen(true), 3500);
    return () => window.clearTimeout(timer);
  }, [isGuest, status, open]);

  const dismiss = useCallback(() => {
    snooze();
    setOpen(false);
  }, []);

  async function handleEnable() {
    const result = await enable();

    if (result === "subscribed") {
      setOpen(false);
      toast.success("Trip alerts are on", {
        description:
          "We will let you know when your booking is confirmed and the day before you travel.",
      });
      return;
    }

    // Blocked, unsupported or dismissed: stop asking for a while.
    setOpen(false);
    snooze();

    if (result === "denied") {
      toast("Alerts are blocked in this browser", {
        description:
          "You can allow notifications for this site in your browser settings anytime.",
      });
    }
  }

  if (!isGuest) return null;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss();
      }}
    >
      <DialogContent
        className="gap-0 overflow-hidden p-0 sm:max-w-md"
        showCloseButton={false}
      >
        <div className="relative bg-gradient-to-br from-primary via-primary to-cyan-500 px-6 pt-7 pb-8 text-center text-white">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/30">
            <BellRing className="size-7" />
          </div>
          <DialogHeader className="mt-4 gap-2">
            <DialogTitle className="text-xl leading-tight font-semibold text-white">
              Never miss a moment ✨
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-5 text-white/85">
              Turn on alerts and Cosmos Compass Adventure Philippines can reach
              you on this device — even when the app is closed.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 pt-5 pb-6">
          <ul className="space-y-3.5">
            {PERKS.map((perk) => (
              <li key={perk.title} className="flex gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <perk.icon className="size-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold">{perk.title}</p>
                  <p className="text-[12px] leading-5 text-muted-foreground">
                    {perk.copy}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 text-[11.5px] leading-4 text-muted-foreground">
            You can turn alerts off anytime in your browser settings.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <Button
              type="button"
              onClick={() => void handleEnable()}
              disabled={busy}
              className="h-11 w-full gap-2 text-[14px] font-semibold"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <BellRing className="size-4" />
              )}
              {busy ? "Turning on…" : "Turn on alerts"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={dismiss}
              className="h-10 w-full text-[13px] text-muted-foreground"
            >
              Not now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
