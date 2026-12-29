import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "./index.js";
import { resolveSupabaseUser } from "./auth.js";
import { createMediaStorageAdapter } from "./storage.js";

const env = {
  SUPABASE_URL: "https://staging-project.supabase.co",
  SUPABASE_ANON_KEY: "test-publishable-key",
  ALLOWED_ORIGINS: "https://pixelvawebdesign-collab.github.io",
  API_RATE_LIMITER: { limit: async () => ({ success: true }) },
};

test("health endpoint works without database configuration", async () => {
  const response = await handleRequest(new Request("https://api.example/health"));
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, { status: "ok" });
});

test("rejects unapproved browser origins", async () => {
  const response = await handleRequest(new Request("https://api.example/api/v1/health", { headers: { origin: "https://evil.example" } }), env);
  assert.equal(response.status, 403);
});

test("handles preflight for the approved storefront origin", async () => {
  const response = await handleRequest(new Request("https://api.example/api/v1/catalog/products", { method: "OPTIONS", headers: { origin: "https://pixelvawebdesign-collab.github.io" } }), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://pixelvawebdesign-collab.github.io");
});

test("readiness does not disclose configuration details", async () => {
  const response = await handleRequest(new Request("https://api.example/api/v1/ready"));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, "DEPENDENCY_UNAVAILABLE");
});

test("rejects invalid pagination before making upstream requests", async () => {
  const response = await handleRequest(new Request("https://api.example/api/v1/catalog/products?pageSize=90"), env);
  assert.equal(response.status, 400);
});

test("catalog returns published products and only verified HTTPS media", async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push({ url, init });
    if (url.pathname.endsWith("/products")) return Response.json([{ id: "11111111-1111-4111-8111-111111111111", slug: "case-one", name: "Case", created_at: "2026-01-01T00:00:00Z" }], { headers: { "content-range": "0-0/1" } });
    return Response.json([
      { id: "22222222-2222-4222-8222-222222222222", product_id: "11111111-1111-4111-8111-111111111111", source_url: "https://cdn.example/case.webp", alt_text: "Case", sort_order: 0 },
      { id: "33333333-3333-4333-8333-333333333333", product_id: "11111111-1111-4111-8111-111111111111", source_url: "http://bad.example/x.webp", alt_text: "bad", sort_order: 1 },
    ]);
  };
  try {
    const response = await handleRequest(new Request("https://api.example/api/v1/catalog/products", { headers: { origin: "https://pixelvawebdesign-collab.github.io" } }), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].media.length, 1);
    assert.equal(body.data.totalItems, 1);
    assert.match(calls[0].url.search, /publication_status=eq\.published/);
    assert.equal(calls[0].init.headers.apikey, env.SUPABASE_ANON_KEY);
  } finally { globalThis.fetch = originalFetch; }
});

test("enforces Cloudflare rate-limit binding when configured", async () => {
  const limited = { ...env, API_RATE_LIMITER: { limit: async () => ({ success: false }) } };
  const response = await handleRequest(new Request("https://api.example/api/v1/catalog/brands"), limited);
  assert.equal(response.status, 429);
  assert.equal((await response.json()).error.code, "RATE_LIMITED");
});

test("media adapter rejects insecure URLs and unsafe storage keys", () => {
  const storage = createMediaStorageAdapter({ MEDIA_PUBLIC_BASE_URL: "https://media.example/products" });
  assert.equal(storage.publicUrl({ source_url: "http://bad.example/x" }), null);
  assert.equal(storage.publicUrl({ storage_key: "../secret.webp" }), null);
  assert.equal(storage.publicUrl({ storage_key: "phones/case.webp" }), "https://media.example/products/phones/case.webp");
});

test("auth helper rejects missing bearer tokens without contacting Supabase", async () => {
  const user = await resolveSupabaseUser(new Request("https://api.example/private"), env);
  assert.equal(user, null);
});

test("media adapter builds safe Supabase public URLs when no CDN base is configured", () => {
  const storage = createMediaStorageAdapter({
    SUPABASE_URL: "https://primary-project.supabase.co",
    MEDIA_STORAGE_BUCKET: "product-media P",
  });
  assert.equal(
    storage.publicUrl({ storage_key: "products/11111111-1111-4111-8111-111111111111/images/cutout.png" }),
    "https://primary-project.supabase.co/storage/v1/object/public/product-media%20P/products/11111111-1111-4111-8111-111111111111/images/cutout.png",
  );
});
