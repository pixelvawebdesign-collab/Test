import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import Link from "next/link";
import type { Product } from "@/types/product";
import { ProductCard } from "./product-card";
import styles from "./product-archive.module.css";

export function ProductArchive({
  title,
  description,
  eyebrow,
  items,
}: {
  title: string;
  description: string;
  eyebrow: string;
  items: readonly Product[];
}) {
  return (
    <main className={styles.page}>
      <SiteHeader />

      <section className={styles.intro}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
        <span className={styles.count}>{items.length} محصول در این مجموعه</span>
      </section>

      {items.length > 0 ? (
        <section className={styles.grid} aria-label={title}>
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </section>
      ) : (
        <section className={styles.empty}>
          <span>NO PRODUCTS / 00</span>
          <h2>فعلاً محصولی در این مجموعه ثبت نشده است.</h2>
          <p>کاتالوگ اصلی را برای مشاهده سایر محصولات بررسی کنید.</p>
          <Link href="/products">رفتن به کاتالوگ</Link>
        </section>
      )}

      <SiteFooter />
    </main>
  );
}
