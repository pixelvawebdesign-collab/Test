import type { Metadata } from "next";
import { SpecValue } from "@/components/product/spec-value";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProductBySlug, products, categoryLabels } from "@/data/products";
import { ProductViewer3D } from "@/components/three/ProductViewer3D";
import { ProductMediaGallery } from "@/components/product/product-media-gallery";
import { ProductActions } from "@/components/store/product-actions";
import { formatProductPrice, getProductPriceAmount } from "@/lib/product-pricing";
import { ProductRecommendations } from "@/components/product/product-recommendations";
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

  const imageRecords = product.imageMetadata ?? [];
  const manufacturerUrl = product.research?.manufacturerUrl;
  const galleryImageRecords = imageRecords.filter(
    (image) => image.verified || Boolean(manufacturerUrl && image.sourceUrl === manufacturerUrl),
  );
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
          <ProductMediaGallery product={product} />
          {product.model3d ? (
            <section className={styles.viewerPanel} aria-label="پیش‌نمایش سه‌بعدی محصول">
              <div className={styles.viewerHeading}>
                <p className={styles.kicker}>3D / INTERACTIVE PREVIEW</p>
                <h2>نمایش سه‌بعدی تعاملی</h2>
              </div>
              <ProductViewer3D product={product} />
              <p className={styles.mediaNotice}>
                {product.model3d.accuracy === "illustrative"
                  ? "پیش‌نمایش سه‌بعدی از یک مدل مرجع عمومیِ هم‌دسته استفاده می‌کند و هندسه دقیق این مدل برنددار نیست."
                  : "مدل سه‌بعدی از منبع و مجوز ثبت‌شده در اطلاعات محصول بارگذاری می‌شود."}
              </p>
            </section>
          ) : (
            <p className={styles.mediaNotice}>
              {hasVerifiedPhotos
                ? "گالری عکس‌های رسمی این مدل با منبع سازنده ثبت شده است."
                : "عکس دقیق این مدل هنوز از نظر هویت، فایل و مجوز بازنشر تأیید نشده است."}
            </p>
          )}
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
                <small>پیوند منابع در پایین مشخصات قرار دارد</small>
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

          <section className={styles.specs} aria-labelledby="specs-title">
            <h2 id="specs-title">مشخصات و اطلاعات ثبت‌شده</h2>
            {product.specifications.length > 0 ? (
              <dl>
                {product.specifications.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd><SpecValue value={item.value} /></dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>مشخصات فنی این مدل هنوز از منبع رسمی استخراج نشده است.</p>
            )}
          </section>

          <a className={styles.source} href={product.source.url} target="_blank" rel="noreferrer">
            مشاهده منبع مشخصات فنی <span aria-hidden="true">↗</span>
          </a>
          {product.research?.specificationSources.slice(1).map((url) => (
            <a key={url} className={styles.source} href={url} target="_blank" rel="noreferrer">
              منبع تکمیلی: {new URL(url).hostname} <span aria-hidden="true">↗</span>
            </a>
          ))}
          {product.imageSource ? (
            <a className={styles.source} href={product.imageSource.url} target="_blank" rel="noreferrer">
              {hasVerifiedPhotos ? "مشاهده منبع عکس رسمی و مجوز" : "مشاهده منبع نامزد تصویر (در انتظار تأیید)"} <span aria-hidden="true">↗</span>
            </a>
          ) : null}
          <ProductActions product={product} />
        </div>
      </section>

      <section className={styles.fallback} aria-label="وضعیت نمایش سه‌بعدی">
        <div>
          <p className={styles.kicker}>3D / ASSET STATUS</p>
          <h2>
            {product.model3d?.accuracy === "illustrative"
              ? "پیش‌نمایش سه‌بعدی مرجع برای این دسته محصول"
              : product.model3d
                ? "مدل سه‌بعدی دقیق ثبت‌شده برای این محصول"
                : "مدل سه‌بعدی برای این محصول هنوز در دسترس نیست."}
          </h2>
          <p>
            {product.model3d?.accuracy === "illustrative"
              ? "این مدل برای نمایش تعاملی فرم کلی دسته‌بندی است؛ ابعاد، دکمه‌ها، دوربین‌ها، متریال و جزئیات اختصاصی دستگاه را بازسازی نمی‌کند."
              : product.model3d
                ? "این مدل بر اساس منبع و مجوز ثبت‌شده در کاتالوگ بارگذاری می‌شود."
                : "تا زمان تأیید عکس یا مدل سه‌بعدی دقیق، این محصول بدون تصویر اختصاصی نمایش داده می‌شود."}
          </p>
          {product.model3d ? (
            <p>
              <a href={product.model3d.sourceUrl} target="_blank" rel="noreferrer">
                منبع مدل سه‌بعدی
              </a>
              {" · "}
              {product.model3d.license}
            </p>
          ) : null}
        </div>
        <Link href="/products">بازگشت به کاتالوگ <span aria-hidden="true">↗</span></Link>
      </section>

      <ProductRecommendations product={product} />

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>PRODUCT INFORMATION / SOURCE-LINKED</span>
      </footer>
    </main>
  );
}
