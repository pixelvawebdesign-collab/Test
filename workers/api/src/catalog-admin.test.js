import test from "node:test";
import assert from "node:assert/strict";
import { handleRequest } from "./index.js";

const env = {
  SUPABASE_URL: "https://primary-project.supabase.co",
  SUPABASE_ANON_KEY: "publishable-test-key",
  ALLOWED_ORIGINS: "https://pixelvawebdesign-collab.github.io",
  API_RATE_LIMITER: { limit: async () => ({ success: true }) },
};
const origin = "https://pixelvawebdesign-collab.github.io";
const token = "valid-user-access-token";
const productId = "22222222-2222-4222-8222-222222222222";
const userId = "11111111-1111-4111-8111-111111111111";
const originalFetch = globalThis.fetch;

function route(path, method = "GET", body, auth = true) {
  return new Request("https://api.example/api/v1/admin/catalog" + path, {
    method,
    headers: {
      origin,
      ...(auth ? { authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}
function authAndPermission(allowed = true) {
  return async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(allowed);
    throw new Error("unexpected request " + url.pathname);
  };
}

test("physical catalog admin rejects unauthenticated callers before database access", async () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error("unexpected network call"); };
  try {
    const response = await handleRequest(route("/products", "GET", undefined, false), env);
    assert.equal(response.status, 401);
    assert.equal((await response.json()).error.code, "UNAUTHENTICATED");
    assert.equal(calls, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("physical catalog admin rejects authenticated users without the catalog permission", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(false);
    throw new Error("unexpected request");
  };
  try {
    const response = await handleRequest(route("/products"), env);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "FORBIDDEN");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog manager can list products and joined specifications after permission check", async () => {
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input)); calls.push(url.pathname);
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, publication_status: "draft", name: "Product" }]);
    if (url.pathname.endsWith("/rest/v1/product_specifications")) return Response.json([{ id: "33333333-3333-4333-8333-333333333333", product_id: productId, name: "Battery", value: "5000 mAh", sort_order: 0 }]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products"), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.items[0].publication_status, "draft");
    assert.equal(body.data.items[0].specifications[0].value, "5000 mAh");
    assert.ok(calls.indexOf("/auth/v1/user") < calls.indexOf("/rest/v1/rpc/has_admin_permission"));
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog product creation creates a draft and saves specifications through the atomic RPC", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push({ path: url.pathname, method: init?.method || "GET", body: init?.body });
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, publication_status: "draft" }]);
    if (url.pathname.endsWith("/rpc/admin_replace_product_specifications")) return Response.json(2);
    if (url.pathname.endsWith("/rest/v1/product_specifications")) return Response.json([]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products", "POST", {
      slug: "nova-case-a", name: "قاب آزمایشی", brand: "Brand", category: "case",
      specifications: [{ name: "جنس", value: "سیلیکون" }, { name: "سازگاری", value: "iPhone" }],
    }), env);
    assert.equal(response.status, 201);
    const insert = calls.find((call) => call.path.endsWith("/rest/v1/products"));
    assert.equal(JSON.parse(insert.body).publication_status, "draft");
    const replace = calls.find((call) => call.path.endsWith("/rpc/admin_replace_product_specifications"));
    assert.equal(JSON.parse(replace.body).p_specifications.length, 2);
  } finally { globalThis.fetch = originalFetch; }
});

test("admin can publish an existing product after review", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push({ path: url.pathname, method: init?.method || "GET", body: init?.body });
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, publication_status: "published" }]);
    if (url.pathname.endsWith("/rest/v1/product_specifications")) return Response.json([]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products/" + productId, "PATCH", { publication_status: "published" }), env);
    assert.equal(response.status, 200);
    assert.equal(JSON.parse(calls.find((call) => call.method === "PATCH").body).publication_status, "published");
  } finally { globalThis.fetch = originalFetch; }
});

test("admin can replace product specifications without changing the product row", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push({ path: url.pathname, method: init?.method || "GET", body: init?.body });
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, name: "Product" }]);
    if (url.pathname.endsWith("/rpc/admin_replace_product_specifications")) return Response.json(1);
    if (url.pathname.endsWith("/rest/v1/product_specifications")) return Response.json([{ id: "33333333-3333-4333-8333-333333333333", product_id: productId, name: "Display", value: "AMOLED", sort_order: 0 }]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products/" + productId, "PATCH", { specifications: [{ name: "Display", value: "AMOLED" }] }), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.specifications[0].value, "AMOLED");
    assert.ok(calls.some((call) => call.path.endsWith("/rpc/admin_replace_product_specifications")));
    assert.ok(!calls.some((call) => call.method === "PATCH"));
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin validates source URLs and refuses insecure or local sources", async () => {
  globalThis.fetch = authAndPermission(true);
  try {
    const response = await handleRequest(route("/products", "POST", {
      slug: "bad-source", name: "Product", brand: "Brand", category: "case",
      source_url: "http://localhost/private",
    }), env);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin accepts products with no source URL while requiring a traceable source when supplied", async () => {
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, publication_status: "draft" }]);
    if (url.pathname.endsWith("/rpc/admin_replace_product_specifications")) return Response.json(0);
    if (url.pathname.endsWith("/rest/v1/product_specifications")) return Response.json([]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products", "POST", {
      slug: "catalog-entry", name: "Product", brand: "Brand", category: "case",
    }), env);
    assert.equal(response.status, 201);
  } finally { globalThis.fetch = originalFetch; }
});
