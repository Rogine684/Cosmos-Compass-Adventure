// Cloudflare Workers entry for Cosmos Compass Adventures.
// The app is a client-rendered Vite SPA, so the Worker only serves the
// prebuilt static assets (env.ASSETS) with SPA fallback handled by the platform.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
