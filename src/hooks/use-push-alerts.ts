import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export type PushStatus =
  | "unsupported"
  | "default"
  | "granted"
  | "denied"
  | "subscribed"
  | "error";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) {
    output[index] = raw.charCodeAt(index);
  }
  return output;
}

/** The browser can only receive alerts when all three pieces are available. */
function pushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * Registers the notification service worker and keeps this device subscribed to
 * web push, so alerts arrive in the phone's notification bar even when the app
 * is closed. Browsers only allow the permission prompt from a user gesture, so
 * `enable()` must be called from a click; `sync()` re-attaches a device that
 * already allowed notifications without asking again.
 */
export function usePushAlerts(active: boolean) {
  const publicKey = useQuery(api.pushSubscriptions.publicKey);
  const saveSubscription = useMutation(api.pushSubscriptions.saveSubscription);

  const [status, setStatus] = useState<PushStatus>("default");
  const [busy, setBusy] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  /**
   * Point this device's push endpoint at the account that is signed in now. A
   * phone can carry more than one account (the admin desk and a guest, or a
   * shared family phone), but the push service keeps a single owner per
   * endpoint. Re-saving it here is what keeps the desk's alerts off a guest's
   * phone and keeps the guest's own booking updates arriving after they sign
   * in on a device the admin used earlier.
   */
  const rememberSubscription = useCallback(
    async (subscription: PushSubscription) => {
      const json = subscription.toJSON();
      const endpoint = json.endpoint;
      const keys = json.keys ?? {};
      if (!endpoint || !keys.p256dh || !keys.auth) return false;

      try {
        await saveSubscription({
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
        });
        return true;
      } catch {
        return false;
      }
    },
    [saveSubscription],
  );

  useEffect(() => {
    if (!active) return;
    if (!pushSupported()) {
      setStatus("unsupported");
      return;
    }

    let cancelled = false;

    navigator.serviceWorker
      .register("/sw.js")
      .then(async (registration) => {
        registrationRef.current = registration;
        if (cancelled) return;

        const existing = await registration.pushManager.getSubscription();
        if (cancelled) return;

        if (existing) {
          setStatus("subscribed");
          if (Notification.permission === "granted" && !cancelled) {
            await rememberSubscription(existing);
          }
          return;
        }
        setStatus(
          Notification.permission === "granted"
            ? "granted"
            : Notification.permission === "denied"
              ? "denied"
              : "default",
        );
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [active, rememberSubscription]);

  /**
   * Store this device's push subscription with the deployment. Never asks for
   * permission — the caller decides whether the browser prompt is allowed.
   */
  const subscribe = useCallback(async (): Promise<PushStatus> => {
    if (!pushSupported()) {
      setStatus("unsupported");
      return "unsupported";
    }

    try {
      let registration = registrationRef.current;
      if (!registration) {
        registration = await navigator.serviceWorker.register("/sw.js");
        registrationRef.current = registration;
      }
      await navigator.serviceWorker.ready;

      if (!publicKey) {
        setStatus("error");
        return "error";
      }

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      if (!(await rememberSubscription(subscription))) {
        setStatus("error");
        return "error";
      }

      setStatus("subscribed");
      return "subscribed";
    } catch {
      setStatus("error");
      return "error";
    }
  }, [publicKey, rememberSubscription]);

  const enable = useCallback(async () => {
    if (busy) return status;
    setBusy(true);

    try {
      if (!pushSupported()) {
        setStatus("unsupported");
        return "unsupported" as const;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        const next = permission === "denied" ? "denied" : "default";
        setStatus(next);
        return next;
      }

      return await subscribe();
    } finally {
      setBusy(false);
    }
  }, [busy, status, subscribe]);

  /**
   * Re-attach a device whose browser permission is already granted — the
   * returning guest case, where nothing needs to be asked again.
   */
  const sync = useCallback(async () => {
    if (!pushSupported()) return;
    if (Notification.permission !== "granted") return;
    await subscribe();
  }, [subscribe]);

  return { status, busy, enable, sync };
}
