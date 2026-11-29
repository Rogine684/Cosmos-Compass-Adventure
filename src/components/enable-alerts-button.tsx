import { usePushAlerts } from "@/hooks/use-push-alerts";
import { BellRing, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * One-tap opt-in for notifications in the phone's notification panel. Hidden
 * once this device is subscribed (or when the browser cannot support it).
 */
export function EnableAlertsButton({ className }: { className?: string }) {
  const { status, busy, enable } = usePushAlerts(true);

  if (status === "subscribed" || status === "unsupported" || status === "denied") {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void enable()}
      disabled={busy}
      className={className ?? "gap-2 text-[12px]"}
    >
      {busy ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <BellRing className="size-3.5" />
      )}
      {busy ? "Turning on…" : "Turn on phone alerts"}
    </Button>
  );
}
