import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { getProductPriceAmount } from "@/lib/product-pricing";

describe("published NOVA catalog integrity", () => {
  it("publishes only named products with a product image and source record", () => {
    expect(products.length).toBe(56);
    expect(products.filter((product) => product.category === "smartphones")).toHaveLength(13);
    expect(products.every((product) => product.brand !== "Generic")).toBe(true);
    expect(
      products.every(
        (product) =>
          Boolean(product.image) &&
          Boolean(product.source.url) &&
          Boolean(product.imageSource?.url) &&
          Boolean(product.research),
      ),
    ).toBe(true);
  });

  it("has unique product IDs, slugs and primary image assignments", () => {
    expect(new Set(products.map((product) => product.id)).size).toBe(products.length);
    expect(new Set(products.map((product) => product.slug)).size).toBe(products.length);
    expect(new Set(products.map((product) => product.image)).size).toBe(products.length);
  });

  it("keeps image verification separate from source attribution", () => {
    for (const product of products) {
      expect(product.imageMetadata?.length).toBeGreaterThan(0);
      for (const image of product.imageMetadata ?? []) {
        expect(image.url.startsWith("/") || /^https?:\/\//.test(image.url)).toBe(true);
        expect(image.sourceUrl).toMatch(/^https?:\/\//);
        expect(image.sourceName.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("references existing local files and does not ship duplicate image binaries", () => {
    const localDirectory = join(process.cwd(), "public", "images", "products");
    const localImages = readdirSync(localDirectory).filter((file) => /\.(png|jpe?g|webp)$/i.test(file));
    const hashes = localImages.map((file) =>
      createHash("sha256").update(readFileSync(join(localDirectory, file))).digest("hex"),
    );

    expect(localImages.length).toBeGreaterThanOrEqual(38);
    expect(localImages.length).toBeLessThanOrEqual(41);
    expect(new Set(hashes).size).toBe(hashes.length);

    for (const product of products) {
      expect(product.image).toBeTruthy();
      if (product.image?.startsWith("/")) {
        expect(existsSync(join(process.cwd(), "public", product.image.slice(1)))).toBe(true);
      } else {
        expect(product.image).toMatch(/^https?:\/\//);
      }
    }
  });

  it("publishes only galleries with at least three source-linked verified images", () => {
    const ready = products.filter(
      (product) =>
        (product.imageMetadata ?? []).filter((image) => image.verified).length >= 3,
    );

    expect(ready.map((product) => product.id).sort()).toEqual([
      "apple-ipad-pro-m5",
      "apple-iphone-18-pro",
      "apple-macbook-air-15-m4",
      "apple-watch-series-12",
      "asus-rog-zephyrus-g14-2025",
      "canon-eos-90d",
      "canon-eos-r50",
      "dji-mini-4-pro",
      "google-pixel-11-pro",
      "google-pixel-buds-pro-2",
      "google-pixel-watch-5",
      "gopro-hero13-black",
      "jbl-charge-6",
      "nothing-ear-3",
      "nothing-phone-4a",
      "oneplus-15",
      "oneplus-buds-pro-3",
      "oneplus-pad-3",
      "oneplus-watch-3",
      "playstation-5-slim-disc-1tb",
      "samsung-galaxy-buds4",
      "samsung-galaxy-s26-ultra",
      "samsung-galaxy-tab-s11-ultra",
      "samsung-galaxy-watch9",
      "samsung-galaxy-z-fold8",
      "sony-wh-1000xm6",
      "tp-link-archer-be550",
      "xiaomi-18-pro",
      "xiaomi-buds-6",
      "xiaomi-watch-5",
    ]);
  });

  it("publishes the ten new exact retail models without assigning generic 3D previews", () => {
    const expected = [
      ["canon-eos-90d", "Canon EOS 90D DSLR Camera Body", "cameras"],
      ["canon-eos-r50", "Canon EOS R50 Mirrorless Camera Body", "cameras"],
      ["gopro-hero13-black", "GoPro HERO13 Black Action Camera", "cameras"],
      ["dji-mini-4-pro", "DJI Mini 4 Pro Camera Drone", "cameras"],
      ["sony-wh-1000xm6", "Sony WH-1000XM6 Wireless Noise-Cancelling Headphones", "audio"],
      ["jbl-charge-6", "JBL Charge 6 Portable Bluetooth Speaker", "audio"],
      ["apple-macbook-air-15-m4", "Apple MacBook Air 15-inch M4 (2025)", "computers"],
      ["asus-rog-zephyrus-g14-2025", "ASUS ROG Zephyrus G14 (2025) GA403WR", "computers"],
      ["playstation-5-slim-disc-1tb", "PlayStation 5 Slim Disc Edition 1TB", "gaming"],
      ["tp-link-archer-be550", "TP-Link Archer BE550 Wi-Fi 7 Router", "networking"],
    ] as const;

    for (const [id, name, category] of expected) {
      const product = products.find((item) => item.id === id);
      expect(product?.name).toBe(name);
      expect(product?.category).toBe(category);
      expect(product?.imageMetadata?.filter((image) => image.verified)).toHaveLength(3);
      expect(product?.model3d).toBeNull();
    }
  });

  it("publishes the three exact Anker accessories with official source-linked photo galleries and no mismatched 3D model", () => {
    const expected = [
      ["anker-prime-67w-gan", "Anker Prime 67W GaN Wall Charger (3 Ports)"],
      ["anker-prime-power-bank-96k", "Anker Prime Power Bank (9.6K, 65W, Fusion)"],
      ["anker-maggo-power-bank-10k", "Anker MagGo Power Bank (10K)"],
    ] as const;

    for (const [id, name] of expected) {
      const product = products.find((item) => item.id === id);
      expect(product?.name).toBe(name);
      expect(product?.brand).toBe("Anker");
      expect(product?.image).toMatch(/^https:\/\/cdn\.shopify\.com\//);
      expect(product?.gallery).toHaveLength(3);
      expect(product?.imageMetadata).toHaveLength(3);
      expect(product?.imageMetadata?.every(
        (image) =>
          image.sourceName === "Anker official product page" &&
          image.sourceUrl === product?.source.url &&
          image.verified === false,
      )).toBe(true);
      expect(product?.model3d).toBeNull();
    }
  });

  it("publishes the new exact accessory SKUs with manufacturer-hosted photos and no mismatched 3D models", () => {
    const expected = [
      ["anker-nano-car-charger-75w", "Anker Nano Car Charger 75W with Retractable USB-C Cable (A2738)", "accessories", 3],
      ["ugreen-nexode-65w-3-port-charger", "UGREEN Nexode 65W 3-Port GaN Charger", "accessories", 3],
      ["ugreen-nexode-car-charger-90w", "UGREEN Nexode Car Charger 90W with Retractable USB-C Cable", "accessories", 3],
      ["ugreen-nexode-power-bank-20k-100w", "UGREEN Nexode Power Bank 20000mAh 100W (SKU 25188)", "accessories", 3],
      ["spigen-airpods-pro-2-rugged-armor", "Spigen Rugged Armor Case for Apple AirPods Pro 2 (ACS05482)", "audio", 3],
      ["spigen-glas-tr-ez-fit-iphone-16-pro", "Spigen GLAS.tR EZ Fit Sensor Protected for iPhone 16 Pro (AGL07928)", "accessories", 3],
      ["spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max", "Spigen Ultra Hybrid MagFit Pack for iPhone 16 Pro Max (ACS08141)", "accessories", 1],
      ["belkin-boostcharge-pro-3in1-qi2-15w", "Belkin BoostCharge Pro 3-in-1 Magnetic Wireless Charging Stand with Qi2 15W (WIZ023ttWH)", "accessories", 3],
    ] as const;

    for (const [id, name, category, imageCount] of expected) {
      const product = products.find((item) => item.id === id);
      expect(product?.name).toBe(name);
      expect(product?.category).toBe(category);
      expect(product?.imageMetadata).toHaveLength(imageCount);
      expect(product?.imageMetadata?.every((image) => image.verified === false)).toBe(true);
      expect(product?.source.url).toMatch(/^https:\/\//);
      expect(product?.imageSource?.url).toBe(product?.source.url);
      expect(product?.model3d).toBeNull();
      expect(getProductPriceAmount(product!)).toBeNull();
    }
  });

  it("publishes the new Samsung, Xiaomi and Google accessories with explicit provenance", () => {
    const expected = [
      ["samsung-galaxy-s25-ultra-standing-grip-case", "Samsung Galaxy S25 Ultra Standing Grip Case (White)", "Samsung", 3],
      ["samsung-galaxy-s25-ultra-anti-reflecting-film", "Samsung Galaxy S25 Ultra Anti-reflecting Film", "Samsung", 3],
      ["xiaomi-15-ultra-photography-kit", "Xiaomi 15 Ultra Photography Kit", "Xiaomi", 3],
      ["google-pixel-9-9-pro-case", "Google Pixel 9 / Pixel 9 Pro Case", "Google", 3],
    ] as const;

    for (const [id, name, brand, imageCount] of expected) {
      const product = products.find((item) => item.id === id);
      expect(product?.name).toBe(name);
      expect(product?.brand).toBe(brand);
      expect(product?.gallery).toHaveLength(imageCount);
      expect(product?.imageMetadata).toHaveLength(imageCount);
      expect(product?.imageMetadata?.every((image) => image.verified === false)).toBe(true);
      expect(product?.research?.verificationStatus).toBe("partially-verified");
      expect(product?.source.url).toMatch(/^https:\/\//);
      expect(product?.imageSource?.url).toBe(product?.source.url);
      expect(product?.model3d).toBeNull();
      expect(getProductPriceAmount(product!)).toBeNull();
    }

    expect(products.find((item) => item.id === "samsung-galaxy-s25-ultra-standing-grip-case")?.sku)
      .toBe("EF-GS938CWEGWW");
    expect(products.find((item) => item.id === "samsung-galaxy-s25-ultra-anti-reflecting-film")?.sku)
      .toBe("EF-US938CTEGWW");
  });

  it("keeps every image marked verified tied to an official manufacturer's domain", () => {
    const officialHosts = [
      "apple.com",
      "canon.com",
      "gopro.com",
      "dji.com",
      "sony.com",
      "sony-asia.com",
      "jbl.com",
      "asus.com",
      "playstation.com",
      "tp-link.com",
      "samsung.com",
      "mi.com",
      "xiaomi.com",
      "google.com",
      "blog.google",
      "samsungmobilepress.com",
      "oneplus.com",
      "nothing.tech",
      "anker.com",
      "ugreen.com",
      "spigen.com",
      "belkin.com",
    ];
    for (const product of products) {
      for (const image of product.imageMetadata ?? []) {
        if (!image.verified) continue;
        const host = new URL(image.sourceUrl).hostname.toLowerCase();
        expect(
          officialHosts.some((domain) => host === domain || host.endsWith(`.${domain}`)),
        ).toBe(true);
      }
    }
  });

  it("does not publish a market price when Iranian seller evidence conflicts", () => {
    const priced = products.filter((product) => getProductPriceAmount(product) !== null);
    const pad8 = products.find((product) => product.id === "xiaomi-pad-8");

    expect(priced).toEqual([]);
    expect(pad8?.pricing?.amountToman).toBeNull();
    expect(pad8?.pricing?.configuration).toBe("8 GB RAM / 256 GB storage");
    expect(pad8?.pricing?.condition).toBe("unknown");
    expect(pad8?.pricing?.confidence).toBe("unverified");
    expect(pad8?.pricing?.researchedAt).toBe("2026-12-22");
    expect(pad8?.pricing?.sourceUrls.length).toBeGreaterThanOrEqual(3);
  });

  it("publishes the expanded exact-model smartphone records with official photography and no fabricated prices", () => {
    const expected = [
      ["samsung-galaxy-s26", "Samsung Galaxy S26", "Samsung", 3],
      ["samsung-galaxy-s26-plus", "Samsung Galaxy S26+", "Samsung", 4],
      ["google-pixel-11", "Google Pixel 11", "Google", 2],
    ] as const;

    for (const [id, name, brand, imageCount] of expected) {
      const product = products.find((item) => item.id === id);
      expect(product?.name).toBe(name);
      expect(product?.brand).toBe(brand);
      expect(product?.category).toBe("smartphones");
      expect(product?.gallery).toHaveLength(imageCount);
      expect(product?.imageMetadata).toHaveLength(imageCount);
      expect(product?.imageMetadata?.every((image) =>
        image.verified === false && image.sourceUrl === product?.source.url
      )).toBe(true);
      expect(product?.imageSource?.url).toBe(product?.imageMetadata?.[0]?.url);
      if (product?.model3d) {
        expect(product.model3d.accuracy).toBe("illustrative");
      }
      expect(product?.availability).toBe("unknown");
      expect(getProductPriceAmount(product!)).toBeNull();
    }
  });

});
