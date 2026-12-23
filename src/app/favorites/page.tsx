"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { products } from "@/data/products";
import { ProductCard } from "@/components/product/product-card";
import { useStore } from "@/components/store/store-provider";
import styles from "./page.module.css";

export default function FavoritesPage() {
  const { favoriteIds, isReady, toggleFavorite } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);

  const favorites = useMemo(
    () => favoriteIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined),
    [favoriteIds],
  );

  return (
    <main className={styles.page}>
      <section className={styles.intro}>
        <p className={styles.kicker}>06 / YOUR SAVED OBJECTS</p>
        <h1>انتخاب‌های شما، <span>یک‌جا.</span></h1>
        <p>علاقه‌مندی‌ها در همین مرورگر ذخیره می‌شوند و به حساب کاربری یا سرور متصل نیستند.</p>
      </section>

      {isReady && favorites.length > 0 ? (
        <div className={styles.toolbar}>
          <p role="status">{favorites.length.toLocaleString("fa-IR")} محصول در فهرست شما ذخیره شده است.</p>
          {!confirmClear ? (
            <button type="button" onClick={() => setConfirmClear(true)}>پاک‌کردن فهرست</button>
          ) : (
            <div className={styles.confirmClear} role="group" aria-label="تأیید پاک‌کردن علاقه‌مندی‌ها">
              <span>همه محصولات ذخیره‌شده حذف شوند؟</span>
              <button
                type="button"
                onClick={() => {
                  favoriteIds.forEach((id) => toggleFavorite(id));
                  setConfirmClear(false);
                }}
              >بله، پاک کن</button>
              <button type="button" onClick={() => setConfirmClear(false)}>انصراف</button>
            </div>
          )}
        </div>
      ) : null}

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
