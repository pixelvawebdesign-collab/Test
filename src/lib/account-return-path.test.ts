import { describe, expect, it } from "vitest";
import { getSafeAccountReturnPath } from "./account-return-path";

describe("getSafeAccountReturnPath", () => {
  it("preserves a same-origin checkout destination and its query", () => {
    expect(getSafeAccountReturnPath("/checkout?source=cart#address")).toBe("/checkout?source=cart#address");
  });

  it("falls back for absent or external destinations", () => {
    expect(getSafeAccountReturnPath(null)).toBe("/account");
    expect(getSafeAccountReturnPath("https://example.com")).toBe("/account");
    expect(getSafeAccountReturnPath("//example.com/path")).toBe("/account");
  });

  it("rejects callback loops and backslash-based URL tricks", () => {
    expect(getSafeAccountReturnPath("/auth/callback?token=secret")).toBe("/account");
    expect(getSafeAccountReturnPath("/\\example.com")).toBe("/account");
  });
});
