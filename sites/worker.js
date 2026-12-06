// Cloudflare Workers entry for Cosmos Compass Adventure Philippines.
// The app is a client-rendered Vite SPA, so the Worker serves the prebuilt
// static assets (env.ASSETS) and keeps two deploy details under control:
//
// 1. index.html is never cached, so a browser that opens the site after a new
//    deploy gets the current bundle instead of a cached page pointing at
//    asset filenames that no longer exist.
// 2. A missing hashed file under /assets/ answers 404 instead of the SPA
//    fallback, because handing HTML to an `import()` is what produces the
//    "Failed to fetch dynamically imported module" crash screen.
const IS_ASSET = /^\/assets\//;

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
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }

    return response;
  },
};
