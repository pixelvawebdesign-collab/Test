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

  it("matches Persian and Arabic-Indic digits to Latin product specifications", () => {
    expect(normalizeSearchText("شارژر ۶۵ وات")).toBe("شارژر 65 وات");
    expect(normalizeSearchText("شارژر ٦٥ وات")).toBe("شارژر 65 وات");
    expect(normalizeSearchText("USB-C 100W")).toBe("usb-c 100w");
  });

  it("treats zero-width joiners and non-joiners as optional inside compound product terms", () => {
    const canonical = normalizeSearchText("پاوربانک");
    expect(normalizeSearchText("پاور‌بانک")).toBe(canonical);
    expect(normalizeSearchText("پاور‍بانک")).toBe(canonical);
  });

  it("removes Arabic diacritics and tatweel without changing the word", () => {
    expect(normalizeSearchText("مُـحافِظ")).toBe("محافظ");
  });

  it("normalizes common Arabic alef and taa marbuta variants", () => {
    expect(normalizeSearchText("إلكترونية وآلة")).toBe("الکترونیه واله");
  });
});
