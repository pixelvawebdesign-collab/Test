"use client";

import { useEffect, useMemo } from "react";
import type { Product } from "@/types/product";
import { products } from "@/data/products";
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

  const accessories = products
    .filter((item) => item.category === "accessories" && item.id !== product.id)
    .slice(0, 4);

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

      {accessories.length > 0 ? (
        <section aria-labelledby="accessories-title">
          <div className={styles.heading}>
            <div>
              <p className={styles.kicker}>DISCOVER / ACCESSORIES</p>
              <h2 id="accessories-title">لوازم جانبی در کاتالوگ</h2>
            </div>
            <span>سازگاری باید جداگانه بررسی شود</span>
          </div>
          <p className={styles.disclaimer}>
            موارد زیر صرفاً لوازم جانبی ثبت‌شده در کاتالوگ هستند و به معنی سازگاری قطعی با این محصول نیستند.
          </p>
          <div className={styles.grid}>
            {accessories.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </section>
      ) : null}

      <RecentlyViewedProducts excludeId={product.id} />
    </div>
  );
}
