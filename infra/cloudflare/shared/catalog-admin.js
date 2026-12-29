const PREFIX = "/api/v1/admin/catalog";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/;
const PRODUCT_FIELDS = "id,slug,sku,name,brand,category,model_name,description,source_url,publication_status,created_at,updated_at";
const SPEC_FIELDS = "id,product_id,name,value,unit,sort_order";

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
  const match = (request.headers.get("authorization") || "").match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] || null;
}
function config(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { base: url.toString().replace(/\/$/, ""), key: env.SUPABASE_ANON_KEY };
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
  if (!raw.byteLength || raw.byteLength > 131_072) return null;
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
  if (value === null || value === undefined || value === "") return true;
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      url.hostname !== "localhost" && !url.hostname.endsWith(".localhost") &&
      !url.hostname.endsWith(".local") && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname);
  } catch { return false; }
}
function validateSpecifications(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 100) return null;
  const output = [];
  for (let index = 0; index < value.length; index += 1) {
    const item = value[index];
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    if (typeof item.name !== "string" || item.name.trim().length < 1 || item.name.trim().length > 120) return null;
    if (typeof item.value !== "string" || item.value.trim().length < 1 || item.value.trim().length > 2000) return null;
    if (item.unit !== undefined && item.unit !== null && (typeof item.unit !== "string" || item.unit.length > 40)) return null;
    output.push({
      name: item.name.trim(),
      value: item.value.trim(),
      unit: typeof item.unit === "string" && item.unit.trim() ? item.unit.trim() : null,
      sort_order: Number.isInteger(item.sort_order) ? Math.max(0, Math.min(999, item.sort_order)) : index,
    });
  }
  return output;
}
function validateCreate(body) {
  if (!body || typeof body !== "object") return null;
  const { slug, name, brand, category, model_name = null, sku = null, description = null, source_url = null } = body;
  const specifications = validateSpecifications(body.specifications);
  if (typeof slug !== "string" || !SLUG.test(slug) ||
      typeof name !== "string" || name.trim().length < 2 || name.trim().length > 180 ||
      typeof brand !== "string" || brand.trim().length < 1 || brand.trim().length > 100 ||
      typeof category !== "string" || category.trim().length < 1 || category.trim().length > 100 ||
      !validSourceUrl(source_url) || specifications === null) return null;
  if (model_name !== null && (typeof model_name !== "string" || model_name.trim().length > 120)) return null;
  if (sku !== null && (typeof sku !== "string" || sku.trim().length < 1 || sku.trim().length > 100)) return null;
  if (description !== null && (typeof description !== "string" || description.length > 10000)) return null;
  return {
    product: {
      slug, name: name.trim(), brand: brand.trim(), category: category.trim(),
      model_name: model_name?.trim() || null, sku: sku?.trim() || null,
      description, source_url: source_url || null, publication_status: "draft",
    },
    specifications,
  };
}
function validatePatch(body) {
  if (!body || typeof body !== "object") return null;
  const allowed = ["name", "brand", "category", "model_name", "sku", "description", "source_url", "publication_status", "specifications"];
  if (!Object.keys(body).length || Object.keys(body).some((key) => !allowed.includes(key))) return null;
  const result = {};
  const hasSpecifications = Object.hasOwn(body, "specifications");
  const specifications = hasSpecifications ? validateSpecifications(body.specifications) : undefined;
  if (hasSpecifications && specifications === null) return null;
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
    result.source_url = body.source_url || null;
  }
  if (Object.hasOwn(body, "publication_status")) {
    if (!["draft", "published", "archived"].includes(body.publication_status)) return null;
    result.publication_status = body.publication_status;
  }
  return { product: result, specifications };
}
async function loadSpecifications(cfg, token, products) {
  const ids = products.map((item) => item.id).filter((id) => UUID.test(id));
  if (!ids.length) return new Map();
  const rows = await requestDb(cfg, token,
    "product_specifications?select=" + SPEC_FIELDS + "&product_id=in.(" + ids.join(",") + ")&order=sort_order.asc&limit=3000");
  const grouped = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    const values = grouped.get(row.product_id) || [];
    values.push({ id: row.id, name: row.name, value: row.value, unit: row.unit ?? null, sort_order: Number(row.sort_order) || 0 });
    grouped.set(row.product_id, values);
  }
  return grouped;
}
async function attachSpecifications(cfg, token, rows) {
  const grouped = await loadSpecifications(cfg, token, rows);
  return rows.map((row) => ({ ...row, specifications: grouped.get(row.id) || [] }));
}
async function replaceSpecifications(cfg, token, productId, specifications) {
  await requestDb(cfg, token, "rpc/admin_replace_product_specifications", "POST", {
    p_product_id: productId,
    p_specifications: specifications,
  });
}
function mapDbError(error, requestId) {
  if (error?.status === 409 || error?.dbCode === "23505") return fail("CONFLICT", "شناسه یکتا یا SKU تکراری است.", 409, requestId);
  if (error?.status === 401 || error?.status === 403 || error?.dbCode === "42501") return fail("FORBIDDEN", "دسترسی لازم برای این عملیات وجود ندارد.", 403, requestId);
  if (error?.dbCode === "P0002") return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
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
      const params = new URLSearchParams({ select: PRODUCT_FIELDS, order: "updated_at.desc", limit: "200" });
      const status = url.searchParams.get("status");
      if (status && ["draft", "published", "archived"].includes(status)) params.set("publication_status", "eq." + status);
      const query = url.searchParams.get("q")?.trim();
      if (query) {
        if (query.length > 80 || !/^[\p{L}\p{N}\s._-]+$/u.test(query)) return fail("VALIDATION_FAILED", "عبارت جست‌وجو معتبر نیست.", 400, requestId);
        params.set("search_normalized", "ilike.*" + query + "*");
      }
      const rows = await requestDb(cfg, token, "products?" + params.toString());
      const items = await attachSpecifications(cfg, token, Array.isArray(rows) ? rows : []);
      return json({ data: { items, totalItems: items.length }, meta: { requestId } });
    }
    if (path === "/products" && request.method === "POST") {
      const validated = validateCreate(await readBody(request));
      if (!validated) return fail("VALIDATION_FAILED", "اطلاعات محصول یا مشخصات آن معتبر نیست.", 400, requestId);
      const rows = await requestDb(cfg, token, "products?select=" + PRODUCT_FIELDS, "POST", validated.product, "return=representation");
      const created = Array.isArray(rows) ? rows[0] : null;
      if (!created) return fail("DEPENDENCY_UNAVAILABLE", "ثبت محصول تأیید نشد.", 502, requestId);
      await replaceSpecifications(cfg, token, created.id, validated.specifications);
      const [withSpecs] = await attachSpecifications(cfg, token, [created]);
      return json({ data: withSpecs, meta: { requestId } }, 201);
    }
    const match = path.match(/^\/products\/([0-9a-f-]{36})$/i);
    if (match && UUID.test(match[1]) && request.method === "PATCH") {
      const validated = validatePatch(await readBody(request));
      if (!validated || (!Object.keys(validated.product).length && validated.specifications === undefined)) {
        return fail("VALIDATION_FAILED", "فیلدهای ویرایش‌شده معتبر نیستند.", 400, requestId);
      }
      let updated;
      if (Object.keys(validated.product).length) {
        const rows = await requestDb(cfg, token,
          "products?id=eq." + match[1] + "&select=" + PRODUCT_FIELDS,
          "PATCH", validated.product, "return=representation");
        updated = Array.isArray(rows) ? rows[0] : null;
      } else {
        const rows = await requestDb(cfg, token, "products?id=eq." + match[1] + "&select=" + PRODUCT_FIELDS + "&limit=1");
        updated = Array.isArray(rows) ? rows[0] : null;
      }
      if (!updated) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
      if (validated.specifications !== undefined) await replaceSpecifications(cfg, token, updated.id, validated.specifications);
      const [withSpecs] = await attachSpecifications(cfg, token, [updated]);
      return json({ data: withSpecs, meta: { requestId } });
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
