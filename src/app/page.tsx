import Link from "next/link";
import { products } from "@/data/products";
import type { Product } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { HeroSceneSlot } from "@/components/three/HeroSceneSlot";
import { RecentlyViewedProducts } from "@/components/product/product-recommendations";
import { CategorySceneSlot } from "@/components/three/CategorySceneSlot";
import type { ProductCategory } from "@/types/product";
import { MotionReveal, MotionSection } from "@/components/motion/motion-reveal";
import { MagneticLink } from "@/components/motion/magnetic-link";
import { ScrollParallax } from "@/components/motion/scroll-parallax";
import styles from "./page.module.css";

const currentYear = new Date().getFullYear();

const brands = [
  { name: "Apple", slug: "apple" },
  { name: "Samsung", slug: "samsung" },
  { name: "Xiaomi", slug: "xiaomi" },
  { name: "Google", slug: "google" },
  { name: "OnePlus", slug: "oneplus" },
  { name: "Nothing", slug: "nothing" },
  { name: "CMF", slug: "cmf" },
  { name: "Canon", slug: "canon" },
  { name: "GoPro", slug: "gopro" },
  { name: "DJI", slug: "dji" },
  { name: "Sony", slug: "sony" },
  { name: "JBL", slug: "jbl" },
  { name: "ASUS", slug: "asus" },
  { name: "PlayStation", slug: "playstation" },
  { name: "TP-Link", slug: "tp-link" },
  { name: "UGREEN", slug: "ugreen" },
  { name: "Spigen", slug: "spigen" },
  { name: "Belkin", slug: "belkin" },
];

const featuredProducts = [
  "canon-eos-90d",
  "samsung-galaxy-s26-ultra",
  "xiaomi-pad-8",
  "nothing-phone-4a",
]
  .map((id) => products.find((product) => product.id === id))
  .filter((product): product is Product => product !== undefined);

const categories = [
  { number: "01", slug: "smartphones", name: "گوشی هوشمند", english: "SMARTPHONES", detail: "از پرچم‌دارها تا انتخاب‌های روزمره" },
  { number: "02", slug: "tablets", name: "تبلت", english: "TABLETS", detail: "برای کار، خلق و سرگرمی" },
  { number: "03", slug: "smartwatches", name: "ساعت هوشمند", english: "SMARTWATCHES", detail: "فناوری در امتداد زندگی" },
  { number: "04", slug: "audio", name: "صوت و موسیقی", english: "AUDIO", detail: "صدایی دقیق، تجربه‌ای شخصی" },
  { number: "05", slug: "accessories", name: "لوازم جانبی", english: "ACCESSORIES", detail: "جزئیاتی که تفاوت می‌سازند" },
  { number: "06", slug: "computers", name: "رایانه و لپ‌تاپ", english: "COMPUTERS", detail: "ابزارهای کار و خلق دیجیتال" },
  { number: "07", slug: "cameras", name: "دوربین و تصویربرداری", english: "CAMERAS", detail: "ثبت تصویر و تولید محتوا" },
  { number: "08", slug: "gaming", name: "گیمینگ", english: "GAMING", detail: "کنسول، کنترلر و واقعیت مجازی" },
  { number: "09", slug: "networking", name: "شبکه و ارتباطات", english: "NETWORKING", detail: "اتصال و زیرساخت دیجیتال" },
  { number: "10", slug: "displays", name: "نمایشگر و تلویزیون", english: "DISPLAYS", detail: "نمایشگرهای خانگی و رومیزی" },
];

export default function Home() {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
          <span className={styles.brandMark} aria-hidden="true">N</span>
          <span className={styles.brandName}>NOVA</span>
        </Link>

        <nav className={styles.navigation} aria-label="ناوبری اصلی">
          <Link href="/products">همه محصولات</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/finder">راهنمای انتخاب</Link>
          <Link href="#brands">برندها</Link>
          <Link href="#categories">دسته‌بندی‌ها</Link>
          <Link href="#philosophy">رویکرد ما</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/compare">مقایسه</Link>
          <Link href="/favorites">علاقه‌مندی‌ها</Link>
          <Link href="/account">حساب کاربری</Link>
        </nav>

        <Link className={styles.headerAction} href="/products">
          کشف مجموعه <span aria-hidden="true">↗</span>
        </Link>
      </header>

      <MotionSection className={styles.hero} aria-labelledby="hero-title" reveal={false}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{`CURATED TECHNOLOGY · ${currentYear}`}</p>
          <h1 id="hero-title">
            فناوری،<br />
            <span>با نگاه تازه.</span>
          </h1>
          <p className={styles.heroDescription}>
            انتخابی سنجیده از دنیای دستگاه‌های دیجیتال؛ جایی که طراحی،
            مهندسی و تجربه‌ی روزمره در کنار هم قرار می‌گیرند.
          </p>
          <div className={styles.heroActions}>
            <MagneticLink className={styles.primaryAction} href="/products">
              کشف دسته‌بندی‌ها <span aria-hidden="true">↗</span>
            </MagneticLink>
            <Link className={styles.textAction} href="/products">
              برندهای منتخب
            </Link>
          </div>
          <div className={styles.heroFootnote}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>تجربه‌ای مستقل برای محصولات دیجیتال</span>
          </div>
        </div>

        <div className={styles.visualStage} aria-hidden="true">
          <HeroSceneSlot />
          <div className={styles.stageLabel}>
            <span>FORM / FUNCTION</span>
            <span>STUDY 001</span>
          </div>
          <div className={styles.stageIndex}>N° 01</div>
        </div>
      </MotionSection>

      <MotionSection className={styles.brandSection} id="brands" aria-labelledby="brands-title">
        <div className={styles.sectionIntro}>
          <p className={styles.sectionKicker}>01 / BRAND UNIVERSE</p>
          <h2 id="brands-title">نام‌های شناخته‌شده، <span>انتخاب‌های دقیق.</span></h2>
        </div>
        <div className={styles.brandList} aria-label="برندهای تحت پوشش">
          {brands.map((brand) => (
            <Link className={styles.brandItem} href={`/brands/${brand.slug}`} key={brand.slug}>{brand.name}</Link>
          ))}
        </div>
      </MotionSection>

      <MotionSection className={styles.categorySection} id="categories" aria-labelledby="categories-title">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionKicker}>02 / EXPLORE BY CATEGORY</p>
            <h2 id="categories-title">از کجا <span>شروع کنیم؟</span></h2>
          </div>
          <p>
            مسیر کشف را از دسته‌بندی موردنظرتان آغاز کنید. اطلاعات هر محصول
            بر پایه داده‌های قابل‌تأیید نمایش داده خواهد شد.
          </p>
        </div>

        <div className={styles.categoryGrid}>
          {categories.filter((category) => products.some((product) => product.category === category.slug)).map((category) => (
            <MotionReveal className={styles.categoryReveal} key={category.number} delay={Number(category.number) * 0.025}>
            <article className={styles.categoryCard}>
              <Link className={styles.categoryLink} href={`/categories/${category.slug}`}>
              <div className={styles.categoryTop}>
                <span>{category.number}</span>
                <span className={styles.categoryArrow} aria-hidden="true">↗</span>
              </div>
              <CategorySceneSlot category={category.slug as ProductCategory} />
              <div>
                <p className={styles.categoryEnglish}>{category.english}</p>
                <h3>{category.name}</h3>
                <p className={styles.categoryDetail}>{category.detail}</p>
              </div>
              </Link>
            </article>
            </MotionReveal>
          ))}
        </div>
      </MotionSection>

      <MotionSection className={styles.featuredSection} aria-labelledby="featured-title">
        <div className={styles.featuredHeading}>
          <div>
            <p className={styles.sectionKicker}>03 / SELECTED OBJECTS</p>
            <h2 id="featured-title">انتخاب‌های <span>منتخب.</span></h2>
          </div>
          <Link href="/products">مشاهده همه محصولات <span aria-hidden="true">↗</span></Link>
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
          <span className={styles.philosophyStamp}>NOVA / OBJECTS</span>
        </ScrollParallax>
        <div className={styles.philosophyCopy}>
          <p className={styles.sectionKicker}>03 / OUR APPROACH</p>
          <h2 id="philosophy-title">جزئیات مهم‌اند؛<br /><span>حتی آن‌هایی که دیده نمی‌شوند.</span></h2>
          <p>
            تجربه‌ی محصول باید به‌اندازه‌ی خود محصول دقیق باشد. از تصاویر
            اختصاصی و مشخصات روشن تا نمایش سه‌بعدیِ مدل‌هایی که اصالتشان
            تأیید شده است؛ بدون جایگزین‌های گمراه‌کننده و ادعاهای ساختگی.
          </p>
          <Link className={styles.textAction} href="#categories">
            ادامه‌ی کشف <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </MotionSection>

      <MotionSection className={styles.newsletterSection} aria-labelledby="newsletter-title">
        <div>
          <p className={styles.sectionKicker}>04 / STAY IN THE LOOP</p>
          <h2 id="newsletter-title">تازه‌های دنیای فناوری، <span>بدون شلوغی.</span></h2>
          <p>این فرم در این نسخه نمایشی است و اطلاعاتی ارسال یا ذخیره نمی‌کند.</p>
        </div>
        <NewsletterForm />
      </MotionSection>

      <footer className={styles.footer}>
        <Link className={styles.footerBrand} href="/" aria-label="NOVA، صفحه اصلی">NOVA<span>®</span></Link>
        <p>تجربه‌ای سنجیده از دنیای فناوری.</p>
        <nav className={styles.footerLinks} aria-label="پیوندهای تکمیلی">
          <Link href="/about">درباره ما</Link>
          <Link href="/contact">تماس</Link>
          <Link href="/faq">پرسش‌های متداول</Link>
          <Link href="/shipping">اطلاعات ارسال</Link>
          <Link href="/returns">بازگشت کالا</Link>
          <Link href="/privacy">حریم خصوصی</Link>
          <Link href="/terms">شرایط استفاده</Link>
        </nav>
        <span className={styles.footerMeta}>{`INDEPENDENT DIGITAL STORE · ${currentYear}`}</span>
      </footer>
    </main>
  );
}
