import Image from "next/image";
import Link from "next/link";
import { products } from "@/data/products";
import { NOVA_API_ENABLED } from "@/lib/api/config";
import { ApiHomeCatalog } from "@/components/catalog/api-home-catalog";
import { getBrandSlug } from "@/lib/brand-routing";
import type { Product, ProductCategory } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { HeroSceneSlot } from "@/components/three/HeroSceneSlot";
import { RecentlyViewedProducts } from "@/components/product/product-recommendations";
import { MotionSection, MotionReveal } from "@/components/motion/motion-reveal";
import { MagneticLink } from "@/components/motion/magnetic-link";
import styles from "./page.module.css";

const currentYear = new Date().getFullYear();

const storefrontProducts = products.filter(
  (product) => product.category === "accessories" || product.category === "audio",
);

const brands = Array.from(new Set(storefrontProducts.map((product) => product.brand)))
  .sort((left, right) => left.localeCompare(right, "en"))
  .flatMap((name) => {
    const slug = getBrandSlug(name);
    return slug ? [{ name, slug }] : [];
  });

const featuredProductIds = [
  "anker-prime-67w-gan",
  "ugreen-nexode-power-bank-20k-100w",
  "spigen-airpods-pro-2-rugged-armor",
  "belkin-boostcharge-pro-3in1-qi2-15w",
];

const featuredProducts = featuredProductIds
  .map((id) => storefrontProducts.find((product) => product.id === id))
  .filter((product): product is Product => product !== undefined);

const categories: {
  number: string;
  slug: ProductCategory;
  name: string;
  english: string;
  detail: string;
  imageUrl: string;
  imageAlt: string;
  productCount: number;
}[] = [
  {
    number: "01",
    slug: "accessories",
    name: "لوازم جانبی موبایل",
    english: "MOBILE ACCESSORIES",
    detail: "شارژر، پاوربانک، قاب و ابزارهای کاربردی",
    imageUrl: "/images/products/spigen-airpods-pro-2-rugged-armor.png",
    imageAlt: "Mobile accessories collection — cases, chargers and power banks",
    productCount: storefrontProducts.filter((product) => product.category === "accessories").length,
  },
  {
    number: "02",
    slug: "audio",
    name: "صوت و هدفون",
    english: "AUDIO & HEADPHONES",
    detail: "تجهیزات شنیداری و لوازم جانبی صوتی",
    imageUrl: "/images/products/sony-wh-1000xm6.png",
    imageAlt: "Audio collection — wireless headphones and earbuds",
    productCount: storefrontProducts.filter((product) => product.category === "audio").length,
  },
];

export default function Home() {
  return (
    <main className={styles.main}>
      <MotionSection className={styles.hero} aria-labelledby="hero-title" reveal={false}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            <span aria-hidden="true">NOVA</span>
            <span className="sr-only">NOVA / لوازم جانبی موبایل</span>
            {`· ${currentYear}`}
          </p>
          <h1 id="hero-title">
            دقت در هر جزئیات،<br />
            <span>تجربه‌ای بهتر.</span>
          </h1>
          <p className={styles.heroDescription}>
            لوازم جانبی موبایل را با شناخت دقیق‌تر انتخاب کنید؛ از شارژ و محافظت
            تا صدا و ابزارهای روزمره، با مدل‌های واقعی و اطلاعات قابل‌پیگیری.
          </p>
          <div className={styles.heroActions}>
            <MagneticLink className={styles.primaryAction} href="/categories/accessories">
              کشف لوازم جانبی <span aria-hidden="true">↗</span>
            </MagneticLink>
            <Link className={styles.textAction} href="/finder">
              پیدا کردن لوازم سازگار <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className={styles.heroFootnote}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>مدل واقعی، منبع مشخص، بدون ادعای ساختگی</span>
          </div>
        </div>

        <div className={styles.visualStage} aria-hidden="true">
          <HeroSceneSlot />
        </div>
      </MotionSection>

      {NOVA_API_ENABLED ? <ApiHomeCatalog /> : <>
      <section className={styles.section} id="categories" aria-labelledby="categories-title">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.sectionKicker}>02 / SHOP BY CATEGORY</p>
            <h2 id="categories-title">برای نیازت <span>انتخاب کن.</span></h2>
          </div>
          <p>
            دسته‌هایی که محصول واقعی در کاتالوگ دارند. با گسترش داده‌های تأییدشده،
            دسته‌های تخصصی‌تر اضافه می‌شوند.
          </p>
        </div>
        <div className={styles.categoryGrid}>
          {categories.map((category) => {
            const categoryProduct = storefrontProducts.find(
              (product) =>
                product.category === category.slug &&
                product.imageMetadata?.some(
                  (image) => image.verified || image.sourceUrl === product.research?.manufacturerUrl,
                ),
            );
            const categoryImage =
              categoryProduct?.imageMetadata?.find((image) => image.verified) ??
              categoryProduct?.imageMetadata?.find(
                (image) => image.sourceUrl === categoryProduct.research?.manufacturerUrl,
              );
            const imageIsVerified = Boolean(categoryImage?.verified);

            return (
              <MotionReveal className={styles.categoryReveal} key={category.number} delay={Number(category.number) * 0.05}>
                <article className={styles.categoryCard}>
                  <Link className={styles.categoryLink} href={`/categories/${category.slug}`}>
                    <div className={styles.categoryVisual}>
                      {categoryImage && categoryProduct ? (
                        <Image
                          className={styles.categoryProductImage}
                          src={categoryImage.url.startsWith("/")
                            ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${categoryImage.url}`
                            : categoryImage.url}
                          alt={categoryImage.alt || `تصویر ${categoryProduct.name}`}
                          width={1200}
                          height={1200}
                          sizes="(max-width: 760px) 100vw, 42vw"
                          unoptimized
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className={styles.imagePlaceholder} aria-hidden="true">
                          <span>{category.slug === "audio" ? "〰" : "◇"}</span>
                        </div>
                      )}
                      <span className={styles.categoryImageStatus}>
                        {imageIsVerified
                          ? "تصویر تأییدشده محصول"
                          : "تصویر منبع سازنده • در انتظار بازبینی"}
                      </span>
                    </div>
                    <div className={styles.categoryCardContent}>
                      <p className={styles.categoryEnglish}>{category.english}</p>
                      <h3>{category.name}</h3>
                      <p className={styles.categoryDetail}>{category.detail}</p>
                      <span className={styles.categoryCount}>
                        {category.productCount} مدل در کاتالوگ
                      </span>
                      <span className={styles.categoryArrow}>
                        <span>مشاهده دسته</span>
                        <span aria-hidden="true">↗</span>
                      </span>
                    </div>
                  </Link>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      <section className={`${styles.section} ${styles.sectionDark}`} id="featured" aria-labelledby="featured-title">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.sectionKicker}>03 / CURATED ACCESSORIES</p>
            <h2 id="featured-title">انتخاب‌هایی برای <span>استفاده بهتر.</span></h2>
          </div>
          <Link href="/products">مشاهده کل کاتالوگ <span aria-hidden="true">↗</span></Link>
        </div>
        <div className={styles.featuredGrid}>
          {featuredProducts.map((product) => (
            <MotionReveal className={styles.featuredReveal} key={product.id} delay={storefrontProducts.indexOf(product) * 0.06}>
              <ProductCard product={product} />
            </MotionReveal>
          ))}
        </div>
      </section>

      <RecentlyViewedProducts />

      </>}

      <section className={`${styles.section} ${styles.editorial}`} id="editorial" aria-labelledby="editorial-title">
        <div className={styles.editorialContent}>
          <p className={styles.sectionKicker}>04 / CHOOSE WITH CONFIDENCE</p>
          <h2 id="editorial-title">اول سازگاری؛<br /><span>بعد انتخاب.</span></h2>
          <p>
            یک قاب، شارژر یا محافظ صفحه فقط زمانی انتخاب درستی است که با دستگاهت
            سازگار باشد. مدل دستگاهت را در راهنمای سازگاری پیدا کن و گزینه‌های ثبت‌شده
            را بررسی کن؛ موارد تأییدنشده به‌عنوان سازگار معرفی نمی‌شوند.
          </p>
          <Link className={styles.editorialLink} href="/finder">
            راهنمای سازگاری <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={styles.editorialImage}>
          <Image
            src="/images/products/sony-wh-1000xm6.png"
            alt="Sony WH-1000XM6 headphones — editorial product stage"
            width={1200}
            height={1200}
            sizes="(max-width: 760px) 100vw, 42vw"
            unoptimized
            loading="lazy"
            decoding="async"
          />
          <span className={styles.editorialBadge}>
            <span>تصویر تأییدشده</span>
            <span>منبع سونی</span>
          </span>
        </div>
      </section>

      {!NOVA_API_ENABLED ? (
      <section className={`${styles.section} ${styles.brandStrip}`} id="brands" aria-labelledby="brands-title">
        <div className={styles.sectionIntro}>
          <div>
            <p className={styles.sectionKicker}>01 / ACCESSORY BRANDS</p>
            <h2 id="brands-title">برندهای حاضر در <span>کاتالوگ لوازم جانبی.</span></h2>
          </div>
        </div>
        <div className={styles.brandList} aria-label="برندهای دارای محصول در کاتالوگ لوازم جانبی">
          {brands.map((brand) => (
            <Link className={styles.brandItem} href={`/brands/${brand.slug}`} key={brand.slug}>
              {brand.name}
            </Link>
          ))}
        </div>
      </section>
      ) : null}

    </main>
  );
}
