import type { Product, ProductPricing } from "@/types/product";

type PricedProduct = Pick<Product, "pricing" | "variants">;

/** Format a positive, safe integer as Persian digits followed by the Toman unit. */
export function formatToman(amountToman: number | null | undefined): string | null {
  if (
    typeof amountToman !== "number" ||
    !Number.isSafeInteger(amountToman) ||
    amountToman <= 0
  ) {
    return null;
  }

  return `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(amountToman)} تومان`;
}

/** Return a price only when its Iranian source, date, SKU configuration and condition are traceable. */
export function getProductPriceAmount(product: PricedProduct): number | null {
  const pricing: ProductPricing | undefined = product.pricing;
  if (!pricing) return null;

  if (
    pricing.currency !== "IRR_TOMAN" ||
    pricing.pricingType !== "market-estimate" ||
    typeof pricing.amountToman !== "number" ||
    !Number.isSafeInteger(pricing.amountToman) ||
    pricing.amountToman <= 0 ||
    !pricing.researchedAt ||
    !/^\\d{4}-\\d{2}-\\d{2}$/.test(pricing.researchedAt) ||
    !pricing.sourceUrls.length ||
    pricing.sourceUrls.some((url) => !/^https?:\\/\\//i.test(url)) ||
    !pricing.configuration?.trim() ||
    pricing.condition === "unknown" ||
    pricing.confidence === "unverified"
  ) {
    return null;
  }

  if (
    product.variants.length > 0 &&
    !product.variants.some((variant) => variant.value === pricing.configuration)
  ) {
    return null;
  }

  return pricing.amountToman;
}

/** A single canonical display string for cards, details, comparison and cart views. */
export function formatProductPrice(product: PricedProduct): string {
  return formatToman(getProductPriceAmount(product)) ?? "قیمت معتبر ثبت نشده";
}
