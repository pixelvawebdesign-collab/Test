import { createMediaStorageAdapter } from "./storage.js";
import { handleAccountRequest } from "./account.js";
import { handleDigitalRequest } from "./digital.js";
import { handleCatalogAdminRequest } from "./catalog-admin.js";
const PREFIX = "/api/v1";
const PRODUCT_FIELDS = "id,slug,sku,name,brand,category,model_name,description,source_url,created_at";
const MEDIA_FIELDS = "id,product_id,source_url,alt_text,sort_order";
const SPEC_FIELDS = "id,product_id,name,value,unit,sort_order";
const MODEL_FIELDS = "id,product_id,storage_key,external_url,source_url,license,accuracy,model_format,verification_status";
const DEFAULT_ORIGIN = "https://pixelvawebdesign-collab.github.io";
const MAX_PAGE_SIZE = 50;

const responseJson = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", ...headers },
});

const getRequestId = () => crypto.randomUUID();

function originsFrom(env) {
  const values = typeof env.ALLOWED_ORIGINS === "string" ? env.ALLOWED_ORIGINS.split(",").map((v) => v.trim()).filter(Boolean) : [];
  return new Set(values.length ? values : [DEFAULT_ORIGIN]);
}

function cors(origin, allowed) {
  const headers = { vary: "Origin" };
  if (origin && allowed.has(origin)) Object.assign(headers, {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, authorization, x-request-id, idempotency-key",
    "access-control-expose-headers": "x-request-id",
    "access-control-max-age": "600",
  });
  return headers;
}

function supabaseConfig(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co") || url.username || url.password) return null;
    return { base: url.toString().replace(/\/$/, ""), key: env.SUPABASE_ANON_KEY };
  } catch { return null; }
}

function normalizeSearch(value) {
  return value.normalize("NFKC").replace(/[يى]/g, "ی").replace(/ك/g, "ک")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\u200c\u200e\u200f]/g, " ").replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .replace(/\s+/g, " ").trim().slice(0, 100);
}

function pagination(url) {
  const pageRaw = url.searchParams.get("page") ?? "0";
  const sizeRaw = url.searchParams.get("pageSize") ?? "24";
  if (!/^\d{1,5}$/.test(pageRaw) || !/^\d{1,2}$/.test(sizeRaw)) return null;
  const page = Number(pageRaw), pageSize = Number(sizeRaw);
  if (!Number.isSafeInteger(page) || page > 10000 || pageSize < 1 || pageSize > MAX_PAGE_SIZE) return null;
  return { page, pageSize, offset: page * pageSize };
}

async function selectRows(config, table, params, signal) {
  const query = new URLSearchParams(params);
  const response = await fetch(`${config.base}/rest/v1/${table}?${query}`, {
    headers: { apikey: config.key, authorization: `Bearer ${config.key}`, accept: "application/json", prefer: "count=exact" },
    signal,
  });
  if (!response.ok) {
    const error = new Error("Supabase Data API request failed");
    error.status = response.status;
    throw error;
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error("Invalid Data API response");
  const range = response.headers.get("content-range") ?? "";
  const match = range.match(/\/(\d+|\*)$/);
  return { rows, total: match && match[1] !== "*" ? Number(match[1]) : 0 };
}

async function productMedia(config, products, signal, storage) {
  const ids = products.map((p) => p.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!ids.length) return new Map();
  const { rows } = await selectRows(config, "product_media", {
    select: MEDIA_FIELDS, product_id: `in.(${ids.join(",")})`, verification_status: "eq.verified", order: "sort_order.asc",
  }, signal);
  const grouped = new Map();
  for (const row of rows) {
    const url = storage.publicUrl(row);
    if (!url) continue;
    const items = grouped.get(row.product_id) ?? [];
    items.push({ id: row.id, url, sourceUrl: typeof row.source_url === "string" ? row.source_url : null, alt: typeof row.alt_text === "string" ? row.alt_text : "", sortOrder: Number(row.sort_order) || 0 });
    grouped.set(row.product_id, items);
  }
  return grouped;
}

async function productSpecifications(config, products, signal) {
  const ids = products.map((product) => product.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!ids.length) return new Map();
  const { rows } = await selectRows(config, "product_specifications", {
    select: SPEC_FIELDS, product_id: `in.(${ids.join(",")})`, order: "sort_order.asc", limit: "3000",
  }, signal);
  const grouped = new Map();
  for (const row of rows) {
    const values = grouped.get(row.product_id) ?? [];
    values.push({ id: row.id, name: row.name, value: row.value, unit: row.unit ?? null, sortOrder: Number(row.sort_order) || 0 });
    grouped.set(row.product_id, values);
  }
  return grouped;
}

async function product3dModels(config, products, signal, storage) {
  const ids = products.map((product) => product.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id));
  if (!ids.length) return new Map();
  const { rows } = await selectRows(config, "product_3d_models", {
    select: MODEL_FIELDS, product_id: "in.(" + ids.join(",") + ")",
    verification_status: "eq.verified", order: "updated_at.desc", limit: String(ids.length),
  }, signal);
  const grouped = new Map();
  for (const row of rows) {
    if (grouped.has(row.product_id)) continue;
    const url = row.storage_key ? storage.publicUrl({ storage_key: row.storage_key }) :
      (typeof row.external_url === "string" && row.external_url.startsWith("https://") ? row.external_url : null);
    const sourceUrl = typeof row.source_url === "string" && row.source_url.startsWith("https://") ? row.source_url : null;
    if (!url || !sourceUrl || typeof row.license !== "string" || !row.license.trim() || !["glb", "gltf"].includes(row.model_format)) continue;
    grouped.set(row.product_id, { url, sourceUrl, license: row.license, accuracy: row.accuracy === "illustrative" ? "illustrative" : "exact", format: row.model_format });
  }
  return grouped;
}
function mapProduct(row, media = [], variants, specifications = [], model3d = null) {
  return { id: row.id, slug: row.slug, sku: row.sku, name: row.name, brand: row.brand, category: row.category,
    modelName: row.model_name, description: row.description, sourceUrl: row.source_url ?? null, createdAt: row.created_at, media,
    specifications, ...(model3d ? { model3d } : {}), ...(Array.isArray(variants) ? { variants } : {}) };
}

async function catalogProducts(url, config, signal, storage) {
  const page = pagination(url);
  if (!page) return { status: 400, code: "VALIDATION_FAILED", message: "پارامترهای صفحه‌بندی معتبر نیستند." };
  const params = { select: PRODUCT_FIELDS, publication_status: "eq.published", order: "created_at.desc", limit: String(page.pageSize), offset: String(page.offset) };
  const q = url.searchParams.get("q");
  if (q !== null) {
    if (q.length > 100) return { status: 400, code: "VALIDATION_FAILED", message: "عبارت جست‌وجو بیش از حد طولانی است." };
    const normalized = normalizeSearch(q);
    if (normalized) params.search_normalized = `ilike.*${normalized}*`;
  }
  for (const field of ["brand", "category"]) {
    const value = url.searchParams.get(field);
    if (value !== null) {
      if (!/^[\p{L}\p{N}_ -]{1,80}$/u.test(value)) return { status: 400, code: "VALIDATION_FAILED", message: "فیلتر نامعتبر است." };
      params[field] = `eq.${value}`;
    }
  }
  const result = await selectRows(config, "products", params, signal);
  const media = await productMedia(config, result.rows, signal, storage);
  const specifications = await productSpecifications(config, result.rows, signal);
  const models = await product3dModels(config, result.rows, signal, storage);
  return { data: { items: result.rows.map((row) => mapProduct(row, media.get(row.id) ?? [], undefined, specifications.get(row.id) ?? [], models.get(row.id) ?? null)), page: page.page,
    pageSize: page.pageSize, totalItems: result.total, totalPages: result.total ? Math.ceil(result.total / page.pageSize) : 0 } };
}

async function catalogProduct(slug, config, signal, storage) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/.test(slug)) return { status: 404, code: "NOT_FOUND", message: "محصول پیدا نشد." };
  const result = await selectRows(config, "products", { select: PRODUCT_FIELDS, slug: `eq.${slug}`, publication_status: "eq.published", limit: "1" }, signal);
  if (!result.rows[0]) return { status: 404, code: "NOT_FOUND", message: "محصول پیدا نشد." };
  const media = await productMedia(config, result.rows, signal, storage);
  const specifications = await productSpecifications(config, result.rows, signal);
  const models = await product3dModels(config, result.rows, signal, storage);
  const variants = await selectRows(config, "product_variants", {
    select: "id,sku,title", product_id: `eq.${result.rows[0].id}`, is_active: "eq.true", order: "created_at.asc", limit: "50",
  }, signal);
  return { data: mapProduct(result.rows[0], media.get(result.rows[0].id) ?? [], variants.rows, specifications.get(result.rows[0].id) ?? [], models.get(result.rows[0].id) ?? null) };
}

async function rateAllowed(request, env) {
  if (!env.API_RATE_LIMITER?.limit) return true;
  const result = await env.API_RATE_LIMITER.limit({ key: request.headers.get("cf-connecting-ip") || "unknown" });
  return result.success === true;
}

async function routeApi(request, env, url, id) {
  if (url.pathname.startsWith(`${PREFIX}/auth/`) || url.pathname.startsWith(`${PREFIX}/account/`)) {
    const isAuth = url.pathname.startsWith(`${PREFIX}/auth/`);
    const limiter = isAuth ? env.AUTH_RATE_LIMITER : env.API_RATE_LIMITER;
    if (limiter?.limit) {
      const result = await limiter.limit({ key: request.headers.get("cf-connecting-ip") || "unknown" });
      if (!result.success) return responseJson({ error: { code: "RATE_LIMITED", message: "تعداد درخواست‌ها بیش از حد مجاز است.", requestId: id } }, 429, { "retry-after": "60" });
    }
    return handleAccountRequest(request, env, url, id);
  }
  if (url.pathname.startsWith(`${PREFIX}/admin/catalog/`)) {
    if (!(await rateAllowed(request, env))) return responseJson({ error: { code: "RATE_LIMITED", message: "تعداد درخواست‌ها بیش از حد مجاز است.", requestId: id } }, 429, { "retry-after": "60" });
    return handleCatalogAdminRequest(request, env, url, id);
  }
  if (url.pathname.startsWith(`${PREFIX}/digital/`) || url.pathname.startsWith(`${PREFIX}/admin/digital/`)) {
    if (!(await rateAllowed(request, env))) return responseJson({ error: { code: "RATE_LIMITED", message: "تعداد درخواست‌ها بیش از حد مجاز است.", requestId: id } }, 429, { "retry-after": "60" });
    return handleDigitalRequest(request, env, url, id);
  }
  if (request.method !== "GET") return responseJson({ error: { code: "BAD_REQUEST", message: "روش درخواست پشتیبانی نمی‌شود.", requestId: id } }, 405, { allow: "GET, OPTIONS" });
  if (url.pathname === `${PREFIX}/health`) return responseJson({ data: { status: "ok" }, meta: { version: "v1", requestId: id } });
  if (url.pathname === `${PREFIX}/ready`) {
    const config = supabaseConfig(env);
    if (!config) return responseJson({ error: { code: "DEPENDENCY_UNAVAILABLE", message: "سرویس آماده پاسخ‌گویی نیست.", requestId: id } }, 503);
    try {
      await selectRows(config, "products", { select: "id", limit: "0" }, AbortSignal.timeout(8000));
      return responseJson({ data: { status: "ready" }, meta: { version: "v1", requestId: id } });
    } catch {
      return responseJson({ error: { code: "DEPENDENCY_UNAVAILABLE", message: "سرویس آماده پاسخ‌گویی نیست.", requestId: id } }, 503);
    }
  }
  if (!(await rateAllowed(request, env))) return responseJson({ error: { code: "RATE_LIMITED", message: "تعداد درخواست‌ها بیش از حد مجاز است.", requestId: id } }, 429, { "retry-after": "60" });
  const config = supabaseConfig(env);
  if (!config) return responseJson({ error: { code: "DEPENDENCY_UNAVAILABLE", message: "سرویس موقتاً در دسترس نیست.", requestId: id } }, 503);
  try {
    const signal = AbortSignal.timeout(8000);
    const storage = createMediaStorageAdapter(env);
    let result;
    const path = url.pathname;
    if (path === `${PREFIX}/catalog/products`) result = await catalogProducts(url, config, signal, storage);
    else if (path.startsWith(`${PREFIX}/catalog/products/`)) {
      let slug;
      try { slug = decodeURIComponent(path.slice(`${PREFIX}/catalog/products/`.length)); }
      catch { return responseJson({ error: { code: "NOT_FOUND", message: "محصول پیدا نشد.", requestId: id } }, 404); }
      result = await catalogProduct(slug, config, signal, storage);
    } else if (path === `${PREFIX}/catalog/brands`) {
      const data = await selectRows(config, "brands", { select: "id,slug,name,description,website_url", is_active: "eq.true", order: "name.asc", limit: "100" }, signal);
      result = { data: { items: data.rows } };
    } else if (path === `${PREFIX}/catalog/categories`) {
      const data = await selectRows(config, "categories", { select: "id,parent_id,slug,name,description,sort_order", is_active: "eq.true", order: "sort_order.asc,name.asc", limit: "100" }, signal);
      result = { data: { items: data.rows } };
    } else if (path === `${PREFIX}/catalog/devices`) {
      const data = await selectRows(config, "device_models", { select: "id,manufacturer,family,marketing_name,model_number,region,release_year", order: "manufacturer.asc,family.asc,marketing_name.asc", limit: "100" }, signal);
      result = { data: { items: data.rows } };
    } else return responseJson({ error: { code: "NOT_FOUND", message: "مسیر موردنظر پیدا نشد.", requestId: id } }, 404);
    if (result.code) return responseJson({ error: { code: result.code, message: result.message, requestId: id } }, result.status);
    return responseJson({ data: result.data, meta: { version: "v1", requestId: id } }, 200, { "cache-control": "public, max-age=30, stale-while-revalidate=60" });
  } catch (error) {
    console.error(JSON.stringify({ event: "catalog_request_failed", requestId: id, upstreamStatus: Number.isInteger(error?.status) ? error.status : undefined }));
    return responseJson({ error: { code: "DEPENDENCY_UNAVAILABLE", message: "دریافت اطلاعات در حال حاضر ممکن نیست.", requestId: id } }, 502);
  }
}

export async function handleRequest(request, env = {}) {
  const id = getRequestId();
  const url = new URL(request.url);
  const allowed = originsFrom(env);
  const origin = request.headers.get("origin");
  const headers = { ...cors(origin, allowed), "x-request-id": id };
  if (origin && !allowed.has(origin)) return responseJson({ error: { code: "FORBIDDEN", message: "مبدأ درخواست مجاز نیست.", requestId: id } }, 403, headers);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, "cache-control": "no-store" } });
  if (url.pathname === "/health") return responseJson({ data: { status: "ok" }, meta: { requestId: id } }, 200, headers);
  if (!url.pathname.startsWith(PREFIX)) return responseJson({ error: { code: "NOT_FOUND", message: "مسیر موردنظر پیدا نشد.", requestId: id } }, 404, headers);
  const response = await routeApi(request, env, url, id);
  const merged = new Headers(response.headers);
  for (const [key, value] of Object.entries(headers)) merged.set(key, value);
  return new Response(response.body, { status: response.status, headers: merged });
}

export default { fetch(request, env) { return handleRequest(request, env); } };
