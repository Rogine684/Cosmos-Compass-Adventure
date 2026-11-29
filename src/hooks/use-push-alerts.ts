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

/**
 * Registers the notification service worker and keeps this device subscribed to
 * web push, so alerts arrive in the phone's notification bar even when the app
 * is closed. Browsers only allow the permission prompt from a user gesture, so
 * `enable()` must be called from a click.
 */
export function usePushAlerts(active: boolean) {
  const publicKey = useQuery(api.pushSubscriptions.publicKey);
  const saveSubscription = useMutation(api.pushSubscriptions.saveSubscription);

  const [status, setStatus] = useState<PushStatus>("default");
  const [busy, setBusy] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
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
  }, [active]);

  const enable = useCallback(async () => {
    if (busy) return status;
    setBusy(true);

    try {
      if (!("Notification" in window)) {
        setStatus("unsupported");
        return "unsupported" as const;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "default");
        return status;
      }

      let registration = registrationRef.current;
      if (!registration) {
        registration = await navigator.serviceWorker.register("/sw.js");
        registrationRef.current = registration;
      }
      await navigator.serviceWorker.ready;

      if (!publicKey) {
        setStatus("error");
        return "error" as const;
      }

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      const json = subscription.toJSON();
      const endpoint = json.endpoint;
      const keys = json.keys ?? {};
      if (!endpoint || !keys.p256dh || !keys.auth) {
        setStatus("error");
        return "error" as const;
      }

      await saveSubscription({
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      });

      setStatus("subscribed");
      return "subscribed" as const;
    } catch {
      setStatus("error");
      return "error" as const;
    } finally {
      setBusy(false);
    }
  }, [busy, publicKey, saveSubscription, status]);

  return { status, busy, enable };
}
