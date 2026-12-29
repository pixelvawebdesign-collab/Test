import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, products, categoryLabels } from "@/data/products";
import { ProductStage } from "@/components/product/product-stage";
import { TechRevealed } from "@/components/product/tech-revealed";
import { ProductActions } from "@/components/store/product-actions";
import { formatProductPrice, getProductPriceAmount } from "@/lib/product-pricing";
import { ProductRecommendations } from "@/components/product/product-recommendations";
import { getDisplayableProductImages } from "@/lib/product-media";
import styles from "./page.module.css";

export const dynamicParams = false;

type ProductRouteProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: ProductRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    return { title: "محصول پیدا نشد" };
  }

  return {
    title: product.seo.title,
    description: product.seo.description,
    openGraph: {
      title: product.seo.title,
      description: product.seo.description,
      type: "website",
    },
  };
}

export default async function ProductDetailsPage({ params }: ProductRouteProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const galleryImageRecords = getDisplayableProductImages(product);
  const verifiedPhotoCount = galleryImageRecords.filter((image) => image.verified).length;
  const pendingPhotoCount = galleryImageRecords.length - verifiedPhotoCount;
  const specificationSourceCount = (
    product.research?.specificationSources ??
    product.specificationSources ??
    [product.source.url]
  ).length;
  const pricingSourceCount = product.pricing?.sourceUrls.length ?? 0;
  const hasVerifiedPhotos = verifiedPhotoCount > 0;
  const researchDate = product.research?.researchedAt ?? product.source.checkedAt;
  const priceConfidenceLabel = {
    high: "اطمینان بالا",
    medium: "اطمینان متوسط",
    low: "اطمینان پایین",
    unverified: "تأییدنشده",
  }[product.pricing?.confidence ?? "unverified"];

  return (
    <main className={styles.page}>
      <section className={styles.product} aria-labelledby="product-title">
        <div className={styles.media}>
          <ProductStage key={product.id} product={product} />
        </div>

        <div className={styles.details}>
          <p className={styles.kicker}>{product.brand.toUpperCase()} / {categoryLabels[product.category]}</p>
          <h1 id="product-title">{product.name}</h1>
          <p className={styles.summary}>{product.summary}</p>

          <section className={styles.integrityPanel} aria-labelledby="product-integrity-title">
            <div className={styles.integrityHeading}>
              <h2 id="product-integrity-title">شفافیت اطلاعات محصول</h2>
              <span>وضعیت داده‌های کاتالوگ</span>
            </div>
            <div className={styles.integrityGrid}>
              <div className={styles.integrityItem}>
                <span>عکس تأییدشده</span>
                <strong>{verifiedPhotoCount.toLocaleString("fa-IR")} تصویر</strong>
                <small>
                  {pendingPhotoCount > 0
                    ? `${pendingPhotoCount.toLocaleString("fa-IR")} تصویر دیگر در انتظار بازبینی`
                    : "تصویر نامزدِ در انتظار بازبینی ندارد"}
                </small>
              </div>
              <div className={styles.integrityItem}>
                <span>منابع مشخصات</span>
                <strong>{specificationSourceCount.toLocaleString("fa-IR")} منبع</strong>
                <small>منابع محصول در کنار جزئیات فنی نمایش داده می‌شوند</small>
              </div>
              <div className={styles.integrityItem}>
                <span>وضعیت قیمت</span>
                <strong>{getProductPriceAmount(product) === null ? "قیمت ثبت نشده" : priceConfidenceLabel}</strong>
                <small>
                  {pricingSourceCount > 0
                    ? `${pricingSourceCount.toLocaleString("fa-IR")} منبع قیمت؛ نیازمند توجه به تاریخ بررسی`
                    : "منبع قیمت قابل استناد ثبت نشده"}
                </small>
              </div>
              <div className={styles.integrityItem}>
                <span>آخرین بررسی داده</span>
                <strong>{researchDate}</strong>
                <small>تاریخ ثبت‌شده در کاتالوگ</small>
              </div>
            </div>
            <p className={styles.integrityFootnote}>
              موجودی کالا هنوز تأیید نشده است. وضعیت‌های بالا فقط کیفیت و منشأ داده‌های ثبت‌شده را نشان می‌دهند و تضمین فروش یا موجودی نیستند.
            </p>
          </section>

          <div className={styles.notice}>
            <span>قیمت</span>
            <strong>{formatProductPrice(product)}</strong>
            {getProductPriceAmount(product) !== null && product.pricing?.configuration ? (
              <span>پیکربندی قیمت‌گذاری‌شده: {product.pricing.configuration}</span>
            ) : null}
          </div>
          <div className={styles.notice}>
            <span>وضعیت موجودی</span>
            <strong>هنوز تأیید نشده</strong>
          </div>

          {product.colors.length > 0 ? (
            <section className={styles.attribute} aria-labelledby="colors-title">
              <h2 id="colors-title">رنگ‌های معرفی‌شده</h2>
              <ul>
                {product.colors.map((color) => <li key={color}>{color}</li>)}
              </ul>
            </section>
          ) : null}

          {product.variants.length > 0 ? (
            <section className={styles.attribute} aria-labelledby="variants-title">
              <h2 id="variants-title">پیکربندی‌های معرفی‌شده</h2>
              <ul>
                {product.variants.map((variant) => (
                  <li key={variant.id}>
                    <span>{variant.label}</span>
                    <strong>{variant.value}</strong>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}


          <a className={styles.source} href={product.source.url} target="_blank" rel="noreferrer">
            مشاهده منبع اصلی اطلاعات محصول <span aria-hidden="true">↗</span>
          </a>
          {product.imageSource ? (
            <a className={styles.source} href={product.imageSource.url} target="_blank" rel="noreferrer">
              {hasVerifiedPhotos ? "مشاهده منبع عکس رسمی و مجوز" : "مشاهده منبع نامزد تصویر (در انتظار تأیید)"} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          <ProductActions product={product} />
        </div>
      </section>

      <TechRevealed product={product} />
      <ProductRecommendations product={product} />
      <div className={styles.catalogReturn}>
        <Link href="/products">
          بازگشت به کاتالوگ <span aria-hidden="true">↗</span>
        </Link>
      </div>

    </main>
  );
}
