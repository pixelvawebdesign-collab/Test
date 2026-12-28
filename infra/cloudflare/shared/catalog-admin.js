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
  const match = (request.headers.get("authorization") || "").match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] || null;
}
function config(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { base: url.toString().replace(/\/$/, ""), key: env.SUPABASE_ANON_KEY, bucket: typeof env.PRODUCT_MEDIA_BUCKET === "string" ? env.PRODUCT_MEDIA_BUCKET : "product-media P" };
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
      !url.hostname.endsWith(".local") && !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(url.hostname);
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


const MEDIA_BUCKET = "product-media P";
const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
const MEDIA_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function safeObjectPath(value) {
  return typeof value === "string" && /^products\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|avif)$/i.test(value);
}
function objectUrl(cfg, bucket, key) {
  return cfg.base + "/storage/v1/object/" + encodeURIComponent(bucket) + (key ? "/" + key.split("/").map(encodeURIComponent).join("/") : "");
}
function publicObjectUrl(cfg, bucket, key) {
  return cfg.base + "/storage/v1/object/public/" + encodeURIComponent(bucket) + "/" + key.split("/").map(encodeURIComponent).join("/");
}
async function storageObject(cfg, token, bucket, key, method, body, contentType) {
  const headers = { apikey: cfg.key, authorization: "Bearer " + token };
  if (contentType) headers["content-type"] = contentType;
  if (method === "POST") { headers["x-upsert"] = "false"; headers["cache-control"] = "3600"; }
  if (body && method === "DELETE") headers["content-type"] = "application/json";
  const response = await fetch(objectUrl(cfg, bucket, key), {
    method, headers, ...(body ? { body } : {}), signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const error = new Error("Product media storage request failed");
    error.status = response.status;
    throw error;
  }
  return response;
}
async function deleteStorageObject(cfg, token, bucket, key) {
  if (!safeObjectPath(key)) return;
  await storageObject(cfg, token, bucket, "", "DELETE", JSON.stringify({ prefixes: [key] }));
}
function detectedImage(bytes, declaredMime) {
  if (!MEDIA_MIME.has(declaredMime)) return null;
  if (declaredMime === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (declaredMime === "image/png" && bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "png";
  if (declaredMime === "image/webp" && bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "webp";
  if (declaredMime === "image/avif" && bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 12)).startsWith("ftypavif")) return "avif";
  return null;
}
async function createProductMedia(request, cfg, token, requestId) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MEDIA_MAX_BYTES + 32_000) return fail("VALIDATION_FAILED", "حجم فایل از ۵ مگابایت بیشتر است.", 413, requestId);
  let form;
  try { form = await request.formData(); } catch { return fail("VALIDATION_FAILED", "فرم بارگذاری رسانه معتبر نیست.", 400, requestId); }
  const file = form.get("file");
  const productId = String(form.get("product_id") || "");
  const altText = String(form.get("alt_text") || "").trim();
  const sourceUrl = String(form.get("source_url") || "").trim();
  const sourceName = String(form.get("source_name") || "").trim();
  const licenseName = String(form.get("license_name") || "").trim();
  const attribution = String(form.get("attribution") || "").trim();
  const sourceType = String(form.get("source_type") || "manufacturer");
  if (!UUID.test(productId) || !file || typeof file.arrayBuffer !== "function" ||
      !file.size || file.size > MEDIA_MAX_BYTES || altText.length < 2 || altText.length > 300 ||
      !validSourceUrl(sourceUrl) || licenseName.length < 2 || licenseName.length > 160 ||
      sourceName.length > 160 || attribution.length > 500 ||
      !["manufacturer", "licensed", "retailer", "user_supplied", "other"].includes(sourceType)) {
    return fail("VALIDATION_FAILED", "فایل، توضیح تصویر یا اطلاعات منبع و مجوز معتبر نیست.", 400, requestId);
  }
  const productRows = await requestDb(cfg, token, "products?id=eq." + productId + "&select=id,publication_status&limit=1");
  if (!Array.isArray(productRows) || !productRows[0] || productRows[0].publication_status === "archived") {
    return fail("NOT_FOUND", "محصول فعال برای اتصال تصویر پیدا نشد.", 404, requestId);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = detectedImage(bytes, file.type);
  if (!extension) return fail("VALIDATION_FAILED", "محتوای فایل با نوع تصویر JPEG، PNG، WebP یا AVIF مطابقت ندارد.", 415, requestId);
  const key = "products/" + productId + "/" + crypto.randomUUID() + "." + extension;
  const bucket = typeof cfg.bucket === "string" && cfg.bucket ? cfg.bucket : MEDIA_BUCKET;
  try {
    await storageObject(cfg, token, bucket, key, "POST", bytes, file.type);
    const previous = await requestDb(cfg, token, "product_media?select=sort_order&product_id=eq." + productId + "&order=sort_order.desc&limit=1");
    const sortOrder = Array.isArray(previous) && previous[0] ? Number(previous[0].sort_order) + 1 : 0;
    const rows = await requestDb(cfg, token,
      "product_media?select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order,created_at",
      "POST",
      { product_id: productId, storage_key: key, source_url: sourceUrl, alt_text: altText, verification_status: "pending", sort_order: sortOrder },
      "return=representation");
    const media = Array.isArray(rows) ? rows[0] : null;
    if (!media?.id) throw new Error("Product media record was not returned");
    try {
      await requestDb(cfg, token, "media_sources", "POST", {
        product_media_id: media.id, source_type: sourceType, source_url: sourceUrl,
        source_name: sourceName || null, license_name: licenseName, attribution: attribution || null,
      }, "return=minimal");
    } catch (error) {
      await requestDb(cfg, token, "product_media?id=eq." + media.id, "DELETE");
      throw error;
    }
    return json({ data: { ...media, source: { source_type: sourceType, source_url: sourceUrl, source_name: sourceName || null, license_name: licenseName, attribution: attribution || null }, public_url: publicObjectUrl(cfg, bucket, key) }, meta: { requestId } }, 201);
  } catch (error) {
    try { await deleteStorageObject(cfg, token, bucket, key); } catch { /* Orphan cleanup can be retried by an operator. */ }
    throw error;
  }
}
async function listProductMedia(cfg, token, productId, requestId) {
  if (!UUID.test(productId)) return fail("VALIDATION_FAILED", "شناسه محصول معتبر نیست.", 400, requestId);
  const rows = await requestDb(cfg, token, "product_media?select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order,created_at&product_id=eq." + productId + "&order=sort_order.asc,created_at.asc");
  const ids = Array.isArray(rows) ? rows.map((row) => row.id).filter((id) => UUID.test(id)) : [];
  let sources = [];
  if (ids.length) sources = await requestDb(cfg, token, "media_sources?select=id,product_media_id,source_type,source_url,source_name,license_name,attribution,verified_at,created_at&product_media_id=in.(" + ids.join(",") + ")");
  const sourceMap = new Map((Array.isArray(sources) ? sources : []).map((item) => [item.product_media_id, item]));
  const cfgBucket = typeof cfg.bucket === "string" && cfg.bucket ? cfg.bucket : MEDIA_BUCKET;
  const items = (Array.isArray(rows) ? rows : []).map((row) => ({
    ...row,
    source: sourceMap.get(row.id) || null,
    public_url: row.storage_key && safeObjectPath(row.storage_key) ? publicObjectUrl(cfg, cfgBucket, row.storage_key) : null,
  }));
  return json({ data: { items }, meta: { requestId } });
}
async function updateProductMedia(cfg, token, mediaId, body, requestId) {
  if (!UUID.test(mediaId) || !body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION_FAILED", "درخواست ویرایش رسانه معتبر نیست.", 400, requestId);
  const allowed = ["alt_text", "sort_order", "verification_status"];
  if (!Object.keys(body).length || Object.keys(body).some((key) => !allowed.includes(key))) return fail("VALIDATION_FAILED", "فیلدهای ویرایش رسانه معتبر نیستند.", 400, requestId);
  const update = {};
  if (Object.hasOwn(body, "alt_text")) {
    if (typeof body.alt_text !== "string" || body.alt_text.trim().length < 2 || body.alt_text.trim().length > 300) return fail("VALIDATION_FAILED", "متن جایگزین تصویر معتبر نیست.", 400, requestId);
    update.alt_text = body.alt_text.trim();
  }
  if (Object.hasOwn(body, "sort_order")) {
    if (!Number.isInteger(body.sort_order) || body.sort_order < 0 || body.sort_order > 9999) return fail("VALIDATION_FAILED", "ترتیب تصویر معتبر نیست.", 400, requestId);
    update.sort_order = body.sort_order;
  }
  if (Object.hasOwn(body, "verification_status")) {
    if (!["verified", "rejected", "pending"].includes(body.verification_status)) return fail("VALIDATION_FAILED", "وضعیت بررسی تصویر معتبر نیست.", 400, requestId);
    if (body.verification_status === "verified") {
      const sources = await requestDb(cfg, token, "media_sources?select=id,source_url,license_name&product_media_id=eq." + mediaId + "&limit=1");
      if (!Array.isArray(sources) || !sources[0] || !validSourceUrl(sources[0].source_url) || !sources[0].license_name || sources[0].license_name.trim().length < 2) {
        return fail("VALIDATION_FAILED", "برای تأیید تصویر، منبع HTTPS و مجوز استفاده باید ثبت شده باشد.", 400, requestId);
      }
      await requestDb(cfg, token, "media_sources?product_media_id=eq." + mediaId, "PATCH", { verified_at: new Date().toISOString() }, "return=minimal");
    } else if (body.verification_status === "rejected" || body.verification_status === "pending") {
      await requestDb(cfg, token, "media_sources?product_media_id=eq." + mediaId, "PATCH", { verified_at: null }, "return=minimal");
    }
    update.verification_status = body.verification_status;
  }
  const rows = await requestDb(cfg, token, "product_media?id=eq." + mediaId + "&select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order,created_at", "PATCH", update, "return=representation");
  if (!Array.isArray(rows) || !rows[0]) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  const bucket = typeof cfg.bucket === "string" && cfg.bucket ? cfg.bucket : MEDIA_BUCKET;
  return json({ data: { ...rows[0], public_url: rows[0].storage_key && safeObjectPath(rows[0].storage_key) ? publicObjectUrl(cfg, bucket, rows[0].storage_key) : null }, meta: { requestId } });
}
async function removeProductMedia(cfg, token, mediaId, requestId) {
  if (!UUID.test(mediaId)) return fail("VALIDATION_FAILED", "شناسه رسانه معتبر نیست.", 400, requestId);
  const rows = await requestDb(cfg, token, "product_media?id=eq." + mediaId + "&select=id,storage_key&limit=1");
  if (!Array.isArray(rows) || !rows[0]) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  await requestDb(cfg, token, "media_sources?product_media_id=eq." + mediaId, "DELETE");
  await requestDb(cfg, token, "product_media?id=eq." + mediaId, "DELETE");
  const key = rows[0].storage_key;
  const bucket = typeof cfg.bucket === "string" && cfg.bucket ? cfg.bucket : MEDIA_BUCKET;
  let cleanupPending = false;
  if (key && safeObjectPath(key)) {
    try { await deleteStorageObject(cfg, token, bucket, key); }
    catch (error) { cleanupPending = true; console.error(JSON.stringify({ event: "product_media_storage_cleanup_pending", mediaId, status: error?.status || null })); }
  }
  return json({ data: { deleted: true, storage_cleanup_pending: cleanupPending }, meta: { requestId } });
}
\nexport async function handleCatalogAdminRequest(request, env, url, requestId) {
  const cfg = config(env);
  if (!cfg) return fail("DEPENDENCY_UNAVAILABLE", "سرویس کاتالوگ موقتاً در دسترس نیست.", 503, requestId);
  const token = bearer(request);
  const path = url.pathname.slice(PREFIX.length);
  const isMediaPath = path.includes("/media");
  const permission = isMediaPath
    ? (request.method === "GET" ? "catalog.products.read" : "catalog.media.manage")
    : (request.method === "GET" ? "catalog.products.read" : "catalog.products.manage");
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
    const match = path.match(/^\/products\/([0-9a-f-]{36})$/i);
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
    if (path === "/media" && request.method === "POST") return await createProductMedia(request, cfg, token, requestId);
    const productMediaMatch = path.match(/^\/products\/([0-9a-f-]{36})\/media$/i);
    if (productMediaMatch && request.method === "GET") return await listProductMedia(cfg, token, productMediaMatch[1], requestId);
    const mediaMatch = path.match(/^\/media\/([0-9a-f-]{36})$/i);
    if (mediaMatch && request.method === "PATCH") return await updateProductMedia(cfg, token, mediaMatch[1], await readBody(request), requestId);
    if (mediaMatch && request.method === "DELETE") return await removeProductMedia(cfg, token, mediaMatch[1], requestId);
    return fail("NOT_FOUND", "مسیر مدیریت کاتالوگ پیدا نشد.", 404, requestId);
  } catch (error) {
    console.error(JSON.stringify({ event: "catalog_admin_request_failed", requestId, upstreamStatus: Number.isInteger(error?.status) ? error.status : undefined, dbCode: error?.dbCode || undefined }));
    return mapDbError(error, requestId);
  }
}
