/// <reference lib="deno.ns" />
const BUCKET = "product-media P";
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_MODEL_BYTES = 50 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const ALLOWED_MIMES = [...ALLOWED_IMAGE_MIMES, "model/gltf-binary", "model/gltf+json"];
const PRODUCT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const corsHeaders = {
  "access-control-allow-origin": "https://pixelvawebdesign-collab.github.io",
  "access-control-allow-headers": "authorization, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
  "vary": "Origin",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" },
  });
}

function fail(code: string, message: string, status = 400) {
  return json({ error: { code, message } }, status);
}

function safeFilename(value: string | null, fallback: string) {
  const name = (value || "").split(/[\\/]/).pop() || "";
  const safe = name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-120);
  return safe && /\.[a-z0-9]{2,8}$/i.test(safe) ? safe : fallback;
}

function bytesStart(bytes: Uint8Array, values: number[]) {
  return values.every((value, index) => bytes[index] === value);
}

function detectImageMime(bytes: Uint8Array): string | null {
  if (bytesStart(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (bytesStart(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp" &&
      ["avif", "avis"].includes(String.fromCharCode(...bytes.slice(8, 12)))) return "image/avif";
  return null;
}

function isValidGlb(buffer: ArrayBuffer, filename: string): boolean {
  const bytes = new Uint8Array(buffer);
  if (!filename.toLowerCase().endsWith(".glb") || bytes.length < 28 ||
      !bytesStart(bytes, [0x67, 0x6c, 0x54, 0x46])) return false;
  const view = new DataView(buffer);
  if (view.getUint32(4, true) !== 2 || view.getUint32(8, true) !== bytes.length) return false;
  const jsonLength = view.getUint32(12, true);
  if (view.getUint32(16, true) !== 0x4e4f534a || jsonLength < 2 || 20 + jsonLength > bytes.length) return false;
  let document: { asset?: { version?: string } };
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

function pathForStorage(productId: string, kind: "image" | "model3d", filename: string) {
  const folder = kind === "model3d" ? "models" : "images";
  return "products/" + productId + "/" + folder + "/" + crypto.randomUUID() + "-" + filename;
}

function readKeyBundle(name: string, keyName = "default"): string | null {
  const raw = Deno.env.get(name);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const value = parsed[keyName];
    return typeof value === "string" && value.length > 10 ? value : null;
  } catch { return null; }
}

function envConfig() {
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || readKeyBundle("SUPABASE_PUBLISHABLE_KEYS");
  const legacyService = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const secretKey = readKeyBundle("SUPABASE_SECRET_KEYS");
  const service = legacyService || secretKey;
  if (!url || !anon || !service) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co")) return null;
    return { base: parsed.origin, anon, service, serviceIsLegacyJwt: /^eyJ[A-Za-z0-9_-]+\./.test(service) };
  } catch { return null; }
}

function userHeaders(anon: string, token: string) {
  return { apikey: anon, authorization: "Bearer " + token, accept: "application/json" };
}

function serviceHeaders(service: string, contentType?: string, legacyJwt = false) {
  return {
    apikey: service,
    ...(legacyJwt ? { authorization: "Bearer " + service } : {}),
    ...(contentType ? { "content-type": contentType } : {}),
  };
}

async function validateAdmin(base: string, anon: string, token: string, productId: string) {
  const auth = await fetch(base + "/auth/v1/user", {
    headers: userHeaders(anon, token),
    signal: AbortSignal.timeout(8000),
  });
  if (!auth.ok) return { error: "unauthenticated" as const };
  const user = await auth.json();
  if (!user || typeof user.id !== "string" || !PRODUCT_ID.test(productId)) return { error: "unauthenticated" as const };

  const permissionResponse = await fetch(base + "/rest/v1/rpc/has_admin_permission", {
    method: "POST",
    headers: { ...userHeaders(anon, token), "content-type": "application/json" },
    body: JSON.stringify({ p_permission_code: "catalog.products.manage" }),
    signal: AbortSignal.timeout(8000),
  });
  if (!permissionResponse.ok || await permissionResponse.json() !== true) return { error: "forbidden" as const };

  const productResponse = await fetch(base + "/rest/v1/products?id=eq." + encodeURIComponent(productId) + "&select=id&limit=1", {
    headers: userHeaders(anon, token),
    signal: AbortSignal.timeout(8000),
  });
  if (!productResponse.ok) return { error: "dependency" as const };
  const products = await productResponse.json();
  if (!Array.isArray(products) || !products[0]) return { error: "not_found" as const };
  return { error: null };
}

async function ensureBucket(base: string, service: string, serviceIsLegacyJwt: boolean) {
  const path = base + "/storage/v1/bucket/" + encodeURIComponent(BUCKET);
  const headers = serviceHeaders(service, undefined, serviceIsLegacyJwt);
  const currentResponse = await fetch(path, { headers, signal: AbortSignal.timeout(10000) });
  const settings = {
    public: true,
    file_size_limit: MAX_MODEL_BYTES,
    allowed_mime_types: ALLOWED_MIMES,
  };
  if (currentResponse.status === 404) {
    const createResponse = await fetch(base + "/storage/v1/bucket", {
      method: "POST",
      headers: { ...serviceHeaders(service, "application/json", serviceIsLegacyJwt), accept: "application/json" },
      body: JSON.stringify({ id: BUCKET, name: BUCKET, ...settings }),
      signal: AbortSignal.timeout(15000),
    });
    if (!createResponse.ok) throw new Error("Storage bucket creation failed");
    return;
  }
  if (!currentResponse.ok) throw new Error("Storage bucket settings could not be read");
  const current = await currentResponse.json();
  const needsUpdate = current.public !== settings.public ||
    current.file_size_limit !== settings.file_size_limit ||
    JSON.stringify([...(current.allowed_mime_types || [])].sort()) !== JSON.stringify([...ALLOWED_MIMES].sort());
  if (!needsUpdate) return;
  const updateResponse = await fetch(path, {
    method: "PUT",
    headers: { ...serviceHeaders(service, "application/json", serviceIsLegacyJwt), accept: "application/json" },
    body: JSON.stringify(settings),
    signal: AbortSignal.timeout(15000),
  });
  if (!updateResponse.ok) throw new Error("Storage bucket could not be updated");
}

function safeStorageKey(value: unknown, productId: string) {
  return typeof value === "string" &&
    value.length <= 512 &&
    value.startsWith("products/" + productId + "/") &&
    /^products\/[0-9a-f-]{36}\/(images|models)\/[A-Za-z0-9._-]{1,200}$/i.test(value) &&
    !value.split("/").some((part) => !part || part === "." || part === "..");
}

async function upload(req: Request, base: string, anon: string, service: string, serviceIsLegacyJwt: boolean, token: string, url: URL) {
  const productId = url.searchParams.get("product_id") || "";
  const kind = url.searchParams.get("kind");
  const maxBytes = kind === "model3d" ? MAX_MODEL_BYTES : MAX_IMAGE_BYTES;
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (!PRODUCT_ID.test(productId) || !["image", "model3d"].includes(kind || "")) return fail("VALIDATION_FAILED", "شناسه محصول یا نوع فایل معتبر نیست.", 400);
  if (contentLength > maxBytes) return fail("VALIDATION_FAILED", "حجم فایل از حد مجاز بیشتر است.", 413);

  const auth = await validateAdmin(base, anon, token, productId);
  if (auth.error === "unauthenticated") return fail("UNAUTHENTICATED", "نشست کاربری معتبر نیست.", 401);
  if (auth.error === "forbidden") return fail("FORBIDDEN", "مجوز مدیریت کاتالوگ ندارید.", 403);
  if (auth.error === "not_found") return fail("NOT_FOUND", "محصول پیدا نشد.", 404);
  if (auth.error) return fail("DEPENDENCY_UNAVAILABLE", "بررسی مجوزها انجام نشد.", 502);

  const buffer = await req.arrayBuffer();
  if (!buffer.byteLength || buffer.byteLength > maxBytes) return fail("VALIDATION_FAILED", "فایل خالی یا بزرگ‌تر از حد مجاز است.", 413);
  const filename = safeFilename(url.searchParams.get("filename"), kind === "model3d" ? "model.glb" : "product.png");
  const bytes = new Uint8Array(buffer);
  let mime: string | null = null;
  if (kind === "model3d") {
    if (!isValidGlb(buffer, filename)) return fail("VALIDATION_FAILED", "فایل معتبر نیست؛ فقط GLB نسخه ۲ پشتیبانی می‌شود.", 400);
    mime = "model/gltf-binary";
  } else {
    mime = detectImageMime(bytes);
    if (!mime || !filename.match(/\.(png|jpe?g|webp|avif)$/i)) return fail("VALIDATION_FAILED", "فرمت تصویر معتبر نیست.", 400);
  }

  const key = pathForStorage(productId, kind as "image" | "model3d", filename);
  try {
    await ensureBucket(base, service, serviceIsLegacyJwt);
    const objectUrl = base + "/storage/v1/object/" + encodeURIComponent(BUCKET) + "/" +
      key.split("/").map(encodeURIComponent).join("/");
    const response = await fetch(objectUrl, {
      method: "POST",
      headers: {
        ...serviceHeaders(service, mime, serviceIsLegacyJwt),
        "cache-control": "31536000",
        "x-upsert": "false",
      },
      body: buffer,
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok) return fail("STORAGE_UPLOAD_FAILED", "ذخیره فایل در فضای رسانه‌ای انجام نشد.", 502);
    return json({
      data: {
        storage_key: key,
        url: base + "/storage/v1/object/public/" + encodeURIComponent(BUCKET) + "/" +
          key.split("/").map(encodeURIComponent).join("/"),
        file_size_bytes: bytes.length,
        model_format: kind === "model3d" ? "glb" : undefined,
      },
    }, 201);
  } catch {
    return fail("STORAGE_UNAVAILABLE", "فضای ذخیره‌سازی در دسترس نیست یا محدودیت حجم فایل مانع ذخیره شد.", 503);
  }
}

async function remove(req: Request, base: string, anon: string, service: string, serviceIsLegacyJwt: boolean, token: string) {
  let body: { product_id?: unknown; storage_key?: unknown };
  try { body = await req.json(); } catch { return fail("VALIDATION_FAILED", "درخواست حذف معتبر نیست.", 400); }
  const productId = typeof body.product_id === "string" ? body.product_id : "";
  const key = body.storage_key;
  if (!PRODUCT_ID.test(productId) || !safeStorageKey(key, productId)) return fail("VALIDATION_FAILED", "مسیر رسانه معتبر نیست.", 400);

  const auth = await validateAdmin(base, anon, token, productId);
  if (auth.error === "unauthenticated") return fail("UNAUTHENTICATED", "نشست کاربری معتبر نیست.", 401);
  if (auth.error === "forbidden") return fail("FORBIDDEN", "مجوز مدیریت کاتالوگ ندارید.", 403);
  if (auth.error === "not_found") return fail("NOT_FOUND", "محصول پیدا نشد.", 404);
  if (auth.error) return fail("DEPENDENCY_UNAVAILABLE", "بررسی مجوزها انجام نشد.", 502);

  const response = await fetch(base + "/storage/v1/object/" + encodeURIComponent(BUCKET), {
    method: "DELETE",
    headers: { ...serviceHeaders(service, "application/json", serviceIsLegacyJwt), accept: "application/json" },
    body: JSON.stringify({ prefixes: [key] }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) return fail("STORAGE_DELETE_FAILED", "حذف فایل از فضای رسانه‌ای انجام نشد.", 502);
  return json({ data: { deleted: true } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return fail("METHOD_NOT_ALLOWED", "متد درخواست مجاز نیست.", 405);

  const config = envConfig();
  if (!config) return fail("DEPENDENCY_UNAVAILABLE", "پیکربندی امن Supabase در دسترس نیست.", 503);

  const match = req.headers.get("authorization")?.match(/^Bearer\s+([^\s]+)$/i);
  const token = match?.[1];
  if (!token) return fail("UNAUTHENTICATED", "نشست کاربری معتبر نیست.", 401);

  const url = new URL(req.url);
  if (url.pathname.endsWith("/upload")) return await upload(req, config.base, config.anon, config.service, config.serviceIsLegacyJwt, token, url);
  if (url.pathname.endsWith("/delete")) return await remove(req, config.base, config.anon, config.service, config.serviceIsLegacyJwt, token);
  return fail("NOT_FOUND", "مسیر درخواست پیدا نشد.", 404);
});
