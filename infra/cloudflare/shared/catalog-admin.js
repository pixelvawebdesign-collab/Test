const PREFIX = "/api/v1/admin/catalog";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/;
const PRODUCT_FIELDS = "id,slug,sku,name,brand,category,model_name,description,source_url,publication_status,created_at,updated_at";
const SPEC_FIELDS = "id,product_id,name,value,unit,sort_order";


const MEDIA_BUCKET = "product-media P";
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_MODEL_BYTES = 50 * 1024 * 1024;

function mediaPublicUrl(cfg, env, storageKey) {
  if (typeof storageKey !== "string" || !storageKey.startsWith("products/") ||
      storageKey.split("/").some((part) => !part || part === "." || part === "..")) return null;
  let base = null;
  if (typeof env.MEDIA_PUBLIC_BASE_URL === "string") {
    try {
      const parsed = new URL(env.MEDIA_PUBLIC_BASE_URL);
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password) base = parsed.toString().replace(/\/$/, "");
    } catch { /* use the Supabase public object URL */ }
  }
  if (base) return base + "/" + storageKey.split("/").map(encodeURIComponent).join("/");
  return cfg.base + "/storage/v1/object/public/" + encodeURIComponent(MEDIA_BUCKET) +
    "/" + storageKey.split("/").map(encodeURIComponent).join("/");
}

function storagePath(cfg, key) {
  return cfg.base + "/storage/v1/object/" + encodeURIComponent(MEDIA_BUCKET) +
    "/" + key.split("/").map(encodeURIComponent).join("/");
}

async function storageDelete(cfg, token, productId, key) {
  const response = await fetch(cfg.base + "/functions/v1/nova-product-assets/delete", {
    method: "POST",
    headers: {
      apikey: cfg.key,
      authorization: "Bearer " + token,
      "content-type": "application/json",
    },
    body: JSON.stringify({ product_id: productId, storage_key: key }),
    signal: AbortSignal.timeout(25000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.data?.deleted !== true) {
    const error = new Error("Product asset delete failed");
    error.status = response.status;
    error.dbCode = result?.error?.code || null;
    throw error;
  }
}

function bytesStart(bytes, values) {
  return values.every((value, index) => bytes[index] === value);
}

function detectImageMime(bytes) {
  if (bytesStart(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytesStart(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp" && ["avif", "avis"].includes(String.fromCharCode(...bytes.slice(8, 12)))) return "image/avif";
  return null;
}

function isValidGlb(buffer, filename) {
  const bytes = new Uint8Array(buffer);
  if (!filename.toLowerCase().endsWith(".glb") || bytes.length < 28 || !bytesStart(bytes, [0x67, 0x6c, 0x54, 0x46])) return false;
  const view = new DataView(buffer);
  if (view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.length) return false;
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a || jsonLength < 2 || 20 + jsonLength > bytes.length) return false;
  let document;
  try {
    const jsonText = new TextDecoder().decode(bytes.subarray(20, 20 + jsonLength)).replace(/[\u0000\u0020]+$/g, "");
    document = JSON.parse(jsonText);
  } catch { return false; }
  if (document?.asset?.version !== "2.0") return false;
  let offset = 20 + jsonLength;
  if (offset === bytes.length) return true;
  if (offset + 8 > bytes.length || view.getUint32(offset + 4, true) !== 0x004e4942) return false;
  offset += 8 + view.getUint32(offset, true);
  return offset === bytes.length;
}
function safeFilename(value, fallback) {
  const name = typeof value === "string" ? value.split(/[\\/]/).pop() || "" : "";
  const safe = name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-120);
  return safe && /\.[a-z0-9]{2,8}$/i.test(safe) ? safe : fallback;
}

async function ensureProduct(cfg, token, productId) {
  const rows = await requestDb(cfg, token,
    "products?select=id,name,publication_status&id=eq." + productId + "&limit=1");
  return Array.isArray(rows) ? rows[0] || null : null;
}

async function uploadProductAsset(request, cfg, env, token, product, productId, kind, requestId) {
  const isModel = kind === "model3d";
  const maxBytes = isModel ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > maxBytes) return fail("VALIDATION_FAILED", "حجم فایل از حد مجاز بیشتر است.", 413, requestId);

  const buffer = await request.arrayBuffer();
  if (!buffer.byteLength || buffer.byteLength > maxBytes) return fail("VALIDATION_FAILED", "فایل خالی یا بزرگ‌تر از حد مجاز است.", 413, requestId);
  const bytes = new Uint8Array(buffer);
  const filename = safeFilename(new URL(request.url).searchParams.get("filename"), isModel ? "model.glb" : "product.png");
  let mime = null;
  if (isModel) {
    if (!isValidGlb(buffer, filename)) return fail("VALIDATION_FAILED", "فایل مدل معتبر نیست؛ فقط GLB نسخه ۲ با ساختار صحیح پشتیبانی می‌شود.", 400, requestId);
    mime = "model/gltf-binary";
  } else {
    mime = detectImageMime(bytes);
    if (!mime || !filename.match(/\.(png|jpe?g|webp|avif)$/i)) {
      return fail("VALIDATION_FAILED", "فرمت تصویر معتبر نیست؛ PNG، JPEG، WebP و AVIF پشتیبانی می‌شوند.", 400, requestId);
    }
  }

  const uploadUrl = new URL(cfg.base + "/functions/v1/nova-product-assets/upload");
  uploadUrl.searchParams.set("product_id", productId);
  uploadUrl.searchParams.set("kind", kind);
  uploadUrl.searchParams.set("filename", filename);
  const uploadResponse = await fetch(uploadUrl.toString(), {
    method: "POST",
    headers: {
      apikey: cfg.key,
      authorization: "Bearer " + token,
      "content-type": mime,
    },
    body: buffer,
    signal: AbortSignal.timeout(70000),
  });
  const uploadResult = await uploadResponse.json().catch(() => null);
  if (!uploadResponse.ok || !uploadResult?.data?.storage_key || !uploadResult?.data?.url) {
    const error = new Error("Secure product asset upload failed");
    error.status = uploadResponse.status;
    error.dbCode = uploadResult?.error?.code || null;
    throw error;
  }

  const key = uploadResult.data.storage_key;
  const url = mediaPublicUrl(cfg, env, key);
  if (isModel) {
    return json({
      data: { ...uploadResult.data, url, model_format: "glb" },
      meta: { requestId },
    }, 201);
  }

  try {
    const current = await requestDb(cfg, token,
      "product_media?select=sort_order&product_id=eq." + productId + "&order=sort_order.desc&limit=1");
    const sortOrder = Array.isArray(current) && current[0] ? Number(current[0].sort_order) + 1 : 0;
    const rows = await requestDb(cfg, token, "product_media?select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order",
      "POST", {
        product_id: productId,
        storage_key: key,
        source_url: null,
        alt_text: product.name,
        verification_status: "pending",
        sort_order: Math.max(0, sortOrder),
      }, "return=representation");
    const media = Array.isArray(rows) ? rows[0] : null;
    if (!media) throw new Error("Product image metadata was not saved");
    return json({
      data: { media: { ...media, url } },
      meta: { requestId },
    }, 201);
  } catch (error) {
    try { await storageDelete(cfg, token, productId, key); } catch { /* keep the original database failure */ }
    throw error;
  }
}

async function listProductAssets(cfg, env, token, productId, requestId) {
  const product = await ensureProduct(cfg, token, productId);
  if (!product) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
  const [mediaRows, modelRows] = await Promise.all([
    requestDb(cfg, token,
      "product_media?select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order,created_at&product_id=eq." + productId + "&order=sort_order.asc"),
    requestDb(cfg, token,
      "product_3d_models?select=id,product_id,storage_key,external_url,source_url,license,accuracy,model_format,verification_status,file_size_bytes,updated_at&product_id=eq." + productId + "&limit=1"),
  ]);
  const media = (Array.isArray(mediaRows) ? mediaRows : []).map((item) => ({
    ...item,
    url: item.storage_key ? mediaPublicUrl(cfg, env, item.storage_key) : validSourceUrl(item.source_url) ? item.source_url : null,
  }));
  const row = Array.isArray(modelRows) ? modelRows[0] : null;
  const model = row ? {
    ...row,
    url: row.storage_key ? mediaPublicUrl(cfg, env, row.storage_key) : row.external_url,
  } : null;
  return json({ data: { product, media, model }, meta: { requestId } });
}

function validStorageKey(value, productId, kind) {
  if (typeof value !== "string" || value.length > 512) return false;
  const folder = kind === "model3d" ? "models" : "images";
  return value.startsWith("products/" + productId + "/" + folder + "/") &&
    /^[a-zA-Z0-9._/-]{1,512}$/.test(value) &&
    !value.split("/").some((part) => !part || part === "." || part === "..");
}

async function upsertProductModel(request, cfg, token, productId, requestId) {
  const body = await readBody(request);
  if (!body) return fail("VALIDATION_FAILED", "اطلاعات مدل معتبر نیست.", 400, requestId);
  const isExternal = typeof body.external_url === "string" && body.external_url.trim();
  const isStored = typeof body.storage_key === "string" && body.storage_key.trim();
  if (Boolean(isExternal) === Boolean(isStored) ||
      !validSourceUrl(body.source_url) || !body.source_url ||
      typeof body.license !== "string" || body.license.trim().length < 2 || body.license.trim().length > 200 ||
      !["exact", "illustrative"].includes(body.accuracy) ||
      !["glb", "gltf"].includes(body.model_format) ||
      !["pending", "verified"].includes(body.verification_status || "pending")) {
    return fail("VALIDATION_FAILED", "منبع، مجوز یا مشخصات مدل معتبر نیست.", 400, requestId);
  }
  if (isExternal && !validSourceUrl(body.external_url)) return fail("VALIDATION_FAILED", "لینک مدل باید HTTPS معتبر باشد.", 400, requestId);
  if (isStored && !validStorageKey(body.storage_key, productId, "model3d")) return fail("VALIDATION_FAILED", "مسیر فایل مدل معتبر نیست.", 400, requestId);
  if (body.file_size_bytes !== undefined &&
      (!Number.isSafeInteger(body.file_size_bytes) || body.file_size_bytes < 1 || body.file_size_bytes > MAX_MODEL_BYTES)) {
    return fail("VALIDATION_FAILED", "اندازه فایل مدل معتبر نیست.", 400, requestId);
  }
  const record = {
    product_id: productId,
    storage_key: isStored ? body.storage_key : null,
    external_url: isExternal ? body.external_url.trim() : null,
    source_url: body.source_url.trim(),
    license: body.license.trim(),
    accuracy: body.accuracy,
    model_format: body.model_format,
    verification_status: body.verification_status || "pending",
    file_size_bytes: body.file_size_bytes ?? null,
  };
  const rows = await requestDb(cfg, token,
    "product_3d_models?on_conflict=product_id&select=id,product_id,storage_key,external_url,source_url,license,accuracy,model_format,verification_status,file_size_bytes,updated_at",
    "POST", record, "resolution=merge-duplicates,return=representation");
  const model = Array.isArray(rows) ? rows[0] : null;
  if (!model) return fail("DEPENDENCY_UNAVAILABLE", "ثبت مشخصات مدل تأیید نشد.", 502, requestId);
  return json({ data: { ...model, url: model.storage_key ? mediaPublicUrl(cfg, {}, model.storage_key) : model.external_url }, meta: { requestId } });
}

async function updateMediaReview(request, cfg, token, productId, mediaId, requestId) {
  if (!UUID.test(mediaId)) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  const body = await readBody(request);
  if (!body) return fail("VALIDATION_FAILED", "اطلاعات رسانه معتبر نیست.", 400, requestId);
  const update = {};
  if (Object.hasOwn(body, "verification_status")) {
    if (!["pending", "verified", "rejected"].includes(body.verification_status)) {
      return fail("VALIDATION_FAILED", "وضعیت بررسی رسانه معتبر نیست.", 400, requestId);
    }
    update.verification_status = body.verification_status;
  }
  if (Object.hasOwn(body, "source_url")) {
    if (body.source_url !== null && !validSourceUrl(body.source_url)) return fail("VALIDATION_FAILED", "منبع تصویر باید HTTPS معتبر باشد.", 400, requestId);
    update.source_url = body.source_url || null;
  }
  if (Object.hasOwn(body, "alt_text")) {
    if (typeof body.alt_text !== "string" || body.alt_text.trim().length < 1 || body.alt_text.trim().length > 300) {
      return fail("VALIDATION_FAILED", "متن جایگزین تصویر معتبر نیست.", 400, requestId);
    }
    update.alt_text = body.alt_text.trim();
  }
  if (!Object.keys(update).length) return fail("VALIDATION_FAILED", "هیچ تغییری برای رسانه ارسال نشده است.", 400, requestId);
  const rows = await requestDb(cfg, token,
    "product_media?id=eq." + mediaId + "&product_id=eq." + productId +
    "&select=id,product_id,storage_key,source_url,alt_text,verification_status,sort_order",
    "PATCH", update, "return=representation");
  if (!Array.isArray(rows) || !rows[0]) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  return json({ data: rows[0], meta: { requestId } });
}

async function deleteMedia(cfg, token, productId, mediaId, requestId) {
  if (!UUID.test(mediaId)) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  const rows = await requestDb(cfg, token,
    "product_media?id=eq." + mediaId + "&product_id=eq." + productId +
    "&select=id,storage_key", "GET");
  const media = Array.isArray(rows) ? rows[0] : null;
  if (!media) return fail("NOT_FOUND", "رسانه پیدا نشد.", 404, requestId);
  if (media.storage_key) await storageDelete(cfg, token, productId, media.storage_key);
  await requestDb(cfg, token, "product_media?id=eq." + mediaId + "&product_id=eq." + productId, "DELETE");
  return json({ data: { deleted: true }, meta: { requestId } });
}

async function deleteProductModel(cfg, token, productId, requestId) {
  const rows = await requestDb(cfg, token,
    "product_3d_models?product_id=eq." + productId + "&select=storage_key&limit=1");
  const model = Array.isArray(rows) ? rows[0] : null;
  if (!model) return fail("NOT_FOUND", "مدل سه‌بعدی ثبت نشده است.", 404, requestId);
  if (model.storage_key) await storageDelete(cfg, token, productId, model.storage_key);
  await requestDb(cfg, token, "product_3d_models?product_id=eq." + productId, "DELETE");
  return json({ data: { deleted: true }, meta: { requestId } });
}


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

    const assetsMatch = path.match(/^\/products\/([0-9a-f-]{36})\/assets(?:\/(.*))?$/i);
    if (assetsMatch && UUID.test(assetsMatch[1])) {
      const productId = assetsMatch[1];
      const tail = assetsMatch[2] || "";
      if (!tail && request.method === "GET") return await listProductAssets(cfg, env, token, productId, requestId);
      if (tail === "upload" && request.method === "POST") {
        const product = await ensureProduct(cfg, token, productId);
        if (!product) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
        const kind = url.searchParams.get("kind");
        if (!["image", "model3d"].includes(kind || "")) return fail("VALIDATION_FAILED", "نوع فایل معتبر نیست.", 400, requestId);
        return await uploadProductAsset(request, cfg, env, token, product, productId, kind, requestId);
      }
      if (tail === "model" && request.method === "PATCH") {
        const product = await ensureProduct(cfg, token, productId);
        if (!product) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
        return await upsertProductModel(request, cfg, token, productId, requestId);
      }
      if (tail === "model" && request.method === "DELETE") return await deleteProductModel(cfg, token, productId, requestId);
      const mediaMatch = tail.match(/^media\/([0-9a-f-]{36})$/i);
      if (mediaMatch && request.method === "PATCH") return await updateMediaReview(request, cfg, token, productId, mediaMatch[1], requestId);
      if (mediaMatch && request.method === "DELETE") return await deleteMedia(cfg, token, productId, mediaMatch[1], requestId);
    }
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
