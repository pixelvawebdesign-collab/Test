"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { products } from "@/data/products";
import { useStore } from "@/components/store/store-provider";
import styles from "./compare-tray.module.css";

export function CompareTray() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const { compareIds, removeFromCompare, clearCompare, isReady } = useStore();

  const selected = useMemo(
    () => compareIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product) => product !== undefined),
    [compareIds],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  function closeTray() {
    setOpen(false);
  }

  return (
    <>
      {isReady && selected.length > 0 ? (
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-label={`مشاهده مقایسه، ${selected.length} محصول`}
        onClick={() => setOpen(true)}
      >
        <span className={styles.icon} aria-hidden="true">⇄</span>
        <span>مقایسه محصولات</span>
        <strong>{selected.length.toLocaleString("fa-IR")}</strong>
      </button>
      ) : null}

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      >
        <div className={styles.panel}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>NOVA / COMPARE</p>
              <h2 id={titleId}>مقایسه محصولات</h2>
              <span>{selected.length.toLocaleString("fa-IR")} از ۴ محصول انتخاب شده</span>
            </div>
            <button type="button" className={styles.close} onClick={closeTray} aria-label="بستن نوار مقایسه">×</button>
          </header>

          {selected.length > 0 ? (
          <div className={styles.items}>
            {selected.map((product) => (
              <article className={styles.item} key={product.id}>
                <Link href={`/products/${product.slug}`} onClick={closeTray}>
                  <span>{product.brand}</span>
                  <strong>{product.name}</strong>
                </Link>
                <button
                  type="button"
                  aria-label={`حذف ${product.name} از مقایسه`}
                  onClick={() => removeFromCompare(product.id)}
                >
                  حذف
                </button>
              </article>
            ))}
          </div>
          ) : (
            <div className={styles.empty}>
              <strong>فهرست مقایسه خالی شد.</strong>
              <p>از کاتالوگ محصول دیگری برای مقایسه انتخاب کنید.</p>
              <Link href="/products" onClick={closeTray}>مشاهده کاتالوگ</Link>
            </div>
          )}

          <footer className={styles.footer}>
            {selected.length > 0 ? (
              <>
                <button type="button" onClick={clearCompare}>پاک‌کردن انتخاب‌ها</button>
                <Link href="/compare" onClick={closeTray}>مشاهده جدول مقایسه <span aria-hidden="true">↗</span></Link>
              </>
            ) : (
              <Link href="/products" onClick={closeTray}>بازگشت به کاتالوگ</Link>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}
