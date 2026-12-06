import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SITE_DEFAULTS } from "@/lib/site-defaults";
import { useSite } from "@/hooks/use-site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/image-upload";
import { toast } from "sonner";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";

type WhyItem = { title: string; copy: string };
type FaqItem = { q: string; a: string };

export default function AdminContent() {
  const settings = useSite();
  const update = useMutation(api.siteContent.update);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [whyItems, setWhyItems] = useState<WhyItem[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [busy, setBusy] = useState(false);

  const value = { ...SITE_DEFAULTS, ...(settings ?? {}) };

  function field(key: string) {
    const fromValue = (value as unknown as { [k: string]: unknown })[key];
    return String(draft[key] ?? fromValue ?? "");
  }

  function set(key: string, next: string) {
    setDraft((current) => ({ ...current, [key]: next }));
  }

  async function save() {
    setBusy(true);
    try {
      await update({
        heroHeadline: field("heroHeadline") || undefined,
        heroSubline: field("heroSubline") || undefined,
        heroImage: field("heroImage") || undefined,
        welcomeTitle: field("welcomeTitle") || undefined,
        welcomeBody: field("welcomeBody") || undefined,
        aboutEyebrow: field("aboutEyebrow") || undefined,
        aboutTitle: field("aboutTitle") || undefined,
        aboutBody: field("aboutBody") || undefined,
        contactMobile: field("contactMobile") || undefined,
        // These four are optional channels: an empty string is saved as-is so
        // clearing one really hides its row on the guest site.
        contactWhatsApp: field("contactWhatsApp"),
        contactEmail: field("contactEmail") || undefined,
        contactFacebook: field("contactFacebook"),
        contactInstagram: field("contactInstagram"),
        contactTikTok: field("contactTikTok"),
        contactAddress: field("contactAddress") || undefined,
        contactHours: field("contactHours") || undefined,
        logoText: field("logoText") || undefined,
        logoUrl: field("logoUrl") || undefined,
        trustTitle: field("trustTitle") || undefined,
        trustCopy: field("trustCopy") || undefined,
        pickupTitle: field("pickupTitle") || undefined,
        pickupCopy: field("pickupCopy") || undefined,
        paymentTitle: field("paymentTitle") || undefined,
        paymentCopy: field("paymentCopy") || undefined,
        whyEyebrow: field("whyEyebrow") || undefined,
        whyTitle: field("whyTitle") || undefined,
        whyItems: whyItems.map((item) => ({
          title: item.title.trim(),
          copy: item.copy.trim(),
        })),
        faqEyebrow: field("faqEyebrow") || undefined,
        faqTitle: field("faqTitle") || undefined,
        faqCopy: field("faqCopy") || undefined,
        faqs: faqs.map((faq) => ({ q: faq.q.trim(), a: faq.a.trim() })),
        heroEyebrow: field("heroEyebrow") || undefined,
        heroTitle: field("heroTitle") || undefined,
        heroBody: field("heroBody") || undefined,
        heroNote: field("heroNote") || undefined,
        legalEyebrow: field("legalEyebrow") || undefined,
        legalTitle: field("legalTitle") || undefined,
        legalTermsTitle: field("legalTermsTitle") || undefined,
        legalTermsBody: field("legalTermsBody") || undefined,
        legalPrivacyTitle: field("legalPrivacyTitle") || undefined,
        legalPrivacyBody: field("legalPrivacyBody") || undefined,
        legalRefundTitle: field("legalRefundTitle") || undefined,
        legalRefundBody: field("legalRefundBody") || undefined,
        legalGuestTitle: field("legalGuestTitle") || undefined,
        legalGuestBody: field("legalGuestBody") || undefined,
        legalIncidentTitle: field("legalIncidentTitle") || undefined,
        legalIncidentBody: field("legalIncidentBody") || undefined,
        legalEffectiveDate: field("legalEffectiveDate") || undefined,
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not save the content.",
      );
    } finally {
      setBusy(false);
    }
    toast.success(
      "Website content updated. The guest site reflects it immediately.",
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Website content
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            The copy visitors read, plus the legal pages shown in the footer,
            the account menu and a Guest Profile tab.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => void save()}
          disabled={busy}
          className="h-10 gap-2 rounded-full px-5 text-[12.5px]"
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save content
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Hero section
          </h3>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="heroHeadline">Headline</Label>
              <Input
                id="heroHeadline"
                value={field("heroHeadline")}
                onChange={(event) => set("heroHeadline", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="heroSubline">Subheading</Label>
              <Textarea
                id="heroSubline"
                rows={4}
                value={field("heroSubline")}
                onChange={(event) => set("heroSubline", event.target.value)}
              />
            </div>
            <ImageUpload
              label="Hero background photo"
              value={field("heroImage")}
              onChange={(next) => set("heroImage", next)}
              hint="Upload a PNG or JPG from your device. Leave empty for the plain sky background. The photo sits behind the headline with a soft overlay so the text stays readable."
              previewClassName="aspect-[16/10]"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Welcome introduction
          </h3>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="welcomeTitle">Title</Label>
              <Input
                id="welcomeTitle"
                value={field("welcomeTitle")}
                onChange={(event) => set("welcomeTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="welcomeBody">Body</Label>
              <Textarea
                id="welcomeBody"
                rows={5}
                value={field("welcomeBody")}
                onChange={(event) => set("welcomeBody", event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            About us
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            This is the “About Us” block at the bottom of the homepage, above
            the copyright line.
          </p>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="aboutEyebrow">Eyebrow label</Label>
              <Input
                id="aboutEyebrow"
                value={field("aboutEyebrow")}
                onChange={(event) => set("aboutEyebrow", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="aboutTitle">Title</Label>
              <Input
                id="aboutTitle"
                value={field("aboutTitle")}
                onChange={(event) => set("aboutTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="aboutBody">Body</Label>
              <Textarea
                id="aboutBody"
                rows={6}
                value={field("aboutBody")}
                onChange={(event) => set("aboutBody", event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Contact information
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            Shown in the homepage contact section and the footer. Each row gets
            its own icon on the guest site; leave a social handle blank to hide
            that row.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contactMobile">Mobile number</Label>
              <Input
                id="contactMobile"
                value={field("contactMobile")}
                onChange={(event) => set("contactMobile", event.target.value)}
                placeholder="0992 504 6957"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactWhatsApp">WhatsApp number</Label>
              <Input
                id="contactWhatsApp"
                value={field("contactWhatsApp")}
                onChange={(event) => set("contactWhatsApp", event.target.value)}
                placeholder="+63 994 577 6089"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactEmail">Email</Label>
              <Input
                id="contactEmail"
                value={field("contactEmail")}
                onChange={(event) => set("contactEmail", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactHours">Opening hours</Label>
              <Input
                id="contactHours"
                value={field("contactHours")}
                onChange={(event) => set("contactHours", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactFacebook">Facebook page</Label>
              <Input
                id="contactFacebook"
                value={field("contactFacebook")}
                onChange={(event) => set("contactFacebook", event.target.value)}
                placeholder="Cosmos Compass Adventure Cebu"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactInstagram">Instagram handle</Label>
              <Input
                id="contactInstagram"
                value={field("contactInstagram")}
                onChange={(event) => set("contactInstagram", event.target.value)}
                placeholder="@cosmos_compass_adventure"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactTikTok">TikTok handle</Label>
              <Input
                id="contactTikTok"
                value={field("contactTikTok")}
                onChange={(event) => set("contactTikTok", event.target.value)}
                placeholder="@cosmoscompasadventure21"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactAddress">Address</Label>
              <Input
                id="contactAddress"
                value={field("contactAddress")}
                onChange={(event) => set("contactAddress", event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Homepage feature list
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            The four feature rows on the homepage. The icon stays fixed; only
            the title and description are editable here.
          </p>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="heroEyebrow">Eyebrow label</Label>
              <Input
                id="heroEyebrow"
                value={field("heroEyebrow")}
                onChange={(event) => set("heroEyebrow", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="heroTitle">Heading</Label>
              <Input
                id="heroTitle"
                value={field("heroTitle")}
                onChange={(event) => set("heroTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="heroBody">Body</Label>
              <Textarea
                id="heroBody"
                rows={5}
                value={field("heroBody")}
                onChange={(event) => set("heroBody", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="heroNote">Note (below the body)</Label>
              <Input
                id="heroNote"
                value={field("heroNote")}
                onChange={(event) => set("heroNote", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trustTitle">Group size title</Label>
              <Input
                id="trustTitle"
                value={field("trustTitle")}
                onChange={(event) => set("trustTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="trustCopy">Group size description</Label>
              <Textarea
                id="trustCopy"
                rows={3}
                value={field("trustCopy")}
                onChange={(event) => set("trustCopy", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pickupTitle">Hotel pickup title</Label>
              <Input
                id="pickupTitle"
                value={field("pickupTitle")}
                onChange={(event) => set("pickupTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pickupCopy">Hotel pickup description</Label>
              <Textarea
                id="pickupCopy"
                rows={3}
                value={field("pickupCopy")}
                onChange={(event) => set("pickupCopy", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentTitle">Payment title</Label>
              <Input
                id="paymentTitle"
                value={field("paymentTitle")}
                onChange={(event) => set("paymentTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentCopy">Payment description</Label>
              <Textarea
                id="paymentCopy"
                rows={3}
                value={field("paymentCopy")}
                onChange={(event) => set("paymentCopy", event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Legal pages
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            These five pages appear in the footer and the account menu. In a
            policy body, start a line with two hashes for a section heading and
            with a dash for a bullet. The no-refund policy is highlighted on
            every page.
          </p>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="legalEyebrow">Legal section eyebrow</Label>
              <Input
                id="legalEyebrow"
                value={field("legalEyebrow")}
                onChange={(event) => set("legalEyebrow", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="legalTitle">Legal heading</Label>
              <Input
                id="legalTitle"
                value={field("legalTitle")}
                onChange={(event) => set("legalTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="legalEffectiveDate">Effective date label</Label>
              <Input
                id="legalEffectiveDate"
                value={field("legalEffectiveDate")}
                onChange={(event) =>
                  set("legalEffectiveDate", event.target.value)
                }
              />
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="legalTermsTitle">Terms page title</Label>
                <Input
                  id="legalTermsTitle"
                  value={field("legalTermsTitle")}
                  onChange={(event) =>
                    set("legalTermsTitle", event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="legalTermsBody">Terms body</Label>
                <Textarea
                  id="legalTermsBody"
                  rows={16}
                  value={field("legalTermsBody")}
                  onChange={(event) =>
                    set("legalTermsBody", event.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="legalPrivacyTitle">Privacy page title</Label>
                <Input
                  id="legalPrivacyTitle"
                  value={field("legalPrivacyTitle")}
                  onChange={(event) =>
                    set("legalPrivacyTitle", event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="legalPrivacyBody">Privacy body</Label>
                <Textarea
                  id="legalPrivacyBody"
                  rows={14}
                  value={field("legalPrivacyBody")}
                  onChange={(event) =>
                    set("legalPrivacyBody", event.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="legalRefundTitle">Refund page title</Label>
                <Input
                  id="legalRefundTitle"
                  value={field("legalRefundTitle")}
                  onChange={(event) =>
                    set("legalRefundTitle", event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="legalRefundBody">Refund body</Label>
                <Textarea
                  id="legalRefundBody"
                  rows={14}
                  value={field("legalRefundBody")}
                  onChange={(event) =>
                    set("legalRefundBody", event.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="legalGuestTitle">Guest Policy page title</Label>
                <Input
                  id="legalGuestTitle"
                  value={field("legalGuestTitle")}
                  onChange={(event) =>
                    set("legalGuestTitle", event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="legalGuestBody">Guest Policy body</Label>
                <Textarea
                  id="legalGuestBody"
                  rows={16}
                  value={field("legalGuestBody")}
                  onChange={(event) =>
                    set("legalGuestBody", event.target.value)
                  }
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="legalIncidentTitle">
                  Incident Policy page title
                </Label>
                <Input
                  id="legalIncidentTitle"
                  value={field("legalIncidentTitle")}
                  onChange={(event) =>
                    set("legalIncidentTitle", event.target.value)
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="legalIncidentBody">Incident Policy body</Label>
                <Textarea
                  id="legalIncidentBody"
                  rows={18}
                  value={field("legalIncidentBody")}
                  onChange={(event) =>
                    set("legalIncidentBody", event.target.value)
                  }
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Why travellers pick us
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            The homepage reassurance block. Card icons are fixed by order; only
            the wording changes here.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="whyEyebrow">Eyebrow label</Label>
              <Input
                id="whyEyebrow"
                value={field("whyEyebrow")}
                onChange={(event) => set("whyEyebrow", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whyTitle">Section heading</Label>
              <Input
                id="whyTitle"
                value={field("whyTitle")}
                onChange={(event) => set("whyTitle", event.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {whyItems.map((item, index) => (
              <div
                key={index}
                className="space-y-2 rounded-xl border border-slate-200 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                    Card {index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px] text-rose-600 hover:bg-rose-50"
                    onClick={() =>
                      setWhyItems(whyItems.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
                <Input
                  aria-label={`Card ${index + 1} title`}
                  value={item.title}
                  placeholder="Title"
                  onChange={(event) =>
                    setWhyItems(
                      whyItems.map((row, i) =>
                        i === index
                          ? { ...row, title: event.target.value }
                          : row,
                      ),
                    )
                  }
                />
                <Textarea
                  aria-label={`Card ${index + 1} description`}
                  rows={2}
                  value={item.copy}
                  placeholder="Description"
                  onChange={(event) =>
                    setWhyItems(
                      whyItems.map((row, i) =>
                        i === index
                          ? { ...row, copy: event.target.value }
                          : row,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-full px-3 text-[11.5px]"
              onClick={() =>
                setWhyItems([...whyItems, { title: "", copy: "" }])
              }
            >
              <Plus className="size-3.5" />
              Add card
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <h3 className="text-[13px] font-bold tracking-[0.1em] text-slate-800 uppercase">
            Good to know (FAQ)
          </h3>
          <p className="mt-1 text-[12.5px] text-muted-foreground">
            The homepage question list. Add, edit, reorder by removing and
            re-adding, or delete questions guests no longer ask.
          </p>
          <div className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="faqEyebrow">Eyebrow label</Label>
              <Input
                id="faqEyebrow"
                value={field("faqEyebrow")}
                onChange={(event) => set("faqEyebrow", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="faqTitle">Section heading</Label>
              <Input
                id="faqTitle"
                value={field("faqTitle")}
                onChange={(event) => set("faqTitle", event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="faqCopy">Intro paragraph</Label>
              <Textarea
                id="faqCopy"
                rows={3}
                value={field("faqCopy")}
                onChange={(event) => set("faqCopy", event.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="space-y-2 rounded-xl border border-slate-200 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                    Question {index + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1 px-2 text-[11px] text-rose-600 hover:bg-rose-50"
                    onClick={() => setFaqs(faqs.filter((_, i) => i !== index))}
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </Button>
                </div>
                <Input
                  aria-label={`Question ${index + 1}`}
                  value={faq.q}
                  placeholder="Question"
                  onChange={(event) =>
                    setFaqs(
                      faqs.map((row, i) =>
                        i === index ? { ...row, q: event.target.value } : row,
                      ),
                    )
                  }
                />
                <Textarea
                  aria-label={`Answer ${index + 1}`}
                  rows={3}
                  value={faq.a}
                  placeholder="Answer"
                  onChange={(event) =>
                    setFaqs(
                      faqs.map((row, i) =>
                        i === index ? { ...row, a: event.target.value } : row,
                      ),
                    )
                  }
                />
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-full px-3 text-[11.5px]"
              onClick={() => setFaqs([...faqs, { q: "", a: "" }])}
            >
              <Plus className="size-3.5" />
              Add question
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
