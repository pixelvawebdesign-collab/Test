import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { sortProducts } from "./product-catalog";

describe("sortProducts", () => {
  it("does not mutate the source list when sorting by name", () => {
    const source = [products[1], products[0]];
    const before = [...source];
    const result = sortProducts(source, "name-asc");

    expect(source).toEqual(before);
    expect(result).not.toBe(source);
    expect(result.map((product) => product.name)).toEqual(
      [...source].map((product) => product.name).sort((a, b) => a.localeCompare(b, "fa")),
    );
  });

  it("keeps products without a verified price after priced products", () => {
    const base = products[0];
    const makePriced = (id: string, name: string, amountToman: number) => ({
      ...base,
      id,
      name,
      variants: [],
      pricing: {
        amountToman,
        currency: "IRR_TOMAN" as const,
        pricingType: "market-estimate" as const,
        researchedAt: "2026-12-23",
        sourceUrls: ["https://example.com/product"],
        condition: "new" as const,
        configuration: "standard",
        confidence: "high" as const,
      },
    });
    const cheaper = makePriced("test-cheaper", "محصول ارزان‌تر", 1200000);
    const expensive = makePriced("test-expensive", "محصول گران‌تر", 2400000);
    const unpriced = { ...base, id: "test-unpriced", name: "بدون قیمت معتبر", pricing: undefined };

    const result = sortProducts([unpriced, expensive, cheaper], "price-asc");

    expect(result.map((product) => product.id)).toEqual([
      "test-cheaper",
      "test-expensive",
      "test-unpriced",
    ]);
  });
});
