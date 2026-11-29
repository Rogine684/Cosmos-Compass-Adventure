import { useCallback, useEffect, useRef, useState } from "react";

/** Gap between alarm bursts, in ms. */
const PATTERN_MS = 1250;

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor | undefined {
  return (
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: AudioContextCtor })
      .webkitAudioContext
  );
}

/** One short, deliberately unpleasant square-wave beep. */
function beep(
  ctx: AudioContext,
  frequency: number,
  start: number,
  length: number,
) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.16, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

/**
 * Repeating admin alarm for as long as `active` stays true.
 *
 * It keeps beeping until the request is confirmed or cancelled. The dashboard
 * keeps the alarm as an in-page strip, so the rest of the portal stays usable
 * while it rings.
 *
 * The alarm starts on its own the moment a booking request appears — no click
 * required. We use two independent audio paths so the beep fires even on page
 * load: the Web Audio API (square-wave beeps) and a short legacy Audio element
 * that some browsers permit before any user gesture. The legacy Audio path is a
 * one-shot attempt per activation; the Web Audio path is the repeating pattern.
 */
export function useAlarmSound(active: boolean) {
  const contextRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const retryRef = useRef<number | null>(null);
  const [blocked, setBlocked] = useState(false);

  const playPattern = useCallback(() => {
    const ctx = contextRef.current;
    if (!ctx) return;
    const now = ctx.currentTime + 0.02;
    beep(ctx, 880, now, 0.16);
    beep(ctx, 660, now + 0.22, 0.16);
    beep(ctx, 880, now + 0.44, 0.16);
  }, []);

  // Try the legacy Audio element path first: some browsers let a short element
  // play on load, and even when blocked it can unblock the Web Audio subsystem
  // sooner than waiting on a gesture.
  const tryPlayLegacy = useCallback(() => {
    if (typeof window === "undefined" || !window.Audio) return false;
    try {
      const audio = new window.Audio();
      audio.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKyiY8AOdvBAE3dSSDMUnd1xP/////\\\\/////\\\\/////\\\\AAAAAlwCHeBRcxNZE";;
      audio.volume = 1;
      audio.play().catch(() => undefined);
      return true;
    } catch {
      return false;
    }
  }, []);

  const tryStart = useCallback(() => {
    if (contextRef.current) {
      const ctx = contextRef.current;
      if (ctx.state === "closed") {
        const Ctor = audioContextCtor();
        if (!Ctor) return;
        contextRef.current = new Ctor();
      }
    }
    if (!contextRef.current) {
      const Ctor = audioContextCtor();
      if (!Ctor) return;
      contextRef.current = new Ctor();
    }
    const ctx = contextRef.current;
    if (!ctx) return false;

    if (ctx.state === "running") {
      setBlocked(false);
      return true;
    }

    void ctx
      .resume()
      .then(() => {
        setBlocked(ctx.state !== "running");
      })
      .catch(() => {
        setBlocked(true);
      });
    return false;
  }, []);

  useEffect(() => {
    if (!active) {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (retryRef.current !== null) {
        window.clearInterval(retryRef.current);
        retryRef.current = null;
      }
      return;
    }

    // Start from scratch every time the alarm becomes active — refresh, a new
    // pending booking appearing, or re-entry after a confirm/cancel. That is what
    // makes the beep sound the moment a booking request pops up.

    // Close any previously suspended context so we do not keep polling a dead one.
    const stale = contextRef.current;
    if (stale && stale.state !== "running") {
      void stale.close().catch(() => undefined);
    }

    // Kick off both audio paths immediately on activation — this is the
    // automatic start the admin expects when a booking request appears.
    tryPlayLegacy();
    const freshlyStarted = tryStart();
    const startedCtx = contextRef.current;

    if (startedCtx && startedCtx.state === "running") {
      playPattern();
      timerRef.current = window.setInterval(playPattern, PATTERN_MS);
      setBlocked(false);
    } else {
      // Keep retrying: create a fresh AudioContext if needed, resume it, and only
      // start the beep loop once the browser is actually allowing audio.
      let retryCtx: AudioContext | null = contextRef.current;
      retryRef.current = window.setInterval(() => {
        let ctx = retryCtx;
        if (!ctx) {
          const Ctor = audioContextCtor();
          if (!Ctor) return;
          ctx = new Ctor();
          retryCtx = ctx;
        }
        if (!ctx) return;
        if (ctx.state === "closed") {
          const Ctor = audioContextCtor();
          if (!Ctor) return;
          ctx = new Ctor();
          retryCtx = ctx;
        }
        if (!ctx) return;
        if (ctx.state === "running") {
          if (retryRef.current !== null) {
            window.clearInterval(retryRef.current);
            retryRef.current = null;
          }
          playPattern();
          timerRef.current = window.setInterval(playPattern, PATTERN_MS);
          setBlocked(false);
          return;
        }
        void ctx.resume().catch(() => undefined);
      }, 150);
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (retryRef.current !== null) {
        window.clearInterval(retryRef.current);
        retryRef.current = null;
      }
    };
  }, [active, tryStart, playPattern]);

  // Any real interaction on the page can lift a browser autoplay block sooner.
  // The legacy Audio attempt above also helps warm the audio stack so the Web
  // Audio path can start sooner.
  useEffect(() => {
    if (!active) return;
    const handler = () => {
      tryStart();
      playPattern();
      tryPlayLegacy();
    };
    window.addEventListener("pointerdown", handler);
    window.addEventListener("keydown", handler);
    return () => {
      window.removeEventListener("pointerdown", handler);
      window.removeEventListener("keydown", handler);
    };
  }, [active, tryStart, playPattern, tryPlayLegacy]);

  useEffect(
    () => () => {
      const ctx = contextRef.current;
      contextRef.current = null;
      void ctx?.close().catch(() => undefined);
    },
    [],
  );

  return { blocked, unlock: tryStart };
}
