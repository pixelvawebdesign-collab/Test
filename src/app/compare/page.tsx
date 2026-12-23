"use client";

import { SpecValue } from "@/components/product/spec-value";
import Link from "next/link";
import { useMemo } from "react";
import { categoryLabels, products } from "@/data/products";
import { formatProductPrice } from "@/lib/product-pricing";
import { useStore } from "@/components/store/store-provider";
import styles from "./page.module.css";

function valuesDiffer(values: Array<string | number | undefined>) {
  const known = values
    .filter((value): value is string | number => value !== undefined && value !== null && String(value).trim() !== "")
    .map(String);

  return known.length > 1 && new Set(known).size > 1;
}

function renderDifference(isDifferent: boolean) {
  return isDifferent ? <span className={styles.differenceIndicator}>متفاوت</span> : null;
}

export default function ComparePage() {
  const { compareIds, removeFromCompare, clearCompare, isReady } = useStore();

  const selected = useMemo(
    () => compareIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined),
    [compareIds],
  );

  const specLabels = [...new Set(selected.flatMap((product) => product.specifications.map((spec) => spec.label)))];

  const categoriesDiffer = valuesDiffer(selected.map((product) => categoryLabels[product.category]));
  const yearsDiffer = valuesDiffer(selected.map((product) => product.releaseYear));
  const colorsDiffer = valuesDiffer(selected.map((product) => product.colors.length ? product.colors.join("، ") : undefined));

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
        <p>تا چهار محصول را در کنار هم بررسی کنید. تفاوت‌ها از داده‌های معتبر موجود برجسته می‌شوند؛ اطلاعات ثبت‌نشده حدس زده نمی‌شوند.</p>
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
                  {selected.map((product) => (
                    <td key={product.id} className={categoriesDiffer ? styles.different : undefined}>
                      {categoryLabels[product.category]}{renderDifference(categoriesDiffer)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">سال معرفی</th>
                  {selected.map((product) => (
                    <td key={product.id} className={yearsDiffer && product.releaseYear !== undefined ? styles.different : undefined}>
                      {product.releaseYear ?? "اعلام نشده"}{renderDifference(yearsDiffer && product.releaseYear !== undefined)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">رنگ‌ها</th>
                  {selected.map((product) => (
                    <td key={product.id} className={colorsDiffer && product.colors.length > 0 ? styles.different : undefined}>
                      {product.colors.join("، ") || "ثبت نشده"}{renderDifference(colorsDiffer && product.colors.length > 0)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">قیمت</th>
                  {selected.map((product) => <td key={product.id}>{formatProductPrice(product)}</td>)}
                </tr>
                <tr>
                  <th scope="row">موجودی</th>
                  {selected.map((product) => <td key={product.id}>تأیید نشده</td>)}
                </tr>
                {specLabels.map((label) => {
                  const values = selected.map((product) => product.specifications.find((spec) => spec.label === label)?.value);
                  const different = valuesDiffer(values);

                  return (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      {selected.map((product) => {
                        const value = product.specifications.find((spec) => spec.label === label)?.value;
                        const showDifference = different && Boolean(value);

                        return (
                          <td key={product.id} className={showDifference ? styles.different : undefined}>
                            {value ? <SpecValue value={value} /> : "اطلاعات ثبت نشده"}{renderDifference(showDifference)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className={styles.footnote}>
            مقایسه فقط بر اساس داده‌های موجود در کاتالوگ محلی انجام می‌شود؛
            خالی‌بودن یک خانه به معنی نبود ویژگی در محصول نیست. نشان «متفاوت» فقط برای مقادیر معلوم استفاده می‌شود.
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
