import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import type { ProductBrand } from "@/types/product";
import { brandSlugMap, getBrandForSlug, getBrandSlug, getPublishedBrandSlugs } from "./brand-routing";

describe("brand routing", () => {
  it("round-trips every public brand slug without collisions", () => {
    const slugs = Object.keys(brandSlugMap);
    const brands = Object.values(brandSlugMap);

    expect(new Set(brands).size).toBe(brands.length);
    for (const slug of slugs) {
      const brand = getBrandForSlug(slug);
      expect(brand).toBeDefined();
      expect(getBrandSlug(brand as ProductBrand)).toBe(slug);
    }
  });

  it("publishes every brand that exists in the customer-facing catalog", () => {
    const publishedBrands = new Set(products.map((product) => product.brand).filter((brand) => brand !== "Generic"));
    const routedBrands = new Set(
      getPublishedBrandSlugs(products).map((slug) => getBrandForSlug(slug)),
    );

    expect(routedBrands).toEqual(publishedBrands);
  });

  it("includes the accessory brands added to the catalog", () => {
    expect(getPublishedBrandSlugs(products)).toEqual(expect.arrayContaining([
      "anker",
      "ugreen",
      "spigen",
      "belkin",
    ]));
  });

  it("does not produce routes for unknown or unpublished brand names", () => {
    expect(getBrandForSlug("unknown-brand")).toBeUndefined();
    expect(getBrandSlug("Generic")).toBeUndefined();
  });
});
