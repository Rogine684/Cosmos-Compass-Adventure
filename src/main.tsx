import "@vly-ai/integrations";
import { Toaster } from "@/components/ui/sonner";
import { RequireAuth } from "@/components/RequireAuth";
import { SiteIcons } from "@/components/site-icons";
import { AppBadgeSync } from "@/components/app-badge-sync";
import { NotificationPrompt } from "@/components/notification-prompt";
import { AdminSessionRedirect } from "@/components/admin-session-redirect";
import { LaunchSplash } from "@/components/launch-splash";
import { VlyToolbar } from "../vly-toolbar-readonly.tsx";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";
import React, { StrictMode, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router";
import { jumpToTop } from "@/lib/scroll";
// Capture the browser's install offer as early as possible, so the QR landing
// page at /install can turn it into a one-tap install.
import "@/lib/install-prompt";
import "./index.css";

const Landing = lazy(() => import("./pages/Landing"));
const TourDetail = lazy(() => import("./pages/TourDetail"));
const ToursCategory = lazy(() => import("./pages/ToursCategory"));
const AuthPage = lazy(() => import("./pages/Auth"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Install = lazy(() => import("./pages/Install"));
const Book = lazy(() => import("./pages/Book"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const GuestProfile = lazy(() => import("./pages/GuestProfile"));
const GuestMyProfile = lazy(() => import("./pages/profile/MyProfile"));
const GuestBookings = lazy(() => import("./pages/profile/MyBookings"));
const GuestBookingHistory = lazy(
  () => import("./pages/profile/BookingHistory"),
);
const GuestPaymentRecords = lazy(
  () => import("./pages/profile/PaymentRecords"),
);
const GuestNotifications = lazy(() => import("./pages/profile/Notifications"));
const GuestChatSupport = lazy(() => import("./pages/profile/ChatSupport"));
const GuestProfileSettings = lazy(
  () => import("./pages/profile/ProfileSettings"),
);
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminBookings = lazy(() => import("./pages/admin/AdminBookings"));
const AdminUpcomingTrips = lazy(
  () => import("./pages/admin/AdminUpcomingTrips"),
);
const AdminTransactionHistory = lazy(
  () => import("./pages/admin/AdminTransactionHistory"),
);
const AdminTours = lazy(() => import("./pages/admin/AdminTours"));
const AdminTourEditor = lazy(() => import("./pages/admin/AdminTourEditor"));
const AdminTourCategoryPage = lazy(
  () => import("./pages/admin/TourManagementPage"),
);
const AdminTourOfferEditor = lazy(() => import("./pages/admin/TourEditorPage"));
const AdminOnlinePayment = lazy(
  () => import("./pages/admin/AdminOnlinePayment"),
);
const AdminSupport = lazy(() => import("./pages/admin/AdminSupport"));
const AdminGuests = lazy(() => import("./pages/admin/AdminGuests"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews"));
const AdminNotifications = lazy(
  () => import("./pages/admin/AdminNotifications"),
);
const AdminContent = lazy(() => import("./pages/admin/AdminContent"));
const LegalTerms = lazy(() => import("./pages/LegalTerms"));
const LegalPrivacy = lazy(() => import("./pages/LegalPrivacy"));
const LegalRefund = lazy(() => import("./pages/LegalRefund"));
const LegalGuestPolicy = lazy(() => import("./pages/LegalGuestPolicy"));
const LegalIncident = lazy(() => import("./pages/LegalIncident"));
const AdminLogo = lazy(() => import("./pages/admin/AdminLogo"));
const AdminSlideshow = lazy(() => import("./pages/admin/AdminSlideshow"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));

const Admin = React.lazy(() => import("./pages/Admin"));

/**
 * Every deploy renames the hashed route chunks, so a visit that started before
 * the deploy can still ask for a file that no longer exists. Reload once to
 * pick up the current build instead of showing the runtime error screen; the
 * short time window stops a reload loop if the network itself is failing.
 */
const CHUNK_RELOAD_KEY = "cosmos-chunk-reload-at";
function recoverFromStaleChunk(): boolean {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (Number.isFinite(last) && Date.now() - last < 15000) return false;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage can be blocked; reloading once is still the right move.
  }
  window.location.reload();
  return true;
}

window.addEventListener("vite:preloadError", (event) => {
  if (recoverFromStaleChunk()) event.preventDefault();
});

function RouteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  );
}

class ToolbarErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err: Error) {
    console.warn("[VlyToolbar] Caught error, toolbar disabled:", err.message);
  }
  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string; stack: string }
> {
  state = { hasError: false, message: "", stack: "" };
  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error.message || "Unknown runtime error",
      stack: error.stack || "",
    };
  }
  componentDidCatch(err: Error) {
    console.error("[Preview] Root crash:", err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
          <div className="max-w-md text-center">
            <p className="text-base font-semibold">
              We couldn't load this page
            </p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Please check your connection, then try again. Nothing you booked
              is affected.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Reload
            </button>
            {import.meta.env.DEV && this.state.message && (
              <pre className="mt-5 max-h-40 overflow-auto rounded border border-border/60 p-2 text-left text-[10px] leading-4 text-muted-foreground/80">
                {this.state.message}
                {this.state.stack ? `\n${this.state.stack}` : ""}
              </pre>
            )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CONVEX_URL = import.meta.env.VITE_CONVEX_URL as string;
const convex = new ConvexReactClient(CONVEX_URL);

// Warm the Convex origin so the first live queries can reuse one connection.
if (typeof document !== "undefined" && CONVEX_URL) {
  try {
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = new URL(CONVEX_URL).origin;
    document.head.appendChild(link);
  } catch {
    // A malformed URL is handled by the client itself.
  }
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  // Open every page at its header instead of keeping the previous scroll
  // position. Hash links (e.g. /#tours) keep their anchor behaviour.
  useEffect(() => {
    if (hash) return;
    jumpToTop();
  }, [pathname, hash]);

  return null;
}

function RouteSyncer() {
  const location = useLocation();
  useEffect(() => {
    window.parent.postMessage(
      { type: "iframe-route-change", path: location.pathname },
      "*",
    );
  }, [location.pathname]);

  // Scroll to #anchors (e.g. /#tours) once the route has rendered them. The
  // pages are lazy-loaded, so the target can arrive well after navigation:
  // keep looking for it instead of giving up on the first try.
  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    let cancelled = false;
    let timer = 0;
    let tries = 0;

    const find = () => {
      if (cancelled) return;
      const target = document.getElementById(id);
      if (!target) {
        if (tries < 40) {
          tries += 1;
          timer = window.setTimeout(find, 100);
        }
        return;
      }
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    timer = window.setTimeout(find, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [location.hash, location.pathname]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.data?.type === "navigate") {
        if (event.data.direction === "back") window.history.back();
        if (event.data.direction === "forward") window.history.forward();
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ToolbarErrorBoundary>
        <VlyToolbar />
      </ToolbarErrorBoundary>
      <ConvexAuthProvider client={convex}>
        <BrowserRouter>
          <SiteIcons />
          <ScrollToTop />
          <RouteSyncer />
          <AppBadgeSync />
          <NotificationPrompt />
          <AdminSessionRedirect />
          <LaunchSplash />
          <Suspense fallback={<RouteLoading />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              {/* The destination behind a homepage category card. It lists the
                  published tour offers of that one category. */}
              <Route path="/tours/category/:area" element={<ToursCategory />} />
              {/* Printed cards and old posts point at /tours and /contact. Send
                  them to the right part of the home page, not its top. */}
              <Route path="/tours" element={<Navigate to="/#tours" replace />} />
              <Route path="/contact" element={<Navigate to="/#contact" replace />} />
              {/* Full tour information is for signed-in guests. A visitor who
                  opens one of these directly is sent to the existing sign-in /
                  registration portal and brought straight back to it. */}
              <Route
                path="/tours/:slug"
                element={
                  <RequireAuth
                    redirectImmediately
                    title="Sign in to see tour details"
                    description="Prices, the full itinerary and booking open once you sign in."
                  >
                    <TourDetail />
                  </RequireAuth>
                }
              />
                            <Route path="/auth" element={<AuthPage redirectAfterAuth="/profile/*" />} />
              <Route path="/admin/login" element={<AuthPage redirectAfterAuth="/admin" />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              {/* The destination of the guest install QR code: the pitch plus a
                  real one-tap install. */}
              <Route path="/install" element={<Install />} />
              <Route
                path="/profile"
                element={
                  <RequireAuth
                    title="Sign in to view your profile"
                    description="Your bookings, references and account settings live here."
                  >
                    <GuestProfile />
                  </RequireAuth>
                }
              >
                <Route path="my-profile" element={<GuestMyProfile />} />
                <Route path="bookings" element={<GuestBookings />} />
                <Route path="history" element={<GuestBookingHistory />} />
                <Route path="payments" element={<GuestPaymentRecords />} />
                <Route path="notifications" element={<GuestNotifications />} />
                <Route path="chat" element={<GuestChatSupport />} />
                <Route path="settings" element={<GuestProfileSettings />} />
              </Route>
              <Route
                path="/book"
                element={
                  <RequireAuth
                    title="Sign in to reserve your tour"
                    description="Your seats, references and pickup notes stay linked to your account."
                    redirectImmediately
                  >
                    <Book />
                  </RequireAuth>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <RequireAuth>
                    <Dashboard />
                  </RequireAuth>
                }
              />
              {/* The portal guards itself: the owner sees the console, a
                  signed-out visitor is sent to /admin/login, and a guest is
                  quietly returned to their profile. No admin wording is ever
                  shown to a guest. */}
              <Route path="/admin" element={<Admin />}>
                <Route index element={<AdminDashboard />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="upcoming-trips" element={<AdminUpcomingTrips />} />
                <Route path="transaction-history" element={<AdminTransactionHistory />} />
                <Route path="tours" element={<AdminTours />} />
                <Route path="tours/:slug" element={<AdminTourEditor />} />
                <Route path="tours/:slug/manage" element={<AdminTourCategoryPage />} />
                <Route path="tours/:slug/editor" element={<AdminTourOfferEditor />} />
                <Route path="payments" element={<AdminOnlinePayment />} />
                <Route path="chat" element={<AdminSupport />} />
                <Route path="guests" element={<AdminGuests />} />
                <Route path="reviews" element={<AdminReviews />} />
                <Route path="notifications" element={<AdminNotifications />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="logo" element={<AdminLogo />} />
                <Route path="slideshow" element={<AdminSlideshow />} />
                <Route path="settings" element={<AdminSettings />} />
                {/* An unknown admin URL (for example one built from free-text
                    category names) stays inside the portal instead of falling
                    through to the guest homepage. */}
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
              <Route
                path="/legal/terms"
                element={<LegalTerms />}
              />
              <Route
                path="/legal/privacy"
                element={<LegalPrivacy />}
              />
              <Route
                path="/legal/refund"
                element={<LegalRefund />}
              />
              <Route
                path="/legal/guest"
                element={<LegalGuestPolicy />}
              />
              <Route
                path="/legal/incident"
                element={<LegalIncident />}
              />
              {/* Unknown paths go straight to the homepage instead of a
                  separate welcome/not-found screen. */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
        <Toaster />
      </ConvexAuthProvider>
    </RootErrorBoundary>
  </StrictMode>,
);

/**
 * Warm the route chunks guests open most, once the first page is idle. A tap on
 * "View Details" or "Book Now" then swaps pages without waiting on a download,
 * so navigation never flashes the loading screen.
 *
 * Production only: in the dev server these pages are transformed on demand, so
 * firing three imports at once can fail the request and surface as a build
 * error. Every failure is ignored — this is an optimisation, never a feature.
 */
if (import.meta.env.PROD) {
  const idleWindow = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  const prefetchRoutes = () => {
    const swallow = () => {};
    void import("./pages/TourDetail").catch(swallow);
    void import("./pages/Book").catch(swallow);
    void import("./pages/Auth").catch(swallow);
  };
  if (typeof idleWindow.requestIdleCallback === "function") {
    idleWindow.requestIdleCallback(prefetchRoutes, { timeout: 3000 });
  } else {
    window.setTimeout(prefetchRoutes, 2000);
  }
}
