import { describe, expect, it } from "vitest";
import { compatibilityRecords } from "@/data/device-compatibility";
import { getVerifiedCompatibleProductIds } from "@/lib/device-compatibility";

describe("getVerifiedCompatibleProductIds", () => {
  it("returns only exact verified matches for the selected device", () => {
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro", compatibilityRecords)]).toEqual([
      "spigen-glas-tr-ez-fit-iphone-16-pro",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro-max", compatibilityRecords)]).toEqual([
      "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max",
    ]);
  });

  it("does not treat unknown devices or unverified records as compatible", () => {
    expect([...getVerifiedCompatibleProductIds("unknown-device", compatibilityRecords)]).toEqual([]);
    const unverified = compatibilityRecords.map((record) => ({ ...record, status: "unverified" as const }));
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro", unverified)]).toEqual([]);
  });

  it("does not leak matches between similar device variants", () => {
    expect(getVerifiedCompatibleProductIds("apple-iphone-16-pro", compatibilityRecords).has(
      "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max",
    )).toBe(false);
    expect(getVerifiedCompatibleProductIds("apple-iphone-16-pro-max", compatibilityRecords).has(
      "spigen-glas-tr-ez-fit-iphone-16-pro",
    )).toBe(false);
  });
});
