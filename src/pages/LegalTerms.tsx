import { Link } from "react-router";
import { BookOpen } from "lucide-react";
import { LegalDocument } from "@/components/legal-document";
import { useSite } from "@/hooks/use-site";

export default function LegalTerms() {
  const site = useSite();

  return (
    <LegalDocument
      policy="terms"
      title={site.legalTermsTitle}
      effectiveDate={site.legalEffectiveDate}
      body={site.legalTermsBody}
      notice={
        <p className="flex items-start gap-2.5 text-[15px] leading-relaxed font-medium text-amber-900">
          <BookOpen className="mt-0.5 shrink-0 size-4 text-amber-600" />
          <span>
            These Terms are read together with the{" "}
            <Link
              to="/legal/refund"
              className="underline underline-offset-2 hover:text-amber-950"
            >
              Refund Policy
            </Link>
            , the{" "}
            <Link
              to="/legal/guest"
              className="underline underline-offset-2 hover:text-amber-950"
            >
              Guest Policy
            </Link>{" "}
            and the{" "}
            <Link
              to="/legal/incident"
              className="underline underline-offset-2 hover:text-amber-950"
            >
              Incident Policy
            </Link>
            , which form part of them.
          </span>
        </p>
      }
    />
  );
}
