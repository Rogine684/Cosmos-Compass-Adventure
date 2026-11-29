// THIS FILE IS READ ONLY. Do not touch this file unless you are correctly adding a new auth provider in accordance to the vly auth documentation

import { convexAuth } from "@convex-dev/auth/server";
import { guestPassword } from "./auth/passwordProvider";


export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  // Gmail + password only. No passwordless or anonymous sign-in path exists,
  // and OTP codes are used exclusively for new-account verification and
  // password recovery.
  providers: [guestPassword],
});