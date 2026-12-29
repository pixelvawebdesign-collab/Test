import { describe, expect, it, vi } from "vitest";
import type { ApiTransport } from "@/contracts/api";
import { ApiCatalogRepository, CatalogApiError } from "./catalog";

function transportWith<T>(data: T): ApiTransport {
  return {
    request: vi.fn().mockResolvedValue({ data }),
  };
}

describe("API catalog repository", () => {
  it("encodes search and filters while bounding pagination", async () => {
    const transport = transportWith({
      items: [],
      page: 0,
      pageSize: 50,
      totalItems: 0,
      totalPages: 0,
    });
    const repository = new ApiCatalogRepository(transport);

    await repository.list({ page: -4, pageSize: 500, search: "قاب موبایل", brand: "Anker" });

    expect(transport.request).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/catalog/products?page=0&pageSize=50"),
      expect.objectContaining({ signal: undefined }),
    );
    expect(String(vi.mocked(transport.request).mock.calls[0][0])).toContain(
      "q=%D9%82%D8%A7%D8%A8+%D9%85%D9%88%D8%A8%D8%A7%DB%8C%D9%84",
    );
  });

  it("rejects malformed product rows instead of casting them into UI products", async () => {
    const repository = new ApiCatalogRepository(
      transportWith({ items: [{ id: "bad" }], page: 0, pageSize: 24, totalItems: 1, totalPages: 1 }),
    );

    await expect(repository.list()).rejects.toBeInstanceOf(CatalogApiError);
  });

  it("returns published API rows without fabricating missing commerce data", async () => {
    const product = {
      id: "db-1",
      slug: "case-one",
      sku: null,
      name: "Case One",
      brand: "Anker",
      category: "accessories",
      modelName: null,
      description: null,
      sourceUrl: null,
      createdAt: null,
      media: [],
      specifications: [],
    };
    const repository = new ApiCatalogRepository(
      transportWith({ items: [product], page: 0, pageSize: 24, totalItems: 1, totalPages: 1 }),
    );

    const result = await repository.list();

    expect(result.items[0]).toEqual(product);
    expect(result.items[0].media).toEqual([]);
  });
});
