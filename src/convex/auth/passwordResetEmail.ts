import { Email } from "@convex-dev/auth/providers/Email";
import {
  PASSWORD_RESET_TTL_SECONDS,
  generateSixDigitCode,
  sendOtpEmail,
} from "./otp";

/**
 * Password-reset codes are handled by Convex Auth's verification-code store,
 * so they expire, are single-use and are hashed at rest.
 */
export const passwordResetEmail = Email({
  id: "password-reset",
  maxAge: PASSWORD_RESET_TTL_SECONDS,
  async generateVerificationToken() {
    return generateSixDigitCode();
  },
  async sendVerificationRequest({ identifier: email, token }) {
    await sendOtpEmail(email, token);
  },
});
