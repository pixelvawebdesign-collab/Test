import { describe, expect, it } from "vitest";
import { NOVA_DEFAULT_HEADER_CONFIG } from "./default-config";
import {
  isSafeHeaderHref,
  normalizeHeaderConfiguration,
  parseHeaderConfiguration,
  validateHeaderConfiguration,
} from "./validation";

describe("Header Studio configuration validation", () => {
  it("accepts the baseline NOVA header configuration", () => {
    const result = validateHeaderConfiguration(NOVA_DEFAULT_HEADER_CONFIG);
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.value.schemaVersion).toBe(1);
  });

  it("rejects unsupported schema versions", () => {
    const result = validateHeaderConfiguration({
      ...NOVA_DEFAULT_HEADER_CONFIG,
      schemaVersion: 999,
    });
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.some((issue) => issue.code === "unsupported-version")).toBe(true);
  });

  it("rejects duplicate IDs across header structures", () => {
    const result = validateHeaderConfiguration({
      ...NOVA_DEFAULT_HEADER_CONFIG,
      zones: [
        ...NOVA_DEFAULT_HEADER_CONFIG.zones,
        { ...NOVA_DEFAULT_HEADER_CONFIG.zones[0], kind: "search" },
      ],
    });
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.some((issue) => issue.code === "duplicate-id")).toBe(true);
  });

  it("rejects circular navigation parent relationships", () => {
    const result = validateHeaderConfiguration({
      ...NOVA_DEFAULT_HEADER_CONFIG,
      navigation: [
        { id: "parent", type: "dropdown", titleFa: "والد", enabled: true, visibility: { mode: "all" }, parentId: "child", order: 0 },
        { id: "child", type: "link", titleFa: "فرزند", href: "/products", enabled: true, visibility: { mode: "all" }, parentId: "parent", order: 1 },
      ],
    });
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.some((issue) => issue.code === "invalid-hierarchy")).toBe(true);
  });

  it("rejects unsafe navigation destinations and unknown menu block types", () => {
    const unsafe = validateHeaderConfiguration({
      ...NOVA_DEFAULT_HEADER_CONFIG,
      navigation: [
        { id: "bad-link", type: "link", titleFa: "ناامن", href: "javascript:alert(1)", enabled: true, visibility: { mode: "all" }, parentId: null, order: 0 },
      ],
    });
    expect(unsafe.valid).toBe(false);
    if (!unsafe.valid) expect(unsafe.issues.some((issue) => issue.code === "invalid-url")).toBe(true);

    const unknownBlock = validateHeaderConfiguration({
      ...NOVA_DEFAULT_HEADER_CONFIG,
      megaMenus: [{
        ...NOVA_DEFAULT_HEADER_CONFIG.megaMenus[0],
        columns: [{
          ...NOVA_DEFAULT_HEADER_CONFIG.megaMenus[0].columns[0],
          blocks: [{ id: "unknown", type: "script", code: "alert(1)" }],
        }],
      }],
    });
    expect(unknownBlock.valid).toBe(false);
    if (!unknownBlock.valid) expect(unknownBlock.issues.some((issue) => issue.code === "unsupported-block")).toBe(true);
  });

  it("accepts only HTTPS external links and safe internal paths", () => {
    expect(isSafeHeaderHref("/products")).toBe(true);
    expect(isSafeHeaderHref("//example.com")).toBe(false);
    expect(isSafeHeaderHref("javascript:alert(1)")).toBe(false);
    expect(isSafeHeaderHref("https://example.com", true)).toBe(true);
    expect(isSafeHeaderHref("http://example.com", true)).toBe(false);
  });

  it("parses JSON defensively", () => {
    expect(parseHeaderConfiguration("{").valid).toBe(false);
    expect(parseHeaderConfiguration(JSON.stringify(NOVA_DEFAULT_HEADER_CONFIG)).valid).toBe(true);
  });

  it("normalizes enabled navigation and menu ordering without mutating input", () => {
    const source = {
      ...NOVA_DEFAULT_HEADER_CONFIG,
      navigation: [
        { ...NOVA_DEFAULT_HEADER_CONFIG.navigation[0], order: 10 },
        { ...NOVA_DEFAULT_HEADER_CONFIG.navigation[1], order: 1, enabled: false },
      ],
    };
    const normalized = normalizeHeaderConfiguration(source);
    expect(normalized.navigation).toHaveLength(1);
    expect(normalized.navigation[0].id).toBe(source.navigation[0].id);
    expect(source.navigation).toHaveLength(2);
  });
});
