import Link from "next/link";
import { StoreIcon } from "./store-icon";
import styles from "./store-footer.module.css";

const columns = [
  {
    title: "کشف محصولات",
    links: [
      { href: "/products", label: "همه محصولات" },
      { href: "/categories/accessories", label: "لوازم جانبی موبایل" },
      { href: "/categories/audio", label: "صوت و هدفون" },
      { href: "/brands", label: "برندها" },
      { href: "/finder", label: "راهنمای سازگاری" },
    ],
  },
  {
    title: "همراهی با NOVA",
    links: [
      { href: "/about", label: "درباره ما" },
      { href: "/contact", label: "تماس" },
      { href: "/faq", label: "پرسش‌های متداول" },
      { href: "/shipping", label: "اطلاعات ارسال" },
      { href: "/returns", label: "بازگشت کالا" },
    ],
  },
  {
    title: "حساب و خرید",
    links: [
      { href: "/cart", label: "سبد خرید" },
      { href: "/favorites", label: "علاقه‌مندی‌ها" },
      { href: "/compare", label: "مقایسه محصولات" },
      { href: "/privacy", label: "حریم خصوصی" },
      { href: "/terms", label: "شرایط استفاده" },
    ],
  },
];

export function StoreFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerTop}>
        <div className={styles.brandColumn}>
          <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
            <span className={styles.brandMark}>N</span>
            <span className={styles.brandName}>NOVA<span>®</span></span>
          </Link>
          <p className={styles.brandStatement}>TECHNOLOGY, REDEFINED</p>
          <p className={styles.brandDescription}>
            برای انتخاب دقیق‌تر لوازم جانبی و تکنولوژی؛ با تمرکز بر هویت واقعی محصول،
            اطلاعات روشن و تجربه‌ای سنجیده.
          </p>
          <Link className={styles.footerCta} href="/finder">
            پیدا کردن لوازم سازگار <StoreIcon name="arrow" size={16} />
          </Link>
        </div>

        {columns.map((column) => (
          <nav className={styles.linkColumn} aria-label={column.title} key={column.title}>
            <h2>{column.title}</h2>
            {column.links.map((link) => (
              <Link href={link.href} key={link.href}>{link.label}</Link>
            ))}
          </nav>
        ))}
      </div>

      <div className={styles.footerBottom}>
        <Link className={styles.footerWordmark} href="/" aria-label="بازگشت به خانه">NOVA / MOBILE ACCESSORIES</Link>
        <span>© {new Date().getFullYear()} NOVA. تمام حقوق محفوظ است.</span>
        <Link className={styles.backToTop} href="#top">
          بازگشت به بالا <StoreIcon name="arrow" size={15} />
        </Link>
      </div>
    </footer>
  );
}
