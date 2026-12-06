import { Users } from "lucide-react";
import { LegalDocument } from "@/components/legal-document";
import { useSite } from "@/hooks/use-site";

export default function LegalGuestPolicy() {
  const site = useSite();

  return (
    <LegalDocument
      policy="guest"
      title={site.legalGuestTitle}
      effectiveDate={site.legalEffectiveDate}
      body={site.legalGuestBody}
      notice={
        <p className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-amber-900">
          <Users className="mt-0.5 shrink-0 size-4 text-amber-600" />
          <span>
            This policy applies to every guest named on a booking, including
            children and guests added at the pickup point. Booking a seat means
            all guests accept it.
          </span>
        </p>
      }
    />
  );
}
