import { useQuery_experimental } from "convex/react";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";

/**
 * Same live data as `useQuery`, but a failing query never takes the page down
 * with it. If the backend rejects the call (a function is missing after a
 * backend redeploy, or the network drops), this returns `undefined` instead of
 * throwing into the error boundary, so the caller's own fallback content stays
 * on screen.
 *
 * Use it on guest-facing pages, where a blank page costs a booking. Admin
 * screens that must show the error itself can keep the throwing `useQuery`.
 */
export function useSafeQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args?: FunctionArgs<Query> | "skip",
): FunctionReturnType<Query> | undefined {
  const result = useQuery_experimental({
    query,
    args: args ?? ({} as FunctionArgs<Query>),
    throwOnError: false,
  });

  if (result.status === "success") return result.data as FunctionReturnType<Query>;
  if (result.status === "error" && import.meta.env.DEV) {
    console.warn(`[query] ${String(query)} failed:`, result.error.message);
  }
  return undefined;
}

/**
 * The same safe query, but with its loading state exposed. Pages that must tell
 * "still loading" apart from "there is nothing here" use this so a slow
 * connection never shows a not-found message before the answer arrives.
 */
export type SafeQueryState<T> =
  | { status: "pending" }
  | { status: "error" }
  | { status: "success"; data: T };

export function useSafeQueryState<Query extends FunctionReference<"query">>(
  query: Query,
  args?: FunctionArgs<Query> | "skip",
): SafeQueryState<FunctionReturnType<Query>> {
  const result = useQuery_experimental({
    query,
    args: args ?? ({} as FunctionArgs<Query>),
    throwOnError: false,
  });

  if (result.status === "success") {
    return {
      status: "success",
      data: result.data as FunctionReturnType<Query>,
    };
  }
  if (result.status === "error") {
    if (import.meta.env.DEV) {
      console.warn(`[query] ${String(query)} failed:`, result.error.message);
    }
    return { status: "error" };
  }
  return { status: "pending" };
}
