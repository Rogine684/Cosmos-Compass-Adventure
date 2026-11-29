import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SITE_DEFAULTS } from "@/lib/site-defaults";
import { useSite } from "@/hooks/use-site";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/image-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Plus, QrCode, Save, Trash2 } from "lucide-react";

const DEFAULT_METHOD_NAMES = ["GCash", "Maya", "PayPal", "Bank Transfer"];

export default function AdminOnlinePayment() {
  const settings = useSite();
  const update = useMutation(api.siteContent.update);

  const [instructions, setInstructions] = useState<string | null>(null);
  const [accountName, setAccountName] = useState<string | null>(null);
  const [accountNumber, setAccountNumber] = useState<string | null>(null);
  const [methods, setMethods] = useState<
    { name: string; qrUrl: string }[] | null
  >(null);
  const [busy, setBusy] = useState(false);

  const value = settings ?? SITE_DEFAULTS;
  const instructionsValue = instructions ?? value.onlinePaymentInstructions;
  const accountNameValue = accountName ?? value.paymentAccountName;
  const accountNumberValue = accountNumber ?? value.paymentAccountNumber;
  // Start admins off with the common methods so they only need to upload each
  // QR code; they can rename or remove any row before saving.
  const methodsValue =
    methods ??
    (value.paymentMethods.length > 0
      ? value.paymentMethods
      : DEFAULT_METHOD_NAMES.map((name) => ({ name, qrUrl: "" })));

  function addMethod() {
    setMethods([...methodsValue, { name: "", qrUrl: "" }]);
  }

  function updateMethod(index: number, patch: Partial<{ name: string; qrUrl: string }>) {
    setMethods(
      methodsValue.map((method, i) =>
        i === index ? { ...method, ...patch } : method,
      ),
    );
  }

  function removeMethod(index: number) {
    setMethods(methodsValue.filter((_, i) => i !== index));
  }

  async function save() {
    setBusy(true);
    try {
      await update({
        onlinePaymentInstructions: instructionsValue.trim(),
        paymentAccountName: accountNameValue.trim(),
        paymentAccountNumber: accountNumberValue.trim(),
        paymentMethods: methodsValue
          .filter((method) => method.qrUrl.trim() || method.name.trim())
          .map((method) => ({
            name: method.name.trim() || "Payment method",
            qrUrl: method.qrUrl.trim(),
          })),
      });
      toast.success("Online payment details saved. Guests see them at checkout.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save payment details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Online payment
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Upload your QR code and payment instructions. Guests are never
            redirected to GCash, Maya or a bank app.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="h-10 gap-2 rounded-full px-5 text-[12.5px]"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save details
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-4">
          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
                Other payment methods
              </h3>
              <Button
                type="button"
                variant="outline"
                onClick={addMethod}
                className="h-9 gap-1.5 rounded-full border-slate-200 px-4 text-[12px]"
              >
                <Plus className="size-3.5" />
                Add payment method
              </Button>
            </div>
            <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
              Add as many as you need — GCash, Maya, bank transfer, any other
              account. Each method shows its name and QR code photo to guests.
            </p>

            {methodsValue.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 py-6 text-center text-[12px] text-slate-500">
                No extra payment methods yet. Use “Add payment method” above.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {methodsValue.map((method, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-sky-100 bg-sky-50/30 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <Label htmlFor={`method-name-${index}`}>
                          Payment method name
                        </Label>
                        <Input
                          id={`method-name-${index}`}
                          value={method.name}
                          placeholder="GCash, Maya, BPI transfer…"
                          onChange={(event) =>
                            updateMethod(index, { name: event.target.value })
                          }
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove payment method ${index + 1}`}
                        onClick={() => removeMethod(index)}
                        className="mt-6 shrink-0 rounded-full text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <div className="mt-3">
                      <ImageUpload
                        label="QR code image"
                        value={method.qrUrl}
                        onChange={(next) => updateMethod(index, { qrUrl: next })}
                        hint="Upload the QR photo guests scan for this method."
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
            <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
              Payment instructions
            </h3>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="instructions">Instructions shown to guests</Label>
                <Textarea
                  id="instructions"
                  rows={4}
                  value={instructionsValue}
                  onChange={(event) => setInstructions(event.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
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
                    placeholder="09XX XXX XXXX"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
            What the guest sees
          </p>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-center gap-2">
              <QrCode className="size-4 text-amber-700" />
              <p className="text-[12px] font-semibold text-amber-900">
                Online Payment
              </p>
            </div>
            {methodsValue.find((method) => method.qrUrl) ? (
              <img
                src={methodsValue.find((method) => method.qrUrl)!.qrUrl}
                alt="Payment QR code preview"
                className="mt-3 size-40 rounded-xl border border-amber-200 bg-white object-contain p-2"
              />
            ) : (
              <div className="mt-3 grid size-40 place-items-center rounded-xl border border-dashed border-amber-300 bg-white text-center text-[11px] text-amber-700">
                No QR code uploaded yet
              </div>
            )}
            <p className="mt-3 text-[11.5px] leading-5 text-amber-900">
              {instructionsValue}
            </p>
            <p className="mt-3 rounded-lg bg-amber-200/70 px-2.5 py-2 text-[10.5px] leading-4 font-semibold text-amber-950">
              PLEASE BE NOTED: Online payment methods may include a service charge
              added by your app or bank. After scanning and completing your payment,
              please send your booking reference number and payment transaction
              screenshot to Customer Service for Online Payment Confirmation.
            </p>
          </div>
          {methodsValue.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-white p-3">
              <p className="text-[10.5px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
                Other payment methods
              </p>
              <ul className="mt-2 space-y-2">
                {methodsValue.map((method, index) => (
                  <li key={index} className="flex items-center gap-2">
                    {method.qrUrl ? (
                      <img
                        src={method.qrUrl}
                        alt={`${method.name} QR code preview`}
                        className="size-10 shrink-0 rounded-lg border border-amber-100 bg-white object-contain p-0.5"
                      />
                    ) : (
                      <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-dashed border-amber-300 text-[9px] text-amber-700">
                        QR
                      </div>
                    )}
                    <span className="min-w-0 text-[11.5px] font-medium break-words text-slate-700">
                      {method.name || "Untitled method"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="px-1 text-[11px] leading-5 text-slate-500">
            Online payments stay unverified until you confirm them from the
            Booking page.
          </p>
        </aside>
      </div>
    </div>
  );
}
