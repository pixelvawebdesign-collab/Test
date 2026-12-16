import Link from "next/link";
import styles from "./site-footer.module.css";

const footerLinks = [
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس با ما" },
  { href: "/faq", label: "پرسش‌های متداول" },
  { href: "/privacy", label: "حریم خصوصی" },
  { href: "/terms", label: "شرایط استفاده" },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.top}>
        <div className={styles.brandBlock}>
          <Link className={styles.brand} href="/"><span aria-hidden="true">N</span>NOVA</Link>
          <p>کاتالوگی مستقل برای کشف فناوری‌های روز و لوازم جانبی؛ با اطلاعات شفاف و بدون ادعای تأییدنشده.</p>
        </div>
        <nav className={styles.links} aria-label="پیوندهای تکمیلی">
          <h2>دسترسی سریع</h2>
          {footerLinks.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}
        </nav>
        <div className={styles.notice}>
          <span className={styles.pill}>FRONTEND DEMO</span>
          <p>سبد و مقایسه در مرورگر اجرا می‌شوند. قیمت، موجودی، پرداخت و سفارش واقعی در این نسخه فعال نیستند.</p>
        </div>
      </div>
      <div className={styles.bottom}>
        <span>© {new Date().getFullYear()} NOVA. تمام حقوق محفوظ است.</span>
        <Link href="/products">مشاهده کاتالوگ <span aria-hidden="true">↗</span></Link>
      </div>
    </footer>
  );
}
