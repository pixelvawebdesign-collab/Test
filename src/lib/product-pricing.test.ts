import { describe, expect, it } from "vitest";
import type { ProductPricing } from "@/types/product";
import {
  formatProductPrice,
  formatToman,
  getProductPriceAmount,
} from "@/lib/product-pricing";

const validPricing: ProductPricing = {
  amountToman: 146_429_000,
  currency: "IRR_TOMAN",
  pricingType: "market-estimate",
  researchedAt: "2026-12-22",
  sourceUrls: ["https://www.mobile.ir/tablets/shops-40967-xiaomi-pad-8.aspx"],
  condition: "new",
  configuration: "8 GB RAM / 256 GB storage",
  confidence: "medium",
};

const pricedProduct = {
  pricing: validPricing,
  variants: [
    {
      id: "xiaomi-pad-8-8-256",
      label: "حافظه / رم",
      value: "8 GB RAM / 256 GB storage",
    },
  ],
};

describe("Iranian Toman price formatting", () => {
  it("formats a positive integer in Persian digits and Toman", () => {
    const formatted = formatToman(146_429_000);
    expect(formatted).toContain("تومان");
    expect(formatted).toContain("۱۴۶");
    expect(formatted).toContain("۴۲۹");
    expect(formatted).toContain("۰۰۰");
  });

  it.each([null, undefined, 0, -1, 10.5, Number.MAX_SAFE_INTEGER + 1])(
    "rejects invalid Toman amount %s",
    (amount) => {
      expect(formatToman(amount as number | null | undefined)).toBeNull();
    },
  );

  it("accepts a source-backed price for the exact listed configuration", () => {
    expect(getProductPriceAmount(pricedProduct)).toBe(146_429_000);
    expect(formatProductPrice(pricedProduct)).toContain("تومان");
  });

  it("rejects a price whose configuration is not one of the product variants", () => {
    const mismatched = {
      ...pricedProduct,
      pricing: { ...validPricing, configuration: "12 GB RAM / 512 GB storage" },
    };
    expect(getProductPriceAmount(mismatched)).toBeNull();
    expect(formatProductPrice(mismatched)).toBe("قیمت معتبر ثبت نشده");
  });

  it("rejects unsupported, undated or untraceable prices", () => {
    const invalidCases: ProductPricing[] = [
      { ...validPricing, sourceUrls: [] },
      { ...validPricing, researchedAt: null },
      { ...validPricing, condition: "unknown" },
      { ...validPricing, confidence: "unverified" },
      { ...validPricing, currency: "IRR_TOMAN", amountToman: 0 },
      { ...validPricing, sourceUrls: ["javascript:alert(1)"] },
    ];

    for (const pricing of invalidCases) {
      expect(
        getProductPriceAmount({ ...pricedProduct, pricing }),
      ).toBeNull();
    }
  });

  it("shows a clear unavailable state for unpriced products", () => {
    expect(formatProductPrice({ pricing: undefined, variants: [] })).toBe(
      "قیمت معتبر ثبت نشده",
    );
  });
});
