import test from "node:test";
import assert from "node:assert/strict";
import { createBunnyAdapter } from "../infra/cloudflare/shared/bunny.js";

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

test("Bunny adapter fails closed when the secret is not configured", async () => {
  const adapter = createBunnyAdapter({});
  await assert.rejects(() => adapter.getProfile(), { code: "BUNNY_NOT_CONFIGURED" });
});

test("profile request uses the fixed HTTPS origin and X-API-Key header", async () => {
  let called = false;
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async (url, init) => {
      called = true;
      assert.equal(String(url), "https://bunnytoolsbot.tech/api/v1/profile");
      assert.equal(init.headers["X-API-Key"], "test-secret");
      assert.equal(init.redirect, "error");
      return jsonResponse({ merchant: { name: "NOVA", balance: 0.1, total_spent: 0 } });
    },
  });
  const result = await adapter.getProfile();
  assert.equal(called, true);
  assert.deepEqual(result, { name: "NOVA", balance: 0.1, totalSpent: 0 });
});

test("product list is normalized and rejects malformed supplier rows", async () => {
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async () => jsonResponse({ products: [
      { id: 14, name: "VPN Coupon", price: 1.8, stock_count: 93, warranty_info: "30 days" },
    ] }),
  });
  assert.deepEqual(await adapter.getProducts(), [{
    id: "14", name: "VPN Coupon", wholesalePriceUsd: 1.8, stock: 93, warranty: "30 days",
  }]);

  const invalid = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async () => jsonResponse({ products: [{ id: 14, name: "Bad", price: -1, stock_count: 2 }] }),
  });
  await assert.rejects(() => invalid.getProducts(), { code: "BUNNY_INVALID_RESPONSE" });
});

test("stock lookup validates product IDs and returns parsed JSON", async () => {
  let target = "";
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async (url) => {
      target = String(url);
      return jsonResponse({ product_id: 14, stock_count: 93 });
    },
  });
  await assert.rejects(() => adapter.getStock("../profile"), { code: "BUNNY_INVALID_PRODUCT_ID" });
  assert.deepEqual(await adapter.getStock(14), { product_id: 14, stock_count: 93 });
  assert.equal(target, "https://bunnytoolsbot.tech/api/v1/stock/14");
});

test("non-success upstream responses never expose supplier response bodies", async () => {
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async () => new Response("private supplier details", { status: 401 }),
  });
  await assert.rejects(async () => adapter.getProfile(), (error) => {
    assert.equal(error.code, "BUNNY_UPSTREAM_ERROR");
    assert.equal(error.status, 401);
    assert.doesNotMatch(error.message, /private supplier details|test-secret/);
    return true;
  });
});

test("order creation is disabled by default and sends no request", async () => {
  let called = false;
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async () => { called = true; return jsonResponse({ status: "success" }); },
  });
  await assert.rejects(() => adapter.createOrder({ product_id: 14, quantity: 1, selling_price: 5 }), {
    code: "BUNNY_ORDERING_DISABLED",
  });
  assert.equal(called, false);
});

test("order creation validates payload and remains explicitly gated", async () => {
  let payload;
  const adapter = createBunnyAdapter({
    BUNNY_API_KEY: "test-secret",
    BUNNY_ORDER_CREATION_ENABLED: "true",
  }, {
    fetchImpl: async (url, init) => {
      assert.equal(String(url), "https://bunnytoolsbot.tech/api/v1/order/create");
      payload = JSON.parse(init.body);
      return jsonResponse({ status: "success", order: { order_code: "BN-TEST", delivered_item: "redacted" } });
    },
  });
  await assert.rejects(() => adapter.createOrder({ product_id: 14, quantity: 0, selling_price: 5 }), {
    code: "BUNNY_INVALID_ORDER",
  });
  const result = await adapter.createOrder({ product_id: 14, quantity: 1, selling_price: 5 });
  assert.deepEqual(payload, { product_id: 14, quantity: 1, selling_price: 5 });
  assert.equal(result.order.order_code, "BN-TEST");
  assert.equal(result.order.delivered_item, "redacted");
});

test("oversized supplier responses are cancelled and rejected", async () => {
  const adapter = createBunnyAdapter({ BUNNY_API_KEY: "test-secret" }, {
    fetchImpl: async () => new Response("x".repeat(70 * 1024)),
  });
  await assert.rejects(() => adapter.getProfile(), { code: "BUNNY_INVALID_RESPONSE" });
});
