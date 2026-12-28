const PREFIX = "/api/v1/admin/catalog";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" },
  });
}
function fail(code, message, status = 400, requestId) {
  return json({ error: { code, message, ...(requestId ? { requestId } : {}) } }, status);
}
function bearer(request) {
  const match = (request.headers.get("authorization") || "").match(/^Bearer\\s+([^\\s]+)$/i);
  return match?.[1] || null;
}
function config(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { base: url.toString().replace(/\\/$/, ""), key: env.SUPABASE_ANON_KEY };
  } catch { return null; }
}
async function requestDb(cfg, token, resource, method = "GET", body, prefer) {
  const headers = { apikey: cfg.key, authorization: "Bearer " + token, accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (prefer) headers.prefer = prefer;
  const response = await fetch(cfg.base + "/rest/v1/" + resource, {
    method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(9000),
  });
  const raw = await response.text();
  let payload = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = null; }
  if (!response.ok) {
    const error = new Error("Catalog database request failed");
    error.status = response.status;
    error.dbCode = typeof payload?.code === "string" ? payload.code : null;
    throw error;
  }
  return payload;
}
async function readBody(request) {
  const raw = await request.arrayBuffer();
  if (!raw.byteLength || raw.byteLength > 16_384) return null;
  try {
    const body = JSON.parse(new TextDecoder().decode(raw));
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch { return null; }
}
async function requirePermission(cfg, token, permission) {
  if (!token) return "unauthenticated";
  const userResponse = await fetch(cfg.base + "/auth/v1/user", {
    headers: { apikey: cfg.key, authorization: "Bearer " + token, accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!userResponse.ok) return "unauthenticated";
  const user = await userResponse.json();
  if (!user || typeof user.id !== "string") return "unauthenticated";
  const allowed = await requestDb(cfg, token, "rpc/has_admin_permission", "POST", { p_permission_code: permission });
  return allowed === true ? null : "forbidden";
}
function validSourceUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      url.hostname !== "localhost" && !url.hostname.endsWith(".localhost") &&
      !url.hostname.endsWith(".local") && !/^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(url.hostname);
  } catch { return false; }
}
function validateCreate(body) {
  if (!body || typeof body !== "object") return null;
  const { slug, name, brand, category, model_name = null, sku = null, description = null, source_url } = body;
  if (typeof slug !== "string" || !SLUG.test(slug) ||
      typeof name !== "string" || name.trim().length < 2 || name.trim().length > 180 ||
      typeof brand !== "string" || brand.trim().length < 1 || brand.trim().length > 100 ||
      typeof category !== "string" || category.trim().length < 1 || category.trim().length > 100 ||
      !validSourceUrl(source_url)) return null;
  if (model_name !== null && (typeof model_name !== "string" || model_name.trim().length > 120)) return null;
  if (sku !== null && (typeof sku !== "string" || sku.trim().length < 1 || sku.trim().length > 100)) return null;
  if (description !== null && (typeof description !== "string" || description.length > 10000)) return null;
  return {
    slug, name: name.trim(), brand: brand.trim(), category: category.trim(),
    model_name: model_name?.trim() || null, sku: sku?.trim() || null,
    description, source_url, publication_status: "draft",
  };
}
function validatePatch(body) {
  if (!body || typeof body !== "object") return null;
  const allowed = ["name", "brand", "category", "model_name", "sku", "description", "source_url", "publication_status"];
  if (!Object.keys(body).length || Object.keys(body).some((key) => !allowed.includes(key))) return null;
  const result = {};
  for (const key of ["name", "brand", "category"]) {
    if (Object.hasOwn(body, key)) {
      if (typeof body[key] !== "string" || body[key].trim().length < (key === "name" ? 2 : 1) || body[key].trim().length > 180) return null;
      result[key] = body[key].trim();
    }
  }
  for (const key of ["model_name", "sku"]) {
    if (Object.hasOwn(body, key)) {
      if (body[key] !== null && (typeof body[key] !== "string" || body[key].trim().length > 120)) return null;
      result[key] = typeof body[key] === "string" ? body[key].trim() || null : null;
    }
  }
  if (Object.hasOwn(body, "description")) {
    if (body.description !== null && (typeof body.description !== "string" || body.description.length > 10000)) return null;
    result.description = body.description;
  }
  if (Object.hasOwn(body, "source_url")) {
    if (!validSourceUrl(body.source_url)) return null;
    result.source_url = body.source_url;
  }
  if (Object.hasOwn(body, "publication_status")) {
    if (!["draft", "archived"].includes(body.publication_status)) return null;
    result.publication_status = body.publication_status;
  }
  return Object.keys(result).length ? result : null;
}
function mapDbError(error, requestId) {
  if (error?.status === 409 || error?.dbCode === "23505") return fail("CONFLICT", "شناسه یکتا یا SKU تکراری است.", 409, requestId);
  if (error?.status === 401 || error?.status === 403) return fail("FORBIDDEN", "دسترسی لازم برای این عملیات وجود ندارد.", 403, requestId);
  return fail("DEPENDENCY_UNAVAILABLE", "ارتباط با پایگاه داده کاتالوگ برقرار نشد.", 502, requestId);
}

export async function handleCatalogAdminRequest(request, env, url, requestId) {
  const cfg = config(env);
  if (!cfg) return fail("DEPENDENCY_UNAVAILABLE", "سرویس کاتالوگ موقتاً در دسترس نیست.", 503, requestId);
  const token = bearer(request);
  const path = url.pathname.slice(PREFIX.length);
  const permission = request.method === "GET" ? "catalog.products.read" : "catalog.products.manage";
  try {
    const access = await requirePermission(cfg, token, permission);
    if (access === "unauthenticated") return fail("UNAUTHENTICATED", "برای مدیریت کاتالوگ ابتدا وارد حساب شوید.", 401, requestId);
    if (access) return fail("FORBIDDEN", "حساب شما مجوز مدیریت کاتالوگ فیزیکی را ندارد.", 403, requestId);

    if (path === "/products" && request.method === "GET") {
      const items = await requestDb(cfg, token, "products?select=id,slug,sku,name,brand,category,model_name,description,source_url,publication_status,created_at,updated_at&order=updated_at.desc&limit=200");
      return json({ data: { items: Array.isArray(items) ? items : [] }, meta: { requestId } });
    }
    if (path === "/products" && request.method === "POST") {
      const body = validateCreate(await readBody(request));
      if (!body) return fail("VALIDATION_FAILED", "اطلاعات محصول یا نشانی منبع معتبر نیست.", 400, requestId);
      const rows = await requestDb(cfg, token, "products?select=id,slug,sku,name,brand,category,model_name,description,source_url,publication_status,created_at,updated_at", "POST", body, "return=representation");
      return json({ data: Array.isArray(rows) ? rows[0] : null, meta: { requestId } }, 201);
    }
    const match = path.match(/^\\/products\\/([0-9a-f-]{36})$/i);
    if (match && UUID.test(match[1]) && request.method === "PATCH") {
      const update = validatePatch(await readBody(request));
      if (!update) return fail("VALIDATION_FAILED", "فیلدهای ویرایش‌شده معتبر نیستند. انتشار مستقیم محصول در این مرحله مجاز نیست.", 400, requestId);
      const rows = await requestDb(cfg, token,
        "products?id=eq." + match[1] + "&select=id,slug,sku,name,brand,category,model_name,description,source_url,publication_status,created_at,updated_at",
        "PATCH", update, "return=representation");
      if (!Array.isArray(rows) || !rows[0]) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
      return json({ data: rows[0], meta: { requestId } });
    }
    if (path === "/audit" && request.method === "GET") {
      const items = await requestDb(cfg, token, "admin_audit_events?select=id,actor_id,event_type,entity_type,entity_id,before_data,after_data,created_at&entity_type=eq.product&order=created_at.desc&limit=100");
      return json({ data: { items: Array.isArray(items) ? items : [] }, meta: { requestId } });
    }
    return fail("NOT_FOUND", "مسیر مدیریت کاتالوگ پیدا نشد.", 404, requestId);
  } catch (error) {
    console.error(JSON.stringify({ event: "catalog_admin_request_failed", requestId, upstreamStatus: Number.isInteger(error?.status) ? error.status : undefined, dbCode: error?.dbCode || undefined }));
    return mapDbError(error, requestId);
  }
}
