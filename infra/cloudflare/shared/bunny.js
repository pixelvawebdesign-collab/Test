const API_ORIGIN = "https://bunnytoolsbot.tech";
const API_PREFIX = "/api/v1";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_RESPONSE_BYTES = 64 * 1024;

function providerError(code, message, status) {
  const error = new Error(message);
  error.code = code;
  if (Number.isInteger(status)) error.status = status;
  return error;
}

function validProductId(value) {
  return (typeof value === "number" && Number.isSafeInteger(value) && value > 0)
    || (typeof value === "string" && /^[1-9][0-9]{0,9}$/.test(value));
}

function normalizeStock(value) {
  if (value === "∞" || value === "infinity" || value === "unlimited") return "unlimited";
  if (Number.isSafeInteger(value) && value >= 0) return value;
  if (typeof value === "string" && /^[0-9]{1,10}$/.test(value)) return Number(value);
  throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid product record.");
}

function normalizeProduct(row) {
  if (!row || typeof row !== "object" || !validProductId(row.id)
    || typeof row.name !== "string" || !row.name.trim() || row.name.length > 300
    || typeof row.price !== "number" || !Number.isFinite(row.price) || row.price < 0) {
    throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid product record.");
  }
  return {
    id: String(row.id),
    name: row.name.trim(),
    wholesalePriceUsd: row.price,
    stock: normalizeStock(row.stock_count),
    warranty: typeof row.warranty_info === "string" ? row.warranty_info.slice(0, 500) : null,
  };
}

async function readJsonResponse(response) {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_RESPONSE_BYTES) {
    throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an oversized response.");
  }
  if (!response.body) throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an empty response.");
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an oversized response.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error?.code === "BUNNY_INVALID_RESPONSE") throw error;
    throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an unreadable response.");
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  let value;
  try { value = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid response."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid response.");
  }
  return value;
}

/**
 * Server-only Bunny AI reseller adapter. The API origin is intentionally fixed;
 * callers cannot provide arbitrary URLs or forward user-controlled headers.
 */
export function createBunnyAdapter(env = {}, options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const apiKey = typeof env.BUNNY_API_KEY === "string" ? env.BUNNY_API_KEY.trim() : "";

  async function request(path, init = {}) {
    if (!apiKey) throw providerError("BUNNY_NOT_CONFIGURED", "Bunny provider is not configured.");
    let response;
    try {
      response = await fetchImpl(`${API_ORIGIN}${API_PREFIX}${path}`, {
        ...init,
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: {
          accept: "application/json",
          "X-API-Key": apiKey,
          ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
        },
      });
    } catch {
      throw providerError("BUNNY_UNAVAILABLE", "Bunny provider is temporarily unavailable.");
    }
    if (!response.ok) {
      throw providerError("BUNNY_UPSTREAM_ERROR", "Bunny provider rejected the request.", response.status);
    }
    return readJsonResponse(response);
  }

  return {
    async getProfile() {
      const body = await request("/profile");
      const merchant = body.merchant;
      if (!merchant || typeof merchant !== "object"
        || typeof merchant.name !== "string"
        || typeof merchant.balance !== "number" || !Number.isFinite(merchant.balance)
        || typeof merchant.total_spent !== "number" || !Number.isFinite(merchant.total_spent)) {
        throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid merchant profile.");
      }
      return { name: merchant.name, balance: merchant.balance, totalSpent: merchant.total_spent };
    },

    async getProducts() {
      const body = await request("/products");
      if (!Array.isArray(body.products)) {
        throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid product catalogue.");
      }
      return body.products.map(normalizeProduct);
    },

    async getStock(productId) {
      if (!validProductId(productId)) {
        throw providerError("BUNNY_INVALID_PRODUCT_ID", "Bunny product ID is invalid.");
      }
      const body = await request(`/stock/${encodeURIComponent(String(productId))}`);
      return body;
    },

    async createOrder(input) {
      if (env.BUNNY_ORDER_CREATION_ENABLED !== "true") {
        throw providerError("BUNNY_ORDERING_DISABLED", "Bunny order creation is disabled.");
      }
      if (!input || !validProductId(input.product_id)
        || !Number.isSafeInteger(input.quantity) || input.quantity < 1 || input.quantity > 99
        || typeof input.selling_price !== "number" || !Number.isFinite(input.selling_price) || input.selling_price <= 0) {
        throw providerError("BUNNY_INVALID_ORDER", "Bunny order details are invalid.");
      }
      const body = await request("/order/create", {
        method: "POST",
        body: JSON.stringify({
          product_id: Number(input.product_id),
          quantity: input.quantity,
          selling_price: input.selling_price,
        }),
      });
      if (body.status !== "success" || !body.order || typeof body.order !== "object"
        || typeof body.order.order_code !== "string") {
        throw providerError("BUNNY_INVALID_RESPONSE", "Bunny returned an invalid order response.");
      }
      return body;
    },
  };
}

export const bunnyProviderConstants = Object.freeze({
  apiOrigin: API_ORIGIN,
  requestTimeoutMs: REQUEST_TIMEOUT_MS,
  maxResponseBytes: MAX_RESPONSE_BYTES,
});
