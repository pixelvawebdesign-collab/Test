import { describe, expect, it } from "vitest";
import { deviceModels } from "@/data/device-compatibility";
import { groupDeviceModels } from "./device-model-groups";

describe("groupDeviceModels", () => {
  it("keeps every exact device model exactly once", () => {
    const groups = groupDeviceModels(deviceModels);
    const groupedIds = groups.flatMap((group) => group.models.map((model) => model.id));

    expect(groupedIds).toHaveLength(deviceModels.length);
    expect(new Set(groupedIds).size).toBe(deviceModels.length);
    expect(new Set(groupedIds)).toEqual(new Set(deviceModels.map((model) => model.id)));
  });

  it("groups models by device type and manufacturer", () => {
    const groups = groupDeviceModels(deviceModels);
    const applePhoneGroup = groups.find((group) => group.id === "smartphone:Apple");
    const appleTabletGroup = groups.find((group) => group.id === "tablet:Apple");
    const samsungPhoneGroup = groups.find((group) => group.id === "smartphone:Samsung");

    expect(applePhoneGroup?.models.map((model) => model.id).sort()).toEqual([
      "apple-iphone-11-pro-max",
      "apple-iphone-16-pro",
      "apple-iphone-16-pro-max",
      "apple-iphone-18-pro",
      "apple-iphone-18-pro-max",
    ].sort());
    expect(appleTabletGroup?.models.map((model) => model.id)).toEqual(["apple-ipad-pro-11-m5", "apple-ipad-pro-13-m5"]);
    expect(samsungPhoneGroup?.models.map((model) => model.id).sort()).toEqual([
      "samsung-galaxy-s25-ultra",
      "samsung-galaxy-s26",
      "samsung-galaxy-s26-plus",
      "samsung-galaxy-s26-ultra",
      "samsung-galaxy-z-fold8",
    ].sort());
  });

  it("does not create empty groups", () => {
    expect(groupDeviceModels(deviceModels).every((group) => group.models.length > 0)).toBe(true);
  });
});
