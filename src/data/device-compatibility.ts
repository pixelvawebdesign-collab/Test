import type { AccessoryCompatibility, DeviceModel } from "@/types/product";

/**
 * Initial exact-model registry. Add a device only with a primary manufacturer
 * reference; never use a family name as a substitute for a concrete model.
 */
export const deviceModels: readonly DeviceModel[] = [
  {
    id: "apple-iphone-16-pro",
    manufacturer: "Apple",
    family: "iPhone 16",
    model: "iPhone 16 Pro",
    deviceType: "smartphone",
    releaseYear: 2024,
    sourceUrl: "https://support.apple.com/en-us/121031",
    sourceName: "Apple Support — iPhone 16 Pro Tech Specs",
    checkedAt: "2026-12-23",
  },
  {
    id: "apple-iphone-16-pro-max",
    manufacturer: "Apple",
    family: "iPhone 16",
    model: "iPhone 16 Pro Max",
    deviceType: "smartphone",
    releaseYear: 2024,
    sourceUrl: "https://support.apple.com/en-us/121032",
    sourceName: "Apple Support — iPhone 16 Pro Max Tech Specs",
    checkedAt: "2026-12-23",
  },
];

/**
 * Only manufacturer-confirmed exact SKU/model pairs are included. Missing
 * pairs are unknown, not compatible. A future record may use unverified or
 * incompatible status, but those statuses must never be shown as a match.
 */
export const compatibilityRecords: readonly AccessoryCompatibility[] = [
  {
    productId: "spigen-glas-tr-ez-fit-iphone-16-pro",
    deviceId: "apple-iphone-16-pro",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://www.spigen.com/products/iphone-16-series-glas-tr-ez-fit-sensor-protected?variant=43188634419247",
        sourceName: "Spigen — GLAS.tR EZ Fit Sensor Protected, SKU AGL07928",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Selected SKU AGL07928 is identified by Spigen as the iPhone 16 Pro screen protector.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/121031",
        sourceName: "Apple Support — iPhone 16 Pro Tech Specs",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies the exact device model as iPhone 16 Pro, introduced in 2024.",
      },
    ],
  },
  {
    productId: "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max",
    deviceId: "apple-iphone-16-pro-max",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://www.spigen.com/products/iphone-16-series-ultra-hybrid-pack-magfit",
        sourceName: "Spigen — Ultra Hybrid Pack (Mag Fit), SKU ACS08141",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Spigen identifies SKU ACS08141 as an iPhone 16 Pro Max case and bundle.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/121032",
        sourceName: "Apple Support — iPhone 16 Pro Max Tech Specs",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies the exact device model as iPhone 16 Pro Max, introduced in 2024.",
      },
    ],
  },
];
