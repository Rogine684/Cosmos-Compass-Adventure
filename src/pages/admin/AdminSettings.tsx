import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useSite } from "@/hooks/use-site";
import { SITE_DEFAULTS } from "@/lib/site-defaults";
import { ADMIN_EMAIL } from "@/convex/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Images,
  Loader2,
  QrCode,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  Type,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminSettings() {
  const { user } = useAuth();
  const settings = useSite();
  const update = useMutation(api.siteContent.update);
  const resetTransactions = useMutation(api.admin.resetTransactions);

  const [accountName, setAccountName] = useState<string | null>(null);
  const [accountNumber, setAccountNumber] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const value = settings ?? SITE_DEFAULTS;
  const accountNameValue = accountName ?? value.paymentAccountName;
  const accountNumberValue = accountNumber ?? value.paymentAccountNumber;

  async function runReset() {
    setResetting(true);
    try {
      const result = await resetTransactions({});
      toast.success(
        `Reset complete — ${result.removed} transaction record${result.removed === 1 ? "" : "s"} removed.`,
      );
      setResetOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not reset the records.",
      );
    } finally {
      setResetting(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      await update({
        paymentAccountName: accountNameValue.trim(),
        paymentAccountNumber: accountNumberValue.trim(),
      });
      toast.success("Payment defaults saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save settings.",
      );
    } finally {
      setBusy(false);
    }
  }

  const sections = [
    {
      label: "Booking management",
      href: "/admin/bookings",
      icon: CalendarDays,
    },
    { label: "Online payment", href: "/admin/payments", icon: QrCode },
    { label: "Website content", href: "/admin/content", icon: Type },
    { label: "Slideshow editor", href: "/admin/slideshow", icon: Images },
    { label: "Notifications", href: "/admin/notifications", icon: Bell },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Settings
        </h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Administrator account and payment defaults.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-4">
          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Administrator account
            </h3>
            <dl className="mt-4 divide-y divide-sky-100 text-[12.5px]">
              {[
                ["Name", user?.name?.trim() || "Administrator"],
                ["Email", user?.email ?? ADMIN_EMAIL],
                ["Role", user?.role ?? "admin"],
                [
                  "Email status",
                  user?.emailVerificationTime
                    ? "Verified"
                    : "Pending verification",
                ],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-6 py-2.5"
                >
                  <dt className="text-slate-500">{label}</dt>
                  <dd className="max-w-[62%] text-right font-medium break-words text-slate-900">
                    {val}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-[11.5px] leading-5 text-slate-600">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Only this Gmail address can access the admin portal. Access is
              enforced on every server query and mutation.
            </p>
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Payment defaults
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="accountName">Account name</Label>
                <Input
                  id="accountName"
                  value={accountNameValue}
                  onChange={(event) => setAccountName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="accountNumber">Account number</Label>
                <Input
                  id="accountNumber"
                  value={accountNumberValue}
                  onChange={(event) => setAccountNumber(event.target.value)}
                />
              </div>
            </div>
            <Button
              type="button"
              onClick={() => void save()}
              disabled={busy}
              className="mt-4 h-10 gap-2 rounded-full px-5 text-[12.5px]"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save defaults
            </Button>
          </section>

          <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-rose-700 uppercase">
              Reset transactions
            </h3>
            <p className="mt-2 text-[12.5px] leading-6 text-slate-600">
              Clears every booking, payment and notification so the dashboard
              counters go back to zero. Tour offers, photos, website content and
              user accounts are not touched.
            </p>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-rose-300 bg-white px-5 text-[12.5px] font-medium text-rose-600 transition-colors hover:bg-rose-100"
            >
              <RotateCcw className="size-4" />
              Reset all transactions
            </button>
          </section>
        </div>

        <aside className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="flex items-center gap-2 text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            <SettingsIcon className="size-4" /> Quick links
          </h3>
          <ul className="mt-3 space-y-1.5">
            {sections.map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-sky-50 hover:text-primary"
                >
                  <span className="flex items-center gap-2">
                    <item.icon className="size-3.5" />
                    {item.label}
                  </span>
                  <ArrowUpRight className="size-3.5 opacity-60" />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <AlertDialog open={resetOpen} onOpenChange={(open) => setResetOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset all transactions?</AlertDialogTitle>
            <AlertDialogDescription>
              Every booking, payment and notification is permanently deleted,
              and the admin dashboard returns to zero. Tour offers, photos and
              website content stay exactly as they are. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={resetting}
              onClick={(event) => {
                event.preventDefault();
                void runReset();
              }}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {resetting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Resetting…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" /> Reset everything
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
