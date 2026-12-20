// Cloudflare Workers entry for Cosmos Compass Adventure Philippines.
// The app is a client-rendered Vite SPA, so the Worker serves the prebuilt
// static assets (env.ASSETS) and keeps three deploy details under control:
//
// 1. index.html is never cached, so a browser that opens the site after a new
//    deploy gets the current bundle instead of a cached page pointing at
//    asset filenames that no longer exist.
// 2. A missing hashed file under /assets/ answers 404 instead of the SPA
//    fallback, because handing HTML to an `import()` is what produces the
//    "Failed to fetch dynamically imported module" crash screen.
// 3. The link-preview tags (og:image / twitter:image) are rewritten to the logo
//    the owner uploaded in Admin → Logo Management, so a pasted link always
//    shows the same logo as the website — including after a new upload, since
//    the current logo is read from the database rather than baked in at build.
const IS_ASSET = /^\/assets\//;

/** Public, read-only Convex endpoint that returns the site's content. */
const SITE_CONTENT_URL =
  "https://amicable-mongoose-789.convex.cloud/api/query";
/** How long one Worker instance reuses the logo it fetched. */
const BRAND_TTL_MS = 5 * 60 * 1000;

let brandCache = { at: 0, logoUrl: "" };

/** The logo currently set in the admin portal, or "" when it cannot be read. */
async function currentLogo() {
  if (Date.now() - brandCache.at < BRAND_TTL_MS) return brandCache.logoUrl;

  try {
    const response = await fetch(SITE_CONTENT_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        path: "siteContent:get",
        args: {},
        format: "json",
      }),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);

    const json = await response.json();
    const logo = json?.value?.logoUrl;
    const logoUrl = typeof logo === "string" ? logo.trim() : "";
    brandCache = { at: Date.now(), logoUrl };
    return logoUrl;
  } catch {
    // Keep serving the page with the previous value rather than failing.
    brandCache = { at: Date.now(), logoUrl: brandCache.logoUrl };
    return brandCache.logoUrl;
  }
}

/** Rewrites one meta tag's content, whichever attribute names it uses. */
function replaceMetaContent(html, property, value) {
  const pattern = new RegExp(
    `(<meta\\s+(?:property|name)="${property}"\\s+content=")[^"]*(")`,
  );
  return html.replace(pattern, `$1${value}$2`);
}

/**
 * Points the preview tags at the uploaded logo and drops the fixed
 * width/height/type hints, which describe the old share card rather than the
 * logo that is now used.
 */
function withBrandLogo(html, logoUrl) {
  const safe = logoUrl.replace(/"/g, "&quot;");
  let next = html;
  for (const property of [
    "og:image",
    "og:image:secure_url",
    "twitter:image",
  ]) {
    next = replaceMetaContent(next, property, safe);
  }
  return next.replace(
    /\s*<meta\s+property="og:image:(?:type|width|height)"[^>]*\/>/g,
    "",
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const response = await env.ASSETS.fetch(request);
    const contentType = response.headers.get("content-type") || "";

    if (IS_ASSET.test(url.pathname) && contentType.includes("text/html")) {
      return new Response("Not found", {
        status: 404,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    }

    if (contentType.includes("text/html")) {
      const headers = new Headers(response.headers);
      headers.set("cache-control", "no-cache, no-store, must-revalidate");
      headers.delete("content-length");

      // Only the page shell carries the preview tags; rewriting it here keeps
      // every social card on the owner's current logo.
      const logoUrl = await currentLogo();
      const body = logoUrl
        ? withBrandLogo(await response.text(), logoUrl)
        : response.body;

      return new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    return response;
  },
};
