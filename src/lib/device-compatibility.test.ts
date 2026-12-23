import { describe, expect, it } from "vitest";
import { compatibilityRecords, deviceModels } from "@/data/device-compatibility";
import { products } from "@/data/products";
import { getVerifiedCompatibleProductIds } from "@/lib/device-compatibility";

describe("getVerifiedCompatibleProductIds", () => {
  it("returns only exact verified matches for the selected device", () => {
    expect([...getVerifiedCompatibleProductIds("xiaomi-15-ultra", compatibilityRecords)]).toEqual([
      "xiaomi-15-ultra-photography-kit",
    ]);
    expect([...getVerifiedCompatibleProductIds("google-pixel-9", compatibilityRecords)]).toEqual([
      "google-pixel-9-9-pro-case",
    ]);
    expect([...getVerifiedCompatibleProductIds("google-pixel-9-pro", compatibilityRecords)]).toEqual([
      "google-pixel-9-9-pro-case",
    ]);
    expect([...getVerifiedCompatibleProductIds("samsung-galaxy-s25-ultra", compatibilityRecords)]).toEqual([
      "samsung-galaxy-s25-ultra-standing-grip-case",
      "samsung-galaxy-s25-ultra-anti-reflecting-film",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro", compatibilityRecords)]).toEqual([
      "spigen-glas-tr-ez-fit-iphone-16-pro",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro-max", compatibilityRecords)]).toEqual([
      "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-airpods-pro-2-lightning", compatibilityRecords)]).toEqual([
      "spigen-airpods-pro-2-rugged-armor",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-airpods-pro-2-usbc", compatibilityRecords)]).toEqual([
      "spigen-airpods-pro-2-rugged-armor",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-ipad-pro-11-m5", compatibilityRecords)]).toEqual([
      "apple-pencil-pro",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-ipad-pro-13-m5", compatibilityRecords)]).toEqual([
      "apple-pencil-pro",
    ]);
    expect([...getVerifiedCompatibleProductIds("oneplus-pad-3", compatibilityRecords)]).toEqual([
      "oneplus-pad-3-keyboard",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-watch-series-9", compatibilityRecords)]).toEqual([
      "belkin-boostcharge-pro-3in1-qi2-15w",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-watch-series-10", compatibilityRecords)]).toEqual([
      "belkin-boostcharge-pro-3in1-qi2-15w",
    ]);
    expect([...getVerifiedCompatibleProductIds("apple-watch-ultra-2", compatibilityRecords)]).toEqual([
      "belkin-boostcharge-pro-3in1-qi2-15w",
    ]);
  });

  it("does not treat unknown devices or unverified records as compatible", () => {
    expect([...getVerifiedCompatibleProductIds("unknown-device", compatibilityRecords)]).toEqual([]);
    const unverified = compatibilityRecords.map((record) => ({ ...record, status: "unverified" as const }));
    expect([...getVerifiedCompatibleProductIds("apple-iphone-16-pro", unverified)]).toEqual([]);
  });

  it("does not infer compatibility for unlisted Apple Watch generations", () => {
    expect([...getVerifiedCompatibleProductIds("apple-watch-series-11", compatibilityRecords)]).toEqual([]);
    expect([...getVerifiedCompatibleProductIds("apple-watch-ultra-3", compatibilityRecords)]).toEqual([]);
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


describe("compatibility registry integrity", () => {
  it("references existing exact device and product records", () => {
    const productIds = new Set(products.map((product) => product.id));
    const deviceIds = new Set(deviceModels.map((device) => device.id));

    for (const record of compatibilityRecords) {
      expect(productIds.has(record.productId)).toBe(true);
      expect(deviceIds.has(record.deviceId)).toBe(true);
      expect(record.evidence.length).toBeGreaterThanOrEqual(2);
      expect(record.evidence.every((item) => item.sourceUrl.startsWith("https://"))).toBe(true);
    }
  });

  it("allows the same accessory to map to separately identified case variants only when evidence explicitly covers both", () => {
    const airpodsPairs = compatibilityRecords.filter((record) => record.productId === "spigen-airpods-pro-2-rugged-armor");
    expect(airpodsPairs.map((record) => record.deviceId).sort()).toEqual([
      "apple-airpods-pro-2-lightning",
      "apple-airpods-pro-2-usbc",
    ]);
    const watchPairs = compatibilityRecords.filter((record) => record.productId === "belkin-boostcharge-pro-3in1-qi2-15w");
    expect(watchPairs.map((record) => record.deviceId).sort()).toEqual([
      "apple-watch-series-10",
      "apple-watch-series-9",
      "apple-watch-ultra-2",
    ]);
    const pencilPairs = compatibilityRecords.filter((record) => record.productId === "apple-pencil-pro");
    expect(pencilPairs.map((record) => record.deviceId).sort()).toEqual([
      "apple-ipad-pro-11-m5",
      "apple-ipad-pro-13-m5",
    ]);
  });

  it("keeps the Google Pixel 9 Pro XL case variant out of the shared Pixel 9 / 9 Pro match", () => {
    expect([...getVerifiedCompatibleProductIds("google-pixel-9-pro-xl", compatibilityRecords)]).toEqual([]);
  });

  it("records canonical SKUs for newly verified Samsung accessories", () => {
    const samsungCase = products.find((product) => product.id === "samsung-galaxy-s25-ultra-standing-grip-case");
    const samsungFilm = products.find((product) => product.id === "samsung-galaxy-s25-ultra-anti-reflecting-film");
    expect(samsungCase?.sku).toBe("EF-GS938CWEGWW");
    expect(samsungFilm?.sku).toBe("EF-US938CTEGWW");
    expect(deviceModels.find((device) => device.id === "samsung-galaxy-s25-ultra")?.modelNumber).toBe("SM-S938B/DS");
  });

  it("keeps device model IDs unique", () => {
    expect(new Set(deviceModels.map((device) => device.id)).size).toBe(deviceModels.length);
  });
});
