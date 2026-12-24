import { categoryLabels, products } from "@/data/products";
import { compatibilityRecords, deviceModels } from "@/data/device-compatibility";
import { normalizeSearchText } from "@/lib/search-normalization";
import { getVerifiedCompatibilityRecords } from "@/lib/device-compatibility";
import type { Product } from "@/types/product";
import type { CatalogQuery, CatalogRepository } from "@/contracts/services";

const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 100;

/**
 * Read-only adapter over the existing local fixtures.
 * It intentionally has no network, persistence, auth, checkout or payment side effects.
 */
export const mockCatalogRepository: CatalogRepository = {
  async list(query: CatalogQuery = {}) {
    const page = Math.max(0, Math.floor(query.page ?? 0));
    const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(query.pageSize ?? DEFAULT_PAGE_SIZE)));
    const normalizedSearch = normalizeSearchText(query.search ?? "");

    const filtered = products.filter((product) => {
      const searchable = normalizeSearchText([
        product.name,
        product.model,
        product.brand,
        product.summary,
        categoryLabels[product.category],
        ...product.specifications.map((spec) => `${spec.label} ${spec.value}`),
      ].join(" "));

      return (
        (!normalizedSearch || searchable.includes(normalizedSearch)) &&
        (!query.category || product.category === query.category) &&
        (!query.brand || product.brand === query.brand)
      );
    });

    const start = page * pageSize;
    return {
      items: filtered.slice(start, start + pageSize),
      page,
      pageSize,
      totalItems: filtered.length,
      totalPages: Math.ceil(filtered.length / pageSize),
    };
  },

  async getBySlug(slug: string): Promise<Product | null> {
    return products.find((product) => product.slug === slug) ?? null;
  },

  async listDeviceModels() {
    return deviceModels;
  },

  async getVerifiedAccessoriesForDevice(deviceId: string) {
    const verified = getVerifiedCompatibilityRecords(deviceId, compatibilityRecords);
    const byId = new Map(products.map((product) => [product.id, product]));
    return verified.flatMap((compatibility) => {
      const product = byId.get(compatibility.productId);
      return product ? [{ product, compatibility }] : [];
    });
  },
};
