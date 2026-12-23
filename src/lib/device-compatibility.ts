import type { AccessoryCompatibility, CompatibilityRelationType } from "@/types/product";

export const compatibilityRelationLabels: Record<CompatibilityRelationType, string> = {
  "physical-fit": "فیت فیزیکی تأییدشده",
  "charging-protocol": "سازگاری شارژ تأییدشده",
  "input-accessory": "لوازم ورودی اختصاصی",
  "device-specific-kit": "کیت اختصاصی دستگاه",
};

/** Return full verified records for one exact device so the UI can show relation type and evidence. */
export function getVerifiedCompatibilityRecords(
  deviceId: string,
  records: readonly AccessoryCompatibility[],
): readonly AccessoryCompatibility[] {
  return records.filter((record) => record.deviceId === deviceId && record.status === "verified");
}

/** Return only product IDs explicitly verified for this exact device model. */
export function getVerifiedCompatibleProductIds(
  deviceId: string,
  records: readonly AccessoryCompatibility[],
): ReadonlySet<string> {
  return new Set(getVerifiedCompatibilityRecords(deviceId, records).map((record) => record.productId));
}
