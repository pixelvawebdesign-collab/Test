import type { ApiError, ApiResponse, PageRequest, PageResult } from "@/contracts/api";
import type { ApiTransport } from "@/contracts/api";
import { novaApi } from "./client";

export interface CatalogApiMedia {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
}

export interface CatalogApiProduct {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand: string;
  category: string;
  modelName: string | null;
  description: string | null;
  createdAt: string | null;
  media: readonly CatalogApiMedia[];
}

export interface CatalogApiBrand {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  website_url: string | null;
}

export interface CatalogApiCategory {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface CatalogApiDevice {
  id: string;
  manufacturer: string;
  family: string;
  marketing_name: string;
  model_number: string | null;
  region: string | null;
  release_year: number | null;
}

export interface CatalogApiQuery extends PageRequest {
  search?: string;
  brand?: string;
  category?: string;
}

export class CatalogApiError extends Error {
  readonly code: ApiError["code"];
  readonly requestId?: string;

  constructor(error: ApiError) {
    super(error.message);
    this.name = "CatalogApiError";
    this.code = error.code;
    this.requestId = error.requestId;
  }
}

function unwrap<T>(response: ApiResponse<T>): T {
  if ("error" in response) throw new CatalogApiError(response.error);
  return response.data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPageResult<T>(value: unknown): value is PageResult<T> {
  return (
    isRecord(value) &&
    Array.isArray(value.items) &&
    Number.isInteger(value.page) &&
    Number.isInteger(value.pageSize) &&
    Number.isInteger(value.totalItems) &&
    Number.isInteger(value.totalPages)
  );
}

function isCatalogProduct(value: unknown): value is CatalogApiProduct {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.slug === "string" &&
    typeof value.name === "string" &&
    typeof value.brand === "string" &&
    typeof value.category === "string" &&
    Array.isArray(value.media)
  );
}

export class ApiCatalogRepository {
  constructor(private readonly transport: ApiTransport = novaApi) {}

  async list(query: CatalogApiQuery = {}, signal?: AbortSignal): Promise<PageResult<CatalogApiProduct>> {
    const params = new URLSearchParams({
      page: String(Math.max(0, Math.floor(query.page ?? 0))),
      pageSize: String(Math.min(50, Math.max(1, Math.floor(query.pageSize ?? 24)))),
    });
    if (query.search?.trim()) params.set("q", query.search.trim());
    if (query.brand) params.set("brand", query.brand);
    if (query.category) params.set("category", query.category);

    const data = unwrap(await this.transport.request<unknown>(
      `/api/v1/catalog/products?${params.toString()}`,
      { signal },
    ));
    if (!isPageResult<CatalogApiProduct>(data) || !data.items.every(isCatalogProduct)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار کاتالوگ دریافتی معتبر نیست." });
    }
    return data;
  }

  async getBySlug(slug: string, signal?: AbortSignal): Promise<CatalogApiProduct> {
    const data = unwrap(await this.transport.request<unknown>(
      `/api/v1/catalog/products/${encodeURIComponent(slug)}`,
      { signal },
    ));
    if (!isCatalogProduct(data)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار جزئیات محصول معتبر نیست." });
    }
    return data;
  }

  async listBrands(signal?: AbortSignal): Promise<readonly CatalogApiBrand[]> {
    const data = unwrap(await this.transport.request<{ items: CatalogApiBrand[] }>(
      "/api/v1/catalog/brands",
      { signal },
    ));
    if (!isRecord(data) || !Array.isArray(data.items)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار برندها معتبر نیست." });
    }
    return data.items;
  }

  async listCategories(signal?: AbortSignal): Promise<readonly CatalogApiCategory[]> {
    const data = unwrap(await this.transport.request<{ items: CatalogApiCategory[] }>(
      "/api/v1/catalog/categories",
      { signal },
    ));
    if (!isRecord(data) || !Array.isArray(data.items)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار دسته‌بندی‌ها معتبر نیست." });
    }
    return data.items;
  }

  async listDevices(signal?: AbortSignal): Promise<readonly CatalogApiDevice[]> {
    const data = unwrap(await this.transport.request<{ items: CatalogApiDevice[] }>(
      "/api/v1/catalog/devices",
      { signal },
    ));
    if (!isRecord(data) || !Array.isArray(data.items)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار مدل دستگاه‌ها معتبر نیست." });
    }
    return data.items;
  }
}

export const apiCatalogRepository = new ApiCatalogRepository();
