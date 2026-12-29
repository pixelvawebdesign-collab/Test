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
  globalThis.fetch = async (input) => {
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


test("catalog admin can list image and 3D assets with public object URLs", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, name: "Product", publication_status: "draft" }]);
    if (url.pathname.endsWith("/rest/v1/product_media")) return Response.json([{
      id: "33333333-3333-4333-8333-333333333333", product_id: productId,
      storage_key: "products/" + productId + "/images/photo.png", alt_text: "Product", verification_status: "pending",
    }]);
    if (url.pathname.endsWith("/rest/v1/product_3d_models")) return Response.json([{
      id: "44444444-4444-4444-8444-444444444444", product_id: productId,
      storage_key: "products/" + productId + "/models/device.glb", source_url: "https://source.example/model",
      license: "CC BY 4.0", accuracy: "exact", model_format: "glb", verification_status: "pending",
    }]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products/" + productId + "/assets"), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.media[0].verification_status, "pending");
    assert.equal(body.data.media[0].url, "https://primary-project.supabase.co/storage/v1/object/public/product-media%20P/products/" + productId + "/images/photo.png");
    assert.equal(body.data.model.url.endsWith("/models/device.glb"), true);
  } finally { globalThis.fetch = originalFetch; }
});

test("model upload rejects a fake GLB file before calling Storage", async () => {
  let uploadCalls = 0;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, name: "Product", publication_status: "draft" }]);
    if (url.pathname.includes("/functions/v1/nova-product-assets/upload")) uploadCalls++;
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const request = new Request("https://api.example/api/v1/admin/catalog/products/" + productId + "/assets/upload?kind=model3d&filename=fake.glb", {
      method: "POST",
      headers: { origin, authorization: "Bearer " + token, "content-type": "model/gltf-binary" },
      body: new Uint8Array([0x67, 0x6c, 0x54, 0x46, 1, 0, 0, 0]),
    });
    const response = await handleRequest(request, env);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
    assert.equal(uploadCalls, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("model upload accepts a valid GLB 2 container and stores it in the product folder", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    calls.push({ path: url.pathname, method: init?.method || "GET", headers: init?.headers });
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, name: "Product", publication_status: "draft" }]);
    if (url.pathname.endsWith("/functions/v1/nova-product-assets/upload")) {
      return Response.json({ data: {
        storage_key: "products/" + productId + "/models/asset-device.glb",
        url: "https://primary-project.supabase.co/storage/v1/object/public/product-media%20P/products/" + productId + "/models/asset-device.glb",
        file_size_bytes: bytes.length,
        model_format: "glb",
      } }, { status: 201 });
    }
    throw new Error("unexpected request " + url.pathname);
  };
  const json = new TextEncoder().encode('{"asset":{"version":"2.0"}}');
  const padded = Math.ceil(json.length / 4) * 4;
  const bytes = new Uint8Array(20 + padded);
  bytes.set([0x67, 0x6c, 0x54, 0x46]);
  const view = new DataView(bytes.buffer);
  view.setUint32(4, 2, true);
  view.setUint32(8, bytes.length, true);
  view.setUint32(12, padded, true);
  view.setUint32(16, 0x4e4f534a, true);
  bytes.set(json, 20);
  bytes.fill(0x20, 20 + json.length);
  try {
    const request = new Request("https://api.example/api/v1/admin/catalog/products/" + productId + "/assets/upload?kind=model3d&filename=device.glb", {
      method: "POST",
      headers: { origin, authorization: "Bearer " + token, "content-type": "model/gltf-binary" },
      body: bytes,
    });
    const response = await handleRequest(request, env);
    const body = await response.json();
    assert.equal(response.status, 201);
    assert.equal(body.data.model_format, "glb");
    assert.equal(body.data.file_size_bytes, bytes.length);
    assert.match(body.data.storage_key, new RegExp("^products/" + productId + "/models/"));
    const uploadCall = calls.find((call) => call.path.endsWith("/functions/v1/nova-product-assets/upload"));
    assert.ok(uploadCall);
    assert.equal(uploadCall.method, "POST");
    assert.equal(uploadCall.headers.authorization, "Bearer " + token);
    assert.equal(uploadCall.headers["content-type"], "model/gltf-binary");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin saves an externally hosted 3D model with required provenance", async () => {
  let saved = null;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: productId, name: "Product" }]);
    if (url.pathname.endsWith("/rest/v1/product_3d_models")) {
      saved = JSON.parse(init.body);
      return Response.json([{ ...saved, id: "44444444-4444-4444-8444-444444444444", updated_at: "2026-12-29T00:00:00Z" }]);
    }
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products/" + productId + "/assets/model", "PATCH", {
      external_url: "https://cdn.example/device.glb",
      source_url: "https://author.example/device",
      license: "CC BY 4.0",
      accuracy: "exact",
      model_format: "glb",
      verification_status: "pending",
    }), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(saved.external_url, "https://cdn.example/device.glb");
    assert.equal(saved.product_id, productId);
    assert.equal(body.data.url, "https://cdn.example/device.glb");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin can attach image provenance metadata without prematurely publishing it", async () => {
  let patch = null;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: userId });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/product_media")) {
      patch = JSON.parse(init.body);
      return Response.json([{ id: "33333333-3333-4333-8333-333333333333", product_id: productId, ...patch }]);
    }
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products/" + productId + "/assets/media/33333333-3333-4333-8333-333333333333", "PATCH", {
      verification_status: "pending",
      source_url: "https://source.example/photo",
    }), env);
    assert.equal(response.status, 200);
    assert.equal(patch.verification_status, "pending");
    assert.equal(patch.source_url, "https://source.example/photo");
  } finally { globalThis.fetch = originalFetch; }
});
