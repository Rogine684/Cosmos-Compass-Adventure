import { useQuery, useMutation } from "convex/react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FestivePanel } from "@/components/christmas";
import {
  Bell,
  MessageSquare,
  CalendarDays,
  Clock3,
  Loader2,
  AlertCircle,
  Info,
} from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { EnableAlertsButton } from "@/components/enable-alerts-button";

function NotificationIcon({ type }: { type: string }) {
  if (
    type.includes("booking") ||
    type.includes("trip") ||
    type.includes("confirmation")
  ) {
    return <CalendarDays className="size-4 text-primary" />;
  }
  if (
    type.includes("payment") ||
    type.includes("receipt") ||
    type.includes("balance")
  ) {
    return <CreditCardIcon className="size-4 text-primary" />;
  }
  if (
    type.includes("message") ||
    type.includes("reply") ||
    type.includes("support")
  ) {
    return <MessageSquare className="size-4 text-primary" />;
  }
  if (
    type.includes("reminder") ||
    type.includes("departure") ||
    type.includes("day")
  ) {
    return <Clock3 className="size-4 text-primary" />;
  }
  if (
    type.includes("update") ||
    type.includes("change") ||
    type.includes("status")
  ) {
    return <AlertCircle className="size-4 text-primary" />;
  }
  return <Bell className="size-4 text-primary" />;
}

function CreditCardIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  );
}

type NotificationRow = {
  _id: Id<"notifications">;
  type: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: number;
};

function NotificationCard({
  notification,
  onToggle,
  toggling,
}: {
  notification: NotificationRow;
  onToggle: () => void;
  toggling: boolean;
}) {
  const time = new Date(notification.createdAt).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-card/95 p-4 shadow-sm transition-colors hover:border-primary/20">
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
            notification.read
              ? "bg-muted/70 text-muted-foreground"
              : "bg-primary/10 text-primary ring-[1px] ring-primary/20"
          }`}
        >
          <NotificationIcon type={notification.type} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold tracking-tight">
              {notification.title}
            </p>
            {!notification.read && (
              <span className="shrink-0 rounded-full bg-primary text-primary-foreground grid size-1.5 place-items-center" />
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
            {notification.body}
          </p>
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">{time}</p>
        </div>
      </div>
      {notification.link && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="text-[11.5px] h-7 px-3"
            asChild
          >
            <a href={notification.link}>View details</a>
          </Button>
        </div>
      )}
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="text-[11px] h-7 px-3 text-muted-foreground"
          onClick={onToggle}
          disabled={toggling}
        >
          {toggling ? <Loader2 className="size-3.5 animate-spin mr-1" /> : null}
          {notification.read ? "Mark unread" : "Mark as read"}
        </Button>
      </div>
    </article>
  );
}

export default function Notifications() {
  const notifications = useQuery(api.notifications.listMine);
  const markRead = useMutation(api.notifications.markRead);
  const markUnread = useMutation(api.notifications.markUnread);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const rows = (notifications ?? []) as NotificationRow[];
  const unread = rows.filter((n) => !n.read);
  const read = rows.filter((n) => n.read);
  const total = rows.length;
  const unreadCount = unread.length;

  async function toggleReadById(
    id: Id<"notifications">,
    currentlyRead: boolean,
  ) {
    setTogglingId(id);
    try {
      if (currentlyRead) {
        await markUnread({ id });
      } else {
        await markRead({ id });
      }
    } finally {
      setTogglingId(null);
    }
  }

  async function markAllRead() {
    await Promise.all(
      unread.map((notification) => markRead({ id: notification._id })),
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <FestivePanel>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-rose-100/85">
              Messages from the Cosmos Compass Adventure Philippines team.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unread.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-white/40 bg-white/10 text-[12px] text-white hover:bg-white/20 hover:text-white"
                onClick={markAllRead}
              >
                <CheckCheckIcon className="size-3.5" />
                Mark all read
              </Button>
            )}
            <EnableAlertsButton className="h-8 gap-2 border-white/40 bg-white/10 text-[12px] text-white hover:bg-white/20 hover:text-white" />
          </div>
        </div>
      </FestivePanel>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="flex items-center gap-3 text-sm">
            <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bell className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{unreadCount} unread</p>
              <p className="text-[11.5px] text-muted-foreground">
                {total} notification{total === 1 ? "" : "s"} total
              </p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-muted/30">
          <CardContent className="flex items-center gap-3 text-sm">
            <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Info className="size-4" />
            </div>
            <p className="text-[11.5px] text-muted-foreground">
              Notifications appear here after bookings, payments, or team
              messages.
            </p>
          </CardContent>
        </Card>
      </div>

      {rows.length === 0 ? (
        <Card className="overflow-hidden rounded-2xl border border-border/70 bg-card/95 p-6 text-center sm:p-8">
          <div className="bg-muted text-muted-foreground mx-auto grid size-11 place-items-center rounded-full">
            <Bell className="size-5" />
          </div>
          <h3 className="mt-3 text-[14px] font-semibold">
            No notifications yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
            You will see booking updates, payment reminders, and messages here
            once they are sent.
          </p>
        </Card>
      ) : (
        <Card>
          <CardContent className="space-y-3">
            {unread.length > 0 && (
              <>
                <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-2">
                  New
                </p>
                {unread.map((notification) => (
                  <NotificationCard
                    key={notification._id}
                    notification={notification}
                    onToggle={() =>
                      toggleReadById(notification._id, notification.read)
                    }
                    toggling={togglingId === notification._id}
                  />
                ))}
              </>
            )}
            {read.length > 0 && (
              <>
                <Separator className="my-2" />
                <p className="text-[11.5px] font-semibold tracking-[0.18em] uppercase text-muted-foreground pt-2">
                  Read
                </p>
                {read.map((notification) => (
                  <NotificationCard
                    key={notification._id}
                    notification={notification}
                    onToggle={() =>
                      toggleReadById(notification._id, notification.read)
                    }
                    toggling={togglingId === notification._id}
                  />
                ))}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function CheckCheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 7 17l-5-5" />
      <path d="m22 10-7.5 7.5L13 16" />
    </svg>
  );
}
