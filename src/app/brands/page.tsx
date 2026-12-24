import type { Metadata } from "next";
import Link from "next/link";
import { brandLabels, products } from "@/data/products";
import { getBrandForSlug, getPublishedBrandSlugs } from "@/lib/brand-routing";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "برندها — NOVA",
  description: "فهرست برندهایی که محصولات آن‌ها در کاتالوگ محلی NOVA ثبت شده‌اند.",
};

export default function BrandsPage() {
  const brands = getPublishedBrandSlugs(products).flatMap((slug) => {
    const brand = getBrandForSlug(slug);
    if (!brand) return [];

    return [{
      slug,
      brand,
      productCount: products.filter((product) => product.brand === brand).length,
    }];
  });

  return (
    <main className={styles.page}>
      <section className={styles.intro} aria-labelledby="brands-title">
        <p className={styles.kicker}>DISCOVER / BRANDS</p>
        <h1 id="brands-title">برندهای <span>NOVA</span></h1>
        <p>فقط برندهایی در این فهرست نمایش داده می‌شوند که دست‌کم یک محصول نام‌دار در کاتالوگ فعلی دارند.</p>
        <span className={styles.count}>{brands.length.toLocaleString("fa-IR")} برند در کاتالوگ</span>
      </section>

      <section className={styles.grid} aria-label="فهرست برندهای دارای محصول">
        {brands.map(({ slug, brand, productCount }) => (
          <Link className={styles.brandCard} href={`/brands/${slug}`} key={slug}>
            <span className={styles.mark} aria-hidden="true">{brand.slice(0, 1)}</span>
            <span className={styles.details}>
              <strong>{brandLabels[brand]}</strong>
              <small>{productCount.toLocaleString("fa-IR")} محصول ثبت‌شده</small>
            </span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </Link>
        ))}
      </section>
    </main>
  );
}
