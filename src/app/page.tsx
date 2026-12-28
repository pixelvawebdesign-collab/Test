import Link from "next/link";
import { HeroSceneSlot } from "@/components/three/HeroSceneSlot";
import { MotionSection } from "@/components/motion/motion-reveal";
import { MagneticLink } from "@/components/motion/magnetic-link";
import { ApiHomeCatalog } from "@/components/catalog/api-home-catalog";
import styles from "./page.module.css";

const currentYear = new Date().getFullYear();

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
            تا صدا و ابزارهای روزمره، با اطلاعات ثبت‌شده و قابل‌پیگیری.
          </p>
          <div className={styles.heroActions}>
            <MagneticLink className={styles.primaryAction} href="/products">
              مشاهده کاتالوگ زنده <span aria-hidden="true">↗</span>
            </MagneticLink>
            <Link className={styles.textAction} href="/finder">
              پیدا کردن لوازم سازگار <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className={styles.heroFootnote}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>اطلاعات از API اصلی NOVA؛ بدون محصول یا قیمت ساختگی</span>
          </div>
        </div>
        <div className={styles.visualStage} aria-hidden="true">
          <HeroSceneSlot />
        </div>
      </MotionSection>

      <ApiHomeCatalog />

      <section className={`${styles.section} ${styles.editorial}`} id="editorial" aria-labelledby="editorial-title">
        <div className={styles.editorialContent}>
          <p className={styles.sectionKicker}>CHOOSE WITH CONFIDENCE</p>
          <h2 id="editorial-title">اول سازگاری؛<br /><span>بعد انتخاب.</span></h2>
          <p>
            یک قاب، شارژر یا محافظ صفحه فقط زمانی انتخاب درستی است که با دستگاهت
            سازگار باشد. مدل دستگاهت را در راهنمای سازگاری پیدا کن و فقط گزینه‌هایی
            را ببین که شواهد معتبر برای آن‌ها ثبت شده است.
          </p>
          <Link className={styles.editorialLink} href="/finder">
            راهنمای سازگاری <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={styles.editorialAside} aria-hidden="true">
          <span>NOVA</span>
          <span>VERIFIED DATA / LIVE API</span>
        </div>
      </section>
    </main>
  );
}
