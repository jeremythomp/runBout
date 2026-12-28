/**
 * User-facing messages for Firebase Auth error codes.
 * Do not pass raw `error.message` to users — log it for debugging only.
 */

export const GENERIC_AUTH_ERROR_MESSAGE =
  "Something went wrong. Please try again.";

const networkMessage =
  "Network error. Please check your connection and try again.";
const tooManyRequestsMessage =
  "Too many attempts. Please try again in a few minutes.";

export function getEmailSignInMessage(code: string | undefined): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That email and password do not match. Check your details or use Forgot password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/missing-password":
      return "Please enter your password.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support if you need help.";
    case "auth/too-many-requests":
      return "Too many failed sign-in attempts. Please try again later.";
    case "auth/network-request-failed":
      return networkMessage;
    case "auth/operation-not-allowed":
      return "This sign-in method is not available. Please contact support.";
    case "auth/internal-error":
      return "We could not sign you in. Please try again in a moment.";
    default:
      return GENERIC_AUTH_ERROR_MESSAGE;
  }
}

export function getGoogleSignInMessage(code: string | undefined): string {
  switch (code) {
    case "auth/account-exists-with-different-credential":
      return "An account with this email already uses a different sign-in method. Try email and password, or the original sign-in option.";
    case "auth/email-already-in-use":
      return "This email is already registered. Try signing in instead.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support if you need help.";
    case "auth/network-request-failed":
      return networkMessage;
    case "auth/too-many-requests":
      return tooManyRequestsMessage;
    case "auth/internal-error":
    case "auth/operation-not-allowed":
      return "We could not sign you in with Google. Please try again in a moment.";
    default:
      return GENERIC_AUTH_ERROR_MESSAGE;
  }
}

export function getPasswordResetMessage(code: string | undefined): string {
  switch (code) {
    case "auth/user-not-found":
      return "No account found with this email address.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/too-many-requests":
      return "Too many requests. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return networkMessage;
    default:
      return GENERIC_AUTH_ERROR_MESSAGE;
  }
}

export function getSignUpMessage(code: string | undefined): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email already exists.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password is too weak. Please choose a stronger password.";
    case "auth/network-request-failed":
      return networkMessage;
    case "auth/too-many-requests":
      return tooManyRequestsMessage;
    default:
      return "Registration failed. Please try again.";
  }
}
