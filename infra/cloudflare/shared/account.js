const DEFAULT_ORIGIN = "https://pixelvawebdesign-collab.github.io";
const PREFIX = "/api/v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^09\d{9}$/;
const POSTAL = /^\d{10}$/;

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", ...headers },
  });
}
function fail(code, message, status = 400, requestId) {
  return json({ error: { code, message, ...(requestId ? { requestId } : {}) } }, status);
}
function config(env) {
  if (typeof env.SUPABASE_URL !== "string" || typeof env.SUPABASE_ANON_KEY !== "string") return null;
  try {
    const url = new URL(env.SUPABASE_URL);
    if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) return null;
    return { base: url.toString().replace(/\/$/, ""), key: env.SUPABASE_ANON_KEY };
  } catch { return null; }
}
async function readBody(request, maxBytes = 16_384) {
  const raw = await request.arrayBuffer();
  if (raw.byteLength > maxBytes) return { error: "too_large" };
  try {
    const value = JSON.parse(new TextDecoder().decode(raw));
    return value && typeof value === "object" && !Array.isArray(value) ? { value } : { error: "invalid" };
  } catch { return { error: "invalid" }; }
}
function bearer(request) {
  const value = request.headers.get("authorization") || "";
  const match = value.match(/^Bearer\s+([^\s]+)$/i);
  return match?.[1] || null;
}
async function upstream(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(9000) });
  const raw = await response.text();
  let body = null;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = null; }
  return { response, body };
}
function mapUpstreamError(status, body, requestId) {
  const upstreamMessage = typeof body?.message === "string" ? body.message : "";
  const businessMessages = {
    CART_EMPTY: "سبد خرید خالی است.",
    ADDRESS_NOT_FOUND: "نشانی انتخاب‌شده پیدا نشد.",
    PRICE_UNAVAILABLE: "برای یکی از محصولات قیمت معتبر ثبت نشده است.",
    INSUFFICIENT_STOCK: "موجودی کافی برای یکی از محصولات وجود ندارد.",
    SHIPPING_UNAVAILABLE: "روش ارسال برای این نشانی هنوز پیکربندی نشده است.",
    INVALID_IDEMPOTENCY_KEY: "شناسه یکتای سفارش معتبر نیست.",
  };
  const businessCode = Object.keys(businessMessages).find((code) => upstreamMessage.includes(code));
  const message = businessCode ? businessMessages[businessCode] : status === 401 ? "نشست معتبر نیست؛ دوباره وارد شوید."
    : status === 403 ? "اجازه انجام این عملیات را ندارید."
    : status === 404 ? "اطلاعات موردنظر پیدا نشد."
    : status === 409 ? "این عملیات با اطلاعات فعلی تداخل دارد."
    : status === 429 ? "تعداد درخواست‌ها بیش از حد مجاز است."
    : status >= 500 ? "سرویس موقتاً در دسترس نیست."
    : (body?.code === "23505" ? "این اطلاعات قبلاً ثبت شده است." : "اطلاعات ارسالی معتبر نیست.");
  const code = status === 401 ? "UNAUTHENTICATED" : status === 403 ? "FORBIDDEN"
    : status === 404 ? "NOT_FOUND" : status === 409 || body?.code === "23505" ? "CONFLICT"
    : status === 429 ? "RATE_LIMITED" : status >= 500 ? "DEPENDENCY_UNAVAILABLE" : "VALIDATION_FAILED";
  return fail(code, message, status >= 400 && status < 600 ? status : 400, requestId);
}
async function authCall(cfg, path, method, body, token, redirectTo) {
  const url = new URL(`${cfg.base}/auth/v1/${path}`);
  if (redirectTo) url.searchParams.set("redirect_to", redirectTo);
  const headers = { apikey: cfg.key, accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (token) headers.authorization = `Bearer ${token}`;
  return upstream(url, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}
async function currentUser(cfg, token) {
  if (!token) return null;
  const { response, body } = await authCall(cfg, "user", "GET", undefined, token);
  return response.ok && body && typeof body.id === "string" ? body : null;
}
async function dbCall(cfg, path, method, token, body, prefer) {
  const headers = { apikey: cfg.key, authorization: `Bearer ${token}`, accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (prefer) headers.prefer = prefer;
  return upstream(`${cfg.base}/rest/v1/${path}`, { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
}
function validAddress(body) {
  return body && typeof body.recipient_name === "string" && body.recipient_name.trim().length > 1 && body.recipient_name.length <= 120
    && typeof body.phone === "string" && PHONE.test(body.phone)
    && typeof body.province === "string" && body.province.trim().length > 0 && body.province.length <= 80
    && typeof body.city === "string" && body.city.trim().length > 0 && body.city.length <= 80
    && typeof body.street_address === "string" && body.street_address.trim().length > 5 && body.street_address.length <= 500
    && typeof body.postal_code === "string" && POSTAL.test(body.postal_code)
    && (body.delivery_instructions === undefined || body.delivery_instructions === null || (typeof body.delivery_instructions === "string" && body.delivery_instructions.length <= 500));
}
const addressFields = ["recipient_name", "phone", "province", "city", "street_address", "postal_code", "delivery_instructions"];

async function handleAuth(request, env, url, requestId, cfg) {
  const path = url.pathname.slice(`${PREFIX}/auth/`.length);
  if (path === "signup" && request.method === "POST") {
    const parsed = await readBody(request);
    const b = parsed.value;
    if (parsed.error || typeof b.email !== "string" || !EMAIL.test(b.email) || typeof b.password !== "string" || b.password.length < 10 || b.password.length > 128) {
      return fail("VALIDATION_FAILED", "ایمیل معتبر و گذرواژه‌ای با حداقل ۱۰ نویسه وارد کنید.", 400, requestId);
    }
    const redirectTo = env.AUTH_REDIRECT_URL || `${DEFAULT_ORIGIN}/Test/auth/callback`;
    const { response, body } = await authCall(cfg, "signup", "POST", { email: b.email.trim().toLowerCase(), password: b.password }, null, redirectTo);
    if (!response.ok) return mapUpstreamError(response.status, body, requestId);
    // Signup confirmation redirect is configured on the project; the URL is fixed by Worker config.
    return json({ data: body, meta: { requestId, version: "v1" } }, 200);
  }
  if (path === "login" && request.method === "POST") {
    const parsed = await readBody(request);
    const b = parsed.value;
    if (parsed.error || typeof b.email !== "string" || !EMAIL.test(b.email) || typeof b.password !== "string" || !b.password.length) {
      return fail("VALIDATION_FAILED", "ایمیل و گذرواژه را بررسی کنید.", 400, requestId);
    }
    const { response, body } = await authCall(cfg, "token?grant_type=password", "POST", { email: b.email.trim().toLowerCase(), password: b.password });
    if (!response.ok) return mapUpstreamError(response.status, body, requestId);
    return json({ data: body, meta: { requestId, version: "v1" } });
  }
  if (path === "refresh" && request.method === "POST") {
    const parsed = await readBody(request);
    if (parsed.error || typeof parsed.value.refresh_token !== "string" || parsed.value.refresh_token.length < 10) return fail("VALIDATION_FAILED", "نشست قابل تمدید نیست.", 400, requestId);
    const { response, body } = await authCall(cfg, "token?grant_type=refresh_token", "POST", { refresh_token: parsed.value.refresh_token });
    if (!response.ok) return mapUpstreamError(response.status, body, requestId);
    return json({ data: body, meta: { requestId, version: "v1" } });
  }
  if (path === "recover" && request.method === "POST") {
    const parsed = await readBody(request);
    const email = parsed.value?.email;
    if (parsed.error || typeof email !== "string" || !EMAIL.test(email)) return fail("VALIDATION_FAILED", "ایمیل معتبر وارد کنید.", 400, requestId);
    const redirectTo = env.AUTH_REDIRECT_URL || `${DEFAULT_ORIGIN}/Test/auth/callback`;
    const { response, body } = await authCall(cfg, "recover", "POST", { email: email.trim().toLowerCase() }, null, redirectTo);
    if (!response.ok) return mapUpstreamError(response.status, body, requestId);
    return json({ data: { accepted: true }, meta: { requestId, version: "v1" } });
  }
  if (path === "user" && request.method === "GET") {
    const user = await currentUser(cfg, bearer(request));
    if (!user) return fail("UNAUTHENTICATED", "برای ادامه وارد حساب شوید.", 401, requestId);
    return json({ data: user, meta: { requestId, version: "v1" } });
  }
  if (path === "logout" && request.method === "POST") {
    const token = bearer(request);
    if (!token) return fail("UNAUTHENTICATED", "نشست معتبر نیست.", 401, requestId);
    const { response, body } = await authCall(cfg, "logout", "POST", undefined, token);
    if (!response.ok && response.status !== 401) return mapUpstreamError(response.status, body, requestId);
    return json({ data: { signedOut: true }, meta: { requestId, version: "v1" } });
  }
  if (path === "password" && request.method === "PATCH") {
    const token = bearer(request);
    const parsed = await readBody(request);
    if (!token) return fail("UNAUTHENTICATED", "نشست معتبر نیست.", 401, requestId);
    if (parsed.error || typeof parsed.value.password !== "string" || parsed.value.password.length < 10 || parsed.value.password.length > 128) return fail("VALIDATION_FAILED", "گذرواژه باید حداقل ۱۰ نویسه داشته باشد.", 400, requestId);
    const { response, body } = await authCall(cfg, "user", "PUT", { password: parsed.value.password }, token);
    if (!response.ok) return mapUpstreamError(response.status, body, requestId);
    return json({ data: { updated: true }, meta: { requestId, version: "v1" } });
  }
  return fail("NOT_FOUND", "مسیر احراز هویت پیدا نشد.", 404, requestId);
}

async function handleAccount(request, env, url, requestId, cfg) {
  const token = bearer(request);
  const user = await currentUser(cfg, token);
  if (!user) return fail("UNAUTHENTICATED", "برای ادامه وارد حساب شوید.", 401, requestId);
  const path = url.pathname.slice(`${PREFIX}/account/`.length);
  const method = request.method;

  if (path === "profile" && method === "GET") {
    const result = await dbCall(cfg, `profiles?select=id,display_name,phone_e164,created_at,updated_at&id=eq.${user.id}`, "GET", token);
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: result.body?.[0] ?? { id: user.id, display_name: null, phone_e164: null }, meta: { requestId, version: "v1" } });
  }
  if (path === "profile" && method === "PATCH") {
    const parsed = await readBody(request);
    const b = parsed.value || {};
    const update = {};
    if (Object.hasOwn(b, "display_name")) {
      if (typeof b.display_name !== "string" || b.display_name.trim().length < 2 || b.display_name.length > 120) return fail("VALIDATION_FAILED", "نام نمایشی معتبر نیست.", 400, requestId);
      update.display_name = b.display_name.trim();
    }
    if (Object.hasOwn(b, "phone_e164")) {
      if (b.phone_e164 !== null && (typeof b.phone_e164 !== "string" || !/^\+989\d{9}$/.test(b.phone_e164))) return fail("VALIDATION_FAILED", "شماره تلفن معتبر نیست.", 400, requestId);
      update.phone_e164 = b.phone_e164;
    }
    if (parsed.error || !Object.keys(update).length) return fail("VALIDATION_FAILED", "اطلاعاتی برای به‌روزرسانی ارسال نشده است.", 400, requestId);
    const result = await dbCall(cfg, `profiles?id=eq.${user.id}&on_conflict=id`, "POST", token, { id: user.id, ...update }, "resolution=merge-duplicates,return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: result.body?.[0] ?? null, meta: { requestId, version: "v1" } });
  }

  if (path === "addresses" && method === "GET") {
    const result = await dbCall(cfg, "addresses?select=id,recipient_name,phone,province,city,street_address,postal_code,delivery_instructions,is_default,created_at,updated_at&order=is_default.desc,created_at.desc", "GET", token);
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: { items: result.body || [] }, meta: { requestId, version: "v1" } });
  }
  if (path === "addresses" && method === "POST") {
    const parsed = await readBody(request);
    const b = parsed.value;
    if (parsed.error || !validAddress(b)) return fail("VALIDATION_FAILED", "اطلاعات نشانی، تلفن یا کد پستی معتبر نیست.", 400, requestId);
    const payload = Object.fromEntries(addressFields.filter((k) => Object.hasOwn(b, k)).map((k) => [k, b[k]]));
    payload.user_id = user.id;
    payload.is_default = false;
    const result = await dbCall(cfg, "addresses", "POST", token, payload, "return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    const created = result.body?.[0] ?? null;
    if (created && b.is_default === true) {
      const selected = await dbCall(cfg, "rpc/set_default_address", "POST", token, { p_address_id: created.id }, "return=minimal");
      if (!selected.response.ok) return mapUpstreamError(selected.response.status, selected.body, requestId);
      created.is_default = true;
    }
    return json({ data: created, meta: { requestId, version: "v1" } }, 201);
  }
  const addressMatch = path.match(/^addresses\/([0-9a-f-]{36})(?:\/(default))?$/i);
  if (addressMatch && UUID.test(addressMatch[1])) {
    const id = addressMatch[1];
    if (addressMatch[2] && method === "POST") {
      const result = await dbCall(cfg, "rpc/set_default_address", "POST", token, { p_address_id: id }, "return=minimal");
      if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
      return json({ data: { id, is_default: true }, meta: { requestId, version: "v1" } });
    }
    if (method === "PATCH") {
      const parsed = await readBody(request);
      const b = parsed.value || {};
      const allowed = ["recipient_name", "phone", "province", "city", "street_address", "postal_code", "delivery_instructions"];
      const payload = Object.fromEntries(allowed.filter((k) => Object.hasOwn(b, k)).map((k) => [k, b[k]]));
      if (parsed.error || !Object.keys(payload).length) return fail("VALIDATION_FAILED", "اطلاعات نشانی معتبر نیست.", 400, requestId);
      const merged = { ...payload };
      if (merged.phone !== undefined && (typeof merged.phone !== "string" || !PHONE.test(merged.phone))) return fail("VALIDATION_FAILED", "شماره تلفن معتبر نیست.", 400, requestId);
      if (merged.postal_code !== undefined && (typeof merged.postal_code !== "string" || !POSTAL.test(merged.postal_code))) return fail("VALIDATION_FAILED", "کد پستی معتبر نیست.", 400, requestId);
      const result = await dbCall(cfg, `addresses?id=eq.${id}`, "PATCH", token, merged, "return=representation");
      if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
      return json({ data: result.body?.[0] ?? null, meta: { requestId, version: "v1" } });
    }
    if (method === "DELETE") {
      const result = await dbCall(cfg, `addresses?id=eq.${id}`, "DELETE", token, undefined, "return=minimal");
      if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
      return json({ data: { deleted: true }, meta: { requestId, version: "v1" } });
    }
  }

  if (path === "cart" && method === "GET") {
    const carts = await dbCall(cfg, "carts?select=id,status,updated_at&status=eq.active&limit=1", "GET", token);
    if (!carts.response.ok) return mapUpstreamError(carts.response.status, carts.body, requestId);
    const cart = carts.body?.[0];
    if (!cart) return json({ data: { cart: null, items: [] }, meta: { requestId, version: "v1" } });
    const items = await dbCall(cfg, `cart_items?select=id,cart_id,product_id,variant_id,quantity,products(name,slug,brand,category),product_variants(title,sku)&cart_id=eq.${cart.id}&order=created_at.asc`, "GET", token);
    if (!items.response.ok) return mapUpstreamError(items.response.status, items.body, requestId);
    return json({ data: { cart, items: items.body || [] }, meta: { requestId, version: "v1" } });
  }
  if (path === "cart/merge" && method === "POST") {
    const parsed = await readBody(request, 32_768);
    const b = parsed.value;
    const idempotencyKey = request.headers.get("idempotency-key") || b?.idempotency_key;
    if (parsed.error || !Array.isArray(b?.items) || b.items.length < 1 || b.items.length > 100
      || typeof idempotencyKey !== "string" || !/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey)) {
      return fail("VALIDATION_FAILED", "اطلاعات ادغام سبد معتبر نیست.", 400, requestId);
    }
    const items = [];
    for (const item of b.items) {
      if (!item || typeof item !== "object" || typeof item.slug !== "string" || item.slug.length > 120
        || (item.variant_sku != null && (typeof item.variant_sku !== "string" || item.variant_sku.length > 120))
        || (item.variant_label != null && (typeof item.variant_label !== "string" || item.variant_label.length > 120))
        || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
        return fail("VALIDATION_FAILED", "یکی از اقلام سبد معتبر نیست.", 400, requestId);
      }
      items.push({ slug: item.slug, variant_sku: item.variant_sku ?? null, variant_label: item.variant_label ?? null, quantity: item.quantity });
    }
    const result = await dbCall(cfg, "rpc/merge_guest_cart", "POST", token,
      { p_items: items, p_idempotency_key: idempotencyKey }, "return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: result.body, meta: { requestId, version: "v1" } }, 200);
  }
  if (path === "cart/items" && method === "POST") {
    const parsed = await readBody(request);
    const b = parsed.value;
    if (parsed.error || !UUID.test(b?.product_id || "") || !UUID.test(b?.variant_id || "") || !Number.isInteger(b?.quantity) || b.quantity < 1 || b.quantity > 99) return fail("VALIDATION_FAILED", "محصول، گونه و تعداد معتبر نیست.", 400, requestId);
    const result = await dbCall(cfg, "rpc/add_cart_item", "POST", token,
      { p_product_id: b.product_id, p_variant_id: b.variant_id, p_quantity: b.quantity }, "return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: Array.isArray(result.body) ? result.body[0] ?? null : result.body, meta: { requestId, version: "v1" } }, 201);
  }
  const cartItemMatch = path.match(/^cart\/items\/([0-9a-f-]{36})$/i);
  if (cartItemMatch && UUID.test(cartItemMatch[1]) && method === "PATCH") {
    const parsed = await readBody(request);
    if (parsed.error || !Number.isInteger(parsed.value.quantity) || parsed.value.quantity < 1 || parsed.value.quantity > 99) return fail("VALIDATION_FAILED", "تعداد باید بین ۱ تا ۹۹ باشد.", 400, requestId);
    const result = await dbCall(cfg, `cart_items?id=eq.${cartItemMatch[1]}`, "PATCH", token, { quantity: parsed.value.quantity }, "return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: result.body?.[0] ?? null, meta: { requestId, version: "v1" } });
  }
  if (cartItemMatch && UUID.test(cartItemMatch[1]) && method === "DELETE") {
    const result = await dbCall(cfg, `cart_items?id=eq.${cartItemMatch[1]}`, "DELETE", token, undefined, "return=minimal");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: { deleted: true }, meta: { requestId, version: "v1" } });
  }

  if (path === "orders" && method === "GET") {
    const result = await dbCall(cfg, "orders?select=id,order_number,status,subtotal_toman,discount_toman,shipping_toman,total_toman,currency,created_at&order=created_at.desc&limit=50", "GET", token);
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: { items: result.body || [] }, meta: { requestId, version: "v1" } });
  }
  const orderMatch = path.match(/^orders\/([0-9a-f-]{36})$/i);
  if (orderMatch && UUID.test(orderMatch[1]) && method === "GET") {
    const result = await dbCall(cfg, `orders?select=id,order_number,status,customer_snapshot,address_snapshot,subtotal_toman,discount_toman,shipping_toman,total_toman,currency,created_at,order_items(id,sku_snapshot,product_snapshot,quantity,unit_price_toman,discount_toman,line_total_toman),order_status_history(id,from_status,to_status,note,created_at)&id=eq.${orderMatch[1]}&limit=1`, "GET", token);
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    if (!result.body?.[0]) return fail("NOT_FOUND", "سفارش پیدا نشد.", 404, requestId);
    return json({ data: result.body[0], meta: { requestId, version: "v1" } });
  }
  if (path === "checkout" && method === "POST") {
    const parsed = await readBody(request);
    const addressId = parsed.value?.address_id;
    const idempotencyKey = request.headers.get("idempotency-key") || parsed.value?.idempotency_key;
    if (parsed.error || !UUID.test(addressId || "") || typeof idempotencyKey !== "string" || !/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey)) return fail("VALIDATION_FAILED", "نشانی و شناسه یکتای سفارش معتبر نیست.", 400, requestId);
    const result = await dbCall(cfg, "rpc/checkout_cart", "POST", token, { p_address_id: addressId, p_idempotency_key: idempotencyKey }, "return=representation");
    if (!result.response.ok) return mapUpstreamError(result.response.status, result.body, requestId);
    return json({ data: Array.isArray(result.body) ? result.body[0] : result.body, meta: { requestId, version: "v1" } }, 201);
  }

  return fail("NOT_FOUND", "مسیر حساب کاربری پیدا نشد.", 404, requestId);
}

export async function handleAccountRequest(request, env, url, requestId) {
  const cfg = config(env);
  if (!cfg) return fail("DEPENDENCY_UNAVAILABLE", "سرویس حساب کاربری پیکربندی نشده است.", 503, requestId);
  try {
    if (url.pathname.startsWith(`${PREFIX}/auth/`)) return await handleAuth(request, env, url, requestId, cfg);
    if (url.pathname.startsWith(`${PREFIX}/account/`)) return await handleAccount(request, env, url, requestId, cfg);
    return fail("NOT_FOUND", "مسیر پیدا نشد.", 404, requestId);
  } catch (error) {
    console.error(JSON.stringify({ event: "account_request_failed", requestId, errorName: error?.name || "Error" }));
    return fail("DEPENDENCY_UNAVAILABLE", "سرویس موقتاً در دسترس نیست.", 502, requestId);
  }
}
