import { useState } from "react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import {
  ChristmasGarland,
  FestivePill,
  GiftPile,
  GlowLights,
  HollyDivider,
  SantaHat,
  Sparkles,
} from "@/components/christmas";
import { initials } from "@/lib/format";
import { ADMIN_EMAIL } from "@/convex/config";
import { useAuth } from "@/hooks/use-auth";
import { useInstallState } from "@/hooks/use-install-state";
import { useSite } from "@/hooks/use-site";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { contactChannels } from "@/lib/contact";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  CreditCard,
  History,
  LifeBuoy,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Settings,
  Shield,
  Smartphone,
  User,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

export function CompassMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r="15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        opacity="0.45"
      />
      <path
        d="M20 4l3.6 12.4L36 20l-12.4 3.6L20 36l-3.6-12.4L4 20l12.4-3.6L20 4z"
        fill="currentColor"
      />
      <circle
        cx="20"
        cy="20"
        r="2.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function Brand({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const site = useSite();

  return (
    <Link
      to="/"
      className={cn("group flex min-w-0 items-center gap-2.5", className)}
      aria-label="Cosmos Compass Adventure Philippines — home"
    >
      <span className="relative shrink-0">
        <BrandLogo
          className={
            site.logoUrl
              ? "max-h-11 max-w-[min(60vw,220px)]"
              : "size-9 sm:size-10"
          }
        />
        <SantaHat className="christmas-sway pointer-events-none absolute -top-4 -right-3 w-7 rotate-12 drop-shadow-sm sm:w-8" />
      </span>
      {!site.logoUrl && (
        <span className="min-w-0 leading-none">
          <span className="block truncate text-[13.5px] font-semibold tracking-tight text-foreground sm:text-[15px]">
            {site.logoText || "Cosmos Compass"}
          </span>
          <span className="mt-1 hidden text-[9px] font-semibold tracking-[0.22em] text-muted-foreground uppercase sm:block">
            {compact ? "Adventure Ph" : "Adventure Philippines"}
          </span>
        </span>
      )}
    </Link>
  );
}

const PUBLIC_NAV = [
  { label: "Home", href: "/" },
  { label: "Tours", href: "/#tours" },
  { label: "Contact", href: "/#contact" },
];

export function SiteHeader() {
  // Inside the installed app the invite is pointless — and confusing — so it
  // disappears instead of asking a guest to install what they already have.
  // On a preview or local address there is no install at all: an app made there
  // dies with the preview, so we never offer it.
  const { installed, installable } = useInstallState();

  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/90 backdrop-blur-md supports-[backdrop-filter]:bg-white/80">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-[repeating-linear-gradient(90deg,#dc2626_0_12px,#ffffff_12px_24px,#15803d_24px_36px,#ffffff_36px_48px)] opacity-70"
      />
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-2 px-4 sm:h-18 sm:gap-4 sm:px-8">
        <Brand className="min-w-0" />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {PUBLIC_NAV.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className="rounded-full px-3.5 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-sky-50 hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Guests arriving from Facebook have no QR card in hand: keep a
              one-tap route to the install page in the header at every size. */}
          {!installed && installable && (
            <Link
              to="/install"
              className="flex h-10 items-center gap-1.5 rounded-full bg-[#f7e9e7] px-2.5 text-[12.5px] font-semibold text-[#8b0f20] ring-1 ring-[#ecd3d0] transition-colors hover:bg-[#f2dcd8] sm:px-3.5"
            >
              <Smartphone className="size-3.5 shrink-0" />
              <span className="whitespace-nowrap">Install App</span>
            </Link>
          )}

          <Button
            asChild
            className="hidden h-10 gap-1.5 rounded-full px-5 text-[12.5px] sm:inline-flex"
          >
            <Link to="/book">
              Book a Tour
              <ArrowRight className="size-3.5" />
            </Link>
          </Button>

          <SidebarMenu />
        </div>
      </div>
    </header>
  );
}

function NavLinkChip({
  icon: Icon,
  label,
  href,
  variant,
  onNavigate,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  href: string;
  variant?: "default" | "danger" | "admin";
  onNavigate?: () => void;
}) {
  return (
    <Link
      to={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
        variant === "danger"
          ? "text-destructive hover:bg-destructive/10"
          : variant === "admin"
            ? "bg-amber-300/15 text-amber-200 hover:bg-amber-300/25"
            : "text-rose-50/90 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span>{label}</span>
    </Link>
  );
}

export function SidebarMenu() {
  const { isAuthenticated, isLoading, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    closeMenu();
    await signOut();
    navigate("/", { replace: true });
  }

  if (!isAuthenticated && !isLoading) {
    return (
      <Button
        asChild
        variant="outline"
        aria-label="Log in or sign up"
        className="h-10 gap-1.5 rounded-full border-slate-200 px-3 text-[12.5px] sm:px-4"
      >
        <Link to="/auth">
          <Lock className="size-3.5" />
          <span className="whitespace-nowrap">Log In</span>
        </Link>
      </Button>
    );
  }

  return (
    <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="rounded-full ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Avatar className="size-10 bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] text-white shadow-sm">
            {user?.image && (
              <AvatarImage
                src={user.image}
                alt={user.name || `${user.email} avatar`}
              />
            )}
            <AvatarFallback className="bg-transparent text-[12px] font-semibold">
              {initials(user?.name, user?.email)}
            </AvatarFallback>
          </Avatar>
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-80 max-w-[calc(100vw-1.5rem)] overflow-hidden border-l border-white/15 bg-gradient-to-b from-[#8b0f20] via-[#7a0f1c] to-[#4a0611] p-0 text-white sm:max-w-sm"
      >
        {/* Christmas dressing — lights and sparkles only, no snowfall. */}
        <GlowLights count={14} />
        <Sparkles count={10} />
        <ChristmasGarland className="opacity-95" />
        <GiftPile
          width={104}
          className="christmas-float pointer-events-none absolute bottom-3 left-2 opacity-90"
        />

        <SheetHeader className="relative border-b border-white/15 px-5 py-4">
          <SheetTitle className="flex items-center gap-3 text-[15px] font-semibold text-white">
            <Avatar className="size-9 bg-gradient-to-br from-[#0b6f9e] to-[#22b8cf] text-white">
              {user?.image && (
                <AvatarImage
                  src={user.image}
                  alt={user.name || `${user.email} avatar`}
                />
              )}
              <AvatarFallback className="bg-transparent text-[11px] font-semibold">
                {initials(user?.name, user?.email)}
              </AvatarFallback>
            </Avatar>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-white">
                {user?.name?.trim() || user?.email?.split("@")[0] || "Guest"}
              </span>
              <span className="block truncate text-[11px] font-normal text-rose-100/85">
                {user?.email}
              </span>
            </span>
          </SheetTitle>
        </SheetHeader>

        <ScrollArea className="relative h-[calc(100dvh-6rem)]">
          <div className="flex flex-col gap-1 px-3 py-4">
            <p className="mb-1 px-3 text-[10px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
              Guest Account
            </p>
            <NavLinkChip
              icon={User}
              label="Dashboard"
              href="/profile"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={User}
              label="My Profile"
              href="/profile/my-profile"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Calendar}
              label="My Bookings"
              href="/profile/bookings"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={History}
              label="Booking History"
              href="/profile/history"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={CreditCard}
              label="Payment Records"
              href="/profile/payments"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Bell}
              label="Notifications"
              href="/profile/notifications"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={MessageSquare}
              label="Customer Support"
              href="/profile/chat"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Settings}
              label="Settings"
              href="/profile/settings"
              onNavigate={closeMenu}
            />
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-50 transition-colors hover:bg-white/10"
            >
              <LogOut className="size-4 shrink-0" />
              Logout
            </button>

            {user?.email?.toLowerCase() === ADMIN_EMAIL && (
              <>
                <p className="mt-4 mb-1 px-3 text-[10px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
                  Administration
                </p>
                <NavLinkChip
                  icon={Bot}
                  label="Admin Portal"
                  href="/admin"
                  variant="admin"
                  onNavigate={closeMenu}
                />
              </>
            )}

            <p className="mt-4 mb-1 px-3 text-[10px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
              Legal
            </p>
            <NavLinkChip
              icon={Shield}
              label="Terms & Conditions"
              href="/legal/terms"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Shield}
              label="Privacy Policy"
              href="/legal/privacy"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={AlertTriangle}
              label="Refund Policy"
              href="/legal/refund"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Shield}
              label="Guest Policy"
              href="/legal/guest"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={AlertTriangle}
              label="Incident Policy"
              href="/legal/incident"
              onNavigate={closeMenu}
            />

            <p className="mt-4 mb-1 px-3 text-[10px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
              Explore
            </p>
            <NavLinkChip
              icon={LifeBuoy}
              label="All Tours"
              href="/#tours"
              onNavigate={closeMenu}
            />
            <NavLinkChip
              icon={Mail}
              label="Contact Us"
              href="/#contact"
              onNavigate={closeMenu}
            />
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

export function Container({
  narrow,
  className,
  children,
}: {
  narrow?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={
        cn(
          narrow
            ? "mx-auto max-w-3xl px-4 sm:px-6"
            : "mx-auto max-w-7xl px-4 sm:px-8",
          className,
        )
      }
    >
      {children}
    </div>
  );
}

export function SiteFooter() {
  const site = useSite();
  const { user } = useAuth();
  const { installed, installable } = useInstallState();
  // Same live, ordered list the homepage uses, so a reorder in the admin portal
  // is reflected in the footer too.
  const liveTours = useQuery(api.tours.list);
  const footerTours = (liveTours ?? []).filter((tour) => tour.visible);
  // The operations console is never advertised to guests or normal accounts.
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/15 bg-[#5c0a15] bg-gradient-to-b from-[#6f0d1a] to-[#4a0611]">
      <div className="relative mx-auto w-full max-w-7xl px-5 py-14 sm:px-8">
        <div className="mb-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <FestivePill className="max-w-full gap-1.5 px-2.5 py-1 whitespace-nowrap text-[clamp(8px,2.4vw,11px)] sm:gap-2 sm:px-3.5 sm:py-1.5 sm:text-[11px]">
            Merry Christmas from Cosmos Compass Adventure Philippines
          </FestivePill>
          <p className="text-[11.5px] font-medium text-rose-100/85">
            Holiday sailings are filling up — book early and travel merry.
          </p>
        </div>
        <HollyDivider className="mb-10" />
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr] lg:gap-10">
          <div className="space-y-4">
            <Brand />
            <p className="max-w-xs text-sm leading-6 text-rose-100/85">
              Locally owned tour operator running small-group day trips across
              Cebu since 2025. Licensed, insured, and guided by people who grew
              up here.
            </p>
            <div className="flex items-start gap-2 text-xs text-rose-100/85">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
              {site.contactAddress}
            </div>

            {!installed && installable && (
              <Link
                to="/install"
                className="group inline-flex items-center gap-3 rounded-2xl bg-white/10 py-2.5 pr-3.5 pl-2.5 ring-1 ring-white/20 transition-colors hover:bg-white/15"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-300">
                  <Smartphone className="size-4 text-[#5c0a15]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">
                    Install App
                  </span>
                  <span className="block text-[11.5px] text-rose-100/85">
                    One tap to install — no app store needed
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-amber-200 transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-rose-100/85 uppercase">
              Tours
            </p>
            <ul className="mt-4 space-y-2.5">
              {footerTours.map((tour) => (
                <li key={tour.slug}>
                  <Link
                    to={`/tours/${tour.slug}`}
                    className="-my-1 inline-block py-1 text-sm text-rose-100/85 transition-colors hover:text-amber-100"
                  >
                    {tour.shortName}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-rose-100/85 uppercase">
              Company
            </p>
            <ul className="mt-4 space-y-2.5">
              {[
                { label: "About Us", href: "/#about" },
                { label: "Contact", href: "/#contact" },
                { label: "My Profile", href: "/profile" },
                ...(isAdmin ? [{ label: "Admin Portal", href: "/admin" }] : []),
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="-my-1 inline-block py-1 text-sm text-rose-100/85 transition-colors hover:text-amber-100"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <div className="mt-4 border-t border-white/15 pt-4">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-rose-100/85 uppercase">
                  Legal
                </p>
                <ul className="mt-4 space-y-2.5">
                  {[
                    { label: site.legalTermsTitle, href: "/legal/terms" },
                    { label: site.legalPrivacyTitle, href: "/legal/privacy" },
                    { label: site.legalRefundTitle, href: "/legal/refund" },
                    { label: site.legalGuestTitle, href: "/legal/guest" },
                    { label: site.legalIncidentTitle, href: "/legal/incident" },
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        className="-my-1 inline-block py-1 text-sm text-rose-100/85 transition-colors hover:text-amber-100"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-rose-100/85 uppercase">
              Contact Information
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-rose-100/85">
              {contactChannels(site)
                // The office address is already shown under the brand.
                .filter((channel) => channel.key !== "address")
                .map(({ key, value, href, Icon }) => (
                  <li key={key}>
                    {href ? (
                      <a
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={
                          href.startsWith("http") ? "noreferrer" : undefined
                        }
                        className="-my-1 flex items-center gap-2 py-1 transition-colors hover:text-amber-100"
                      >
                        <Icon className="size-3.5 shrink-0 text-amber-300" />
                        <span className="min-w-0 break-words">{value}</span>
                      </a>
                    ) : (
                      <span className="flex items-start gap-2">
                        <Icon className="mt-0.5 size-3.5 shrink-0 text-amber-300" />
                        <span className="min-w-0 break-words">{value}</span>
                      </span>
                    )}
                  </li>
                ))}
            </ul>
          </div>
        </div>

        <section
          id="about"
          className="mt-12 scroll-mt-24 border-t border-white/15 pt-8"
        >
          <p className="text-[10px] font-semibold tracking-[0.18em] text-rose-100/85 uppercase">
            {site.aboutEyebrow}
          </p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight text-white">
            {site.aboutTitle}
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-rose-100/85">
            {site.aboutBody}
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-rose-100/85 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Cosmos Compass Adventure Philippines.
            All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
