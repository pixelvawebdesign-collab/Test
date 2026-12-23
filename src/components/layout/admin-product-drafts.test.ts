import { describe, expect, it } from "vitest";
import { isHttpsSourceUrl, parseAdminProductDrafts } from "./admin-product-drafts";

describe("admin product drafts", () => {
  it("accepts only structurally valid drafts with HTTPS source evidence", () => {
    const snapshot = JSON.stringify([
      {
        id: "draft-1",
        name: "Charger sample",
        brand: "Anker",
        model: "Prime 67W",
        category: "accessories",
        sourceUrl: "https://www.anker.com/products/prime-67w",
        createdAt: "2026-12-23T12:00:00.000Z",
      },
      {
        id: "draft-2",
        name: "Unsafe source",
        brand: "Unknown",
        model: "X",
        category: "accessories",
        sourceUrl: "http://example.com/product",
        createdAt: "2026-12-23T12:00:00.000Z",
      },
      { id: "broken" },
    ]);

    expect(parseAdminProductDrafts(snapshot)).toEqual([
      {
        id: "draft-1",
        name: "Charger sample",
        brand: "Anker",
        model: "Prime 67W",
        category: "accessories",
        sourceUrl: "https://www.anker.com/products/prime-67w",
        createdAt: "2026-12-23T12:00:00.000Z",
      },
    ]);
  });

  it("returns an empty list for malformed or non-array storage", () => {
    expect(parseAdminProductDrafts("{")).toEqual([]);
    expect(parseAdminProductDrafts(JSON.stringify({ id: "draft-1" }))).toEqual([]);
  });

  it("requires HTTPS and rejects unsafe or malformed source URLs", () => {
    expect(isHttpsSourceUrl("https://manufacturer.example/product")).toBe(true);
    expect(isHttpsSourceUrl("http://manufacturer.example/product")).toBe(false);
    expect(isHttpsSourceUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsSourceUrl("not a url")).toBe(false);
  });
});
