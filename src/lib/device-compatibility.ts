import type { AccessoryCompatibility } from "@/types/product";

/** Return only product IDs explicitly verified for this exact device model. */
export function getVerifiedCompatibleProductIds(
  deviceId: string,
  records: readonly AccessoryCompatibility[],
): ReadonlySet<string> {
  return new Set(
    records
      .filter((record) => record.deviceId === deviceId && record.status === "verified")
      .map((record) => record.productId),
  );
}
