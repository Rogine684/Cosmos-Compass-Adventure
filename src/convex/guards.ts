import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { ADMIN_EMAIL } from "./config";

/**
 * Server-side gate for every administrator query and mutation.
 * Only the single approved Gmail address may pass.
 */
export async function requireAdmin(ctx: QueryCtx | MutationCtx) {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new ConvexError("Sign in to open the admin portal.");
  }
  const user = await ctx.db.get(userId);
  if (!user || user.email?.toLowerCase() !== ADMIN_EMAIL) {
    throw new ConvexError("Administrator access only.");
  }
  return user;
}
