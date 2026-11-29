"use node";

import { v } from "convex/values";
import { sendNotification, setVapidDetails } from "web-push";
import { internal } from "./_generated/api";
import { internalAction } from "./_generated/server";

const DEFAULT_SUBJECT = "mailto:cosmoscompassadventure@gmail.com";

type AlertPayload = {
  title: string;
  body: string;
  link: string;
  tag: string;
};

/**
 * Deliver one alert to every device a user registered. Runs in the Node runtime
 * because VAPID signing needs Node's crypto.
 */
export const sendToUser = internalAction({
  args: {
    userId: v.id("users"),
    title: v.string(),
    body: v.string(),
    link: v.optional(v.string()),
    tag: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    if (!publicKey || !privateKey) {
      // Alerts still land in the in-app badge; push simply stays off.
      return { sent: 0, configured: false as const };
    }

    const subscriptions = await ctx.runQuery(
      internal.pushSubscriptions.forUser,
      { userId: args.userId },
    );
    if (subscriptions.length === 0) {
      return { sent: 0, configured: true as const };
    }

    setVapidDetails(process.env.VAPID_SUBJECT ?? DEFAULT_SUBJECT, publicKey, privateKey);

    const payload: AlertPayload = {
      title: args.title,
      body: args.body,
      link: args.link ?? "/profile/notifications",
      tag: args.tag ?? `cosmos-${Date.now()}`,
    };
    const body = JSON.stringify(payload);

    let sent = 0;
    for (const subscription of subscriptions) {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          body,
        );
        sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        // The browser dropped this subscription (uninstalled, cleared data).
        if (statusCode === 404 || statusCode === 410) {
          await ctx.runMutation(internal.pushSubscriptions.dropEndpoint, {
            endpoint: subscription.endpoint,
          });
        }
      }
    }

    return { sent, configured: true as const };
  },
});
