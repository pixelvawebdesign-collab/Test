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
  {
    id: "apple-airpods-pro-2-lightning",
    manufacturer: "Apple",
    family: "AirPods Pro 2",
    model: "AirPods Pro 2 with MagSafe Charging Case (Lightning)",
    deviceType: "audio",
    releaseYear: 2022,
    sourceUrl: "https://support.apple.com/en-us/109525",
    sourceName: "Apple Support — Identify your AirPods (models A2931, A2699, A2698)",
    checkedAt: "2026-12-23",
  },
  {
    id: "apple-ipad-pro-11-m5",
    manufacturer: "Apple",
    family: "iPad Pro",
    model: "iPad Pro 11-inch (M5)",
    deviceType: "tablet",
    releaseYear: 2025,
    sourceUrl: "https://support.apple.com/en-us/125406",
    sourceName: "Apple Support — iPad Pro 11-inch (M5) Tech Specs",
    checkedAt: "2026-12-23",
  },
  {
    id: "apple-ipad-pro-13-m5",
    manufacturer: "Apple",
    family: "iPad Pro",
    model: "iPad Pro 13-inch (M5)",
    deviceType: "tablet",
    releaseYear: 2025,
    sourceUrl: "https://support.apple.com/en-us/125407",
    sourceName: "Apple Support — iPad Pro 13-inch (M5) Tech Specs",
    checkedAt: "2026-12-23",
  },
  {
    id: "oneplus-pad-3",
    manufacturer: "OnePlus",
    family: "OnePlus Pad",
    model: "OnePlus Pad 3",
    deviceType: "tablet",
    releaseYear: 2025,
    sourceUrl: "https://www.oneplus.com/global/oneplus-pad-3",
    sourceName: "OnePlus — Pad 3 official product page",
    checkedAt: "2026-12-23",
  },
  {
    id: "apple-airpods-pro-2-usbc",
    manufacturer: "Apple",
    family: "AirPods Pro 2",
    model: "AirPods Pro 2 with MagSafe Charging Case (USB-C)",
    deviceType: "audio",
    releaseYear: 2023,
    sourceUrl: "https://support.apple.com/en-us/111834",
    sourceName: "Apple Support — AirPods Pro 2 USB-C Tech Specs (models A3047, A3048, A3049)",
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
    productId: "spigen-airpods-pro-2-rugged-armor",
    deviceId: "apple-airpods-pro-2-lightning",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://www.spigen.com/products/airpods-series-case-rugged-armor",
        sourceName: "Spigen — Rugged Armor AirPods Pro 2 Case, SKU ACS05482",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Spigen lists AirPods Pro 2 as a supported device and explicitly states the case works with Lightning and USB-C versions.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/109525",
        sourceName: "Apple Support — Identify your AirPods",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies AirPods Pro 2 with the Lightning charging case as models A2931, A2699 and A2698, introduced in 2022.",
      },
    ],
  },
  {
    productId: "spigen-airpods-pro-2-rugged-armor",
    deviceId: "apple-airpods-pro-2-usbc",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://www.spigen.com/products/airpods-series-case-rugged-armor",
        sourceName: "Spigen — Rugged Armor AirPods Pro 2 Case, SKU ACS05482",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Spigen lists AirPods Pro 2 as a supported device and explicitly states the case works with Lightning and USB-C versions.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/111834",
        sourceName: "Apple Support — AirPods Pro 2 USB-C Tech Specs",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies the USB-C AirPods Pro 2 charging-case generation, introduced in 2023, with earbud model numbers A3047, A3048 and A3049.",
      },
    ],
  },
  {
    productId: "apple-pencil-pro",
    deviceId: "apple-ipad-pro-11-m5",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://support.apple.com/en-us/108937",
        sourceName: "Apple Support — Apple Pencil compatibility",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Apple explicitly lists iPad Pro 11-inch (M5) as compatible with Apple Pencil Pro.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/125406",
        sourceName: "Apple Support — iPad Pro 11-inch (M5) Tech Specs",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies the exact device as iPad Pro 11-inch (M5), introduced in 2025, and lists Apple Pencil Pro support.",
      },
    ],
  },
  {
    productId: "apple-pencil-pro",
    deviceId: "apple-ipad-pro-13-m5",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://support.apple.com/en-us/108937",
        sourceName: "Apple Support — Apple Pencil compatibility",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "Apple explicitly lists iPad Pro 13-inch (M5) as compatible with Apple Pencil Pro.",
      },
      {
        sourceUrl: "https://support.apple.com/en-us/125407",
        sourceName: "Apple Support — iPad Pro 13-inch (M5) Tech Specs",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "Apple identifies the exact device as iPad Pro 13-inch (M5), introduced in 2025, and lists Apple Pencil Pro support.",
      },
    ],
  },
  {
    productId: "oneplus-pad-3-keyboard",
    deviceId: "oneplus-pad-3",
    status: "verified",
    evidence: [
      {
        sourceUrl: "https://www.oneplus.com/cy_tr/product/oneplus-pad-3-smart-keyboard",
        sourceName: "OnePlus — OnePlus Pad 3 Smart Keyboard product page",
        evidenceType: "manufacturer-compatibility",
        checkedAt: "2026-12-23",
        statement: "OnePlus identifies the accessory by the exact product name OnePlus Pad 3 Smart Keyboard.",
      },
      {
        sourceUrl: "https://www.oneplus.com/global/oneplus-pad-3",
        sourceName: "OnePlus — Pad 3 official product page",
        evidenceType: "manufacturer-device-reference",
        checkedAt: "2026-12-23",
        statement: "OnePlus lists OnePlus Smart Keyboard in the official Pad 3 accessories section and describes its dedicated NFC and detachable Bluetooth features.",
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
