import { AlertTriangle } from "lucide-react";
import { LegalDocument } from "@/components/legal-document";
import { useSite } from "@/hooks/use-site";

export default function LegalRefund() {
  const site = useSite();

  return (
    <LegalDocument
      policy="refund"
      title={site.legalRefundTitle}
      effectiveDate={site.legalEffectiveDate}
      body={site.legalRefundBody}
      notice={
        <p className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-amber-900">
          <AlertTriangle className="mt-0.5 shrink-0 size-5 text-amber-600" />
          <span>
            Bookings are non-refundable once the twelve-hour free-cancellation
            window closes. If we or the Tour Operator cancel the tour, amounts
            paid are refunded in full.
          </span>
        </p>
      }
    />
  );
}
