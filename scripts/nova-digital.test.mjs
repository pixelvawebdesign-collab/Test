import test from "node:test";
import assert from "node:assert/strict";
import { handleDigitalRequest } from "../infra/cloudflare/shared/digital.js";

const env = { SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "public-test-key" };
const request = (path, options = {}) => new Request("https://nova.example" + path, options);

test("digital endpoints fail closed when Supabase is not configured", async () => {
  const response = await handleDigitalRequest(request("/api/v1/digital/products"), {}, new URL("https://nova.example/api/v1/digital/products"), "req-1");
  assert.equal(response.status, 503);
});

test("public digital catalogue only selects public display fields", async (t) => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify([{
      id: "00000000-0000-4000-8000-000000000001",
      slug: "bunny-101",
      title: "VPN sample",
      summary: null,
      description: null,
      category: "vpn",
      duration_label: "30 days",
      delivery_type: "code",
      display_price_toman: 120000,
      stock_available: true,
      stock_label: "موجودی نامحدود",
      updated_at: "2026-12-27T00:00:00Z",
    }]), { status: 200, headers: { "content-type": "application/json" } });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const response = await handleDigitalRequest(request("/api/v1/digital/products"), env, new URL("https://nova.example/api/v1/digital/products"), "req-2");
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.data.items.length, 1);
  assert.equal(payload.data.items[0].display_price_toman, 120000);
  assert.match(requestedUrl, /select=id%2Cslug%2Ctitle/);
  assert.doesNotMatch(requestedUrl, /wholesale_price_usd|provider_product_id/);
});

test("admin routes reject missing authentication", async () => {
  const response = await handleDigitalRequest(request("/api/v1/admin/digital/products"), env, new URL("https://nova.example/api/v1/admin/digital/products"), "req-3");
  assert.equal(response.status, 401);
});

test("admin routes require the database admin authorization function", async (t) => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/auth/v1/user")) {
      return new Response(JSON.stringify({ id: "00000000-0000-4000-8000-000000000002" }), { status: 200 });
    }
    if (url.endsWith("/rest/v1/rpc/is_digital_admin")) return new Response("false", { status: 200 });
    throw new Error("Unexpected upstream request");
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const response = await handleDigitalRequest(
    request("/api/v1/admin/digital/products", { headers: { authorization: "Bearer user-token" } }),
    env,
    new URL("https://nova.example/api/v1/admin/digital/products"),
    "req-4",
  );
  assert.equal(response.status, 403);
  assert.equal(calls.some((url) => url.includes("bunnytoolsbot.tech")), false);
});

test("digital checkout never creates a supplier order before a payment integration exists", async (t) => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (input) => {
    calls.push(String(input));
    return new Response(JSON.stringify({ id: "00000000-0000-4000-8000-000000000003" }), { status: 200 });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const response = await handleDigitalRequest(
    request("/api/v1/digital/checkout", { method: "POST", headers: { authorization: "Bearer user-token", "content-type": "application/json" }, body: JSON.stringify({ product_id: "00000000-0000-4000-8000-000000000001", quantity: 1 }) }),
    env,
    new URL("https://nova.example/api/v1/digital/checkout"),
    "req-5",
  );
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, "PAYMENT_NOT_CONFIGURED");
  assert.equal(calls.some((url) => url.includes("bunnytoolsbot.tech")), false);
});
