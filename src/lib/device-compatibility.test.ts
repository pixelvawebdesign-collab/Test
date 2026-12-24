import { describe, expect, it } from "vitest";
import { compatibilityRecords, deviceModels } from "@/data/device-compatibility";
import { products } from "@/data/products";
import { getVerifiedCompatibleProductIds, getVerifiedCompatibilityRecords } from "@/lib/device-compatibility";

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

    const pairKeys = compatibilityRecords.map((record) => `${record.productId}::${record.deviceId}`);
    expect(new Set(pairKeys).size).toBe(pairKeys.length);

    for (const record of compatibilityRecords) {
      expect(productIds.has(record.productId)).toBe(true);
      expect(deviceIds.has(record.deviceId)).toBe(true);
      expect(record.evidence.length).toBeGreaterThanOrEqual(2);
      expect(record.evidence.some((item) => item.evidenceType === "manufacturer-compatibility")).toBe(true);
      expect(record.evidence.some((item) => item.evidenceType === "manufacturer-device-reference")).toBe(true);
      expect(record.evidence.every((item) => item.sourceUrl.startsWith("https://"))).toBe(true);
      expect(record.evidence.every((item) => item.sourceName.trim().length > 0 && item.statement.trim().length > 20)).toBe(true);
      expect(record.evidence.every((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.checkedAt))).toBe(true);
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


describe("typed compatibility relationships", () => {
  it("classifies physical fit, charging, input accessories and device-specific kits explicitly", () => {
    const relationFor = (productId: string) => compatibilityRecords.find((record) => record.productId === productId)?.relationType;
    expect(relationFor("samsung-galaxy-s25-ultra-standing-grip-case")).toBe("physical-fit");
    expect(relationFor("belkin-boostcharge-pro-3in1-qi2-15w")).toBe("charging-protocol");
    expect(relationFor("apple-pencil-pro")).toBe("input-accessory");
    expect(relationFor("xiaomi-15-ultra-photography-kit")).toBe("device-specific-kit");
  });

  it("returns evidence-bearing verified records only for the selected exact device", () => {
    const records = getVerifiedCompatibilityRecords("samsung-galaxy-s25-ultra", compatibilityRecords);
    expect(records).toHaveLength(2);
    expect(records.every((record) => record.status === "verified" && record.evidence.length >= 2)).toBe(true);
    expect(getVerifiedCompatibilityRecords("google-pixel-9-pro-xl", compatibilityRecords)).toEqual([]);
  });

  it("requires every relationship to declare an explicit relation type", () => {
    const allowed = new Set(["physical-fit", "charging-protocol", "input-accessory", "device-specific-kit"]);
    expect(compatibilityRecords.every((record) => allowed.has(record.relationType))).toBe(true);
  });
});


describe("getExactDeviceForProduct", () => {
  it("resolves only an exact manufacturer and full model match", async () => {
    const { getExactDeviceForProduct } = await import("@/lib/device-compatibility");
    expect(getExactDeviceForProduct(
      { brand: "Samsung", model: "Galaxy S25 Ultra" },
      deviceModels,
    )?.id).toBe("samsung-galaxy-s25-ultra");
    expect(getExactDeviceForProduct(
      { brand: "Samsung", model: "Galaxy S25" },
      deviceModels,
    )).toBeUndefined();
    expect(getExactDeviceForProduct(
      { brand: "Google", model: "Pixel 9 Pro XL" },
      deviceModels,
    )).toBeUndefined();
    expect(getExactDeviceForProduct(
      { brand: "Apple", model: "iPhone 16 Pro" },
      deviceModels,
    )?.id).toBe("apple-iphone-16-pro");

    const publishedPhones = [
      { brand: "Apple", model: "iPhone 18 Pro", id: "apple-iphone-18-pro" },
      { brand: "Apple", model: "iPhone 18 Pro Max", id: "apple-iphone-18-pro-max" },
      { brand: "Apple", model: "iPhone 11 Pro Max", id: "apple-iphone-11-pro-max" },
      { brand: "Samsung", model: "Galaxy S26 Ultra", id: "samsung-galaxy-s26-ultra" },
      { brand: "Samsung", model: "Galaxy Z Fold8", id: "samsung-galaxy-z-fold8" },
      { brand: "Samsung", model: "Galaxy S26", id: "samsung-galaxy-s26" },
      { brand: "Samsung", model: "Galaxy S26+", id: "samsung-galaxy-s26-plus" },
      { brand: "Xiaomi", model: "Xiaomi 18 Pro", id: "xiaomi-18-pro" },
      { brand: "Google", model: "Pixel 11 Pro", id: "google-pixel-11-pro" },
      { brand: "Google", model: "Pixel 11", id: "google-pixel-11" },
      { brand: "OnePlus", model: "OnePlus 15", id: "oneplus-15" },
      { brand: "Nothing", model: "Phone (4a)", id: "nothing-phone-4a" },
      { brand: "Nothing", model: "Phone (3)", id: "nothing-phone-3" },
    ] as const;

    for (const phone of publishedPhones) {
      expect(getExactDeviceForProduct(phone, deviceModels)?.id).toBe(phone.id);
    }
  });

  it("registers every published smartphone as an exact selectable device without inferring accessory matches", () => {
    const expected = [
      ["apple-iphone-18-pro", "Apple", "iPhone 18 Pro"],
      ["apple-iphone-18-pro-max", "Apple", "iPhone 18 Pro Max"],
      ["apple-iphone-11-pro-max", "Apple", "iPhone 11 Pro Max"],
      ["samsung-galaxy-s26-ultra", "Samsung", "Galaxy S26 Ultra"],
      ["samsung-galaxy-z-fold8", "Samsung", "Galaxy Z Fold8"],
      ["samsung-galaxy-s26", "Samsung", "Galaxy S26"],
      ["samsung-galaxy-s26-plus", "Samsung", "Galaxy S26+"],
      ["xiaomi-18-pro", "Xiaomi", "Xiaomi 18 Pro"],
      ["google-pixel-11-pro", "Google", "Pixel 11 Pro"],
      ["google-pixel-11", "Google", "Pixel 11"],
      ["oneplus-15", "OnePlus", "OnePlus 15"],
      ["nothing-phone-4a", "Nothing", "Phone (4a)"],
      ["nothing-phone-3", "Nothing", "Phone (3)"],
    ] as const;

    for (const [id, manufacturer, model] of expected) {
      const device = deviceModels.find((item) => item.id === id);
      expect(device?.manufacturer).toBe(manufacturer);
      expect(device?.model).toBe(model);
      expect(device?.deviceType).toBe("smartphone");
      expect(device?.sourceUrl.startsWith("https://")).toBe(true);
      expect(device?.sourceName.trim().length).toBeGreaterThan(0);
      expect([...getVerifiedCompatibleProductIds(id, compatibilityRecords)]).toEqual([]);
    }
  });

});
