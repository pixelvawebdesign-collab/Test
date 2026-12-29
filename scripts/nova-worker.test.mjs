import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "../infra/cloudflare/shared/v1.js";

const ORIGIN = "https://pixelvawebdesign-collab.github.io";
const SUPABASE_URL = "https://kxkjgmbcgwszhsbkalrj.supabase.co";
const makeEnv = (overrides = {}) => ({
  ALLOWED_ORIGINS: ORIGIN,
  SUPABASE_URL,
  SUPABASE_ANON_KEY: "test-publishable-anon-key",
  API_RATE_LIMITER: { limit: async () => ({ success: true }) },
  ...overrides,
});
const makeRequest = (path, init = {}) => new Request(`https://api.example.test${path}`, init);
const jsonResponse = (value, headers = {}) => new Response(JSON.stringify(value), {
  status: 200,
  headers: { "content-type": "application/json", "content-range": "*/0", ...headers },
});
async function withFetch(implementation, callback) {
  const original = globalThis.fetch;
  globalThis.fetch = implementation;
  try { return await callback(); }
  finally { globalThis.fetch = original; }
}

test("root health endpoint responds without Supabase credentials", async () => {
  const response = await handleRequest(makeRequest("/health"), {});
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json().then((body) => body.data), { status: "ok" });
  assert.ok(response.headers.get("x-request-id"));
});

test("versioned health endpoint responds without touching Supabase", async () => {
  const response = await handleRequest(makeRequest("/api/v1/health"), {});
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, { status: "ok" });
});

test("CORS preflight allows the configured GitHub Pages origin", async () => {
  const response = await handleRequest(makeRequest("/api/v1/catalog/products", {
    method: "OPTIONS", headers: { origin: ORIGIN, "access-control-request-method": "GET" },
  }), makeEnv());
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), ORIGIN);
  assert.match(response.headers.get("access-control-allow-methods"), /GET/);
});

test("unapproved origins are rejected", async () => {
  const response = await handleRequest(makeRequest("/api/v1/catalog/products", {
    headers: { origin: "https://attacker.example" },
  }), makeEnv());
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, "FORBIDDEN");
});

test("catalog endpoints reject non-GET methods", async () => {
  const response = await handleRequest(makeRequest("/api/v1/catalog/products", { method: "POST" }), makeEnv());
  assert.equal(response.status, 405);
  assert.match(response.headers.get("allow"), /GET/);
});

test("unknown API routes return a stable 404 envelope", async () => {
  const response = await handleRequest(makeRequest("/api/v1/not-a-route"), makeEnv());
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, "NOT_FOUND");
});

test("missing Supabase configuration returns 503", async () => {
  const response = await handleRequest(makeRequest("/api/v1/catalog/brands"), makeEnv({
    SUPABASE_ANON_KEY: undefined,
  }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, "DEPENDENCY_UNAVAILABLE");
});

test("rate-limited catalog requests return 429", async () => {
  const response = await handleRequest(makeRequest("/api/v1/catalog/brands"), makeEnv({
    API_RATE_LIMITER: { limit: async () => ({ success: false }) },
  }));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
});

test("invalid pagination is rejected before an upstream request", async () => {
  await withFetch(async () => { throw new Error("fetch must not be called"); }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products?page=0&pageSize=99"), makeEnv());
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
  });
});

test("readiness checks the Supabase Data API", async () => {
  await withFetch(async (url, options) => {
    assert.match(String(url), /\/rest\/v1\/products\?/);
    assert.match(String(url), /limit=0/);
    assert.equal(options.headers.apikey, "test-publishable-anon-key");
    return jsonResponse([]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/ready"), makeEnv());
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).data, { status: "ready" });
  });
});

test("catalog products returns an empty page cleanly when the database has no published products", async () => {
  await withFetch(async () => jsonResponse([]), async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products?page=0&pageSize=24"), makeEnv());
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(body.data.items, []);
    assert.equal(body.data.page, 0);
    assert.equal(body.data.pageSize, 24);
  });
});

test("catalog search normalizes Persian text before querying Supabase", async () => {
  await withFetch(async (url) => {
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get("search_normalized"), "ilike.*سامسونگ*");
    return jsonResponse([]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products?q=سامسونگ"), makeEnv());
    assert.equal(response.status, 200);
  });
});

test("brands, categories and devices endpoints return collection envelopes", async (t) => {
  for (const [path, table] of [
    ["/api/v1/catalog/brands", "brands"],
    ["/api/v1/catalog/categories", "categories"],
    ["/api/v1/catalog/devices", "device_models"],
  ]) {
    await t.test(path, async () => {
      await withFetch(async (url) => {
        assert.match(String(url), new RegExp(`/rest/v1/${table}\\?`));
        return jsonResponse([]);
      }, async () => {
        const response = await handleRequest(makeRequest(path), makeEnv());
        assert.equal(response.status, 200);
        assert.deepEqual((await response.json()).data.items, []);
      });
    });
  }
});

test("product detail returns 404 for an unknown published slug", async () => {
  await withFetch(async () => jsonResponse([]), async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products/not-found"), makeEnv());
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error.code, "NOT_FOUND");
  });
});

test("product detail includes only verified media with safe HTTPS URLs", async () => {
  const productId = "11111111-1111-4111-8111-111111111111";
  let calls = 0;
  await withFetch(async (url) => {
    calls += 1;
    if (calls === 1) return jsonResponse([{
      id: productId, slug: "nova-phone-case", sku: "CASE-1", name: "NOVA Case",
      brand: "NOVA", category: "case", model_name: "Phone X", description: "Test", created_at: "2026-01-01",
    }], { "content-range": "0-0/1" });
    if (calls === 2) {
      assert.match(String(url), /\/rest\/v1\/product_media\?/);
      assert.match(String(url), /verification_status=eq\.verified/);
      return jsonResponse([{
        id: "22222222-2222-4222-8222-222222222222",
        product_id: productId,
        source_url: "https://cdn.example.test/case.webp",
        alt_text: "Front view",
        sort_order: 1,
      }], { "content-range": "0-0/1" });
    }
    if (calls === 3) {
      assert.match(String(url), /product_specifications/);
      return jsonResponse([{
        id: "44444444-4444-4444-8444-444444444444",
        product_id: productId,
        name: "Capacity",
        value: "5000 mAh",
        unit: null,
        sort_order: 0,
      }]);
    }
    if (calls === 4) {
      assert.match(String(url), /product_3d_models/);
      assert.match(String(url), /verification_status=eq\\.verified/);
      return jsonResponse([]);
    }
    assert.match(String(url), /product_variants/);
    assert.match(String(url), /is_active=eq\.true/);
    return jsonResponse([{ id: "33333333-3333-4333-8333-333333333333", sku: "CASE-BLACK", title: "Black" }]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products/nova-phone-case"), makeEnv());
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.media.length, 1);
    assert.equal(body.data.media[0].url, "https://cdn.example.test/case.webp");
    assert.equal(body.data.variants.length, 1);
    assert.equal(body.data.variants[0].sku, "CASE-BLACK");
    assert.equal(body.data.specifications[0].value, "5000 mAh");
  });
});

test("upstream failures return a generic 502 without exposing provider details", async () => {
  await withFetch(async () => new Response("sensitive provider detail", { status: 500 }), async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/brands"), makeEnv());
    assert.equal(response.status, 502);
    const body = await response.json();
    assert.equal(body.error.code, "DEPENDENCY_UNAVAILABLE");
    assert.doesNotMatch(JSON.stringify(body), /sensitive provider detail/);
  });
});


test("auth signup validates credentials and forwards only to Supabase Auth", async () => {
  await withFetch(async (url, options) => {
    const target = new URL(url);
    assert.equal(target.pathname, "/auth/v1/signup");
    assert.equal(target.searchParams.get("redirect_to"), "https://pixelvawebdesign-collab.github.io/Test/auth/callback");
    assert.equal(options.headers.apikey, "test-publishable-anon-key");
    assert.equal(JSON.parse(options.body).email, "buyer@example.test");
    return jsonResponse({ user: { id: "33333333-3333-4333-8333-333333333333" } });
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "buyer@example.test", password: "a-secure-password" }),
    }), makeEnv({ AUTH_REDIRECT_URL: "https://pixelvawebdesign-collab.github.io/Test/auth/callback" }));
    assert.equal(response.status, 200);
    assert.ok((await response.json()).data.user.id);
  });
});

test("auth signup rejects weak passwords before calling Supabase", async () => {
  await withFetch(async () => { throw new Error("upstream must not be called"); }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/auth/signup", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "buyer@example.test", password: "short" }),
    }), makeEnv());
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
  });
});

test("private account routes require a valid Supabase access token", async () => {
  await withFetch(async () => { throw new Error("upstream must not be called"); }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/profile"), makeEnv());
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, "UNAUTHENTICATED");
  });
});

test("profile reads verify the user token and forward it to PostgREST for RLS", async () => {
  const userId = "33333333-3333-4333-8333-333333333333";
  let calls = 0;
  await withFetch(async (url, options) => {
    calls += 1;
    if (calls === 1) {
      assert.match(String(url), /\/auth\/v1\/user$/);
      assert.equal(options.headers.authorization, "Bearer user-access-token");
      return jsonResponse({ id: userId, email: "buyer@example.test" });
    }
    assert.match(String(url), /\/rest\/v1\/profiles\?/);
    assert.equal(options.headers.authorization, "Bearer user-access-token");
    return jsonResponse([{ id: userId, display_name: "Buyer", phone_e164: null }]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/profile", {
      headers: { authorization: "Bearer user-access-token" },
    }), makeEnv());
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.display_name, "Buyer");
  });
});

test("auth requests use the dedicated limiter", async () => {
  await withFetch(async () => { throw new Error("upstream must not be called"); }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/auth/login", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "buyer@example.test", password: "a-secure-password" }),
    }), makeEnv({ AUTH_RATE_LIMITER: { limit: async () => ({ success: false }) } }));
    assert.equal(response.status, 429);
    assert.equal((await response.json()).error.code, "RATE_LIMITED");
  });
});

test("checkout forwards idempotency key and authenticated JWT to the database RPC", async () => {
  let calls = 0;
  await withFetch(async (url, options) => {
    calls += 1;
    if (calls === 1) return jsonResponse({ id: "33333333-3333-4333-8333-333333333333", email: "buyer@example.test" });
    assert.match(String(url), /\/rest\/v1\/rpc\/checkout_cart$/);
    assert.equal(options.headers.authorization, "Bearer user-access-token");
    assert.deepEqual(JSON.parse(options.body), {
      p_address_id: "44444444-4444-4444-8444-444444444444",
      p_idempotency_key: "nova-checkout-test-000001",
    });
    return jsonResponse([{ order_id: "55555555-5555-4555-8555-555555555555", order_number: "NOVA-20261227-ABC12345", status: "pending_payment", total_toman: 125000 }]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/checkout", {
      method: "POST",
      headers: { authorization: "Bearer user-access-token", "content-type": "application/json", "idempotency-key": "nova-checkout-test-000001" },
      body: JSON.stringify({ address_id: "44444444-4444-4444-8444-444444444444" }),
    }), makeEnv());
    assert.equal(response.status, 201);
    assert.equal((await response.json()).data.status, "pending_payment");
  });
});

test("guest cart merge forwards only validated catalog keys and a stable idempotency key", async () => {
  let calls = 0;
  await withFetch(async (url, options) => {
    calls += 1;
    if (calls === 1) return jsonResponse({ id: "33333333-3333-4333-8333-333333333333", email: "buyer@example.test" });
    assert.equal(new URL(String(url)).pathname, "/rest/v1/rpc/merge_guest_cart");
    assert.equal(options.headers.authorization, "Bearer user-access-token");
    assert.deepEqual(JSON.parse(options.body), {
      p_items: [{ slug: "nova-case", variant_sku: "CASE-BLACK", variant_label: "Black", quantity: 2 }],
      p_idempotency_key: "nova-guest-cart-merge-0001",
    });
    return jsonResponse({ merged_count: 1, rejected_count: 0, results: [{ index: 0, status: "merged" }] });
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/cart/merge", {
      method: "POST",
      headers: { authorization: "Bearer user-access-token", "content-type": "application/json", "idempotency-key": "nova-guest-cart-merge-0001" },
      body: JSON.stringify({ items: [{ slug: "nova-case", variant_sku: "CASE-BLACK", variant_label: "Black", quantity: 2, ignored: "must-not-forward" }] }),
    }), makeEnv());
    assert.equal(response.status, 200);
    assert.equal((await response.json()).data.merged_count, 1);
    assert.equal(calls, 2);
  });
});

test("guest cart merge rejects malformed items before calling the merge RPC", async () => {
  let calls = 0;
  await withFetch(async () => {
    calls += 1;
    return jsonResponse({ id: "33333333-3333-4333-8333-333333333333", email: "buyer@example.test" });
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/cart/merge", {
      method: "POST",
      headers: { authorization: "Bearer user-access-token", "content-type": "application/json", "idempotency-key": "nova-guest-cart-merge-0002" },
      body: JSON.stringify({ items: [{ slug: "nova-case", quantity: 0 }] }),
    }), makeEnv());
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
    assert.equal(calls, 1);
  });
});

test("cart add delegates to the database atomic upsert RPC", async () => {
  let calls = 0;
  await withFetch(async (url, options) => {
    calls += 1;
    if (calls === 1) return jsonResponse({ id: "33333333-3333-4333-8333-333333333333", email: "buyer@example.test" });
    assert.equal(new URL(String(url)).pathname, "/rest/v1/rpc/add_cart_item");
    assert.deepEqual(JSON.parse(options.body), {
      p_product_id: "44444444-4444-4444-8444-444444444444",
      p_variant_id: "55555555-5555-4555-8555-555555555555",
      p_quantity: 3,
    });
    return jsonResponse([{ id: "66666666-6666-4666-8666-666666666666", quantity: 3 }]);
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/account/cart/items", {
      method: "POST",
      headers: { authorization: "Bearer user-access-token", "content-type": "application/json" },
      body: JSON.stringify({
        product_id: "44444444-4444-4444-8444-444444444444",
        variant_id: "55555555-5555-4555-8555-555555555555",
        quantity: 3,
      }),
    }), makeEnv());
    assert.equal(response.status, 201);
    assert.equal((await response.json()).data.quantity, 3);
  });
});
