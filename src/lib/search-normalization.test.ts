import { describe, expect, it } from "vitest";
import { normalizeSearchText } from "./search-normalization";

describe("normalizeSearchText", () => {
  it("normalizes Arabic yeh and kaf to Persian characters", () => {
    expect(normalizeSearchText("ي ك")).toBe("ی ک");
  });

  it("normalizes mixed-script product queries consistently", () => {
    expect(normalizeSearchText("گوشي كیف")).toBe("گوشی کیف");
    expect(normalizeSearchText("گوشی کیف")).toBe("گوشی کیف");
  });

  it("normalizes compatibility characters and repeated whitespace", () => {
    expect(normalizeSearchText("  ＮＯＶＡ   گوشی  ")).toBe("nova گوشی");
  });
});
