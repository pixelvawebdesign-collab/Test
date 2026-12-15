import type { Product } from "@/types/product";
import { products } from "@/data/products";
import { ProductCard } from "./product-card";
import styles from "./product-recommendations.module.css";

export function ProductRecommendations({ product }: { product: Product }) {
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
    </div>
  );
}
