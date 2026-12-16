"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import styles from "./site-header.module.css";

const navigation = [
  { href: "/", label: "خانه" },
  { href: "/products", label: "همه محصولات" },
  { href: "/accessories", label: "لوازم جانبی" },
  { href: "/new-arrivals", label: "تازه‌واردها" },
  { href: "/about", label: "درباره ما" },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const { cart, compareIds, favoriteIds } = useStore();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی" onClick={() => setMenuOpen(false)}>
          <span className={styles.mark} aria-hidden="true">N</span>
          <span className={styles.wordmark}>NOVA</span>
        </Link>
        <button
          className={styles.menuToggle}
          type="button"
          aria-label={menuOpen ? "بستن منوی اصلی" : "بازکردن منوی اصلی"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
        </button>
        <nav id="primary-navigation" className={`${styles.navigation} ${menuOpen ? styles.navigationOpen : ""}`} aria-label="ناوبری اصلی">
          {navigation.map((item) => (
            <Link href={item.href} key={item.href} aria-current={isActive(item.href) ? "page" : undefined} onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.actions} aria-label="میان‌برها">
          <Link className={styles.action} href="/search" aria-label="جست‌وجوی محصولات"><span aria-hidden="true">⌕</span><span className={styles.actionLabel}>جست‌وجو</span></Link>
          <Link className={styles.action} href="/wishlist" aria-label={`علاقه‌مندی‌ها، ${favoriteIds.length} محصول`}><span aria-hidden="true">♡</span><span className={styles.actionLabel}>علاقه‌مندی</span><span className={styles.count}>{favoriteIds.length}</span></Link>
          <Link className={styles.action} href="/compare" aria-label={`مقایسه، ${compareIds.length} محصول`}><span aria-hidden="true">⇄</span><span className={styles.actionLabel}>مقایسه</span><span className={styles.count}>{compareIds.length}</span></Link>
          <Link className={styles.action} href="/cart" aria-label={`سبد خرید، ${cartCount} قلم`}><span aria-hidden="true">▢</span><span className={styles.actionLabel}>سبد</span><span className={styles.count}>{cartCount}</span></Link>
          <Link className={styles.account} href="/account">حساب کاربری</Link>
        </div>
      </div>
    </header>
  );
}
