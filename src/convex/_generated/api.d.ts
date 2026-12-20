/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as AdminBackend from "../AdminBackend.js";
import type * as admin from "../admin.js";
import type * as adminGuests from "../adminGuests.js";
import type * as adminSupport from "../adminSupport.js";
import type * as auth from "../auth.js";
import type * as auth_emailOtp from "../auth/emailOtp.js";
import type * as auth_otp from "../auth/otp.js";
import type * as auth_passwordProvider from "../auth/passwordProvider.js";
import type * as auth_passwordResetEmail from "../auth/passwordResetEmail.js";
import type * as authFlow from "../authFlow.js";
import type * as badges from "../badges.js";
import type * as bookings from "../bookings.js";
import type * as chat from "../chat.js";
import type * as config from "../config.js";
import type * as crons from "../crons.js";
import type * as guards from "../guards.js";
import type * as http from "../http.js";
import type * as notifications from "../notifications.js";
import type * as notify from "../notify.js";
import type * as profile from "../profile.js";
import type * as pushDigest from "../pushDigest.js";
import type * as pushSend from "../pushSend.js";
import type * as pushSubscriptions from "../pushSubscriptions.js";
import type * as reviews from "../reviews.js";
import type * as siteContent from "../siteContent.js";
import type * as tourCatalog from "../tourCatalog.js";
import type * as tourCatalogData from "../tourCatalogData.js";
import type * as tourTitles from "../tourTitles.js";
import type * as tours from "../tours.js";
import type * as uploads from "../uploads.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  AdminBackend: typeof AdminBackend;
  admin: typeof admin;
  adminGuests: typeof adminGuests;
  adminSupport: typeof adminSupport;
  auth: typeof auth;
  "auth/emailOtp": typeof auth_emailOtp;
  "auth/otp": typeof auth_otp;
  "auth/passwordProvider": typeof auth_passwordProvider;
  "auth/passwordResetEmail": typeof auth_passwordResetEmail;
  authFlow: typeof authFlow;
  badges: typeof badges;
  bookings: typeof bookings;
  chat: typeof chat;
  config: typeof config;
  crons: typeof crons;
  guards: typeof guards;
  http: typeof http;
  notifications: typeof notifications;
  notify: typeof notify;
  profile: typeof profile;
  pushDigest: typeof pushDigest;
  pushSend: typeof pushSend;
  pushSubscriptions: typeof pushSubscriptions;
  reviews: typeof reviews;
  siteContent: typeof siteContent;
  tourCatalog: typeof tourCatalog;
  tourCatalogData: typeof tourCatalogData;
  tourTitles: typeof tourTitles;
  tours: typeof tours;
  uploads: typeof uploads;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
