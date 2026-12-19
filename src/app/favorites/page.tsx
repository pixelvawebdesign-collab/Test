"use client";

import Link from "next/link";
import { useMemo } from "react";
import { products } from "@/data/products";
import { ProductCard } from "@/components/product/product-card";
import { useStore } from "@/components/store/store-provider";
import styles from "./page.module.css";

export default function FavoritesPage() {
  const { favoriteIds, isReady } = useStore();

  const favorites = useMemo(
    () => favoriteIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined),
    [favoriteIds],
  );

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
          <span>N</span> NOVA
        </Link>
        <nav className={styles.nav} aria-label="ناوبری">
          <Link href="/products">کاتالوگ</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/compare">مقایسه</Link>
        </nav>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>06 / YOUR SAVED OBJECTS</p>
        <h1>انتخاب‌های شما، <span>یک‌جا.</span></h1>
        <p>علاقه‌مندی‌ها در همین مرورگر ذخیره می‌شوند و به حساب کاربری یا سرور متصل نیستند.</p>
      </section>

      {!isReady ? (
        <p className={styles.status} role="status">در حال بازیابی علاقه‌مندی‌ها…</p>
      ) : favorites.length > 0 ? (
        <section className={styles.grid} aria-label="فهرست علاقه‌مندی‌ها">
          {favorites.map((product) => <ProductCard key={product.id} product={product} />)}
        </section>
      ) : (
        <section className={styles.empty}>
          <span>FAVORITES / 00</span>
          <h2>هنوز محصولی ذخیره نکرده‌اید.</h2>
          <p>با انتخاب آیکون علاقه‌مندی در کارت یا صفحه محصول، آن را به این فهرست اضافه کنید.</p>
          <Link href="/products">مرور کاتالوگ</Link>
        </section>
      )}

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>LOCAL BROWSER FAVORITES / NO ACCOUNT REQUIRED</span>
      </footer>
    </main>
  );
}
