import Link from "next/link";
import type { Product } from "@/types/product";
import { categoryLabels } from "@/data/products";
import { ProductVisual } from "./product-visual";
import { ProductQuickActions } from "@/components/store/product-quick-actions";
import styles from "./product-card.module.css";

export function ProductCard({ product }: { product: Product }) {
  const highlights = product.specifications.slice(0, 2);

  return (
    <article className={styles.card}>
      <Link
        className={styles.productLink}
        href={`/products/${product.slug}`}
        aria-label={`مشاهده جزئیات ${product.name}`}
      >
        <ProductVisual product={product} />
        <div className={styles.meta}>
          <div className={styles.eyebrow}>
            <span>{product.brand}</span>
            <span>{categoryLabels[product.category]}</span>
          </div>
          <h2>{product.name}</h2>
          <p>{product.summary}</p>
          {highlights.length > 0 ? (
            <ul className={styles.highlights}>
              {highlights.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <span className={styles.pending}>مشخصات تأییدشده در حال تکمیل</span>
          )}
          <div className={styles.bottom}>
            <span>قیمت هنوز ثبت نشده</span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </div>
        </div>
      </Link>
      <ProductQuickActions product={product} />
    </article>
  );
}
