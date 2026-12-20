import { AlertTriangle } from "lucide-react";
import { LegalDocument } from "@/components/legal-document";
import { useSite } from "@/hooks/use-site";

export default function LegalIncident() {
  const site = useSite();

  return (
    <LegalDocument
      policy="incident"
      title={site.legalIncidentTitle}
      effectiveDate={site.legalEffectiveDate}
      body={site.legalIncidentBody}
      notice={
        <p className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-amber-900">
          <AlertTriangle className="mt-0.5 shrink-0 size-5 text-amber-600" />
          <span>
            Cosmos Compass Adventure Philippines books and coordinates your
            tour. From handover at the meeting point, the tour is delivered and
            supervised by the Tour
            Operator, who is responsible for it.
          </span>
        </p>
      }
    />
  );
}
