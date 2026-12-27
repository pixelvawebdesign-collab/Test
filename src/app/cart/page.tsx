"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/account/auth-provider";
import { products } from "@/data/products";
import type { Product } from "@/types/product";
import type { CartEntry } from "@/components/store/store-provider";
import { useStore } from "@/components/store/store-provider";
import { ProductVisual } from "@/components/product/product-visual";
import { formatProductPrice, formatToman, getProductPriceAmount } from "@/lib/product-pricing";
import styles from "./page.module.css";

export default function CartPage() {
  const router = useRouter();
  const auth = useAuth();
  const { cart, isReady, setQuantity, removeFromCart, clearCart } = useStore();
  const [confirmClear, setConfirmClear] = useState(false);

  const items = useMemo(
    () =>
      cart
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

  return (
    <main className={styles.page}>
      <section className={styles.intro}>
        <p className={styles.kicker}>04 / YOUR SELECTION</p>
        <h1>سبد خرید، <span>شفاف و ساده.</span></h1>
        <p>این سبد فقط در مرورگر شما ذخیره می‌شود و سفارش واقعی ایجاد نمی‌کند.</p>
      </section>

      {!isReady ? (
        <p className={styles.status} role="status">در حال بازیابی سبد ذخیره‌شده…</p>
      ) : items.length === 0 ? (
        <section className={styles.empty}>
          <span>YOUR CART / 00</span>
          <h2>سبد شما خالی است.</h2>
          <p>برای شروع، محصولی را از کاتالوگ انتخاب کنید.</p>
          <Link href="/products">مشاهده محصولات</Link>
        </section>
      ) : (
        <section className={styles.layout} aria-label="اقلام سبد خرید">
          <div className={styles.items}>
            {items.map(({ entry, product }) => (
              <article className={styles.item} key={`${entry.productId}-${entry.variantId ?? "default"}-${entry.color ?? "default"}`}>
                <Link className={styles.visual} href={`/products/${product.slug}`}>
                  <ProductVisual product={product} />
                </Link>
                <div className={styles.itemInfo}>
                  <span>{product.brand}</span>
                  <h2><Link href={`/products/${product.slug}`}>{product.name}</Link></h2>
                  {entry.color ? <p>رنگ: {entry.color}</p> : null}
                  {entry.variantId ? (
                    <p>
                      {product.variants.find((variant) => variant.id === entry.variantId)?.value ?? "پیکربندی انتخاب‌شده"}
                    </p>
                  ) : null}
                  <div className={styles.controls}>
                    <div className={styles.quantity} aria-label={`تعداد ${product.name}`}>
                      <button
                        type="button"
                        aria-label={`کاهش تعداد ${product.name}`}
                        disabled={entry.quantity <= 1}
                        onClick={() => setQuantity(entry.productId, entry.quantity - 1, entry.variantId, entry.color)}
                      >−</button>
                      <output aria-live="polite">{entry.quantity.toLocaleString("fa-IR")}</output>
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
                </div>
                <div className={styles.price}>
                  <span>{formatProductPrice(product)}</span>
                  <strong>
                    {formatToman(
                      getProductPriceAmount(product) === null
                        ? null
                        : (getProductPriceAmount(product) ?? 0) * entry.quantity,
                    ) ?? "جمع این قلم نامشخص"}
                  </strong>
                </div>
              </article>
            ))}
          </div>

          <aside className={styles.summary}>
            <p className={styles.kicker}>ORDER SUMMARY / DEMO</p>
            <h2>خلاصه سبد</h2>
            <div className={styles.summaryRow}>
              <span>تعداد اقلام</span>
              <strong>{totalQuantity}</strong>
            </div>
            <div className={styles.summaryRow}>
              <span>جمع جزء</span>
              <strong>{formatToman(subtotalToman) ?? "قابل محاسبه نیست"}</strong>
            </div>
            <div className={styles.summaryTotal}>
              <span>مبلغ نهایی</span>
              <strong>{formatToman(subtotalToman) ?? "پس از درج قیمت معتبر"}</strong>
            </div>
            <button
              className={styles.checkout}
              type="button"
              onClick={() => router.push(auth.user ? "/account/cart" : "/account/login?next=%2Faccount%2Fcart")}
            >
              {auth.user ? "ادامه با سبد سفارش حساب" : "ورود و ادامه سفارش"}
            </button>
            <p className={styles.demoNote} role="note">
              این سبد در مرورگر ذخیره می‌شود و به سبد حساب منتقل نمی‌شود. برای جلوگیری از ثبت سفارش نادرست، فقط اقلام ثبت‌شده در سبد حساب و کاتالوگ سمت سرور وارد مرحله سفارش می‌شوند.
            </p>
            <button className={styles.clear} type="button" onClick={() => setConfirmClear(true)}>
              خالی‌کردن سبد
            </button>
            {confirmClear ? (
              <div className={styles.clearConfirmation} role="group" aria-labelledby="clear-cart-title" aria-describedby="clear-cart-description">
                <strong id="clear-cart-title">سبد خرید خالی شود؟</strong>
                <p id="clear-cart-description">این کار همه اقلام ذخیره‌شده در سبد محلی را حذف می‌کند.</p>
                <div>
                  <button type="button" onClick={() => { clearCart(); setConfirmClear(false); }}>بله، سبد را خالی کن</button>
                  <button type="button" onClick={() => setConfirmClear(false)}>انصراف</button>
                </div>
              </div>
            ) : null}
          </aside>
        </section>
      )}

    </main>
  );
}
