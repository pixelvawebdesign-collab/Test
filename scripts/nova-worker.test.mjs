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
    assert.match(String(url), /\/rest\/v1\/product_media\?/);
    assert.match(String(url), /verification_status=eq\.verified/);
    return jsonResponse([{
      id: "22222222-2222-4222-8222-222222222222",
      product_id: productId,
      source_url: "https://cdn.example.test/case.webp",
      alt_text: "Front view",
      sort_order: 1,
    }], { "content-range": "0-0/1" });
  }, async () => {
    const response = await handleRequest(makeRequest("/api/v1/catalog/products/nova-phone-case"), makeEnv());
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.data.media.length, 1);
    assert.equal(body.data.media[0].url, "https://cdn.example.test/case.webp");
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
