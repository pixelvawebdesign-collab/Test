import type { ApiError, ApiResponse, PageRequest, PageResult } from "@/contracts/api";
import type { ApiTransport } from "@/contracts/api";
import { novaApi } from "./client";

export interface CatalogApiMedia {
  id: string;
  url: string;
  sourceUrl: string | null;
  alt: string;
  sortOrder: number;
}

export interface CatalogApiVariant {
  id: string;
  sku: string;
  title: string;
}

export interface CatalogApiSpecification {
  id: string;
  name: string;
  value: string;
  unit: string | null;
  sortOrder: number;
}

export interface CatalogApi3DModel {
  url: string;
  sourceUrl: string;
  license: string;
  accuracy: "exact" | "illustrative";
  format: "glb" | "gltf";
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
  sourceUrl: string | null;
  createdAt: string | null;
  media: readonly CatalogApiMedia[];
  specifications: readonly CatalogApiSpecification[];
  model3d?: CatalogApi3DModel | null;
  variants?: readonly CatalogApiVariant[];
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

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isSafeMedia(value: unknown): value is CatalogApiMedia {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.url !== "string" || !isNullableString(value.sourceUrl)) return false;
  try {
    const url = new URL(value.url);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    if (value.sourceUrl !== null) {
      const source = new URL(value.sourceUrl);
      if (source.protocol !== "https:" || source.username || source.password) return false;
    }
    return typeof value.alt === "string" && Number.isFinite(value.sortOrder);
  } catch {
    return false;
  }
}

function isCatalogSpecification(value: unknown): value is CatalogApiSpecification {
  return isRecord(value) && typeof value.id === "string" &&
    typeof value.name === "string" && typeof value.value === "string" &&
    isNullableString(value.unit) && Number.isFinite(value.sortOrder);
}

function isCatalogVariant(value: unknown): value is CatalogApiVariant {
  return isRecord(value) && typeof value.id === "string" &&
    typeof value.sku === "string" && typeof value.title === "string";
}

function isCatalog3DModel(value: unknown): value is CatalogApi3DModel {
  if (!isRecord(value) || typeof value.url !== "string" || typeof value.sourceUrl !== "string" ||
      typeof value.license !== "string" || !value.license.trim() ||
      !["exact", "illustrative"].includes(String(value.accuracy)) ||
      !["glb", "gltf"].includes(String(value.format))) return false;
  try {
    const url = new URL(value.url);
    const source = new URL(value.sourceUrl);
    return url.protocol === "https:" && !url.username && !url.password &&
      source.protocol === "https:" && !source.username && !source.password;
  } catch { return false; }
}

function isCatalogProduct(value: unknown): value is CatalogApiProduct {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.slug === "string" &&
    typeof value.name === "string" &&
    typeof value.brand === "string" &&
    typeof value.category === "string" &&
    isNullableString(value.sku) &&
    isNullableString(value.modelName) &&
    isNullableString(value.description) &&
    isNullableString(value.sourceUrl) &&
    isNullableString(value.createdAt) &&
    Array.isArray(value.media) &&
    value.media.every(isSafeMedia) &&
    Array.isArray(value.specifications) &&
    value.specifications.every(isCatalogSpecification) &&
    (value.model3d === undefined || value.model3d === null || isCatalog3DModel(value.model3d)) &&
    (value.variants === undefined || (Array.isArray(value.variants) && value.variants.every(isCatalogVariant)))
  );
}

function isCatalogBrand(value: unknown): value is CatalogApiBrand {
  return isRecord(value) && typeof value.id === "string" &&
    typeof value.slug === "string" && typeof value.name === "string" &&
    isNullableString(value.description) && isNullableString(value.website_url);
}

function isCatalogCategory(value: unknown): value is CatalogApiCategory {
  return isRecord(value) && typeof value.id === "string" &&
    isNullableString(value.parent_id) && typeof value.slug === "string" &&
    typeof value.name === "string" && isNullableString(value.description) &&
    Number.isFinite(value.sort_order);
}

function isCatalogDevice(value: unknown): value is CatalogApiDevice {
  return isRecord(value) && typeof value.id === "string" &&
    typeof value.manufacturer === "string" && typeof value.family === "string" &&
    typeof value.marketing_name === "string" && isNullableString(value.model_number) &&
    isNullableString(value.region) &&
    (value.release_year === null || Number.isInteger(value.release_year));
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
    if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isCatalogBrand)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار برندها معتبر نیست." });
    }
    return data.items;
  }

  async listCategories(signal?: AbortSignal): Promise<readonly CatalogApiCategory[]> {
    const data = unwrap(await this.transport.request<{ items: CatalogApiCategory[] }>(
      "/api/v1/catalog/categories",
      { signal },
    ));
    if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isCatalogCategory)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار دسته‌بندی‌ها معتبر نیست." });
    }
    return data.items;
  }

  async listDevices(signal?: AbortSignal): Promise<readonly CatalogApiDevice[]> {
    const data = unwrap(await this.transport.request<{ items: CatalogApiDevice[] }>(
      "/api/v1/catalog/devices",
      { signal },
    ));
    if (!isRecord(data) || !Array.isArray(data.items) || !data.items.every(isCatalogDevice)) {
      throw new CatalogApiError({ code: "INTERNAL", message: "ساختار مدل دستگاه‌ها معتبر نیست." });
    }
    return data.items;
  }
}

export const apiCatalogRepository = new ApiCatalogRepository();
