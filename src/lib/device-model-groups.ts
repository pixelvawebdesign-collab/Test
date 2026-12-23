import type { DeviceModel, DeviceModelType } from "@/types/product";

export const deviceTypeLabels: Record<DeviceModelType, string> = {
  smartphone: "گوشی هوشمند",
  tablet: "تبلت",
  smartwatch: "ساعت هوشمند",
  audio: "هدفون و صوتی",
};

export interface DeviceModelGroup {
  id: string;
  label: string;
  models: readonly DeviceModel[];
}

const deviceTypeOrder: readonly DeviceModelType[] = [
  "smartphone",
  "tablet",
  "smartwatch",
  "audio",
];

/** Group exact device models by device type and manufacturer for a navigable selector. */
export function groupDeviceModels(
  models: readonly DeviceModel[],
): readonly DeviceModelGroup[] {
  return deviceTypeOrder.flatMap((deviceType) => {
    const manufacturers = [...new Set(
      models
        .filter((model) => model.deviceType === deviceType)
        .map((model) => model.manufacturer),
    )].sort((a, b) => a.localeCompare(b, "en"));

    return manufacturers.map((manufacturer) => {
      const groupedModels = models
        .filter((model) => model.deviceType === deviceType && model.manufacturer === manufacturer)
        .slice()
        .sort((a, b) => a.model.localeCompare(b.model, "en"));

      return {
        id: `${deviceType}:${manufacturer}`,
        label: `${deviceTypeLabels[deviceType]} — ${manufacturer}`,
        models: groupedModels,
      };
    });
  });
}
