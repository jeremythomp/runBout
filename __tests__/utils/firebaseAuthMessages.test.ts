import {
  GENERIC_AUTH_ERROR_MESSAGE,
  getEmailSignInMessage,
  getGoogleSignInMessage,
  getPasswordResetMessage,
  getSignUpMessage,
} from "@/utils/firebaseAuthMessages";

describe("getEmailSignInMessage", () => {
  it("returns friendly copy for auth/invalid-credential", () => {
    expect(getEmailSignInMessage("auth/invalid-credential")).toContain("email and password do not match");
  });

  it("maps network errors", () => {
    expect(getEmailSignInMessage("auth/network-request-failed")).toContain("Network");
  });

  it("uses generic message for unknown code", () => {
    expect(getEmailSignInMessage("auth/unknown-future-code")).toBe(
      GENERIC_AUTH_ERROR_MESSAGE
    );
  });

  it("uses generic message when code is undefined", () => {
    expect(getEmailSignInMessage(undefined)).toBe(GENERIC_AUTH_ERROR_MESSAGE);
  });
});

describe("getGoogleSignInMessage", () => {
  it("uses generic message for undefined code", () => {
    expect(getGoogleSignInMessage(undefined)).toBe(GENERIC_AUTH_ERROR_MESSAGE);
  });
});

describe("getPasswordResetMessage", () => {
  it("uses generic message for undefined code", () => {
    expect(getPasswordResetMessage(undefined)).toBe(GENERIC_AUTH_ERROR_MESSAGE);
  });
});

describe("getSignUpMessage", () => {
  it("keeps the registration-specific default for unknown code", () => {
    expect(getSignUpMessage("auth/unknown")).toBe("Registration failed. Please try again.");
  });
});
