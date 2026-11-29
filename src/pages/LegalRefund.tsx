import { Container } from "@/components/site-chrome";
import { useSite } from "@/hooks/use-site";
import { AlertTriangle } from "lucide-react";

export default function LegalRefund() {
  const site = useSite();

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-8 shadow-sm sm:p-10">
        <span className="mb-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-700/90">
          {site.legalEyebrow}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {site.legalRefundTitle}
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Effective {site.legalEffectiveDate}
        </p>

        <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-5">
          <p className="flex items-start gap-2.5 text-base leading-relaxed font-medium text-amber-900">
            <AlertTriangle className="mt-0.5 shrink-0 size-5 text-amber-600" />
            <span>No refunds. Once a booking is confirmed, no refund is given.</span>
          </p>
        </div>

        <div className="mt-8 border-t border-slate-200/80 pt-6 text-base leading-relaxed text-slate-700 whitespace-pre-wrap">
          {site.legalRefundBody}
        </div>
      </div>
    </div>
  );
}
