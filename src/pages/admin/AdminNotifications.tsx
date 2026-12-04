import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { longDate, peso, slotLabel } from "@/lib/format";
import { toast } from "sonner";
import { Bell, Loader2, Send } from "lucide-react";
import { EnableAlertsButton } from "@/components/enable-alerts-button";

function timeAgo(value: number) {
  const minutes = Math.floor((Date.now() - value) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function AdminNotifications() {
  const bookings = useQuery(api.adminSupport.recentBookings, { limit: 20 });
  const broadcast = useMutation(api.AdminBackend.broadcastNotification);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    if (!title.trim() || !body.trim()) {
      toast.error("Add a title and a message before sending.");
      return;
    }
    setBusy(true);
    try {
      const result = await broadcast({
        type: "announcement",
        title: title.trim(),
        body: body.trim(),
        link: "/profile/notifications",
      });
      toast.success(`Sent to ${result.sentTo} guest${result.sentTo === 1 ? "" : "s"}.`);
      setTitle("");
      setBody("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the announcement.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Notifications
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          New booking alerts and announcements to every registered guest.
        </p>
        <div className="mt-2">
          <EnableAlertsButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-sky-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-primary" />
              <h3 className="text-[13px] font-semibold text-slate-900">
                New booking notifications
              </h3>
            </div>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
              {bookings?.length ?? 0} recent
            </span>
          </div>

          {bookings === undefined ? (
            <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Loading…
            </div>
          ) : bookings.length === 0 ? (
            <p className="px-4 py-8 text-[12.5px] text-muted-foreground">
              No bookings yet. New reservations will appear here.
            </p>
          ) : (
            <ul className="divide-y divide-sky-50">
              {bookings.map((row) => (
                <li key={row.id} className="flex items-start gap-3 px-4 py-3.5">
                  <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-sky-50 text-primary">
                    <Bell className="size-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-slate-900">
                      {row.guestName} booked {row.tourName}
                    </p>
                    <p className="text-[11.5px] text-slate-600">
                      {row.reference} · {longDate(row.date)} at {slotLabel(row.slot)} ·{" "}
                      {row.guests} guest{row.guests === 1 ? "" : "s"} · {peso(row.total)}
                    </p>
                    {(row.pickup || row.dropoff) && (
                      <p className="mt-0.5 text-[11px] leading-5 text-slate-600">
                        {row.pickup && <>Pickup: {row.pickup}</>}
                        {row.pickup && row.dropoff && " · "}
                        {row.dropoff && <>Drop-off: {row.dropoff}</>}
                      </p>
                    )}
                    <p className="mt-0.5 text-[10.5px] text-slate-400">
                      {timeAgo(row.createdAt)} ·{" "}
                      {row.paymentChoice === "online" ? "Online payment" : "Pay on the day"}
                    </p>
                  </div>
                  {row.paymentStatus === "pending" && (
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                      Pending
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-semibold text-slate-900">
            Announce to all guests
          </h3>
          <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
            Appears in every guest&apos;s Notifications page.
          </p>

          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Schedule update"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                rows={4}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Write the announcement…"
              />
            </div>
            <Button
              type="button"
              onClick={() => void send()}
              disabled={busy}
              className="h-10 w-full gap-2 rounded-full text-[12.5px]"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Send announcement
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
