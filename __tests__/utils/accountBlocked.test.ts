import {
  isUserAccountBlocked,
  type AccountBlockedReason,
} from "@/utils/accountBlocked";

describe("isUserAccountBlocked", () => {
  it("returns null for active accounts", () => {
    expect(isUserAccountBlocked({})).toBeNull();
    expect(isUserAccountBlocked({ suspended: false, deactivated: false })).toBeNull();
  });

  it("returns suspended when only suspended", () => {
    expect(isUserAccountBlocked({ suspended: true })).toBe("suspended");
  });

  it("returns deactivated when deactivated (takes precedence)", () => {
    expect(isUserAccountBlocked({ deactivated: true })).toBe("deactivated");
    expect(
      isUserAccountBlocked({ suspended: true, deactivated: true })
    ).toBe("deactivated");
  });
});

describe("AccountBlockedReason", () => {
  it("accepts expected union values", () => {
    const reasons: AccountBlockedReason[] = ["suspended", "deactivated"];
    expect(reasons).toHaveLength(2);
  });
});
