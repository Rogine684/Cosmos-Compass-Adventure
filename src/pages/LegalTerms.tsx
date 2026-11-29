import { Container } from "@/components/site-chrome";
import { useSite } from "@/hooks/use-site";
import { BookOpen } from "lucide-react";

export default function LegalTerms() {
  const site = useSite();

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-8 shadow-sm sm:p-10">
        <span className="mb-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-700/90">
          {site.legalEyebrow}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {site.legalTermsTitle}
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Effective {site.legalEffectiveDate}
        </p>

        <div className="mt-8 border-t border-slate-200/80 pt-6 text-base leading-relaxed text-slate-700 whitespace-pre-wrap">
          {site.legalTermsBody}
        </div>

        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="flex items-start gap-2.5 text-base leading-relaxed font-medium text-amber-900">
            <BookOpen className="mt-0.5 shrink-0 size-4 text-amber-600" />
            <span>
              Before booking, please review the{" "}
              <a
                href="/legal/refund"
                className="underline underline-offset-2 hover:text-amber-950"
              >
                Refund Policy
              </a>
              , which states that no refunds are given once a booking is
              confirmed.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
