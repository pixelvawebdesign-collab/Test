import { createBunnyAdapter } from "./bunny.js";

const PREFIX = "/api/v1";
const PUBLIC_FIELDS = "id,slug,title,summary,description,category,duration_label,delivery_type,display_price_toman,stock_available,stock_label,updated_at";
const ADMIN_FIELDS = PUBLIC_FIELDS + ",resale_approved,is_published,is_active,created_at";

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", ...headers },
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
async function readBody(request) {
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 16_384) return null;
  try {
    const value = JSON.parse(new TextDecoder().decode(raw));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch { return null; }
}
async function dbRequest(cfg, token, table, method = "GET", params = {}, body, prefer) {
  const query = new URLSearchParams(params);
  const headers = { apikey: cfg.key, authorization: "Bearer " + token, accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (prefer) headers.prefer = prefer;
  const response = await fetch(cfg.base + "/rest/v1/" + table + (query.size ? "?" + query.toString() : ""), {
    method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(9000),
  });
  const raw = await response.text();
  let payload = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch { payload = null; }
  if (!response.ok) {
    const error = new Error("Digital commerce database request failed");
    error.status = response.status;
    error.dbCode = typeof payload?.code === "string" ? payload.code : null;
    throw error;
  }
  return payload;
}
async function authenticatedUser(cfg, token) {
  if (!token) return null;
  const response = await fetch(cfg.base + "/auth/v1/user", {
    headers: { apikey: cfg.key, authorization: "Bearer " + token, accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const user = await response.json();
  return user && typeof user.id === "string" ? user : null;
}
async function requireAdmin(cfg, token) {
  const user = await authenticatedUser(cfg, token);
  if (!user) return { error: "unauthenticated" };
  const result = await dbRequest(cfg, token, "rpc/is_digital_admin", "POST", {}, {});
  return result === true ? { user } : { error: "forbidden" };
}
function safeStock(stock) {
  if (stock === "unlimited") return { available: true, label: "موجودی نامحدود" };
  if (Number.isSafeInteger(stock) && stock > 0) return { available: true, label: "موجودی: " + stock };
  return { available: false, label: "ناموجود" };
}
function validateProductUpdate(body) {
  if (!body || typeof body !== "object") return null;
  const result = {};
  if (Object.hasOwn(body, "title")) {
    if (typeof body.title !== "string" || body.title.trim().length < 2 || body.title.trim().length > 180) return null;
    result.title = body.title.trim();
  }
  if (Object.hasOwn(body, "summary")) {
    if (body.summary !== null && (typeof body.summary !== "string" || body.summary.length > 300)) return null;
    result.summary = body.summary;
  }
  if (Object.hasOwn(body, "description")) {
    if (body.description !== null && (typeof body.description !== "string" || body.description.length > 5000)) return null;
    result.description = body.description;
  }
  if (Object.hasOwn(body, "category")) {
    if (!["vpn","software","subscription","gift-card","other"].includes(body.category)) return null;
    result.category = body.category;
  }
  if (Object.hasOwn(body, "duration_label")) {
    if (body.duration_label !== null && (typeof body.duration_label !== "string" || body.duration_label.length > 80)) return null;
    result.duration_label = body.duration_label;
  }
  if (Object.hasOwn(body, "delivery_type")) {
    if (!["code","license-key","manual","account"].includes(body.delivery_type)) return null;
    result.delivery_type = body.delivery_type;
  }
  if (Object.hasOwn(body, "display_price_toman")) {
    const price = body.display_price_toman;
    if (price !== null && (!Number.isSafeInteger(price) || price < 1000 || price > 10_000_000_000)) return null;
    result.display_price_toman = price;
  }
  if (Object.hasOwn(body, "resale_approved")) {
    if (typeof body.resale_approved !== "boolean") return null;
    result.resale_approved = body.resale_approved;
  }
  if (Object.hasOwn(body, "is_published")) {
    if (typeof body.is_published !== "boolean") return null;
    result.is_published = body.is_published;
  }
  if (Object.hasOwn(body, "is_active")) {
    if (typeof body.is_active !== "boolean") return null;
    result.is_active = body.is_active;
  }
  if (!Object.keys(result).length) return null;
  if (result.is_published === true && body.resale_approved !== true) return null;
  if (result.is_published === true && !Number.isSafeInteger(body.display_price_toman) && body.display_price_toman === undefined) {
    // Existing price is checked below against the stored record.
  }
  return result;
}
async function publicProducts(cfg, url, signal) {
  const params = {
    select: PUBLIC_FIELDS,
    is_active: "eq.true",
    is_published: "eq.true",
    resale_approved: "eq.true",
    display_price_toman: "not.is.null",
    order: "updated_at.desc",
    limit: "100",
  };
  const category = url.searchParams.get("category");
  if (category && ["vpn","software","subscription","gift-card","other"].includes(category)) params.category = "eq." + category;
  const rows = await dbRequest(cfg, cfg.key, "digital_products", "GET", params);
  return Array.isArray(rows) ? rows : [];
}
async function syncBunnyCatalog(cfg, token, env, actorId) {
  const bunny = createBunnyAdapter(env);
  const products = await bunny.getProducts();
  let created = 0, updated = 0;
  for (const item of products) {
    const existing = await dbRequest(cfg, token, "digital_provider_products", "GET", {
      select: "id,digital_product_id",
      provider_code: "eq.bunny",
      provider_product_id: "eq." + item.id,
      limit: "1",
    });
    const stock = safeStock(item.stock);
    if (Array.isArray(existing) && existing[0]) {
      await dbRequest(cfg, token, "digital_provider_products", "PATCH", { id: "eq." + existing[0].id }, {
        wholesale_price_usd: item.wholesalePriceUsd,
        stock_count: item.stock === "unlimited" ? null : item.stock,
        stock_unlimited: item.stock === "unlimited",
        warranty_info: item.warranty,
        last_synced_at: new Date().toISOString(),
      }, "return=minimal");
      await dbRequest(cfg, token, "digital_products", "PATCH", { id: "eq." + existing[0].digital_product_id }, {
        stock_available: stock.available,
        stock_label: stock.label,
      }, "return=minimal");
      updated++;
      continue;
    }
    const createdProduct = await dbRequest(cfg, token, "digital_products", "POST", {}, {
      slug: "bunny-" + item.id,
      title: item.name.slice(0, 180),
      category: "other",
      delivery_type: "code",
      stock_available: stock.available,
      stock_label: stock.label,
      resale_approved: false,
      is_published: false,
      is_active: true,
    }, "return=representation");
    const productId = createdProduct?.[0]?.id;
    if (!productId) throw new Error("Digital product creation failed");
    await dbRequest(cfg, token, "digital_provider_products", "POST", {}, {
      digital_product_id: productId,
      provider_code: "bunny",
      provider_product_id: item.id,
      wholesale_price_usd: item.wholesalePriceUsd,
      stock_count: item.stock === "unlimited" ? null : item.stock,
      stock_unlimited: item.stock === "unlimited",
      warranty_info: item.warranty,
      eligibility_status: "pending",
      last_synced_at: new Date().toISOString(),
    }, "return=minimal");
    created++;
  }
  await dbRequest(cfg, token, "digital_provider_sync_runs", "POST", {}, {
    provider_code: "bunny", actor_id: actorId, products_seen: products.length,
    products_updated: updated, status: "succeeded",
  }, "return=minimal");
  return { seen: products.length, created, updated };
}
async function adminProducts(cfg, token) {
  const products = await dbRequest(cfg, token, "digital_products", "GET", {
    select: ADMIN_FIELDS, order: "updated_at.desc", limit: "200",
  });
  const mappings = await dbRequest(cfg, token, "digital_provider_products", "GET", {
    select: "digital_product_id,provider_code,provider_product_id,wholesale_price_usd,stock_count,stock_unlimited,warranty_info,eligibility_status,last_synced_at",
    order: "updated_at.desc", limit: "200",
  });
  const byId = new Map((Array.isArray(mappings) ? mappings : []).map((item) => [item.digital_product_id, item]));
  return (Array.isArray(products) ? products : []).map((item) => ({
    ...item,
    provider: byId.get(item.id) || null,
  }));
}
export async function handleDigitalRequest(request, env, url, requestId) {
  const cfg = config(env);
  if (!cfg) return fail("DEPENDENCY_UNAVAILABLE", "سرویس دیجیتال موقتاً در دسترس نیست.", 503, requestId);
  const path = url.pathname;
  const token = bearer(request);
  try {
    if (path === PREFIX + "/digital/products" && request.method === "GET") {
      const items = await publicProducts(cfg, url, AbortSignal.timeout(8000));
      return json({ data: { items }, meta: { requestId } }, 200, { "cache-control": "public, max-age=30, stale-while-revalidate=60" });
    }
    if (path.startsWith(PREFIX + "/digital/products/") && request.method === "GET") {
      const slug = decodeURIComponent(path.slice((PREFIX + "/digital/products/").length));
      const rows = await dbRequest(cfg, cfg.key, "digital_products", "GET", {
        select: PUBLIC_FIELDS, slug: "eq." + slug, is_active: "eq.true", is_published: "eq.true",
        resale_approved: "eq.true", display_price_toman: "not.is.null", limit: "1",
      });
      if (!Array.isArray(rows) || !rows[0]) return fail("NOT_FOUND", "محصول دیجیتال پیدا نشد.", 404, requestId);
      return json({ data: rows[0], meta: { requestId } }, 200, { "cache-control": "public, max-age=30, stale-while-revalidate=60" });
    }
    if (path === PREFIX + "/digital/checkout" && request.method === "POST") {
      if (!token || !(await authenticatedUser(cfg, token))) return fail("UNAUTHENTICATED", "برای خرید ابتدا وارد حساب شوید.", 401, requestId);
      return fail("PAYMENT_NOT_CONFIGURED", "درگاه پرداخت محصولات دیجیتال هنوز پیکربندی نشده است؛ سفارش ثبت نشده و هیچ مبلغی کسر نمی‌شود.", 503, requestId);
    }
    if (path.startsWith(PREFIX + "/admin/digital/")) {
      const access = await requireAdmin(cfg, token);
      if (access.error === "unauthenticated") return fail("UNAUTHENTICATED", "برای ورود به پنل مدیریت وارد حساب شوید.", 401, requestId);
      if (access.error) return fail("FORBIDDEN", "حساب شما دسترسی مدیریت کاتالوگ دیجیتال را ندارد.", 403, requestId);
      const adminPath = path.slice((PREFIX + "/admin/digital/").length);
      if (adminPath === "profile" && request.method === "GET") {
        const profile = await createBunnyAdapter(env).getProfile();
        return json({ data: profile, meta: { requestId } });
      }
      if (adminPath === "products" && request.method === "GET") {
        const items = await adminProducts(cfg, token);
        return json({ data: { items }, meta: { requestId } });
      }
      if (adminPath === "sync" && request.method === "POST") {
        const result = await syncBunnyCatalog(cfg, token, env, access.user.id);
        return json({ data: result, meta: { requestId } }, 200);
      }
      const productMatch = adminPath.match(/^products\/([0-9a-f-]{36})$/i);
      if (productMatch && request.method === "PATCH") {
        const body = await readBody(request);
        const update = validateProductUpdate(body);
        if (!update) return fail("VALIDATION_FAILED", "اطلاعات محصول یا تأیید مجوز فروش معتبر نیست.", 400, requestId);
        const existing = await dbRequest(cfg, token, "digital_products", "GET", {
          select: "id,display_price_toman,resale_approved,is_published",
          id: "eq." + productMatch[1], limit: "1",
        });
        if (!Array.isArray(existing) || !existing[0]) return fail("NOT_FOUND", "محصول پیدا نشد.", 404, requestId);
        const next = { ...existing[0], ...update };
        if (next.is_published && (!next.resale_approved || !Number.isSafeInteger(next.display_price_toman) || next.display_price_toman <= 0)) {
          return fail("VALIDATION_FAILED", "برای انتشار، مجوز فروش باید تأیید و قیمت معتبر ثبت شده باشد.", 400, requestId);
        }
        await dbRequest(cfg, token, "digital_products", "PATCH", { id: "eq." + productMatch[1] }, update, "return=minimal");
        if (Object.hasOwn(update, "resale_approved")) {
          await dbRequest(cfg, token, "digital_provider_products", "PATCH", { digital_product_id: "eq." + productMatch[1] }, {
            eligibility_status: update.resale_approved ? "approved" : "pending",
          }, "return=minimal");
        }
        return json({ data: { updated: true }, meta: { requestId } });
      }
    }
    return fail("NOT_FOUND", "مسیر محصولات دیجیتال پیدا نشد.", 404, requestId);
  } catch (error) {
    console.error(JSON.stringify({
      event: "digital_provider_request_failed",
      requestId,
      code: typeof error?.code === "string" ? error.code : "INTERNAL",
      upstreamStatus: Number.isInteger(error?.status) ? error.status : undefined,
      dbCode: typeof error?.dbCode === "string" ? error.dbCode : undefined,
    }));
    const code = error?.code === "BUNNY_NOT_CONFIGURED" ? "PROVIDER_NOT_CONFIGURED"
      : error?.code === "BUNNY_UPSTREAM_ERROR" || error?.code === "BUNNY_UNAVAILABLE" ? "PROVIDER_UNAVAILABLE"
      : "DEPENDENCY_UNAVAILABLE";
    const message = code === "PROVIDER_NOT_CONFIGURED" ? "کلید Bunny در Cloudflare تنظیم نشده است."
      : code === "PROVIDER_UNAVAILABLE" ? "ارتباط با تأمین‌کننده برقرار نشد."
      : "عملیات محصولات دیجیتال با خطا مواجه شد.";
    return fail(code, message, 502, requestId);
  }
}
