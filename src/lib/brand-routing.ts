import type { Product, ProductBrand } from "@/types/product";

/** Canonical, URL-safe slugs for every public manufacturer brand in the catalog. */
export const brandSlugMap = {
  apple: "Apple",
  samsung: "Samsung",
  xiaomi: "Xiaomi",
  google: "Google",
  oneplus: "OnePlus",
  nothing: "Nothing",
  cmf: "CMF",
  anker: "Anker",
  canon: "Canon",
  gopro: "GoPro",
  dji: "DJI",
  sony: "Sony",
  jbl: "JBL",
  asus: "ASUS",
  playstation: "PlayStation",
  "tp-link": "TP-Link",
  ugreen: "UGREEN",
  spigen: "Spigen",
  belkin: "Belkin",
} as const satisfies Record<string, Exclude<ProductBrand, "Generic">>;

export function getBrandForSlug(slug: string): ProductBrand | undefined {
  return brandSlugMap[slug as keyof typeof brandSlugMap];
}

export function getBrandSlug(brand: ProductBrand): string | undefined {
  return Object.entries(brandSlugMap).find(([, value]) => value === brand)?.[0];
}

/** Generate only brand routes backed by at least one currently published product. */
export function getPublishedBrandSlugs(
  items: readonly Pick<Product, "brand">[],
): string[] {
  return Object.entries(brandSlugMap)
    .filter(([, brand]) => items.some((product) => product.brand === brand))
    .map(([slug]) => slug);
}
