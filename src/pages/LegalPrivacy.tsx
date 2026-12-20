import { Shield } from "lucide-react";
import { LegalDocument } from "@/components/legal-document";
import { useSite } from "@/hooks/use-site";

export default function LegalPrivacy() {
  const site = useSite();

  return (
    <LegalDocument
      policy="privacy"
      title={site.legalPrivacyTitle}
      effectiveDate={site.legalEffectiveDate}
      body={site.legalPrivacyBody}
      notice={
        <p className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-amber-900">
          <Shield className="mt-0.5 shrink-0 size-4 text-amber-600" />
          <span>
            Your personal information is collected and handled in line with the
            Data Privacy Act of 2012 (Republic Act No. 10173), its Implementing
            Rules and Regulations and the issuances of the National Privacy
            Commission.
          </span>
        </p>
      }
    />
  );
}
