"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/account/auth-provider";
import { products as localProducts } from "@/data/products";
import { accountApi } from "@/lib/api/account";
import { ProductModelPreview } from "./product-model-preview";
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
  const auth = useAuth();
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [viewMode, setViewMode] = useState<"images" | "3d">("images");
  const [quantity, setQuantity] = useState(1);
  const [cartBusy, setCartBusy] = useState(false);
  const [cartMessage, setCartMessage] = useState<string | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [result, setResult] = useState<DetailResult | null>(null);
  const current = slug && result?.slug === slug ? result : null;
  const loading = slug === null || (Boolean(slug) && current === null);
  const error = slug === "" ? "شناسه محصول معتبر نیست." : current?.error ?? null;
  const product = current && "product" in current ? current.product : null;
  const localProduct = product ? localProducts.find((item) => item.slug === product.slug) : undefined;
  const localImages = localProduct ? Array.from(new Set([localProduct.image, ...localProduct.gallery].filter((value): value is string => typeof value === "string" && value.length > 0))).slice(0, 4) : [];
  const variants = product?.variants ?? [];
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0] ?? null;

  async function addToCart() {
    if (!auth.accessToken || !product || !selectedVariant) return;
    setCartBusy(true); setCartError(null); setCartMessage(null);
    try {
      await accountApi.addCartItem(auth.accessToken, product.id, selectedVariant.id, quantity);
      setCartMessage("محصول به سبد حساب شما اضافه شد.");
    } catch (cause) {
      setCartError(cause instanceof Error ? cause.message : "افزودن محصول به سبد انجام نشد.");
    } finally { setCartBusy(false); }
  }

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
          <section className={styles.mediaStage}>
            {product.model3d ? <div className={styles.modelSwitcher} role="group" aria-label="حالت نمایش محصول">
              <button type="button" aria-pressed={viewMode === "images"} onClick={() => setViewMode("images")}>تصاویر محصول</button>
              <button type="button" aria-pressed={viewMode === "3d"} onClick={() => setViewMode("3d")}>نمایش سه‌بعدی</button>
            </div> : null}
            {product.model3d && viewMode === "3d" ? (
              <ProductModelPreview model={{
                url: product.model3d.url,
                sourceUrl: product.model3d.sourceUrl,
                license: product.model3d.license,
                accuracy: product.model3d.accuracy,
              }} />
            ) : (
              <div className={styles.gallery}>
            {product.media.length ? product.media.map((media) => (
              <div className={styles.image} key={media.id}>
                <Image src={media.url} alt={media.alt || product.name} fill sizes="(max-width: 760px) 100vw, 50vw" unoptimized />
                {media.sourceUrl ? <a className={styles.mediaSource} href={media.sourceUrl} target="_blank" rel="noopener noreferrer">منبع تصویر ↗</a> : null}
              </div>
            )) : localImages.length ? localImages.map((url, index) => (
              <div className={styles.image} key={url}>
                <Image src={url} alt={product.name + " — نمای " + (index + 1)} fill sizes="(max-width: 760px) 100vw, 50vw" unoptimized />
                <span className={styles.localMediaNote}>رسانه موجود در فرانت‌اند</span>
              </div>
            )) : (
              <div className={styles.noImage} aria-label="برای این محصول تصویری در فرانت‌اند یا بک‌اند موجود نیست">
                <span aria-hidden="true">NOVA</span>
                <p>تصویری برای این محصول موجود نیست</p>
              </div>
            )}

              </div>
            )}
          </section>
          <div className={styles.copy}>
            <p className={styles.kicker}>{product.brand} / {product.category}</p>
            <h1>{product.name}</h1>
            {product.modelName ? <p className={styles.model}>{product.modelName}</p> : null}
            {product.description ? <p className={styles.description}>{product.description}</p> : null}
            {product.specifications.length ? (
              <section className={styles.specifications} aria-labelledby="product-specifications-title">
                <div className={styles.specHeading}><h2 id="product-specifications-title">مشخصات فنی</h2><span>{product.specifications.length.toLocaleString("fa-IR")} ویژگی ثبت‌شده</span></div>
                <dl>
                  {product.specifications.map((spec) => <div key={spec.id}><dt>{spec.name}</dt><dd>{spec.value}{spec.unit ? " " + spec.unit : ""}</dd></div>)}
                </dl>
              </section>
            ) : null}
            {product.sku ? <p className={styles.sku}>SKU: {product.sku}</p> : null}
            {product.sourceUrl ? <a className={styles.sourceLink} href={product.sourceUrl} target="_blank" rel="noopener noreferrer">منبع رسمی اطلاعات محصول ↗</a> : <p className={styles.sku}>منبع اطلاعات محصول هنوز ثبت نشده است.</p>}
            {variants.length ? (
              <section className={styles.cartPanel} aria-label="افزودن به سبد خرید">
                <label className={styles.variantField}>انتخاب گونه محصول
                  <select value={selectedVariant?.id ?? ""} onChange={(event) => setSelectedVariantId(event.target.value)}>
                    {variants.map((variant) => <option value={variant.id} key={variant.id}>{variant.title} · {variant.sku}</option>)}
                  </select>
                </label>
                <label className={styles.variantField}>تعداد
                  <input type="number" min={1} max={99} value={quantity} onChange={(event) => setQuantity(Math.min(99, Math.max(1, Number(event.target.value) || 1)))} />
                </label>
                {!auth.isReady ? (
                  <p className={styles.status} role="status">در حال بررسی نشست حساب…</p>
                ) : auth.user ? (
                  <button className={styles.addButton} type="button" disabled={cartBusy || !selectedVariant} onClick={() => void addToCart()}>
                    {cartBusy ? "در حال افزودن…" : "افزودن به سبد حساب"}
                  </button>
                ) : (
                  <Link className={styles.addButton} href="/account/login">برای افزودن به سبد وارد شوید</Link>
                )}
                {cartError ? <p className={styles.cartError} role="alert">{cartError}</p> : null}
                {cartMessage ? <p className={styles.cartSuccess} role="status">{cartMessage} <Link href="/account/cart">مشاهده سبد</Link></p> : null}
              </section>
            ) : (
              <div className={styles.notice}>برای این محصول هنوز گونه فعال و قابل سفارش ثبت نشده است.</div>
            )}
            <div className={styles.notice}>
              قیمت نهایی و موجودی هنگام ثبت سفارش از داده‌های معتبر سمت سرور محاسبه می‌شوند.
            </div>
          </div>
        </article>
      ) : null}
    </main>
  );
}
