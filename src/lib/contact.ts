import type { LucideIcon } from "lucide-react";
import {
  Clock3,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Smartphone,
} from "lucide-react";
import type { SiteSettings } from "@/lib/site-defaults";

export type ContactChannel = {
  key: string;
  label: string;
  value: string;
  /** Where tapping the row goes. Empty for rows that are text only. */
  href: string;
  Icon: LucideIcon;
};

const digits = (value: string) => value.replace(/\D/g, "");
const handle = (value: string) => value.trim().replace(/^@+/, "").replace(/\s+/g, "");

/** A pasted profile URL wins; otherwise the handle is turned into a link. */
const socialHref = (value: string, fromHandle: (handle: string) => string) =>
  /^https?:\/\//i.test(value.trim()) ? value.trim() : fromHandle(handle(value));

/**
 * Contact details shown on the guest site, each with its own icon and the link
 * that opens the matching app. Rows the administrator left blank are dropped,
 * so a channel can be hidden by clearing its field in the admin portal.
 */
export function contactChannels(site: SiteSettings): ContactChannel[] {
  const rows: Array<{
    key: string;
    label: string;
    value?: string;
    href: (value: string) => string;
    Icon: LucideIcon;
  }> = [
    {
      key: "mobile",
      label: "Mobile",
      value: site.contactMobile,
      href: (value) => `tel:${digits(value)}`,
      Icon: Smartphone,
    },
    {
      key: "whatsapp",
      label: "WhatsApp",
      value: site.contactWhatsApp,
      href: (value) => `https://wa.me/${digits(value)}`,
      Icon: MessageCircle,
    },
    {
      key: "email",
      label: "Email",
      value: site.contactEmail,
      href: (value) => `mailto:${value.trim()}`,
      Icon: Mail,
    },
    {
      key: "facebook",
      label: "Facebook",
      value: site.contactFacebook,
      href: (value) =>
        socialHref(
          value,
          () =>
            `https://www.facebook.com/search/top?q=${encodeURIComponent(value.trim())}`,
        ),
      Icon: Facebook,
    },
    {
      key: "instagram",
      label: "Instagram",
      value: site.contactInstagram,
      href: (value) =>
        socialHref(value, (name) => `https://www.instagram.com/${name}`),
      Icon: Instagram,
    },
    {
      key: "tiktok",
      label: "TikTok",
      value: site.contactTikTok,
      href: (value) =>
        socialHref(value, (name) => `https://www.tiktok.com/@${name}`),
      Icon: Music2,
    },
    {
      key: "address",
      label: "Office",
      value: site.contactAddress,
      href: (value) =>
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value.trim())}`,
      Icon: MapPin,
    },
    {
      key: "hours",
      label: "Open",
      value: site.contactHours,
      href: () => "",
      Icon: Clock3,
    },
  ];

  return rows
    .filter((row) => (row.value ?? "").trim().length > 0)
    .map(({ value, href, ...row }) => {
      const text = (value ?? "").trim();
      return { ...row, value: text, href: href(text) };
    });
}
