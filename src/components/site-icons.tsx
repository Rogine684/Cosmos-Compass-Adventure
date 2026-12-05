import { useEffect } from "react";
import { useSite } from "@/hooks/use-site";

const FALLBACK_ICON = "/logo.svg";

function iconType(url: string) {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".svg")) return "image/svg+xml";
  if (clean.endsWith(".jpg") || clean.endsWith(".jpeg")) return "image/jpeg";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".gif")) return "image/gif";
  return "image/png";
}

function upsertLink(rel: string, href: string, type?: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  if (type) link.type = type;
  else link.removeAttribute("type");
  link.href = href;
}

function upsertMeta(property: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(
    `meta[property="${property}"]`,
  );
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("property", property);
    document.head.appendChild(meta);
  }
  meta.content = content;
}

/**
 * Keeps the browser tab / bookmark / share icons in sync with the logo that is
 * uploaded in Admin → Logo Management, using the uploaded file untouched.
 */
export function SiteIcons() {
  const site = useSite();
  const logo = site.logoUrl?.trim();

  useEffect(() => {
    const href = logo || FALLBACK_ICON;
    const type = iconType(logo || FALLBACK_ICON);

    upsertLink("icon", href, type);
    upsertLink("apple-touch-icon", href, type);
    upsertLink("shortcut icon", href, type);

    // Link previews use the branded 1200×630 card, not the square icon.
    const shareImage = new URL("/share/cosmos-compass-share.png", window.location.origin).href;
    upsertMeta("og:image", shareImage);
    upsertMeta("twitter:image", shareImage);
  }, [logo]);

  return null;
}
