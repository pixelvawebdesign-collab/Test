"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { apiCatalogRepository, CatalogApiError, type CatalogApiProduct } from "@/lib/api/catalog";
import styles from "./api-product-detail-page.module.css";

type DetailResult =
  | { slug: string; product: CatalogApiProduct; error?: never }
  | { slug: string; product?: never; error: string };

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getSlugFromLocation(): string | null {
  const value = new URLSearchParams(window.location.search).get("slug");
  return value && /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/.test(value) ? value : "";
}

export function ApiProductDetailPage() {
  const slug = useSyncExternalStore(subscribeToLocation, getSlugFromLocation, () => null);
  const [result, setResult] = useState<DetailResult | null>(null);
  const current = slug && result?.slug === slug ? result : null;
  const loading = slug === null || (Boolean(slug) && current === null);
  const error = slug === "" ? "شناسه محصول معتبر نیست." : current?.error ?? null;
  const product = current && "product" in current ? current.product : null;

  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();
    void apiCatalogRepository
      .getBySlug(slug, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult({ slug, product: value });
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setResult({
          slug,
          error: cause instanceof CatalogApiError
            ? cause.message
            : "دریافت جزئیات محصول با خطا مواجه شد.",
        });
      });

    return () => controller.abort();
  }, [slug]);

  return (
    <main className={styles.page}>
      <Link className={styles.back} href="/products">← بازگشت به کاتالوگ</Link>
      {loading ? (
        <p className={styles.status} role="status">در حال دریافت جزئیات محصول…</p>
      ) : error ? (
        <section className={styles.message} role="alert">
          <h1>جزئیات محصول در دسترس نیست</h1>
          <p>{error}</p>
          <Link href="/products">بازگشت به کاتالوگ</Link>
        </section>
      ) : product ? (
        <article className={styles.product}>
          <div className={styles.gallery}>
            {product.media.length ? product.media.map((media) => (
              <div className={styles.image} key={media.id}>
                <Image src={media.url} alt={media.alt || product.name} fill sizes="(max-width: 760px) 100vw, 50vw" unoptimized />
              </div>
            )) : (
              <div className={styles.noImage} aria-label="تصویر تأییدشده‌ای برای این محصول ثبت نشده است">
                <span aria-hidden="true">NOVA</span>
                <p>تصویر تأییدشده‌ای ثبت نشده است</p>
              </div>
            )}
          </div>
          <div className={styles.copy}>
            <p className={styles.kicker}>{product.brand} / {product.category}</p>
            <h1>{product.name}</h1>
            {product.modelName ? <p className={styles.model}>{product.modelName}</p> : null}
            {product.description ? <p className={styles.description}>{product.description}</p> : null}
            {product.sku ? <p className={styles.sku}>SKU: {product.sku}</p> : null}
            <div className={styles.notice}>
              قیمت، موجودی و مشخصات تکمیلی فقط پس از ثبت و تأیید داده معتبر نمایش داده می‌شوند.
            </div>
          </div>
        </article>
      ) : null}
    </main>
  );
}
