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
        expect(image.url).toMatch(/^https?:\/\//);
        expect(image.sourceUrl).toMatch(/^https?:\/\//);
        expect(image.sourceName.trim().length).toBeGreaterThan(0);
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
