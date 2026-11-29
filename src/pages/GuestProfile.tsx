import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ChristmasGarland,
  FestivePanel,
  FestivePill,
  GlowLights,
  Holly,
  LightStrip,
  Sparkles,
  Wreath,
} from "@/components/christmas";
import {
  User,
  LayoutDashboard,
  Bot,
  CalendarDays,
  History,
  Receipt,
  Bell,
  MessageSquare,
  Shield,
  LogOut,
  Menu,
  MapPin,
  Home,
  ArrowRight,
} from "lucide-react";
import { ADMIN_EMAIL } from "@/convex/config";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import type { ReactNode } from "react";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/profile", icon: LayoutDashboard },
  { label: "My Profile", href: "/profile/my-profile", icon: User },
  { label: "My Bookings", href: "/profile/bookings", icon: CalendarDays },
  { label: "Go to Homepage", href: "/", icon: Home },
  { label: "Booking History", href: "/profile/history", icon: History },
  { label: "Payment Records", href: "/profile/payments", icon: Receipt },
  { label: "Notifications", href: "/profile/notifications", icon: Bell },
  { label: "Customer Support", href: "/profile/chat", icon: MessageSquare },
  { label: "Settings", href: "/profile/settings", icon: Shield },
  { label: "Admin Portal", href: "/admin", icon: Bot },
  { label: "Log Out", href: "/", icon: LogOut },
];

function LogOutButton({
  onLogOut,
  onDark = false,
}: {
  onLogOut: () => Promise<void>;
  onDark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
            onDark
              ? "text-rose-50 hover:bg-white/10 hover:text-white"
              : "text-destructive hover:bg-destructive/10",
          )}
        >
          <LogOut className="size-4 shrink-0" />
          Log Out
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Log out of your guest account?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to view your bookings, payments, and
            messages. Your reservations stay saved to your account.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Stay signed in</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              setBusy(true);
              void onLogOut().finally(() => {
                setBusy(false);
                setOpen(false);
              });
            }}
          >
            {busy ? "Signing out…" : "Log out"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function initials(name?: string | null, email?: string | null) {
  const source = name?.trim() || email?.split("@")[0] || "Traveller";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function AccountBadge({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "emerald" | "amber" | "slate";
}) {
  const colors = {
    emerald: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-700 border-amber-500/20",
    slate: "bg-muted text-muted-foreground border-border/70",
  };

  return (
    <span
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
        colors[tone],
      )}
    >
      {label}: {value}
    </span>
  );
}

function GuestDashboard({
  account,
  displayName,
}: {
  account: NonNullable<ReturnType<typeof useAuth>["user"]>;
  displayName: string;
}) {
  const unreadSupport = useQuery(api.chat.unreadForGuest) ?? 0;
  const bookings = useQuery(api.bookings.listMine);
  const hasNoBookings = bookings !== undefined && bookings.length === 0;
  const roleLabel = account.role ?? "Guest";
  const emailStatus = account.emailVerificationTime
    ? "Verified"
    : "Pending verification";

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <FestivePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-rose-100/85">
              Your trips, payments and messages in one place.
            </p>
          </div>
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11.5px] font-semibold text-amber-100">
            {bookings === undefined
              ? "Loading trips…"
              : `${bookings.length} ${bookings.length === 1 ? "trip" : "trips"}`}
          </span>
        </div>
      </FestivePanel>

      {/* No bookings yet — sits right below the welcome bar */}
      {hasNoBookings && (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-primary/30 bg-primary/5 px-5 py-6 text-center sm:flex-row sm:justify-between sm:text-left">
          <p className="text-[13.5px] font-medium text-foreground">
            No bookings yet? Click Browse Tour Offer.
          </p>
          <Button
            asChild
            className="h-10 w-full shrink-0 rounded-full px-5 text-[12.5px] sm:w-auto"
          >
            <Link to="/#tours">Browse Tour Offer</Link>
          </Button>
        </section>
      )}

      {/* Account snapshot */}
      <section className="rounded-2xl border border-border/70 bg-card/95 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[10.5px] font-semibold tracking-[0.18em] uppercase text-primary">
                Guest Account
              </p>
              <p className="mt-1 text-lg font-semibold tracking-tight">
                {displayName}
              </p>
              {account.email && (
                <p className="text-sm text-muted-foreground">{account.email}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-xs">
            <AccountBadge
              label="Email status"
              value={emailStatus}
              tone={
                account.emailVerificationTime
                  ? ("emerald" as const)
                  : ("amber" as const)
              }
            />
            <AccountBadge label="Account role" value={roleLabel} tone="slate" />
          </div>
        </div>

        {account.email && (
          <div className="mt-4 rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
            Signed in as {account.email}. This account was created with a Gmail
            address and a password you chose during registration.
          </div>
        )}

        {account.image ? (
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-border/70 bg-muted/30 p-3">
            <img
              alt={displayName}
              className="size-10 rounded-full object-cover"
              src={account.image}
            />
            <span className="text-sm text-muted-foreground">
              Profile photo is set. You can update it from profile settings.
            </span>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-border/70 bg-muted/30 p-3">
            <p className="text-xs text-muted-foreground">
              No profile photo yet. Add one from profile settings if you like.
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              It will also appear on the homepage and in chat once it is saved.
            </p>
          </div>
        )}
      </section>

      {/* Quick links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <GuestStatsCard label="My Bookings" href="/profile/bookings">
          <span className="text-sm text-muted-foreground">
            Active and upcoming trips.
          </span>
        </GuestStatsCard>
        <GuestStatsCard label="Payment Records" href="/profile/payments">
          <span className="text-sm text-muted-foreground">
            Receipts and balances.
          </span>
        </GuestStatsCard>
        <GuestStatsCard label="Notifications" href="/profile/notifications">
          <span className="text-sm text-muted-foreground">
            Messages from the team.
          </span>
        </GuestStatsCard>
        <GuestStatsCard label="Customer Support" href="/profile/chat">
          {unreadSupport > 0 ? (
            <span className="text-sm font-medium text-primary">
              {unreadSupport} new {unreadSupport === 1 ? "reply" : "replies"}{" "}
              <span className="font-normal text-muted-foreground">
                from the team.
              </span>
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">
              Talk to customer service.
            </span>
          )}
        </GuestStatsCard>
        <GuestStatsCard label="Booking History" href="/profile/history">
          <span className="text-sm text-muted-foreground">
            Past trips and completed itineraries.
          </span>
        </GuestStatsCard>
        <GuestStatsCard label="Settings" href="/profile/settings">
          <span className="text-sm text-muted-foreground">
            Account details, password, and security.
          </span>
        </GuestStatsCard>
      </div>
    </div>
  );
}

function GuestProfileContent() {
  const { user, isLoading, signOut } = useAuth();
  const unreadSupport = useQuery(api.chat.unreadForGuest) ?? 0;
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    if (!isLoading && !user) {
      const returnTo = location.pathname + location.search;
      navigate(`/auth?returnTo=${encodeURIComponent(returnTo)}`, {
        replace: true,
      });
    }
  }, [isLoading, user, navigate, location.pathname, location.search]);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background">
        <div className="h-9 w-9 animate-pulse rounded-full border border-border/70" />
        <p className="mt-3 text-sm text-muted-foreground">Loading profile…</p>
      </div>
    );
  }

  const name = user?.name?.trim() || null;
  const displayName = name || user?.email?.split("@")[0] || "Traveller";
  const heroName = name || user?.email || "Guest";
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
  const visibleNav = NAV_ITEMS.filter(
    (item) => item.label !== "Admin Portal" || isAdmin,
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open menu"
              className="shrink-0 lg:hidden"
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-5" />
              <span className="sr-only">Open menu</span>
            </Button>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex items-center gap-1.5 truncate text-sm font-semibold tracking-tight">
                Guest Profile
                <Holly className="size-4 shrink-0" />
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {name ? (
              <span className="hidden max-w-[10rem] truncate text-sm font-medium lg:block">
                {name}
              </span>
            ) : null}
            <Link
              to="/"
              className="hidden items-center gap-1.5 rounded-full border border-border/70 px-3 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-primary sm:inline-flex"
            >
              <Home className="size-3.5" />
              <span className="hidden md:inline">Website</span>
            </Link>
            <Link
              to="/book"
              aria-label="Book a tour"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-2 text-[11.5px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 sm:py-1.5"
            >
              <span className="hidden sm:inline">Book a Tour</span>
              <ArrowRight className="size-3.5" />
            </Link>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-[1px] ring-primary/20 overflow-hidden">
              {user?.image ? (
                <img
                  alt={user.name || `${user.email} avatar`}
                  className="size-full object-cover"
                  src={user.image}
                />
              ) : (
                <span className="text-xs font-semibold">
                  {initials(name, user?.email)}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border/70 bg-card/95 lg:flex lg:flex-col lg:pt-5 lg:pl-3">
          <div className="flex items-center gap-2 px-2">
            <span className="text-sm font-semibold tracking-tight">Menu</span>
          </div>

          <div className="mx-2 mt-3 rounded-xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 via-white to-rose-50 px-3 py-2.5">
            <LightStrip className="mb-2" />
            <p className="text-[11.5px] leading-5 font-semibold text-emerald-800">
              Merry Christmas, {displayName.split(" ")[0]}!
            </p>
            <p className="mt-0.5 text-[10.5px] leading-4 text-muted-foreground">
              Holiday tours are open — treat yourself to Cebu.
            </p>
          </div>

          <ScrollArea className="min-h-0 flex-1">
            <nav className="flex flex-col gap-0.5 px-1" aria-label="Profile">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const isLogout = item.label === "Log Out";

                if (isLogout) {
                  return (
                    <div key={item.label} className="mt-4 flex flex-col">
                      <Separator className="my-2" />
                      <LogOutButton
                        onLogOut={async () => {
                          await signOut();
                          navigate("/", { replace: true });
                        }}
                      />
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.label}
                    to={item.href}
                    end={item.href === "/profile" || item.href === "/"}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                    {item.href === "/profile/chat" && unreadSupport > 0 && (
                      <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-[#7a0f1c]">
                        {unreadSupport}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </ScrollArea>
        </aside>

        {/* Mobile sheet sidebar */}
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent
            side="left"
            className="w-72 max-w-[calc(100vw-1.5rem)] overflow-hidden border-r border-white/15 bg-gradient-to-b from-[#8b0f20] via-[#7a0f1c] to-[#4a0611] text-white shadow-xl sm:w-64"
          >
            {/* Christmas dressing — lights and sparkles, no snowfall. */}
            <GlowLights count={12} />
            <Sparkles count={8} />
            <ChristmasGarland />

            <SheetHeader className="relative pb-2">
              <SheetTitle className="flex items-center gap-2 text-base font-semibold text-white">
                Guest Menu
              </SheetTitle>
            </SheetHeader>

            <div className="relative mx-2 mb-2 overflow-hidden rounded-xl border border-white/25 bg-white/10 px-3 py-2.5 backdrop-blur-sm">
              <LightStrip className="mb-2" />
              <p className="text-[11.5px] leading-5 font-semibold text-amber-100">
                Merry Christmas, {displayName.split(" ")[0]}!
              </p>
            </div>

            <ScrollArea className="relative min-h-0 flex-1 overflow-y-auto py-2">
              <nav className="flex flex-col gap-0.5 px-1" aria-label="Profile">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const isLogout = item.label === "Log Out";

                  if (isLogout) {
                    return (
                      <div key={item.label} className="mt-4 flex flex-col">
                        <Separator className="my-2 bg-white/20" />
                        <LogOutButton
                          onDark
                          onLogOut={async () => {
                            setMenuOpen(false);
                            await signOut();
                            navigate("/", { replace: true });
                          }}
                        />
                      </div>
                    );
                  }

                  return (
                    <NavLink
                      key={item.label}
                      to={item.href}
                      end={item.href === "/profile" || item.href === "/"}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-rose-50/90 hover:bg-white/10 hover:text-white"
                    >
                      <Icon className="size-4 shrink-0" />
                      {item.label}
                      {item.href === "/profile/chat" && unreadSupport > 0 && (
                        <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-[#7a0f1c]">
                          {unreadSupport}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* Main content area */}
        <main className="flex flex-1 flex-col lg:pl-0">
          {/* Hero greeting */}
          <section className="christmas-frost relative overflow-hidden border-b border-border/70 bg-card/95 backdrop-blur-sm">
            <Wreath className="pointer-events-none absolute top-1/2 -right-8 hidden size-32 -translate-y-1/2 opacity-60 sm:block lg:right-2" />
            <div className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <div className="flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <FestivePill className="mb-3">
                    Merry Christmas · {heroName.split(" ")[0]}, welcome back
                  </FestivePill>
                  <p className="text-[10.5px] font-semibold tracking-[0.2em] uppercase text-primary">
                    {heroName.split(" ")[0]}, welcome back
                  </p>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                    Hello, {displayName}
                  </h1>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Here is your trip overview and account quick links.
                  </p>
                </div>

                {user?.email && (
                  <div className="flex max-w-full min-w-0 items-center gap-2 rounded-full border border-border/70 bg-muted/40 px-3.5 py-2 text-xs text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0 text-primary" />
                    <span className="truncate">{user.email}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Page body */}
          <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            {location.pathname === "/profile" ? (
              <GuestDashboard account={user} displayName={displayName} />
            ) : (
              <Outlet />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function GuestStatsCard({
  label,
  href,
  children,
}: {
  label: string;
  href: string;
  children: ReactNode;
}) {
  return (
    <NavLink
      to={href}
      className="group flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/95 p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold tracking-tight">{label}</span>
      </div>
      <div className="pr-1">{children}</div>
      <p className="text-[11px] font-medium text-primary opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0">
        Open section
      </p>
    </NavLink>
  );
}

export { GuestProfileContent };

export default function GuestProfile() {
  return <GuestProfileContent />;
}
