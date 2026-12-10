import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Loader2,
  Share,
  Smartphone,
  Wallet,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand-logo";
import {
  detectBrowser,
  detectPlatform,
  getInstallState,
  promptInstall,
  subscribeInstallState,
  type Browser,
} from "@/lib/install-prompt";

const MAROON = "#8b0f20";
// The one address the app may be installed from. Preview and local links stop
// answering, so an app made there would open to "Site unavailable".
const PUBLIC_SITE_URL = "https://cosmos-compass-adventures-ag1lcy.freebuff.site";

const PERKS = [
  {
    icon: Zap,
    title: "Book in seconds, not scrolls",
    copy: "Your tours, dates and seats open straight from the icon. No link hunting, no retyping the address every time.",
  },
  {
    icon: BellRing,
    title: "Trip alerts that actually reach you",
    copy: "A ping when your seats are confirmed, when your pickup time is set, and the day before you travel.",
  },
  {
    icon: Wallet,
    title: "Pay the way you already pay",
    copy: "GCash, bank transfer or cash at the desk. Browsing is free and open to everyone.",
  },
  {
    icon: Smartphone,
    title: "No app store, no long download",
    copy: "No account to create, no update screens, no waiting on a big file. It installs from your browser in seconds.",
  },
];

const PHONE_STEPS: Record<"ios" | "android", string[]> = {
  ios: [
    "Open this page in Safari.",
    "Tap the Share button in Safari's toolbar.",
    "Scroll down and choose “Add to Home Screen”.",
    "Tap “Add” — the icon lands with your other apps.",
  ],
  android: [
    "Open the browser menu (⋮ in the top-right).",
    "Tap “Install app” or “Add to Home screen”.",
    "Confirm “Install” and it appears on your home screen.",
  ],
};

const DESKTOP_STEPS: Record<Browser, string[]> = {
  chrome: [
    "Click the install icon in the address bar — a small screen with a down arrow. You can also open the ⋮ menu → “Cast, save and share” → “Install page as app”.",
    "Click “Install” — the app opens in its own window.",
    "Pin it to the taskbar or Dock so it is one click away.",
  ],
  edge: [
    "Click the install icon in the address bar, or open ⋯ → “Apps” → “Install this site as an app”.",
    "Click “Install” — the app opens in its own window.",
    "Pin it to the taskbar so it is one click away.",
  ],
  safari: [
    "In Safari, open the File menu → “Add to Dock”. (macOS Sonoma or later.)",
    "Type a name and click “Add”.",
    "The app lands in your Dock and opens in its own window.",
  ],
  firefox: [
    "Firefox cannot install web apps, so your browser has no install button.",
    "Open this address in Chrome, Edge or Safari to install it.",
    "On a phone, open the browser menu and choose “Add to Home screen”.",
  ],
  other: [
    "Open this address in Chrome, Edge or Safari to install the app.",
    "Click the install icon in the address bar, or use the browser menu.",
    "On a phone, open the browser menu and choose “Add to Home screen”.",
  ],
};

export default function Install() {
  const [state, setState] = useState(getInstallState);
  const [busy, setBusy] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);
  const platform = detectPlatform();
  const browser = detectBrowser();
  // Only Safari can put a web app on an iPhone home screen; Chrome and Firefox
  // on iOS hide that menu item.
  const iosNeedsSafari = platform === "ios" && browser !== "safari";
  const steps = platform === "desktop" ? DESKTOP_STEPS[browser] : PHONE_STEPS[platform];

  useEffect(() => subscribeInstallState(() => setState(getInstallState())), []);

  async function handleInstall() {
    setBusy(true);
    try {
      const outcome = await promptInstall();
      if (outcome === "accepted") {
        setJustInstalled(true);
        toast.success(
          "Installing — look for Cosmos Compass Adventure Philippines on your home screen.",
        );
      } else if (outcome === "dismissed") {
        toast("No problem — you can install any time from this page.");
      } else {
        toast("Your browser can't install it from here — use the steps below.");
      }
    } finally {
      setBusy(false);
    }
  }

  const showSteps = state.installable && !state.canPrompt && !state.installed;

  return (
    <div className="min-h-screen bg-[#fdf8f6] text-[#1f1a1b]">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Home">
          <BrandLogo className="size-9" />
          <span className="leading-none">
            <span className="block text-[13.5px] font-semibold tracking-tight">
              Cosmos Compass
            </span>
            <span className="mt-1 block text-[8.5px] font-semibold tracking-[0.2em] text-[#7a6b6d] uppercase">
              Adventure Philippines
            </span>
          </span>
        </Link>
        <Link
          to="/"
          className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#7a6b6d] hover:text-[#1f1a1b]"
        >
          <ArrowLeft className="size-3.5" />
          Website
        </Link>
      </header>

      <main className="mx-auto w-full max-w-2xl px-5 pt-8 pb-16">
        <div className="flex justify-center">
          <img
            src="/icons/icon-512.png?v=2"
            alt="Cosmos Compass Adventure Philippines app icon"
            width={104}
            height={104}
            className="size-[104px] rounded-[26px] bg-white p-1 shadow-[0_16px_40px_-14px_rgba(139,15,32,0.45)] ring-1 ring-black/5"
          />
        </div>

        <p className="mt-6 text-center text-[11px] font-semibold tracking-[0.22em] text-[#8b0f20] uppercase">
          Free install · Phone, tablet &amp; computer
        </p>
        <h1 className="mt-3 text-center font-serif text-[2.35rem] leading-[1.05] text-balance sm:text-[2.9rem]">
          Cebu is calling. Answer in one tap.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed text-[#5d5253]">
          Put{" "}
          <span className="font-semibold text-[#1f1a1b]">
            Cosmos Compass Adventure Philippines
          </span>{" "}
          on your home screen and your next island day is always one tap away.
          Tours, bookings and trip alerts — no app store, no waiting, no fuss.
        </p>

        <div className="mt-8 rounded-3xl border border-[#efdfdd] bg-white p-5 shadow-[0_20px_50px_-30px_rgba(31,26,27,0.35)] sm:p-6">
          {!state.installable ? (
            <div className="text-center">
              <p className="text-[16px] font-semibold">
                This is a preview link
              </p>
              <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-[#5d5253]">
                An app installed from here stops working. Open the public site
                and install it from there.
              </p>
              <a
                href={PUBLIC_SITE_URL}
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold text-white transition-colors"
                style={{ backgroundColor: MAROON }}
              >
                Open the public site
                <ArrowRight className="size-4" />
              </a>
            </div>
          ) : state.installed || justInstalled ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto size-9" style={{ color: MAROON }} />
              <p className="mt-3 text-[16px] font-semibold">
                It's installed. You're all set.
              </p>
              <p className="mx-auto mt-1.5 max-w-xs text-[13.5px] leading-relaxed text-[#5d5253]">
                Open the app from your home screen any time — your bookings and
                alerts will be waiting.
              </p>
              <Link
                to="/"
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[15px] font-semibold text-white transition-colors"
                style={{ backgroundColor: MAROON }}
              >
                Start exploring tours
                <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void handleInstall()}
                disabled={busy || !state.canPrompt}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 text-[15.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(139,15,32,0.7)] transition-colors disabled:cursor-default disabled:opacity-100"
                style={{ backgroundColor: MAROON }}
              >
                {busy ? (
                  <>
                    <Loader2 className="size-4.5 animate-spin" />
                    Opening installer…
                  </>
                ) : state.canPrompt ? (
                  <>
                    <Smartphone className="size-4.5" />
                    {platform === "desktop"
                      ? "Install on this computer"
                      : "Add it to my home screen"}
                  </>
                ) : (
                  <>
                    <Smartphone className="size-4.5" />
                    Install the app
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[12.5px] leading-relaxed text-[#5d5253]">
                {state.canPrompt ? (
                  <>
                    Your phone will ask you to confirm{" "}
                    <span className="font-medium text-[#1f1a1b]">
                      “Install Cosmos Compass Adventure Philippines”
                    </span>
                    . Two taps and it's yours.
                  </>
                ) : iosNeedsSafari ? (
                  <>
                    On iPhone only Safari can add it. Copy this address into
                    Safari — the steps are just below.
                  </>
                ) : platform === "ios" ? (
                  <>
                    On iPhone, Safari adds it from the Share menu — the steps
                    are just below.
                  </>
                ) : (
                  <>
                    Your browser needs a couple of taps instead — the exact
                    steps are just below.
                  </>
                )}
              </p>

              <p className="mt-2 text-center text-[11.5px] tracking-wide text-[#8d8082]">
                Free · No app store account · Uninstall anytime
              </p>
            </>
          )}
        </div>

        {showSteps && (
          <div className="mt-6 rounded-3xl border border-[#efdfdd] bg-white p-5 sm:p-6">
            <p className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.16em] text-[#8b0f20] uppercase">
              {platform === "ios" && !iosNeedsSafari ? (
                <Share className="size-4" />
              ) : (
                <Smartphone className="size-4" />
              )}
              {platform === "ios"
                ? iosNeedsSafari
                  ? "Open Safari, then add it"
                  : "Add it on iPhone"
                : platform === "android"
                  ? "Add it on Android"
                  : "Add it on this computer"}
            </p>
            <ol className="mt-4 space-y-3.5">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
                    style={{ backgroundColor: MAROON }}
                  >
                    {index + 1}
                  </span>
                  <span className="text-[14px] leading-relaxed text-[#3d3435]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <ul className="mt-8 space-y-5">
          {PERKS.map((perk) => (
            <li key={perk.title} className="flex gap-3.5">
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#f7e9e7]">
                <perk.icon className="size-4.5" style={{ color: MAROON }} />
              </span>
              <div>
                <p className="text-[14.5px] font-semibold">{perk.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-[#5d5253]">
                  {perk.copy}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-center font-serif text-[1.15rem] leading-snug text-[#1f1a1b] text-balance">
          More time exploring, less time searching.
        </p>
        <p className="mx-auto mt-2 max-w-sm text-center text-[13px] leading-relaxed text-[#5d5253]">
          Your Cebu adventure stays in your pocket — even when the signal
          doesn't.
        </p>

        <div className="mt-6 border-t border-[#efdfdd] pt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#5d5253] hover:text-[#1f1a1b]"
          >
            Not ready? Keep browsing the website
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
