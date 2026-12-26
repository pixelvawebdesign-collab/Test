"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiCatalogRepository, CatalogApiError, type CatalogApiProduct } from "@/lib/api/catalog";
import styles from "./api-product-detail-page.module.css";

export function ApiProductDetailPage() {
  const [slug, setSlug] = useState<string | null>(null);
  const [product, setProduct] = useState<CatalogApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("slug");
    setSlug(value && /^[a-z0-9](?:[a-z0-9-]{0,118}[a-z0-9])?$/.test(value) ? value : "");
  }, []);

  useEffect(() => {
    if (slug === null) return;
    if (!slug) {
      setLoading(false);
      setError("شناسه محصول معتبر نیست.");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    void apiCatalogRepository
      .getBySlug(slug, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setProduct(result);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setProduct(null);
        setError(
          cause instanceof CatalogApiError
            ? cause.message
            : "دریافت جزئیات محصول با خطا مواجه شد.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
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
