import { describe, expect, it } from "vitest";
import {
  addNavigationItem,
  duplicateNavigationSubtree,
  moveNavigationItem,
  NavigationTreeError,
  removeNavigationSubtree,
  updateNavigationItem,
} from "./navigation-tree";
import { NOVA_DEFAULT_HEADER_CONFIG } from "./default-config";

describe("Header Studio navigation tree operations", () => {
  const base = NOVA_DEFAULT_HEADER_CONFIG.navigation;

  it("adds a unique item under a valid container", () => {
    const result = addNavigationItem(base, {
      id: "nav-child", type: "link", titleFa: "زیرشاخه", href: "/products",
      enabled: true, visibility: { mode: "all" }, parentId: "nav-categories", order: 0,
    });
    expect(result).toHaveLength(base.length + 1);
    expect(result.at(-1)?.parentId).toBe("nav-categories");
  });

  it("rejects duplicate IDs and invalid parents", () => {
    expect(() => addNavigationItem(base, base[0])).toThrow(NavigationTreeError);
    expect(() => addNavigationItem(base, {
      id: "orphan", type: "link", titleFa: "بدون والد", href: "/",
      enabled: true, visibility: { mode: "all" }, parentId: "missing", order: 0,
    })).toThrow(NavigationTreeError);
  });

  it("updates an item without allowing its persistent ID or type to change", () => {
    const result = updateNavigationItem(base, "nav-products", {
      titleFa: "محصولات", order: 4, id: "mutated",
    } as never);
    expect(result.find((item) => item.id === "nav-products")?.titleFa).toBe("محصولات");
    expect(result.some((item) => item.id === "mutated")).toBe(false);
  });

  it("moves items but prevents circular parent relationships", () => {
    const nested = addNavigationItem(base, {
      id: "nav-child", type: "dropdown", titleFa: "زیرمنو", enabled: true,
      visibility: { mode: "all" }, parentId: "nav-categories", order: 0,
    });
    expect(moveNavigationItem(nested, "nav-products", "nav-child", 1).find((item) => item.id === "nav-products")?.parentId).toBe("nav-child");
    expect(() => moveNavigationItem(nested, "nav-categories", "nav-child", 1)).toThrow(NavigationTreeError);
  });

  it("removes a complete subtree without touching unrelated items", () => {
    const nested = addNavigationItem(base, {
      id: "nav-child", type: "link", titleFa: "زیرمنو", href: "/products",
      enabled: true, visibility: { mode: "all" }, parentId: "nav-categories", order: 0,
    });
    const result = removeNavigationSubtree(nested, "nav-categories");
    expect(result.some((item) => item.id === "nav-categories" || item.id === "nav-child")).toBe(false);
    expect(result.some((item) => item.id === "nav-products")).toBe(true);
  });

  it("duplicates a subtree with remapped persistent IDs", () => {
    const nested = addNavigationItem(base, {
      id: "nav-child", type: "link", titleFa: "زیرمنو", href: "/products",
      enabled: true, visibility: { mode: "all" }, parentId: "nav-categories", order: 0,
    });
    const result = duplicateNavigationSubtree(nested, "nav-categories", (id) => `copy-${id}`);
    expect(result.some((item) => item.id === "copy-nav-categories")).toBe(true);
    expect(result.find((item) => item.id === "copy-nav-child")?.parentId).toBe("copy-nav-categories");
  });
});
