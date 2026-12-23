"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/store/store-provider";
import styles from "./store-header.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const navigation = [
  { href: "/products", label: "فروشگاه" },
  { href: "/finder", label: "یافتن لوازم سازگار" },
  { href: "/#categories", label: "دسته‌بندی‌ها" },
  { href: "/#brands", label: "برندها" },
];

function isCurrentPath(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function StoreHeader() {
  const rawPathname = usePathname() ?? "/";
  const pathname = BASE_PATH && rawPathname.startsWith(BASE_PATH)
    ? rawPathname.slice(BASE_PATH.length) || "/"
    : rawPathname;
  const { cart, favoriteIds, compareIds } = useStore();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className={styles.header}>
      <div className={styles.utilityBar}>
        <div className={styles.inner}>
          <span>انتخاب دقیق‌تر برای استفاده روزمره</span>
          <span className={styles.utilityNote}>NOVA / MOBILE ACCESSORIES</span>
        </div>
      </div>

      <div className={styles.mainRow}>
        <div className={styles.inner}>
          <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
            <span className={styles.brandMark} aria-hidden="true">N</span>
            <span className={styles.brandText}>
              <strong>NOVA</strong>
              <small>ACCESSORIES, CONSIDERED</small>
            </span>
          </Link>

          <nav className={styles.navigation} aria-label="ناوبری اصلی">
            {navigation.map((item) => (
              <Link
                href={item.href}
                key={item.href}
                aria-current={isCurrentPath(pathname, item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.actions} aria-label="ابزارهای فروشگاه">
            <Link className={styles.action} href="/search" aria-label="جست‌وجوی محصولات">
              <span aria-hidden="true">⌕</span>
              <span className={styles.actionLabel}>جست‌وجو</span>
            </Link>
            <Link className={styles.action} href="/favorites" aria-label={`علاقه‌مندی‌ها، ${favoriteIds.length} مورد`}>
              <span aria-hidden="true">♡</span>
              {favoriteIds.length > 0 ? <span className={styles.count}>{favoriteIds.length > 99 ? "99+" : favoriteIds.length}</span> : null}
            </Link>
            <Link className={styles.action} href="/compare" aria-label={`مقایسه، ${compareIds.length} محصول`}>
              <span aria-hidden="true">⇄</span>
              {compareIds.length > 0 ? <span className={styles.count}>{compareIds.length}</span> : null}
            </Link>
            <Link className={`${styles.action} ${styles.cartAction}`} href="/cart" aria-label={`سبد خرید، ${cartCount} کالا`}>
              <span aria-hidden="true">▱</span>
              <span className={styles.actionLabel}>سبد خرید</span>
              {cartCount > 0 ? <span className={styles.count}>{cartCount > 99 ? "99+" : cartCount}</span> : null}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
