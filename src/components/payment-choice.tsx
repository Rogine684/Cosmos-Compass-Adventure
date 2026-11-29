import { Button } from "@/components/ui/button";
import { peso } from "@/lib/format";
import type { SiteSettings } from "@/lib/site-defaults";
import { cn } from "@/lib/utils";
import { Banknote, MessageSquare, QrCode } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

/** Offered until the administrator saves their own methods in the admin portal. */
const DEFAULT_ONLINE_METHODS = ["GCash", "Maya", "PayPal", "Bank Transfer"];

function OnlineDetails({
  site,
  amount,
  reference,
}: {
  site: SiteSettings;
  amount: number;
  reference?: string;
}) {
  // Admins pick the method list in the Online Payment editor. If they have not
  // added any yet, guests still get the common choices, and each one reveals
  // its own QR once uploaded.
  const methods =
    site.paymentMethods.length > 0
      ? site.paymentMethods
      : DEFAULT_ONLINE_METHODS.map((name) => ({ name, qrUrl: "" }));

  const [selected, setSelected] = useState<number | null>(null);
  const method = selected === null ? null : (methods[selected] ?? null);
  const qrSrc = method?.qrUrl ?? "";

  return (
    <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-[10.5px] font-bold tracking-[0.16em] text-slate-700 uppercase">
        Online payment details
      </p>

      {methods.length > 0 && (
        <>
          <p className="mt-3 text-[11.5px] font-semibold text-amber-900">
            Choose how you want to pay
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {methods.map((item, index) => (
              <button
                key={`${item.name}-${index}`}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={selected === index}
                className={cn(
                  "rounded-xl border bg-white px-3 py-2 text-left text-[11.5px] font-semibold break-words text-amber-900 transition-all",
                  selected === index
                    ? "border-amber-500 ring-2 ring-amber-200"
                    : "border-amber-200 hover:border-amber-400",
                )}
              >
                {item.name}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
        {qrSrc ? (
          <div className="shrink-0">
            {method && (
              <p className="mb-1 text-center text-[11px] font-semibold text-amber-900">
                {method.name}
              </p>
            )}
            <img
              src={qrSrc}
              alt={method ? `${method.name} QR code` : "Online payment QR code"}
              className="size-40 rounded-xl border border-amber-200 bg-white object-contain p-2"
            />
          </div>
        ) : (
          <div className="grid size-40 shrink-0 place-items-center rounded-xl border border-dashed border-amber-300 bg-white p-3 text-center text-[11px] leading-5 text-amber-700">
            {method
              ? `QR code for ${method.name} is not uploaded yet. Message Customer Service.`
              : "Choose a payment method above to see its QR code"}
          </div>
        )}
        <div className="min-w-0 text-[12px] leading-6 text-amber-900">
          <p>{site.onlinePaymentInstructions}</p>
          <p className="mt-2">
            <span className="font-semibold">Account name:</span>{" "}
            {site.paymentAccountName || "Cosmos Compass Adventure Philippines"}
          </p>
          {site.paymentAccountNumber && (
            <p>
              <span className="font-semibold">Account number:</span>{" "}
              {site.paymentAccountNumber}
            </p>
          )}
          <p className="mt-2">
            <span className="font-semibold">Amount:</span> {peso(amount)}
          </p>
          {reference && (
            <p>
              <span className="font-semibold">Reference:</span> {reference}
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 rounded-lg bg-amber-200/70 px-3 py-2.5 text-[11.5px] leading-5 font-semibold text-amber-950">
        PLEASE BE NOTED: Online payment methods may have a service charge added by
        your app or bank. After scanning and completing your payment, please send
        your booking reference number and payment transaction screenshot to
        Customer Service for Online Payment Confirmation.
      </p>

      <Button
        asChild
        variant="outline"
        className="mt-3 h-9 gap-2 rounded-full border-amber-300 bg-white text-[12px] text-amber-900 hover:bg-amber-100"
      >
        <Link to="/profile/chat">
          <MessageSquare className="size-3.5" />
          Message Customer Service
        </Link>
      </Button>
      <p className="mt-2 text-[11px] text-amber-800">
        Your payment stays unverified until the administrator confirms the
        transaction.
      </p>
    </div>
  );
}

function CashDetails({ amount }: { amount: number }) {
  return (
    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-[12px] leading-6 text-sky-900">
      Pay on the Day: settle {peso(amount)} directly with your guide at the
      start of the tour.
    </div>
  );
}

/**
 * Payment method picker and its QR / cash instructions. Used as the final step
 * before the guest confirms, and read-only on the confirmation screen.
 */
export function PaymentChoice({
  value,
  onChange,
  site,
  amount,
  reference,
  readOnly = false,
}: {
  value: "cash" | "online" | null;
  onChange?: (choice: "cash" | "online") => void;
  site: SiteSettings;
  amount: number;
  reference?: string;
  readOnly?: boolean;
}) {
  if (readOnly) {
    return (
      <div>
        <p className="text-[12.5px] font-semibold">
          {value === "online"
            ? "Online Payment"
            : "Cash on the Day of Activity"}
        </p>
        {value === "online" ? (
          <OnlineDetails site={site} amount={amount} reference={reference} />
        ) : (
          <CashDetails amount={amount} />
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange?.("cash")}
          aria-pressed={value === "cash"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
            value === "cash"
              ? "border-primary bg-primary/[0.045] ring-primary/15 ring-2"
              : "border-border bg-card hover:border-primary/40",
          )}
        >
          <Banknote className="text-primary mt-0.5 size-4 shrink-0" />
          <span>
            <span className="block text-[12.5px] font-semibold">
              Cash on the Day of Activity
            </span>
            <span className="text-muted-foreground block text-[11px] leading-5">
              Settle the balance with your guide at the start of the tour.
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChange?.("online")}
          aria-pressed={value === "online"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
            value === "online"
              ? "border-primary bg-primary/[0.045] ring-primary/15 ring-2"
              : "border-border bg-card hover:border-primary/40",
          )}
        >
          <QrCode className="text-primary mt-0.5 size-4 shrink-0" />
          <span>
            <span className="block text-[12.5px] font-semibold">
              Online Payment
            </span>
            <span className="text-muted-foreground block text-[11px] leading-5">
              Scan our QR code, then send your reference for verification.
            </span>
          </span>
        </button>
      </div>

      {value === "online" && (
        <OnlineDetails site={site} amount={amount} reference={reference} />
      )}
      {value === "cash" && <CashDetails amount={amount} />}
    </>
  );
}
