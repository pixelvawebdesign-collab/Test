"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { products as localProducts } from "@/data/products";
import {
  apiCatalogRepository,
  CatalogApiError,
  type CatalogApiBrand,
  type CatalogApiCategory,
  type CatalogApiProduct,
} from "@/lib/api/catalog";
import styles from "./api-products-page.module.css";

const PAGE_SIZE = 24;

export function ApiProductsPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [products, setProducts] = useState<readonly CatalogApiProduct[]>([]);
  const [brands, setBrands] = useState<readonly CatalogApiBrand[]>([]);
  const [categories, setCategories] = useState<readonly CatalogApiCategory[]>([]);
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("");
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      apiCatalogRepository.listBrands(controller.signal),
      apiCatalogRepository.listCategories(controller.signal),
    ]).then(([nextBrands, nextCategories]) => {
      if (controller.signal.aborted) return;
      setBrands(nextBrands);
      setCategories(nextCategories);
    }).catch(() => {
      // The product list remains usable if optional filter metadata is unavailable.
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);

      void apiCatalogRepository
        .list({ page, pageSize: PAGE_SIZE, search: query, brand: brand || undefined, category: category || undefined }, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setProducts(result.items);
          setTotalItems(result.totalItems);
          setTotalPages(result.totalPages);
        })
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setProducts([]);
          setTotalItems(0);
          setTotalPages(0);
          setError(
            cause instanceof CatalogApiError
              ? cause.message
              : "دریافت کاتالوگ با خطا مواجه شد. دوباره تلاش کنید.",
          );
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, query ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [brand, category, page, query, retry]);

  function updateSearch(value: string) {
    setQuery(value);
    setPage(0);
  }

  function updateBrand(value: string) {
    setBrand(value);
    setPage(0);
  }

  function updateCategory(value: string) {
    setCategory(value);
    setPage(0);
  }

  return (
    <main className={styles.page}>
      <section className={styles.intro}>
        <p className={styles.kicker}>NOVA / LIVE CATALOG</p>
        <div className={styles.heading}>
          <div>
            <h1>کاتالوگ <span>منتشرشده.</span></h1>
            <p>اطلاعات این فهرست مستقیماً از API رسمی NOVA دریافت می‌شود. فقط محصولاتی نمایش داده می‌شوند که در پایگاه داده منتشر شده‌اند.</p>
          </div>
          <div className={styles.count} aria-live="polite">
            <strong>{loading ? "—" : totalItems.toLocaleString("fa-IR")}</strong>
            <span>محصول منتشرشده</span>
          </div>
        </div>
        <label className={styles.search}>
          <span>جست‌وجو در کاتالوگ</span>
          <input
            type="search"
            value={query}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="نام محصول، برند یا مدل..."
            maxLength={100}
          />
        </label>
        <div className={styles.filters}>
          <label>
            <span>برند</span>
            <select value={brand} onChange={(event) => updateBrand(event.target.value)}>
              <option value="">همه برندها</option>
              {brands.map((item) => <option value={item.name} key={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>
            <span>دسته‌بندی</span>
            <select value={category} onChange={(event) => updateCategory(event.target.value)}>
              <option value="">همه دسته‌بندی‌ها</option>
              {categories.map((item) => <option value={item.slug} key={item.id}>{item.name}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className={styles.results} aria-label="نتایج کاتالوگ زنده" aria-busy={loading}>
        {loading ? (
          <p className={styles.status} role="status">در حال دریافت اطلاعات از NOVA API…</p>
        ) : error ? (
          <div className={styles.message} role="alert">
            <h2>ارتباط با کاتالوگ برقرار نشد</h2>
            <p>{error}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)}>تلاش دوباره</button>
          </div>
        ) : products.length === 0 ? (
          <div className={styles.message} role="status">
            <span className={styles.emptyMark} aria-hidden="true">◇</span>
            <h2>{query ? "نتیجه‌ای پیدا نشد" : "هنوز محصولی منتشر نشده است"}</h2>
            <p>
              {query
                ? "عبارت جست‌وجو را تغییر دهید یا آن را پاک کنید."
                : "به‌محض انتشار محصولات تأییدشده در پایگاه داده، این بخش به‌صورت خودکار به‌روزرسانی می‌شود."}
            </p>
            {query ? <button type="button" onClick={() => updateSearch("")}>پاک‌کردن جست‌وجو</button> : null}
          </div>
        ) : (
          <>
            <div className={styles.grid}>
              {products.map((product) => {
                const localProduct = localProducts.find((item) => item.slug === product.slug);
                const image = product.media[0];
                const imageUrl = image?.url ?? localProduct?.image ?? localProduct?.gallery?.[0] ?? null;
                return (
                  <article className={styles.card} key={product.id}>
                    <div className={styles.visual}>
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={image?.alt || product.name}
                          fill
                          sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw"
                          unoptimized
                        />
                      ) : <span aria-hidden="true">NOVA</span>}
                    </div>
                    <div className={styles.details}>
                      <p className={styles.meta}>{product.brand} <span>·</span> {product.category}</p>
                      <h2><Link href={`/products/view?slug=${encodeURIComponent(product.slug)}`}>{product.name}</Link></h2>
                      {product.modelName ? <p className={styles.model}>{product.modelName}</p> : null}
                      {product.description ? <p className={styles.description}>{product.description}</p> : null}
                      {product.specifications.length ? (
                        <ul className={styles.specPreview}>
                          {product.specifications.slice(0, 3).map((spec) => <li key={spec.id}><span>{spec.name}</span><strong>{spec.value}</strong></li>)}
                        </ul>
                      ) : null}
                      {product.sku ? <p className={styles.sku}>SKU: {product.sku}</p> : null}
                    </div>
                  </article>
                );
              })}
            </div>
            {totalPages > 1 ? (
              <nav className={styles.pagination} aria-label="صفحه‌های کاتالوگ">
                <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((value) => value - 1)}>قبلی</button>
                <span>صفحه {page + 1} از {totalPages}</span>
                <button type="button" disabled={page + 1 >= totalPages || loading} onClick={() => setPage((value) => value + 1)}>بعدی</button>
              </nav>
            ) : null}
          </>
        )}
      </section>
      <p className={styles.footnote}>قیمت، موجودی، امتیاز و تخفیف تا زمانی که داده معتبر آن‌ها در API ثبت نشده باشد نمایش داده نمی‌شوند.</p>
    </main>
  );
}
