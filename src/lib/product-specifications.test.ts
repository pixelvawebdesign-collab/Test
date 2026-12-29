import { describe, expect, it } from "vitest";
import type { ProductSpecification } from "@/types/product";
import { groupProductSpecifications } from "./product-specifications";

const spec = (label: string, value = "ثبت‌شده") => ({ label, value });

describe("groupProductSpecifications", () => {
  it("groups smartphone specifications using their actual labels", () => {
    const input: ProductSpecification[] = [
      spec("نمایشگر"),
      spec("تراشه"),
      spec("دوربین اصلی"),
      spec("باتری"),
      spec("مقاومت بدنه"),
    ];

    const groups = groupProductSpecifications("smartphones", input);

    expect(groups.map((group) => group.id)).toEqual([
      "display",
      "performance",
      "camera",
      "battery",
      "design",
    ]);
    expect(groups[0]?.items).toEqual([input[0]]);
    expect(groups[1]?.items).toEqual([input[1]]);
    expect(groups[2]?.items).toEqual([input[2]]);
    expect(groups[3]?.items).toEqual([input[3]]);
    expect(groups[4]?.items).toEqual([input[4]]);
  });

  it("uses smartwatch-specific health and sensor groups", () => {
    const input = [
      spec("نمایشگر"),
      spec("سلامت و تناسب اندام"),
      spec("حسگر ضربان قلب"),
      spec("باتری"),
    ];

    const groups = groupProductSpecifications("smartwatches", input);

    expect(groups.map((group) => group.id)).toEqual([
      "display",
      "health",
      "sensors",
      "battery",
    ]);
  });

  it("uses audio-specific sound, noise, microphone and control groups", () => {
    const input = [
      spec("درایور صوتی"),
      spec("حذف نویز فعال ANC"),
      spec("میکروفون"),
      spec("کنترل لمسی"),
    ];

    const groups = groupProductSpecifications("audio", input);

    expect(groups.map((group) => group.id)).toEqual([
      "audio",
      "noise",
      "microphones",
      "controls",
    ]);
  });

  it("keeps every unmatched accessory specification in one final other group", () => {
    const input = [spec("رنگ بسته‌بندی"), spec("شکل ظاهری"), spec("مورد ناشناخته")];

    const groups = groupProductSpecifications("accessories", input);

    expect(groups.map((group) => group.id)).toEqual(["other"]);
    expect(groups[0]?.items).toEqual(input);
  });

  it("omits empty groups and returns no group for empty input", () => {
    expect(groupProductSpecifications("smartphones", [])).toEqual([]);
  });

  it("preserves input order within each group and does not duplicate records", () => {
    const input = [
      spec("باتری", "۵۰۰۰ میلی‌آمپر ساعت"),
      spec("شارژ", "۶۷ وات"),
      spec("ظرفیت باتری", "۵۰۰۰ میلی‌آمپر ساعت"),
      spec("شارژ بی‌سیم", "پشتیبانی ثبت‌شده"),
    ];

    const groups = groupProductSpecifications("smartphones", input);

    expect(groups.map((group) => group.id)).toEqual(["battery", "charging"]);
    expect(groups[0]?.items).toEqual([input[0], input[2]]);
    expect(groups[1]?.items).toEqual([input[1], input[3]]);
    expect(groups.flatMap((group) => group.items)).toHaveLength(input.length);
  });
});
