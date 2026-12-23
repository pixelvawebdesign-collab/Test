import Image from "next/image";
import Link from "next/link";
import { products } from "@/data/products";
import { getBrandSlug } from "@/lib/brand-routing";
import type { Product, ProductCategory } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { HeroSceneSlot } from "@/components/three/HeroSceneSlot";
import { RecentlyViewedProducts } from "@/components/product/product-recommendations";
import { MotionReveal, MotionSection } from "@/components/motion/motion-reveal";
import { MagneticLink } from "@/components/motion/magnetic-link";
import { ScrollParallax } from "@/components/motion/scroll-parallax";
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
}[] = [
  {
    number: "01",
    slug: "accessories",
    name: "لوازم جانبی موبایل",
    english: "MOBILE ACCESSORIES",
    detail: "شارژر، پاوربانک، قاب و ابزارهای کاربردی",
  },
  {
    number: "02",
    slug: "audio",
    name: "صوت و هدفون",
    english: "AUDIO & HEADPHONES",
    detail: "تجهیزات شنیداری و لوازم جانبی صوتی",
  },
];

export default function Home() {
  return (
    <main className={styles.main}>
      <MotionSection className={styles.hero} aria-labelledby="hero-title" reveal={false}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{`NOVA / MOBILE ACCESSORIES · ${currentYear}`}</p>
          <h1 id="hero-title">
            جزئیات هوشمند،<br />
            <span>تجربه‌ای بهتر.</span>
          </h1>
          <p className={styles.heroDescription}>
            لوازم جانبی موبایل را با شناخت دقیق‌تر انتخاب کن؛ از شارژ و محافظت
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
          <div className={styles.stageLabel}>
            <span>ACCESSORY ECOSYSTEM</span>
            <span>STUDY 001</span>
          </div>
          <div className={styles.stageIndex}>N° 01</div>
        </div>
      </MotionSection>

      <MotionSection className={styles.brandSection} id="brands" aria-labelledby="brands-title">
        <div className={styles.sectionIntro}>
          <p className={styles.sectionKicker}>01 / ACCESSORY BRANDS</p>
          <h2 id="brands-title">برندهای حاضر در <span>کاتالوگ لوازم جانبی.</span></h2>
        </div>
        <div className={styles.brandList} aria-label="برندهای دارای محصول در کاتالوگ لوازم جانبی">
          {brands.map((brand) => (
            <Link className={styles.brandItem} href={`/brands/${brand.slug}`} key={brand.slug}>
              {brand.name}
            </Link>
          ))}
        </div>
      </MotionSection>

      <MotionSection className={styles.categorySection} id="categories" aria-labelledby="categories-title">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionKicker}>02 / SHOP BY CATEGORY</p>
            <h2 id="categories-title">برای نیازت <span>انتخاب کن.</span></h2>
          </div>
          <p>
            فعلاً فقط دسته‌هایی را برجسته می‌کنیم که محصول واقعی در کاتالوگ دارند.
            با گسترش داده‌های تأییدشده، دسته‌های تخصصی‌تر اضافه می‌شوند.
          </p>
        </div>

        <div className={styles.categoryGrid}>
          {categories
            .filter((category) => storefrontProducts.some((product) => product.category === category.slug))
            .map((category) => {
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
              const categoryCount = storefrontProducts.filter(
                (product) => product.category === category.slug,
              ).length;

              return (
                <MotionReveal className={styles.categoryReveal} key={category.number} delay={Number(category.number) * 0.04}>
                  <article className={styles.categoryCard}>
                    <Link className={styles.categoryLink} href={`/categories/${category.slug}`}>
                      <div className={styles.categoryTop}>
                        <span>{category.number}</span>
                        <span className={styles.categoryCount}>{categoryCount} مدل در کاتالوگ</span>
                        <span className={styles.categoryArrow} aria-hidden="true">↗</span>
                      </div>
                      <div className={styles.categoryVisual}>
                        {categoryImage && categoryProduct ? (
                          <>
                            <Image
                              className={styles.categoryProductImage}
                              src={categoryImage.url.startsWith("/")
                                ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${categoryImage.url}`
                                : categoryImage.url}
                              alt={categoryImage.alt || `تصویر ${categoryProduct.name}`}
                              width={900}
                              height={600}
                              sizes="(max-width: 760px) 90vw, 42vw"
                              unoptimized
                              loading="lazy"
                              decoding="async"
                            />
                            <span className={styles.categoryImageStatus}>
                              {imageIsVerified ? "تصویر تأییدشده محصول" : "تصویر منبع سازنده • در انتظار بازبینی"}
                            </span>
                          </>
                        ) : (
                          <div className={styles.categoryVisualFallback} aria-hidden="true">
                            <span>{category.slug === "audio" ? "〰" : "◇"}</span>
                          </div>
                        )}
                      </div>
                      <div>
                        <p className={styles.categoryEnglish}>{category.english}</p>
                        <h3>{category.name}</h3>
                        <p className={styles.categoryDetail}>{category.detail}</p>
                      </div>
                    </Link>
                  </article>
                </MotionReveal>
              );
            })}
        </div>
      </MotionSection>

      <MotionSection className={styles.featuredSection} aria-labelledby="featured-title">
        <div className={styles.featuredHeading}>
          <div>
            <p className={styles.sectionKicker}>03 / CURATED ACCESSORIES</p>
            <h2 id="featured-title">انتخاب‌هایی برای <span>استفاده بهتر.</span></h2>
          </div>
          <Link href="/products">مشاهده کاتالوگ <span aria-hidden="true">↗</span></Link>
        </div>
        <div className={styles.featuredGrid}>
          {featuredProducts.map((product, index) => (
            <MotionReveal className={styles.featuredReveal} key={product.id} delay={index * 0.06}>
              <ProductCard product={product} />
            </MotionReveal>
          ))}
        </div>
      </MotionSection>

      <RecentlyViewedProducts />

      <MotionSection className={styles.philosophySection} id="philosophy" aria-labelledby="philosophy-title">
        <ScrollParallax className={styles.philosophyVisual} aria-hidden="true" strength={16}>
          <div className={styles.philosophyRing} />
          <div className={styles.philosophyCore} />
          <span className={styles.philosophyStamp}>NOVA / COMPATIBILITY</span>
        </ScrollParallax>
        <div className={styles.philosophyCopy}>
          <p className={styles.sectionKicker}>04 / CHOOSE WITH CONFIDENCE</p>
          <h2 id="philosophy-title">اول سازگاری؛<br /><span>بعد انتخاب.</span></h2>
          <p>
            یک قاب، شارژر یا محافظ صفحه فقط زمانی انتخاب درستی است که با دستگاهت
            سازگار باشد. مدل دستگاهت را در راهنمای سازگاری پیدا کن و گزینه‌های
            ثبت‌شده را بررسی کن؛ موارد تأییدنشده به‌عنوان سازگار معرفی نمی‌شوند.
          </p>
          <Link className={styles.textAction} href="/finder">
            رفتن به راهنمای سازگاری <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </MotionSection>

      <MotionSection className={styles.newsletterSection} aria-labelledby="finder-title">
        <div>
          <p className={styles.sectionKicker}>05 / START WITH YOUR DEVICE</p>
          <h2 id="finder-title">دنبال چه چیزی هستی؟ <span>از دستگاهت شروع کن.</span></h2>
          <p>مدل گوشی یا دستگاهت را انتخاب کن تا مسیر جست‌وجوی لوازم سازگار ساده‌تر شود.</p>
        </div>
        <div className={styles.finderActions}>
          <Link className={styles.primaryAction} href="/finder">
            باز کردن راهنمای سازگاری <span aria-hidden="true">↗</span>
          </Link>
          <Link className={styles.textAction} href="/search">جست‌وجوی مستقیم محصول</Link>
        </div>
      </MotionSection>


    </main>
  );
}
