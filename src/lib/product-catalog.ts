import type { Product } from "@/types/product";
import { getProductPriceAmount } from "@/lib/product-pricing";

export type ProductSortMode = "featured" | "name-asc" | "newest" | "price-asc" | "price-desc";

/** Sort a copy of the input; unverified prices always remain after comparable verified prices. */
export function sortProducts(items: readonly Product[], mode: ProductSortMode): Product[] {
  return [...items].sort((a, b) => {
    if (mode === "name-asc") return a.name.localeCompare(b.name, "fa");
    if (mode === "newest") return (b.releaseYear ?? 0) - (a.releaseYear ?? 0);
    if (mode === "price-asc" || mode === "price-desc") {
      const aPrice = getProductPriceAmount(a);
      const bPrice = getProductPriceAmount(b);
      if (aPrice === null && bPrice === null) return a.name.localeCompare(b.name, "fa");
      if (aPrice === null) return 1;
      if (bPrice === null) return -1;
      return mode === "price-asc" ? aPrice - bPrice : bPrice - aPrice;
    }
    return 0;
  });
}
