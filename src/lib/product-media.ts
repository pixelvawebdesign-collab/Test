import type { Product, ProductImage } from "@/types/product";

/**
 * Return the unique images that may appear in a product gallery.
 * Verified images are always eligible; unverified candidates are eligible
 * only when their source page matches the product's recorded manufacturer URL.
 * If duplicate URLs exist, keep the strongest (verified) metadata record.
 */
export function getDisplayableProductImages(
  product: Pick<Product, "imageMetadata" | "research">,
): readonly ProductImage[] {
  const manufacturerUrl = product.research?.manufacturerUrl;
  const uniqueImages = new Map<string, ProductImage>();

  for (const image of product.imageMetadata ?? []) {
    const canDisplay =
      image.verified ||
      Boolean(manufacturerUrl && image.sourceUrl === manufacturerUrl);

    if (!canDisplay || !image.url.trim()) continue;

    const current = uniqueImages.get(image.url);
    if (!current || (!current.verified && image.verified)) {
      uniqueImages.set(image.url, image);
    }
  }

  return [...uniqueImages.values()];
}
