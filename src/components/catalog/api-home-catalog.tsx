"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { products as localProducts } from "@/data/products";
import {
  apiCatalogRepository,
  type CatalogApiBrand,
  type CatalogApiCategory,
  type CatalogApiProduct,
} from "@/lib/api/catalog";
import styles from "./api-home-catalog.module.css";

type CatalogState = "loading" | "ready" | "error";

export function ApiHomeCatalog() {
  const [products, setProducts] = useState<readonly CatalogApiProduct[]>([]);
  const [brands, setBrands] = useState<readonly CatalogApiBrand[]>([]);
  const [categories, setCategories] = useState<readonly CatalogApiCategory[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<CatalogState>("loading");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      apiCatalogRepository.list({ page: 0, pageSize: 8 }, controller.signal),
      apiCatalogRepository.listBrands(controller.signal).catch(() => []),
      apiCatalogRepository.listCategories(controller.signal).catch(() => []),
    ]).then(([catalog, nextBrands, nextCategories]) => {
      if (controller.signal.aborted) return;
      setProducts(catalog.items);
      setTotal(catalog.totalItems);
      setBrands(nextBrands);
      setCategories(nextCategories);
      setState("ready");
    }).catch(() => {
      if (!controller.signal.aborted) {
        setProducts([]);
        setTotal(0);
        setState("error");
      }
    });
    return () => controller.abort();
  }, [retry]);

  return (
    <>
      <section className={styles.section} id="live-categories" aria-labelledby="live-categories-title">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.kicker}>01 / LIVE CATEGORIES</p>
            <h2 id="live-categories-title">از دسته‌بندی <span>شروع کن.</span></h2>
          </div>
          <p>دسته‌ها و برندها از پایگاه داده اصلی خوانده می‌شوند و فقط موارد فعال نمایش داده می‌شوند.</p>
        </div>
        {state === "error" ? (
          <div className={styles.notice} role="status">دریافت اطلاعات دسته‌بندی ممکن نشد؛ برای دیدن کاتالوگ می‌توانید وارد صفحه محصولات شوید.</div>
        ) : categories.length ? (
          <div className={styles.categoryGrid}>
            {categories.slice(0, 8).map((category, index) => (
              <Link className={styles.categoryCard} href="/products" key={category.id}>
                <span className={styles.categoryIndex}>{String(index + 1).padStart(2, "0")}</span>
                <span className={styles.categoryName}>{category.name}</span>
                <span className={styles.categoryArrow} aria-hidden="true">↗</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className={styles.emptyMeta}>دسته‌بندی فعالی هنوز در پایگاه داده ثبت نشده است.</div>
        )}
      </section>

      <section className={`${styles.section} ${styles.featured}`} id="live-products" aria-labelledby="live-products-title" aria-busy={state === "loading"}>
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.kicker}>02 / PUBLISHED PRODUCTS</p>
            <h2 id="live-products-title">محصولات <span>منتشرشده.</span></h2>
          </div>
          <div className={styles.sectionAction}>
            <span>{state === "ready" ? total.toLocaleString("fa-IR") : "—"} محصول</span>
            <Link href="/products">تمام کاتالوگ <span aria-hidden="true">↗</span></Link>
          </div>
        </div>

        {state === "loading" ? (
          <p className={styles.stateMessage} role="status">در حال دریافت کاتالوگ از NOVA API…</p>
        ) : state === "error" ? (
          <div className={styles.stateMessage} role="alert">
            <p>ارتباط با کاتالوگ برقرار نشد.</p>
            <button type="button" onClick={() => { setState("loading"); setRetry((value) => value + 1); }}>تلاش دوباره</button>
          </div>
        ) : products.length === 0 ? (
          <div className={styles.emptyProducts} role="status">
            <span className={styles.emptyGlyph} aria-hidden="true">◇</span>
            <h3>هنوز محصولی برای انتشار تأیید نشده است.</h3>
            <p>پس از ثبت محصول واقعی، تأیید منبع و تصویر و انتشار آن در پنل مدیریت، محصول به‌صورت خودکار اینجا نمایش داده می‌شود.</p>
            <Link href="/products">رفتن به کاتالوگ کامل <span aria-hidden="true">↗</span></Link>
          </div>
        ) : (
          <div className={styles.productGrid}>
            {products.map((product) => {
              const media = product.media[0];
              const localProduct = localProducts.find((item) => item.slug === product.slug);
              const imageUrl = media?.url ?? localProduct?.image ?? localProduct?.gallery?.[0] ?? null;
              return (
                <article className={styles.productCard} key={product.id}>
                  <Link className={styles.productVisual} href={`/products/view?slug=${encodeURIComponent(product.slug)}`}>
                    {imageUrl ? (
                      <Image src={imageUrl} alt={media?.alt || product.name} fill sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw" unoptimized />
                    ) : <span className={styles.noImage}>NOVA</span>}
                  </Link>
                  <div className={styles.productInfo}>
                    <p className={styles.productMeta}>{product.brand} <span>·</span> {product.category}</p>
                    <h3><Link href={`/products/view?slug=${encodeURIComponent(product.slug)}`}>{product.name}</Link></h3>
                    {product.modelName ? <p className={styles.productModel}>{product.modelName}</p> : null}
                    <p className={styles.priceNote}>قیمت فقط پس از ثبت و تأیید در سامانه نمایش داده می‌شود.</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className={styles.section} id="live-brands" aria-labelledby="live-brands-title">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.kicker}>03 / ACTIVE BRANDS</p>
            <h2 id="live-brands-title">برندهای <span>فعال.</span></h2>
          </div>
        </div>
        {brands.length ? (
          <div className={styles.brandList}>
            {brands.map((brand) => (
              <Link href="/products" key={brand.id}>{brand.name}</Link>
            ))}
          </div>
        ) : <div className={styles.emptyMeta}>برند فعالی برای نمایش ثبت نشده است.</div>}
      </section>
    </>
  );
}
