import { useMemo, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { tourAreaSlug } from "@/convex/tourCatalog";
import { useAuth } from "@/hooks/use-auth";
import { ADMIN_EMAIL } from "@/convex/config";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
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
import {
  Bell,
  BusFront,
  CalendarClock,
  CalendarDays,
  Users,
  ChevronLeft,
  ChevronRight,
  Fish,
  History,
  Home,
  Images,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Mountain,
  Palette,
  Palmtree,
  QrCode,
  Route,
  Star,
  Settings,
  ShieldCheck,
  Type,
  Waves,
} from "lucide-react";

type AdminNavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  end?: boolean;
};

type AdminNavGroup = {
  title: string;
  items: AdminNavItem[];
};

const TOUR_CATEGORIES: { slug: string; label: string; icon: typeof MapPin }[] = [
  { slug: "cebu-city", label: "Cebu City Tour", icon: MapPin },
  { slug: "moalboal", label: "Moalboal Tour", icon: Waves },
  { slug: "badian", label: "Badian Tour", icon: Mountain },
  { slug: "oslob", label: "Oslob Tour", icon: Fish },
  { slug: "bohol", label: "Bohol Tour", icon: Palmtree },
  { slug: "siquijor", label: "Siquijor Tour", icon: Waves },
  { slug: "negros", label: "Negros Tour", icon: Mountain },
  { slug: "combo-package", label: "Combo Tour Package", icon: Route },
];

const ADMIN_CATEGORY_PAGE_TITLES: Record<string, string> = {
  "cebu-city": "Cebu City Tour Management",
  "moalboal": "Moalboal Tour Management",
  "badian": "Badian Tour Management",
  "oslob": "Oslob Tour Management",
  "bohol": "Bohol Tour Management",
  "siquijor": "Siquijor Tour Management",
  "negros": "Negros Tour Management",
  "combo-package": "Combo Tour Package Management",
};

const NAV_GROUPS: AdminNavGroup[] = [
  {
    title: "Main",
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, end: true },
      { label: "Booking", href: "/admin/bookings", icon: CalendarDays },
      { label: "Upcoming Trips", href: "/admin/upcoming-trips", icon: CalendarClock },
      { label: "Transaction History", href: "/admin/transaction-history", icon: History },
    ],
  },
  {
    title: "Tour Management",
    items: [
      {
        label: "Tour Title",
        href: "/admin/tours",
        icon: ListChecks,
        end: true,
      },
      ...TOUR_CATEGORIES.map((item) => ({
        label: item.label,
        href: `/admin/tours/${item.slug}/manage`,
        icon: item.icon,
      })),
    ],
  },
  {
    title: "Administration",
    items: [
      { label: "Online Payment", href: "/admin/payments", icon: QrCode },
      { label: "Customer Support", href: "/admin/chat", icon: MessageSquare },
      { label: "Notifications", href: "/admin/notifications", icon: Bell },
      { label: "Website Content", href: "/admin/content", icon: Type },
      { label: "Logo Management", href: "/admin/logo", icon: Palette },
      { label: "Slideshow Editor", href: "/admin/slideshow", icon: Images },
      { label: "Settings", href: "/admin/settings", icon: Settings },
      { label: "Guest Control", href: "/admin/guests", icon: Users },
      { label: "Guest Reviews", href: "/admin/reviews", icon: Star },
      { label: "Back to Homepage", href: "/", icon: Home, end: true },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/bookings": "Booking",
  "/admin/upcoming-trips": "Upcoming Trips",
  "/admin/transaction-history": "Transaction History",
  "/admin/guests": "Guest Control",
  "/admin/reviews": "Guest Reviews",
  "/admin/tours": "Tour Title",
  ...ADMIN_CATEGORY_PAGE_TITLES,
  "/admin/payments": "Online Payment",
  "/admin/chat": "Customer Support",
  "/admin/notifications": "Notifications",
  "/admin/content": "Website Content",
  "/admin/logo": "Logo Management",
  "/admin/slideshow": "Slideshow Editor",
  "/admin/settings": "Settings",
};

const TOUR_ICONS: Record<
  string,
  React.ComponentType<React.SVGProps<SVGSVGElement>>
> = {
  "cebu-city": MapPin,
  moalboal: Waves,
  badian: Mountain,
  oslob: Fish,
  bohol: Palmtree,
  siquijor: Waves,
  negros: Mountain,
  "combo-package": Route,
  "private-transport": BusFront,
};

function navItemClass(isActive: boolean, collapsed: boolean) {
  return cn(
    "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors",
    collapsed ? "justify-center px-0" : "",
    isActive
      ? "bg-gradient-to-r from-[#0b6f9e] to-[#12a5b8] text-white shadow-sm"
      : "text-slate-700 hover:bg-sky-50 hover:text-primary",
  );
}

function AdminNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const tours = useQuery(api.tours.list);

  // Tour links come from the database, so a tour added in the admin portal
  // gets its own sidebar entry and editor page automatically.
  const groups = useMemo(
    () =>
      NAV_GROUPS.map((group) => {
        if (group.title !== "Tour Management") return group;

        // The fixed area links above already cover the bundled catalog, so only
        // add a sidebar entry for an area that is not listed yet. Without this
        // every area showed up twice.
        const items = [...group.items];
        const seen = new Set(items.map((item) => item.href));
        const catalogSlugs = new Set(["cebu-city", "moalboal", "badian", "oslob", "bohol", "siquijor", "negros", "combo-package"]);
        for (const tour of tours ?? []) {
          // Skip catalog tours that already have sidebar entries
          if (catalogSlugs.has(tour.slug)) continue;
          // The category may be a free-text label ("City Tour/ Heritage") or
          // blank, neither of which is a usable URL segment. Resolve it to the
          // area slug so the link opens the right category page.
          const area = tourAreaSlug(tour) ?? tour.slug;
          const href = `/admin/tours/${area}/manage`;
          if (seen.has(href)) continue;
          seen.add(href);
          items.push({
            label: tour.shortName || tour.name,
            href,
            icon: TOUR_ICONS[tour.slug] ?? MapPin,
          });
        }

        return { ...group, items };
      }),
    [tours],
  );

  return (
    <nav className="flex flex-col gap-6" aria-label="Admin">
      {groups.map((group) => (
        <div key={group.title}>
          {!collapsed && (
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
              {group.title}
            </p>
          )}
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.end}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    navItemClass(isActive, collapsed)
                  }
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
            {group.title === "Administration" && (
              <AdminLogOut collapsed={collapsed} onDone={onNavigate} />
            )}
          </div>
        </div>
      ))}
    </nav>
  );
}

function AdminLogOut({
  collapsed = false,
  onDone,
}: {
  collapsed?: boolean;
  onDone?: () => void;
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          title={collapsed ? "Logout" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50",
            collapsed ? "justify-center px-0" : "",
          )}
        >
          <LogOut className="size-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Log out of the admin portal?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to manage bookings, payments, and
            guest conversations.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Stay signed in</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              setBusy(true);
              void signOut().finally(() => {
                setBusy(false);
                onDone?.();
                navigate("/", { replace: true });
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

function AccessDenied() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-sky-50/60 p-6">
      <div className="w-full max-w-md rounded-2xl border border-border/70 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldCheck className="size-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
          Administrator access only
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The account you are signed in with does not have access to the
          operations console. Admin data is also blocked on the server, so
          opening this URL directly will not expose guest or booking records.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Button asChild className="h-10 rounded-full">
            <NavLink to="/profile">Back to my profile</NavLink>
          </Button>
          <Button asChild variant="ghost" className="h-10 rounded-full">
            <NavLink to="/">Back to the website</NavLink>
          </Button>
        </div>
      </div>
    </main>
  );
}

export function AdminPage() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const tours = useQuery(api.tours.list);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-sky-50/60">
        <p className="text-sm text-muted-foreground">Loading admin portal…</p>
      </main>
    );
  }

  if (!isAdmin) {
    return <AccessDenied />;
  }

  // "/admin/tours/moalboal/manage" -> "moalboal"
  const tourSlug = /^\/admin\/tours\/([^/]+)/.exec(location.pathname)?.[1];
  const tourTitle = tourSlug
    ? tours?.find((tour) => tour.slug === tourSlug)?.name
    : undefined;
  const title =
    tourTitle ??
    PAGE_TITLES[`/admin/tours/${tourSlug ?? ""}`] ??
    PAGE_TITLES[location.pathname] ??
    "Admin";

  return (
    <div className="min-h-screen bg-sky-50/60 text-slate-900">
      <div className="flex min-h-screen">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sky-100 bg-white transition-[width] duration-200 lg:flex",
            collapsed ? "w-[4.75rem]" : "w-64",
          )}
        >
          <div
            className={cn(
              "flex h-16 items-center gap-2.5 border-b border-sky-100 px-4",
              collapsed ? "justify-center px-0" : "",
            )}
          >
            <BrandLogo className="size-9 shrink-0" />
            {!collapsed && (
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold tracking-tight">
                  Cosmos Compass
                </span>
                <span className="block text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
                  Admin Portal
                </span>
              </span>
            )}
          </div>

          <ScrollArea className="min-h-0 flex-1 px-3 py-4">
            <AdminNav collapsed={collapsed} />
          </ScrollArea>

          <div className="border-t border-sky-100 px-3 py-3">
            <button
              type="button"
              onClick={() => setCollapsed((value) => !value)}
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12.5px] font-medium text-slate-500 transition-colors hover:bg-sky-50 hover:text-primary"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="mx-auto size-4" />
              ) : (
                <>
                  <ChevronLeft className="size-4" />
                  <span>Collapse menu</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Mobile sidebar */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-72 bg-white p-0">
            <div className="flex h-16 items-center gap-2.5 border-b border-sky-100 px-4">
              <BrandLogo className="size-9" />
              <SheetTitle className="text-[13px] font-semibold tracking-tight">
                Cosmos Compass Admin
              </SheetTitle>
            </div>
            <ScrollArea className="h-[calc(100dvh-4rem)] px-3 py-4">
              <AdminNav onNavigate={() => setMobileOpen(false)} />
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-sky-100 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open admin menu"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="size-5" />
              </Button>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
                  Cosmos Compass Adventure Philippines
                </p>
                <h1 className="truncate text-[15px] font-semibold tracking-tight text-slate-900">
                  {title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 sm:inline">
                Administrator
              </span>
              <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] text-[11px] font-semibold text-white">
                {user?.email?.slice(0, 1).toUpperCase() ?? "A"}
              </span>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8">
            <div className="mx-auto w-full max-w-6xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default AdminPage;
