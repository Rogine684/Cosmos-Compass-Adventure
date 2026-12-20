import { useEffect } from "react";

// Icons and the link-preview card are generated from the brand logo that is
// uploaded in Admin → Logo Management (see public/icons and public/share).
// They are small, square or 1200×630 files, unlike the full-size upload, so
// every browser tab, home-screen shortcut and social card shows the same mark.
const TAB_ICON = "/icons/favicon-64.png?v=2";
const TOUCH_ICON = "/icons/apple-touch-icon.png?v=2";

function upsertLink(rel: string, href: string, type: string) {
  let link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement("link");
    link.rel = rel;
    document.head.appendChild(link);
  }
  link.type = type;
  link.href = href;
}

/**
 * Keeps the browser tab, bookmark, home-screen and share icons on the branded
 * files instead of letting a stale icon or the heavy original upload stand in.
 */
export function SiteIcons() {
  useEffect(() => {
    upsertLink("icon", TAB_ICON, "image/png");
    upsertLink("apple-touch-icon", TOUCH_ICON, "image/png");
    upsertLink("shortcut icon", TAB_ICON, "image/png");
  }, []);

  return null;
}
