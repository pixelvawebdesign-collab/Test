import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { getProductPriceAmount } from "@/lib/product-pricing";

describe("published NOVA catalog integrity", () => {
  it("publishes only named products with a product image and source record", () => {
    expect(products.length).toBe(28);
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

    expect(localImages.length).toBe(27);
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

  it("publishes only one price with an exact configuration and traceable Iranian source", () => {
    const priced = products.filter((product) => getProductPriceAmount(product) !== null);
    expect(priced.map((product) => product.id)).toEqual(["xiaomi-pad-8"]);
    expect(priced[0].pricing?.amountToman).toBe(146_429_000);
    expect(priced[0].pricing?.configuration).toBe("8 GB RAM / 256 GB storage");
    expect(priced[0].pricing?.researchedAt).toBe("2026-12-22");
  });
});
