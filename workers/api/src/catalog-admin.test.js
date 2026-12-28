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
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(false);
    throw new Error("unexpected request");
  };
  try {
    const response = await handleRequest(route("/products"), env);
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, "FORBIDDEN");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog manager can list draft products only after permission check", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push(url.pathname);
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: "22222222-2222-4222-8222-222222222222", publication_status: "draft" }]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products"), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.data.items[0].publication_status, "draft");
    assert.ok(calls.indexOf("/auth/v1/user") < calls.indexOf("/rest/v1/rpc/has_admin_permission"));
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog product creation always creates an unpublished draft with a traceable HTTPS source", async () => {
  const calls = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input)); calls.push({ path: url.pathname, method: init?.method || "GET", body: init?.body });
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: "22222222-2222-4222-8222-222222222222", publication_status: "draft" }]);
    throw new Error("unexpected request " + url.pathname);
  };
  try {
    const response = await handleRequest(route("/products", "POST", {
      slug: "nova-case-a",
      name: "قاب آزمایشی",
      brand: "Brand",
      category: "case",
      source_url: "https://manufacturer.example/product",
    }), env);
    assert.equal(response.status, 201);
    const insert = calls.find((call) => call.path.endsWith("/rest/v1/products"));
    assert.equal(JSON.parse(insert.body).publication_status, "draft");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin refuses publication until verified media, price and inventory workflow exists", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    throw new Error("unexpected database write");
  };
  try {
    const response = await handleRequest(route("/products/22222222-2222-4222-8222-222222222222", "PATCH", { publication_status: "published" }), env);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
  } finally { globalThis.fetch = originalFetch; }
});

test("catalog admin validates source URLs and refuses insecure or local sources", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    throw new Error("invalid source should fail before database write");
  };
  try {
    const response = await handleRequest(route("/products", "POST", {
      slug: "bad-source",
      name: "Product",
      brand: "Brand",
      category: "case",
      source_url: "http://localhost/private",
    }), env);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, "VALIDATION_FAILED");
  } finally { globalThis.fetch = originalFetch; }
});
\n
test("physical catalog media upload rejects invalid file signatures before storage", async () => {
  const form = new FormData();
  form.set("product_id", "22222222-2222-4222-8222-222222222222");
  form.set("alt_text", "تصویر محصول");
  form.set("source_url", "https://manufacturer.example/image");
  form.set("license_name", "Manufacturer permission");
  form.set("file", new File(["not an image"], "fake.png", { type: "image/png" }));
  let storageCalls = 0;
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(true);
    if (url.pathname.endsWith("/rest/v1/products")) return Response.json([{ id: "22222222-2222-4222-8222-222222222222", publication_status: "draft" }]);
    if (url.pathname.includes("/storage/v1/object/")) storageCalls++;
    throw new Error("invalid image must fail before storage");
  };
  try {
    const response = await handleRequest(new Request("https://api.example/api/v1/admin/catalog/media", {
      method: "POST", headers: { origin, authorization: "Bearer " + token }, body: form,
    }), env);
    assert.equal(response.status, 415);
    assert.equal(storageCalls, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("physical catalog media upload is denied to users without media permission", async () => {
  const form = new FormData();
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/auth/v1/user")) return Response.json({ id: "11111111-1111-4111-8111-111111111111" });
    if (url.pathname.endsWith("/rpc/has_admin_permission")) return Response.json(false);
    throw new Error("storage must not be touched");
  };
  try {
    const response = await handleRequest(new Request("https://api.example/api/v1/admin/catalog/media", {
      method: "POST", headers: { origin, authorization: "Bearer " + token }, body: form,
    }), env);
    assert.equal(response.status, 403);
  } finally { globalThis.fetch = originalFetch; }
});
