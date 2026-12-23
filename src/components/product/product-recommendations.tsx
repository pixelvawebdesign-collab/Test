"use client";

import { useEffect, useMemo } from "react";
import type { Product } from "@/types/product";
import { products } from "@/data/products";
import { compatibilityRecords, deviceModels } from "@/data/device-compatibility";
import { compatibilityRelationLabels, getExactDeviceForProduct, getVerifiedCompatibilityRecords } from "@/lib/device-compatibility";
import { useStore } from "@/components/store/store-provider";
import { ProductCard } from "./product-card";
import { MotionSection } from "@/components/motion/motion-reveal";
import styles from "./product-recommendations.module.css";

export function RecentlyViewedProducts({ excludeId }: { excludeId?: string } = {}) {
  const { recentlyViewedIds, isReady } = useStore();

  const recent = useMemo(
    () => recentlyViewedIds
      .filter((id) => id !== excludeId)
      .map((id) => products.find((item) => item.id === id))
      .filter((item): item is Product => item !== undefined),
    [excludeId, recentlyViewedIds],
  );

  if (!isReady || recent.length === 0) return null;

  return (
    <MotionSection className={styles.recentSection} aria-labelledby="recently-viewed-title">
      <div className={styles.heading}>
        <div>
          <p className={styles.kicker}>YOUR JOURNEY / RECENTLY VIEWED</p>
          <h2 id="recently-viewed-title">بازدیدهای اخیر شما</h2>
        </div>
        <span>ذخیره‌شده فقط در همین مرورگر</span>
      </div>
      <div className={styles.grid}>
        {recent.map((item) => <ProductCard key={item.id} product={item} />)}
      </div>
    </MotionSection>
  );
}

export function ProductRecommendations({ product }: { product: Product }) {
  const { recordViewedProduct } = useStore();

  useEffect(() => {
    recordViewedProduct(product.id);
  }, [product.id, recordViewedProduct]);

  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 4);

  const exactDevice = getExactDeviceForProduct(product, deviceModels);
  const verifiedAccessoryRecords = exactDevice ? getVerifiedCompatibilityRecords(exactDevice.id, compatibilityRecords) : [];
  const verifiedAccessories = verifiedAccessoryRecords
    .map((record) => ({ record, product: products.find((item) => item.id === record.productId) }))
    .filter((item): item is { record: typeof verifiedAccessoryRecords[number]; product: Product } => Boolean(item.product));
  const verifiedDeviceMatches = compatibilityRecords
    .filter((record) => record.productId === product.id && record.status === "verified")
    .map((record) => ({ record, device: deviceModels.find((item) => item.id === record.deviceId) }))
    .filter((item): item is { record: typeof compatibilityRecords[number]; device: (typeof deviceModels)[number] } => Boolean(item.device));

  return (
    <div className={styles.recommendations}>
      {related.length > 0 ? (
        <section aria-labelledby="related-products-title">
          <div className={styles.heading}>
            <div>
              <p className={styles.kicker}>DISCOVER / RELATED</p>
              <h2 id="related-products-title">محصولات هم‌دسته</h2>
            </div>
            <span>بر اساس دسته‌بندی</span>
          </div>
          <div className={styles.grid}>
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ) : null}

      {verifiedAccessories.length > 0 ? (
        <section aria-labelledby="compatible-accessories-title">
          <div className={styles.heading}>
            <div>
              <p className={styles.kicker}>MATCHED / VERIFIED</p>
              <h2 id="compatible-accessories-title">لوازم جانبی تأییدشده برای {exactDevice?.model}</h2>
            </div>
            <span>فقط تطابق مستند با مدل دقیق</span>
          </div>
          <div className={styles.grid}>
            {verifiedAccessories.map(({ record, product: accessory }) => (
              <article className={styles.compatibilityItem} key={`${record.productId}:${record.deviceId}`}>
                <ProductCard product={accessory} />
                <p className={styles.compatibilityMeta}>{compatibilityRelationLabels[record.relationType]}</p>
                {record.evidence[0] ? <a className={styles.evidenceLink} href={record.evidence[0].sourceUrl} target="_blank" rel="noreferrer">منبع رسمی تأیید سازگاری ↗</a> : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {verifiedDeviceMatches.length > 0 ? (
        <section aria-labelledby="compatible-devices-title">
          <div className={styles.heading}>
            <div>
              <p className={styles.kicker}>MATCHED / VERIFIED DEVICES</p>
              <h2 id="compatible-devices-title">دستگاه‌های سازگار تأییدشده</h2>
            </div>
            <span>مدل‌های دقیق ثبت‌شده توسط سازنده</span>
          </div>
          <ul className={styles.compatibleDeviceList}>
            {verifiedDeviceMatches.map(({ record, device }) => (
              <li key={`${record.productId}:${record.deviceId}`}>
                <div><strong>{device.manufacturer} {device.model}</strong><span>{compatibilityRelationLabels[record.relationType]}</span></div>
                <a href={record.evidence[0]?.sourceUrl ?? device.sourceUrl} target="_blank" rel="noreferrer">مشاهده مدرک سازگاری ↗</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <RecentlyViewedProducts excludeId={product.id} />
    </div>
  );
}
