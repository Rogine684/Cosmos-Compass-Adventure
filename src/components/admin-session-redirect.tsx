import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { ADMIN_EMAIL } from "@/convex/config";
import { useAuth } from "@/hooks/use-auth";

/**
 * Keeps an administrator inside the admin portal across reloads/reopens:
 * once their session is restored, visits to the auth/admin-login pages bounce
 * them back to /admin instead of stranding them on the marketing site.
 *
 * The homepage ("/") is intentionally NOT blocked on every visit: the first
 * time an admin opens the app in a fresh browser session we send them to
 * /admin (so reopening lands them in the portal), but after that they can
 * freely open and view the homepage without being bounced back. A
 * sessionStorage flag records that the initial redirect already happened for
 * this tab session, so navigation to "/" keeps working afterwards.
 * Renders nothing.
 */
export function AdminSessionRedirect() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;
    if (!isAdmin) return;

    const path = location.pathname;
    if (path === "/auth" || path === "/admin/login") {
      navigate("/admin", { replace: true });
      return;
    }

    const key = "cosmos-admin-home-redirected";
    try {
      // Once the admin has reached the portal (or been sent there), mark this
      // tab session so the homepage becomes viewable instead of redirecting.
      if (path.startsWith("/admin")) {
        sessionStorage.setItem(key, "1");
        return;
      }

      if (path === "/") {
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, "1");
          navigate("/admin", { replace: true });
        }
        // else: flag present -> allow homepage to render.
      }
    } catch {
      // sessionStorage may be unavailable (private mode); fall back to
      // allowing the homepage rather than trapping the admin.
    }
  }, [isLoading, isAuthenticated, user, location.pathname, navigate]);

  return null;
}
