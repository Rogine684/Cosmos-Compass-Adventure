import { Brand, CompassMark } from "@/components/site-chrome";
import { PasswordInput } from "@/components/password-input";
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
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";

const RESET_CODE_TTL_MS = 15 * 60 * 1000;

export default function ForgotPassword() {
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [expiresAt, setExpiresAt] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const expiryLabel = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60,
  ).padStart(2, "0")}`;

  async function sendResetCode(target: string) {
    await signIn("password", { email: target, flow: "reset" });
    setEmail(target);
    setStep("reset");
    setOtp("");
    setExpiresAt(Date.now() + RESET_CODE_TTL_MS);
    setResendAt(Date.now() + 60_000);
  }

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const data = new FormData(event.currentTarget);
    const target = normalizeEmail(String(data.get("email") ?? ""));

    if (!isGmailAddress(target)) {
      setError("Enter the Gmail address you registered with.");
      return;
    }

    setBusy(true);
    try {
      await sendResetCode(target);
      toast.success("A password reset code is on its way to your Gmail.");
    } catch (requestError) {
      setError(
        authErrorMessage(
          requestError,
          "We couldn’t send a reset code to that Gmail address. Check it and try again.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (expiresAt <= Date.now()) {
      setError("That reset code has expired. Request a new one.");
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code from your Gmail.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("newPassword") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    const problem = passwordProblem(newPassword);
    if (problem) {
      setError(problem);
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords don’t match. Please re-enter them.");
      return;
    }

    setBusy(true);
    try {
      await signIn("password", {
        email,
        code: otp,
        newPassword,
        flow: "reset-verification",
      });
      // The reset flow signs the guest in; log out so they can use the new
      // password on the log-in portal as required.
      await signOut();
      toast.success("Password updated. Log in with your new password.");
      navigate("/auth?mode=login&reset=1", { replace: true });
    } catch (resetError) {
      setOtp("");
      setError(
        authErrorMessage(
          resetError,
          "That reset code is incorrect or has expired. Request a new one.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (resendIn > 0 || !email) return;
    setBusy(true);
    setError(null);
    try {
      await sendResetCode(email);
      toast.success("A new reset code has been sent.");
    } catch (requestError) {
      setError(
        authErrorMessage(
          requestError,
          "We couldn’t resend the code. Please try again shortly.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Brand />
        <Link
          to="/auth"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-[12px] font-medium transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          Back to log in
        </Link>
      </header>

      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_0%,oklch(0.95_0.03_185)_0%,transparent_60%)]" />
        <CompassMark className="text-primary/8 pointer-events-none absolute -top-10 -right-10 size-72" />

        <div className="surface relative w-full max-w-md overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="bg-primary/8 text-primary grid size-11 place-items-center rounded-xl">
            <KeyRound className="size-5" strokeWidth={1.7} />
          </div>

          <p className="text-muted-foreground mt-5 text-[10.5px] font-semibold tracking-[0.18em] uppercase">
            Account recovery
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {step === "request" ? "Reset your password" : "Enter your reset code"}
          </h1>
          <p className="text-muted-foreground mt-2 text-[13px] leading-6">
            {step === "request"
              ? "Enter the Gmail address on your guest account. We’ll send a six-digit code to verify it’s you."
              : `We sent a code to ${email}. Enter it below and choose a new password.`}
          </p>

          {error && (
            <p
              role="alert"
              className="bg-destructive/8 text-destructive mt-4 rounded-lg px-3 py-2 text-[12px] leading-5"
            >
              {error}
            </p>
          )}

          {step === "request" ? (
            <form onSubmit={handleRequest} className="mt-5 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email">Gmail address</Label>
                <div className="relative">
                  <Mail className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="reset-email"
                    name="email"
                    type="email"
                    placeholder="you@gmail.com"
                    autoComplete="email"
                    className="bg-card h-11 pl-9"
                    disabled={busy}
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="h-11 w-full gap-2 rounded-full text-[13px]"
                disabled={busy}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <ArrowRight className="size-4" />
                )}
                {busy ? "Sending code…" : "Send reset code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div className="flex justify-center">
                <InputOTP
                  value={otp}
                  onChange={setOtp}
                  maxLength={6}
                  disabled={busy}
                  autoFocus
                >
                  <InputOTPGroup>
                    {Array.from({ length: 6 }).map((_, index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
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
                  className="text-primary font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                </button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">New password</Label>
                <PasswordInput
                  id="new-password"
                  name="newPassword"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  disabled={busy}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <PasswordInput
                  id="confirm-password"
                  name="confirm"
                  autoComplete="new-password"
                  placeholder="Repeat your new password"
                  disabled={busy}
                  required
                />
              </div>

              <Button
                type="submit"
                className="h-11 w-full gap-2 rounded-full text-[13px]"
                disabled={busy || otp.length !== 6 || secondsLeft === 0}
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                {busy ? "Updating password…" : "Update password"}
              </Button>

              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setOtp("");
                  setError(null);
                  setEmail("");
                }}
                className="text-muted-foreground hover:text-foreground mx-auto block text-[12px] font-medium transition-colors"
              >
                Use a different Gmail
              </button>
            </form>
          )}

          <div className="text-muted-foreground mt-6 flex items-start gap-2 border-t border-border/70 pt-4 text-[10.5px] leading-5">
            <ShieldCheck className="text-primary mt-0.5 size-3.5 shrink-0" />
            Reset codes expire after 15 minutes and can only be used once.
          </div>
        </div>
      </main>
    </div>
  );
}
