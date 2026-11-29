import { CompassMark } from "@/components/site-chrome";
import { BrandLogo } from "@/components/brand-logo";
import { PasswordInput } from "@/components/password-input";
import {
  ChristmasTrees,
  FestivePill,
  GiftPile,
  GlowLights,
  HangingOrnaments,
  OrnamentBall,
  SantaHat,
  Snowfall,
  Sparkles,
  Wreath,
} from "@/components/christmas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import {
  authErrorMessage,
  isGmailAddress,
  normalizeEmail,
  passwordProblem,
} from "@/lib/auth-validation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api";

interface AuthProps {
  redirectAfterAuth?: string;
}

type Mode = "login" | "signup";

type PendingSignup = {
  name: string;
  email: string;
  password: string;
  expiresAt: number;
};

function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-lg bg-white/15 px-3 py-2 text-[12px] leading-5 text-rose-50 ring-1 ring-white/25"
    >
      {children}
    </p>
  );
}

const benefits = [
  "Password-protected guest account",
  "Every booking, reference and pickup note in one place",
  "Free cancellation from your profile",
];

function Auth({ redirectAfterAuth }: AuthProps = {}) {
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Return the traveller to where they were (e.g. the booking form) when a
  // safe internal path was supplied, otherwise land on the guest profile.
  const returnTo = searchParams.get("returnTo");
  const destination =
    returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")
      ? returnTo
      : redirectAfterAuth && redirectAfterAuth.startsWith("/")
        ? redirectAfterAuth
        : "/profile";
  const resetNotice = searchParams.get("reset") === "1";

  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "signup" ? "signup" : "login",
  );
  const [step, setStep] = useState<"details" | "verify">("details");
  const [pending, setPending] = useState<PendingSignup | null>(null);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const requestSignupCode = useAction(api.authFlow.requestSignupCode);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(destination, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, destination]);

  const secondsLeft = pending
    ? Math.max(0, Math.ceil((pending.expiresAt - now) / 1000))
    : 0;
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const expiryLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60,
  ).padStart(2, "0")}`;

  function switchMode(next: Mode) {
    setMode(next);
    setStep("details");
    setPending(null);
    setOtp("");
    setError(null);
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const data = new FormData(event.currentTarget);
    const email = normalizeEmail(String(data.get("email") ?? ""));
    const password = String(data.get("password") ?? "");

    if (!isGmailAddress(email)) {
      setError("Enter your registered Gmail address, e.g. name@gmail.com.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setBusy(true);
    try {
      await signIn("password", { email, password, flow: "signIn" });
      navigate(destination, { replace: true });
    } catch (signInError) {
      setError(
        authErrorMessage(
          signInError,
          "Incorrect Gmail address or password. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSignupDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = normalizeEmail(String(data.get("email") ?? ""));
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!isGmailAddress(email)) {
      setError("A Gmail address is required, e.g. name@gmail.com.");
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("Passwords don’t match. Please re-enter them.");
      return;
    }

    setBusy(true);
    try {
      const result = await requestSignupCode({
        fullName: name,
        email,
      });
      setPending({
        name,
        email: result.email,
        password,
        expiresAt: result.expiresAt,
      });
      setOtp("");
      setResendAt(Date.now() + 60_000);
      setStep("verify");
    } catch (sendError) {
      setError(
        authErrorMessage(
          sendError,
          "We couldn’t send the verification code. Please try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending) return;
    setError(null);

    if (pending.expiresAt <= Date.now()) {
      setError("That code has expired. Request a new one below.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code from your Gmail.");
      return;
    }

    setBusy(true);
    try {
      await signIn("password", {
        flow: "signUp",
        email: pending.email,
        password: pending.password,
        name: pending.name,
        code: otp,
      });
      navigate(destination, { replace: true });
    } catch (verifyError) {
      setOtp("");
      setError(
        authErrorMessage(
          verifyError,
          "That verification code is incorrect. Check your Gmail and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (!pending || resendIn > 0) return;
    setBusy(true);
    setError(null);
    try {
      const result = await requestSignupCode({
        fullName: pending.name,
        email: pending.email,
      });
      setPending({ ...pending, expiresAt: result.expiresAt });
      setOtp("");
      setResendAt(Date.now() + 60_000);
    } catch (sendError) {
      setError(
        authErrorMessage(
          sendError,
          "We couldn’t resend the code. Please try again shortly.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#7a0f1c] lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)]">
      {/* Brand panel */}
      <aside
        className="relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex xl:p-14"
        style={{
          backgroundImage:
            "linear-gradient(160deg, #4d0712 0%, #7a0f1c 42%, #9c1124 76%, #c2263f 100%)",
        }}
      >
        <GlowLights count={18} />
        <Sparkles count={16} />
        <Snowfall contained count={24} />
        <HangingOrnaments
          colors={["gold", "red", "emerald", "gold", "ice", "plum", "red"]}
          className="hidden xl:block"
        />
        <GiftPile
          width={158}
          className="christmas-float pointer-events-none absolute right-4 bottom-4 opacity-95"
        />
        <ChristmasTrees className="pointer-events-none absolute bottom-0 left-0 w-48 opacity-90 xl:w-60" />
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_100%_0%,rgba(255,209,102,0.18),transparent_60%)]" />
        <CompassMark className="absolute -top-20 -right-16 size-80 text-white/10" />
        <Wreath className="christmas-sway pointer-events-none absolute top-24 right-10 size-28 opacity-90" />

        <Link to="/" className="relative inline-flex items-center gap-3">
          <span className="rounded-xl bg-white p-1.5">
            <BrandLogo className="h-10 w-auto" />
          </span>
        </Link>

        <div className="relative max-w-md">
          <p className="text-[10px] font-semibold tracking-[0.22em] text-amber-200/90 uppercase">
            Guest account
          </p>
          <h2 className="mt-4 text-balance font-serif text-[2.6rem] leading-[1.08]">
            Your Cebu trips,{" "}
            <em className="text-rose-100/90">one login away.</em>
          </h2>
          <p className="mt-5 text-[13px] leading-6 text-rose-50/85">
            Sign in with the Gmail and password you registered. New guests
            verify their Gmail once, then log in directly from then on.
          </p>

          <ul className="mt-8 space-y-3">
            {benefits.map((benefit) => (
              <li
                key={benefit}
                className="flex items-center gap-2.5 text-[12px] text-rose-50/90"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white/10">
                  <Check className="size-3" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[11px] text-rose-100/80">
          <ShieldCheck className="size-3.5" />
          Passwords are hashed with scrypt; codes expire after 10 minutes.
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col overflow-hidden bg-gradient-to-b from-[#a11228] via-[#8b0f20] to-[#7a0f1c] text-white">
        <GlowLights count={16} />
        <Sparkles count={14} />
        <Snowfall contained count={24} />
        <GiftPile
          width={130}
          className="christmas-float pointer-events-none absolute bottom-4 left-3 hidden opacity-95 md:block"
        />
        <div className="relative flex items-center justify-between px-5 py-5 sm:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-rose-100/90 transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5" />
            Back home
          </Link>
          <span className="flex items-center gap-1.5 text-[11px] text-rose-100/85">
            <LockKeyhole className="size-3" />
            Gmail + password
          </span>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center px-4 pt-2 pb-14 sm:px-5">
          {/* Centred brand mark with its own Christmas dressing. */}
          <div className="relative mb-7 flex flex-col items-center">
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-amber-300/30 blur-2xl"
              />
              {/* The badge fills the circle edge to edge — no inset, no ring. */}
              <span className="relative grid size-24 place-items-center overflow-hidden rounded-full shadow-xl shadow-black/30 sm:size-28">
                <BrandLogo className="size-full object-cover sm:size-full" />
              </span>
              <SantaHat className="christmas-sway pointer-events-none absolute -top-3 -right-2 w-12 drop-shadow-md sm:w-14" />
              <OrnamentBall
                color="gold"
                hang
                size={26}
                className="christmas-swing pointer-events-none absolute -top-7 -left-4"
              />
              <OrnamentBall
                color="red"
                size={20}
                className="christmas-float pointer-events-none absolute -right-6 bottom-1"
              />
            </div>
          </div>

          <div className="w-full max-w-sm rounded-3xl border border-white/25 bg-white/10 p-5 shadow-xl shadow-black/20 backdrop-blur-md sm:p-6">
            <div className="mb-7">
              <FestivePill className="mb-3">
                Merry Christmas · Your trips are waiting
              </FestivePill>
              <p className="text-[10.5px] font-semibold tracking-[0.18em] text-amber-200/90 uppercase">
                {step === "verify"
                  ? "Verify your Gmail"
                  : mode === "login"
                    ? "Guest log in"
                    : "New guest registration"}
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                {step === "verify"
                  ? "Check your inbox"
                  : mode === "login"
                    ? "Welcome back"
                    : "Create your guest account"}
              </h1>
              <p className="mt-2 text-[13px] leading-6 text-rose-50/85">
                {step === "verify" && pending
                  ? `Enter the six-digit code we sent to ${pending.email}.`
                  : mode === "login"
                    ? "Log in with your registered Gmail and password. No verification code needed."
                    : "Register with Gmail, verify once, and you're in."}
              </p>
            </div>

            {resetNotice && step === "details" && mode === "login" && (
              <p className="mb-4 rounded-lg bg-emerald-400/15 px-3 py-2 text-[12px] leading-5 text-emerald-50 ring-1 ring-emerald-200/30">
                Password updated. Log in with your new password.
              </p>
            )}

            {step === "details" && (
              <div
                className="mb-5 grid grid-cols-2 gap-1 rounded-full border border-white/20 bg-white/10 p-1"
                role="tablist"
                aria-label="Authentication mode"
              >
                {(["login", "signup"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={mode === option}
                    onClick={() => switchMode(option)}
                    className={
                      mode === option
                        ? "rounded-full bg-white py-2 text-[12px] font-semibold text-[#7a0f1c] shadow-sm"
                        : "rounded-full py-2 text-[12px] font-medium text-rose-100/80 transition-colors hover:text-white"
                    }
                  >
                    {option === "login" ? "Log in" : "Sign up"}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <div className="mb-4">
                <ErrorNote>{error}</ErrorNote>
              </div>
            )}

            {step === "verify" && pending ? (
              <form onSubmit={handleVerify} className="space-y-5">
                <input type="hidden" name="email" value={pending.email} />

                <div className="flex justify-center">
                  <InputOTP
                    value={otp}
                    onChange={setOtp}
                    maxLength={6}
                    disabled={busy}
                    autoFocus
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" &&
                        otp.length === 6 &&
                        !busy &&
                        secondsLeft > 0
                      ) {
                        const form = (event.target as HTMLElement).closest(
                          "form",
                        );
                        form?.requestSubmit();
                      }
                    }}
                  >
                    <InputOTPGroup>
                      {Array.from({ length: 6 }).map((_, index) => (
                        <InputOTPSlot
                          key={index}
                          index={index}
                          className="border-white/30 bg-white/10 text-white"
                        />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-rose-100/85">
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="size-3.5" />
                    {secondsLeft > 0
                      ? `Expires in ${expiryLabel}`
                      : "Code expired"}
                  </span>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={busy || resendIn > 0}
                    className="font-semibold text-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                  </button>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full gap-2 rounded-full bg-amber-300 text-[13px] font-semibold text-[#7a0f1c] hover:bg-amber-200"
                  disabled={busy || otp.length !== 6 || secondsLeft === 0}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Check className="size-4" />
                  )}
                  {busy ? "Creating account…" : "Verify & create account"}
                </Button>

                <button
                  type="button"
                  onClick={() => {
                    setStep("details");
                    setPending(null);
                    setOtp("");
                    setError(null);
                  }}
                  className="mx-auto block text-[12px] font-medium text-rose-100/85 transition-colors hover:text-white"
                >
                  Use a different Gmail
                </button>
              </form>
            ) : mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-rose-50/90">
                    Gmail address
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-rose-100/60" />
                    <Input
                      id="login-email"
                      name="email"
                      type="email"
                      placeholder="you@gmail.com"
                      autoComplete="email"
                      className="h-11 border-white/30 bg-white/10 pl-9 text-white placeholder:text-rose-100/55"
                      disabled={busy}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="login-password" className="text-rose-50/90">
                      Password
                    </Label>
                    <Link
                      to="/forgot-password"
                      className="text-[11.5px] font-semibold text-amber-200 hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <PasswordInput
                    id="login-password"
                    name="password"
                    autoComplete="current-password"
                    placeholder="Your password"
                    disabled={busy}
                    className="border-white/30 bg-white/10 text-white placeholder:text-rose-100/55"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full gap-2 rounded-full bg-amber-300 text-[13px] font-semibold text-[#7a0f1c] hover:bg-amber-200"
                  disabled={busy}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowRight className="size-4" />
                  )}
                  {busy ? "Logging in…" : "Log in"}
                </Button>

                <p className="text-center text-[11.5px] leading-5 text-rose-100/85">
                  New to Cosmos Compass Adventure Philippines?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-semibold text-amber-200 hover:underline"
                  >
                    Create an account
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleSignupDetails} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name" className="text-rose-50/90">
                    Full name
                  </Label>
                  <Input
                    id="signup-name"
                    name="name"
                    placeholder="Maria Santos"
                    autoComplete="name"
                    className="h-11 border-white/30 bg-white/10 text-white placeholder:text-rose-100/55"
                    disabled={busy}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-rose-50/90">
                    Gmail address
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-rose-100/60" />
                    <Input
                      id="signup-email"
                      name="email"
                      type="email"
                      placeholder="you@gmail.com"
                      autoComplete="email"
                      className="h-11 border-white/30 bg-white/10 pl-9 text-white placeholder:text-rose-100/55"
                      disabled={busy}
                      required
                    />
                  </div>
                  <p className="text-[10.5px] text-rose-100/75">
                    We&apos;ll send a one-time code to this Gmail.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="text-rose-50/90">
                    Create password
                  </Label>
                  <PasswordInput
                    id="signup-password"
                    name="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    disabled={busy}
                    className="border-white/30 bg-white/10 text-white placeholder:text-rose-100/55"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="signup-confirm" className="text-rose-50/90">
                    Confirm password
                  </Label>
                  <PasswordInput
                    id="signup-confirm"
                    name="confirm"
                    autoComplete="new-password"
                    placeholder="Repeat your password"
                    disabled={busy}
                    className="border-white/30 bg-white/10 text-white placeholder:text-rose-100/55"
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full gap-2 rounded-full bg-amber-300 text-[13px] font-semibold text-[#7a0f1c] hover:bg-amber-200"
                  disabled={busy}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <ArrowRight className="size-4" />
                  )}
                  {busy ? "Sending code…" : "Create account"}
                </Button>

                <p className="text-center text-[11px] leading-5 text-rose-100/85">
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-amber-200 hover:underline"
                  >
                    Log in instead
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function AuthPage(props: AuthProps) {
  return (
    <Suspense>
      <Auth {...props} />
    </Suspense>
  );
}
