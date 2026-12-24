import { describe, expect, it } from "vitest";
import { products } from "@/data/products";
import { compatibilityRecords } from "@/data/device-compatibility";
import { mockCatalogRepository } from "./mock-catalog-repository";

describe("mock catalog repository", () => {
  it("returns a stable page shape and bounds page size", async () => {
    const result = await mockCatalogRepository.list({ page: 0, pageSize: 10000 });
    expect(result.page).toBe(0);
    expect(result.pageSize).toBe(100);
    expect(result.totalItems).toBe(products.length);
    expect(result.items.length).toBeLessThanOrEqual(100);
  });

  it("filters with the shared Persian search normalizer", async () => {
    const result = await mockCatalogRepository.list({ search: "لوازم جانبى", pageSize: 100 });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((product) => product.category === "accessories")).toBe(true);
  });

  it("returns null for an unknown product slug", async () => {
    await expect(mockCatalogRepository.getBySlug("not-a-real-product")).resolves.toBeNull();
  });

  it("never returns unverified compatibility as a recommendation", async () => {
    const verifiedDeviceId = compatibilityRecords.find((record) => record.status === "verified")?.deviceId;
    expect(verifiedDeviceId).toBeTruthy();
    const results = await mockCatalogRepository.getVerifiedAccessoriesForDevice(verifiedDeviceId!);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every(({ compatibility }) => compatibility.status === "verified")).toBe(true);
  });
});
