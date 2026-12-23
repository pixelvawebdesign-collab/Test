import { describe, expect, it } from "vitest";
import type { Product, ProductImage, ProductResearch } from "@/types/product";
import { getDisplayableProductImages } from "./product-media";

const image = (
  url: string,
  sourceUrl: string,
  verified: boolean,
): ProductImage => ({
  url,
  alt: url,
  sourceUrl,
  sourceName: "Manufacturer product page",
  license: "Project owner-confirmed reuse permission",
  verified,
});

const galleryInput = (
  imageMetadata: readonly ProductImage[],
  manufacturerUrl: string | null,
): Pick<Product, "imageMetadata" | "research"> => ({
  imageMetadata,
  research: {
    manufacturerUrl,
    specificationSources: [],
    imageSources: [],
    pricingSources: [],
    researchedAt: "2026-12-23",
    verificationStatus: "unverified",
  } satisfies ProductResearch,
});

describe("getDisplayableProductImages", () => {
  it("keeps verified images and manufacturer-linked candidates only", () => {
    const manufacturerUrl = "https://manufacturer.example/device";
    const result = getDisplayableProductImages(galleryInput([
      image("/verified.png", "https://images.example/file", true),
      image("/candidate.png", manufacturerUrl, false),
      image("/unrelated.png", "https://retailer.example/product", false),
    ], manufacturerUrl));

    expect(result.map((item) => item.url)).toEqual([
      "/verified.png",
      "/candidate.png",
    ]);
  });

  it("deduplicates URLs and prefers verified metadata over a pending duplicate", () => {
    const manufacturerUrl = "https://manufacturer.example/device";
    const result = getDisplayableProductImages(galleryInput([
      image("/same.png", manufacturerUrl, false),
      image("/second.png", manufacturerUrl, false),
      image("/same.png", "https://verified.example/image", true),
    ], manufacturerUrl));

    expect(result.map((item) => item.url)).toEqual(["/same.png", "/second.png"]);
    expect(result[0].verified).toBe(true);
    expect(result[0].sourceName).toBe("Manufacturer product page");
  });

  it("does not display pending images when no manufacturer source is recorded", () => {
    expect(getDisplayableProductImages(galleryInput([
      image("/pending.png", "https://manufacturer.example/device", false),
    ], null))).toEqual([]);
  });
});
