"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { products } from "@/data/products";
import type { Product } from "@/types/product";
import type { CartEntry } from "@/components/store/store-provider";
import { useStore } from "@/components/store/store-provider";
import { useAuth } from "@/components/account/auth-provider";
import styles from "./cart-drawer.module.css";
import { formatProductPrice, formatToman, getProductPriceAmount } from "@/lib/product-pricing";

export function CartDrawer() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const { cart, isReady, setQuantity, removeFromCart } = useStore();
  const auth = useAuth();

  const items = useMemo(
    () => cart
      .map((entry) => ({
        entry,
        product: products.find((product) => product.id === entry.productId),
      }))
      .filter((item): item is { entry: CartEntry; product: Product } => item.product !== undefined),
    [cart],
  );
  const totalQuantity = items.reduce((total, item) => total + item.entry.quantity, 0);
  const subtotalToman =
    items.length > 0 && items.every(({ product }) => getProductPriceAmount(product) !== null)
      ? items.reduce((total, { entry, product }) => total + (getProductPriceAmount(product) ?? 0) * entry.quantity, 0)
      : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function closeDrawer() {
    setOpen(false);
  }


  return (
    <>
      {auth.user ? (
        <Link className={styles.trigger} href="/account/cart" aria-label="بازکردن سبد خرید حساب">
          <span className={styles.triggerIcon} aria-hidden="true">▱</span>
          <span>سبد خرید</span>
          <strong>حساب</strong>
        </Link>
      ) : isReady && items.length > 0 ? (
        <button
          type="button"
          className={styles.trigger}
          aria-label="بازکردن سبد خرید"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <span className={styles.triggerIcon} aria-hidden="true">▱</span>
          <span>سبد خرید</span>
          <strong>{totalQuantity.toLocaleString("fa-IR")}</strong>
        </button>
      ) : null}

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      >
        <div className={styles.drawer}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>NOVA / YOUR BAG</p>
              <h2 id={titleId}>سبد خرید سریع</h2>
              <span>{totalQuantity.toLocaleString("fa-IR")} عدد در سبد محلی</span>
            </div>
            <button type="button" className={styles.close} onClick={closeDrawer} aria-label="بستن سبد خرید">×</button>
          </header>

          {items.length > 0 ? (
            <div className={styles.items}>
              {items.map(({ entry, product }) => (
                <article className={styles.item} key={`${entry.productId}-${entry.variantId ?? "default"}-${entry.color ?? "default"}`}>
                  <Link
                    className={styles.itemName}
                    href={`/products/${product.slug}`}
                    onClick={closeDrawer}
                  >
                    <span>{product.brand}</span>
                    <strong>{product.name}</strong>
                  </Link>
                  <div className={styles.itemMeta}>
                    {entry.color ? <span>رنگ: {entry.color}</span> : null}
                    {entry.variantId ? (
                      <span>{product.variants.find((variant) => variant.id === entry.variantId)?.value ?? "پیکربندی انتخاب‌شده"}</span>
                    ) : null}
                    <span>{formatProductPrice(product)}</span>
                  </div>
                  <div className={styles.itemActions}>
                    <div className={styles.quantity} aria-label={`تعداد ${product.name}`}>
                      <button
                        type="button"
                        aria-label={`کاهش تعداد ${product.name}`}
                        disabled={entry.quantity <= 1}
                        onClick={() => setQuantity(entry.productId, entry.quantity - 1, entry.variantId, entry.color)}
                      >−</button>
                      <output>{entry.quantity.toLocaleString("fa-IR")}</output>
                      <button
                        type="button"
                        aria-label={`افزایش تعداد ${product.name}`}
                        disabled={entry.quantity >= 99}
                        onClick={() => setQuantity(entry.productId, entry.quantity + 1, entry.variantId, entry.color)}
                      >+</button>
                    </div>
                    <button
                      className={styles.remove}
                      type="button"
                      onClick={() => removeFromCart(entry.productId, entry.variantId, entry.color)}
                    >
                      حذف
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <span>YOUR BAG / 00</span>
              <strong>سبد خرید شما خالی است.</strong>
              <p>برای شروع، محصولی را از کاتالوگ انتخاب کنید.</p>
              <Link href="/products" onClick={closeDrawer}>مشاهده محصولات</Link>
            </div>
          )}

          <footer className={styles.footer}>
            {items.length > 0 ? (
              <>
                <div>
                  <span>مبلغ سبد</span>
                  <strong>{formatToman(subtotalToman) ?? "در انتظار قیمت معتبر"}</strong>
                </div>
                <p>این سبد نمایشی است؛ پرداخت یا ثبت سفارش واقعی انجام نمی‌شود.</p>
                <Link href="/cart" onClick={closeDrawer}>مشاهده سبد کامل <span aria-hidden="true">↗</span></Link>
              </>
            ) : (
              <Link href="/products" onClick={closeDrawer}>بازگشت به کاتالوگ</Link>
            )}
          </footer>
        </div>
      </dialog>
    </>
  );
}
