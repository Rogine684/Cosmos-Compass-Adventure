import type { ReactNode } from "react";
import { Link } from "react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { useSite } from "@/hooks/use-site";

export type LegalPolicySlug =
  | "terms"
  | "privacy"
  | "refund"
  | "guest"
  | "incident";

const POLICY_PATHS: Record<LegalPolicySlug, string> = {
  terms: "/legal/terms",
  privacy: "/legal/privacy",
  refund: "/legal/refund",
  guest: "/legal/guest",
  incident: "/legal/incident",
};

type LegalBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

/**
 * The policy wording is edited by hand in the admin portal, so it stays plain
 * text: "## " marks a section heading, "- " marks a bullet and a blank line
 * separates paragraphs.
 */
export function parseLegalBody(body: string): LegalBlock[] {
  const blocks: LegalBlock[] = [];

  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith("## ")) {
      blocks.push({ kind: "heading", text: line.slice(3).trim() });
      continue;
    }

    if (line.startsWith("- ")) {
      const item = line.slice(2).trim();
      const last = blocks[blocks.length - 1];
      if (last && last.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      continue;
    }

    blocks.push({ kind: "paragraph", text: line });
  }

  return blocks;
}

export function LegalDocument({
  policy,
  title,
  effectiveDate,
  body,
  notice,
}: {
  policy: LegalPolicySlug;
  title: string;
  effectiveDate: string;
  body: string;
  notice?: ReactNode;
}) {
  const site = useSite();

  const policies: { slug: LegalPolicySlug; label: string }[] = [
    { slug: "terms", label: site.legalTermsTitle },
    { slug: "privacy", label: site.legalPrivacyTitle },
    { slug: "refund", label: site.legalRefundTitle },
    { slug: "guest", label: site.legalGuestTitle },
    { slug: "incident", label: site.legalIncidentTitle },
  ];

  const blocks = parseLegalBody(body);

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-20">
      <article className="rounded-2xl border border-slate-200/80 bg-white/95 p-8 shadow-sm sm:p-10">
        <span className="mb-2 block text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-700/90">
          {site.legalEyebrow}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </h1>
        <p className="mt-1 text-[13px] text-slate-500">
          Effective {effectiveDate}
        </p>

        {notice ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
            {notice}
          </div>
        ) : null}

        <div className="mt-8 border-t border-slate-200/80 pt-6 text-[15px] leading-relaxed text-slate-700">
          {blocks.map((block, index) => {
            if (block.kind === "heading") {
              return (
                <h2
                  key={index}
                  className="mt-8 text-[13px] font-bold tracking-[0.08em] text-slate-900 uppercase first:mt-0"
                >
                  {block.text}
                </h2>
              );
            }

            if (block.kind === "list") {
              return (
                <ul key={index} className="mt-3 list-disc space-y-2 pl-5">
                  {block.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              );
            }

            return (
              <p key={index} className="mt-3 first:mt-0">
                {block.text}
              </p>
            );
          })}
        </div>

        <div className="mt-10 border-t border-slate-200/80 pt-6">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
            Related policies
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {policies
              .filter((entry) => entry.slug !== policy)
              .map((entry) => (
                <li key={entry.slug}>
                  <Link
                    to={POLICY_PATHS[entry.slug]}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
                  >
                    {entry.label}
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        <div className="mt-6 rounded-xl bg-slate-50 p-5 text-[13px] text-slate-600">
          <p className="font-semibold text-slate-800">
            Questions about this policy?
          </p>
          <p className="mt-1">
            Message Customer Service and a member of our team replies in the
            same thread.
          </p>
          <ul className="mt-3 space-y-1.5">
            {site.contactEmail ? (
              <li className="flex items-center gap-2">
                <Mail className="size-3.5 shrink-0 text-slate-400" />
                <a
                  href={"mailto:" + site.contactEmail}
                  className="underline underline-offset-2 hover:text-slate-900"
                >
                  {site.contactEmail}
                </a>
              </li>
            ) : null}
            {site.contactMobile ? (
              <li className="flex items-center gap-2">
                <Phone className="size-3.5 shrink-0 text-slate-400" />
                <a
                  href={"tel:" + site.contactMobile.replace(/\s+/g, "")}
                  className="underline underline-offset-2 hover:text-slate-900"
                >
                  {site.contactMobile}
                </a>
              </li>
            ) : null}
            {site.contactAddress ? (
              <li className="flex items-center gap-2">
                <MapPin className="size-3.5 shrink-0 text-slate-400" />
                <span>{site.contactAddress}</span>
              </li>
            ) : null}
          </ul>
        </div>
      </article>
    </div>
  );
}
