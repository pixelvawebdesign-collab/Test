"use client";

import Link from "next/link";
import { useMemo } from "react";
import { categoryLabels, products } from "@/data/products";
import { useStore } from "@/components/store/store-provider";
import styles from "./page.module.css";

export default function ComparePage() {
  const { compareIds, removeFromCompare, clearCompare, isReady } = useStore();

  const selected = useMemo(
    () => compareIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined),
    [compareIds],
  );

  const specLabels = [...new Set(selected.flatMap((product) => product.specifications.map((spec) => spec.label)))];

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/"><span>N</span> NOVA</Link>
        <nav className={styles.nav} aria-label="ناوبری">
          <Link href="/products">کاتالوگ</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/account">حساب کاربری</Link>
        </nav>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>05 / PRODUCT COMPARISON</p>
        <h1>تصمیم بهتر، <span>با مقایسه.</span></h1>
        <p>تا چهار محصول را در کنار هم بررسی کنید. داده‌های تأییدنشده به‌عنوان مشخصه نمایش داده نمی‌شوند.</p>
      </section>

      {!isReady ? (
        <p role="status" className={styles.status}>در حال بازیابی مقایسه…</p>
      ) : selected.length === 0 ? (
        <section className={styles.empty}>
          <span>COMPARE / 00</span>
          <h2>هنوز محصولی انتخاب نشده است.</h2>
          <p>از صفحه جزئیات محصول یا کارت محصولات، گزینه مقایسه را انتخاب کنید.</p>
          <Link href="/products">رفتن به کاتالوگ</Link>
        </section>
      ) : (
        <section className={styles.comparison} aria-label="جدول مقایسه محصولات">
          <div className={styles.toolbar}>
            <span>{selected.length} از 4 محصول انتخاب شده</span>
            <button type="button" onClick={clearCompare}>پاک‌کردن مقایسه</button>
          </div>

          <div className={styles.tableWrap} role="region" aria-label="جدول مقایسه محصولات">
            <table>
              <thead>
                <tr>
                  <th scope="col">ویژگی</th>
                  {selected.map((product) => (
                    <th scope="col" key={product.id}>
                      <div className={styles.productHeading}>
                        <span>{product.brand}</span>
                        <strong>{product.model}</strong>
                        <button type="button" onClick={() => removeFromCompare(product.id)}>
                          حذف
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">دسته‌بندی</th>
                  {selected.map((product) => <td key={product.id}>{categoryLabels[product.category]}</td>)}
                </tr>
                <tr>
                  <th scope="row">سال معرفی</th>
                  {selected.map((product) => <td key={product.id}>{product.releaseYear ?? "اعلام نشده"}</td>)}
                </tr>
                <tr>
                  <th scope="row">رنگ‌ها</th>
                  {selected.map((product) => <td key={product.id}>{product.colors.join("، ") || "ثبت نشده"}</td>)}
                </tr>
                <tr>
                  <th scope="row">قیمت</th>
                  {selected.map((product) => <td key={product.id}>ثبت نشده</td>)}
                </tr>
                <tr>
                  <th scope="row">موجودی</th>
                  {selected.map((product) => <td key={product.id}>تأیید نشده</td>)}
                </tr>
                {specLabels.map((label) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {selected.map((product) => (
                      <td key={product.id}>
                        {product.specifications.find((spec) => spec.label === label)?.value ?? "اطلاعات ثبت نشده"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.footnote}>
            مقایسه فقط بر اساس داده‌های موجود در کاتالوگ محلی انجام می‌شود؛
            خالی‌بودن یک خانه به معنی نبود ویژگی در محصول نیست.
          </p>
        </section>
      )}

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>LOCAL PRODUCT COMPARISON</span>
      </footer>
    </main>
  );
}
