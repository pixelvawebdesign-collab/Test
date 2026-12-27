"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { accountApi, type AccountCart } from "@/lib/api/account";
import { products } from "@/data/products";
import { useOptionalStore } from "@/components/store/store-provider";
import styles from "./account-form.module.css";

export function AccountCartPage() {
  const auth = useAuth();
  const localStore = useOptionalStore();
  const pendingLocalItems = (localStore?.cart ?? []).map((entry) => ({
    entry,
    product: products.find((product) => product.id === entry.productId),
  }));
  const [cart, setCart] = useState<AccountCart | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!auth.accessToken) return;
    let active = true;
    void accountApi.cart(auth.accessToken).then((value) => { if (active) setCart(value); }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت سبد ناموفق بود."); });
    const refresh = () => {
      if (!auth.accessToken) return;
      void accountApi.cart(auth.accessToken).then((value) => { if (active) setCart(value); })
        .catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت سبد ناموفق بود."); });
    };
    window.addEventListener("nova-account-cart-updated", refresh);
    return () => { active = false; window.removeEventListener("nova-account-cart-updated", refresh); };
  }, [auth.accessToken]);
  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.user) return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / ACCOUNT CART</p><h1>ابتدا وارد حساب شوید</h1><p>برای مشاهده سبد سفارش و ادامه فرایند خرید، ورود یا ثبت‌نام کنید.</p></header>
    <section className={styles.panel}>
      <div className={styles.links}>
        <Link href="/account/login?next=%2Faccount%2Fcart">ورود به حساب</Link>
        <Link href="/account/register?next=%2Faccount%2Fcart">ساخت حساب جدید</Link>
      </div>
    </section>
  </main>;
  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / ACCOUNT CART</p><h1>سبد خرید حساب</h1><p><Link href="/account">بازگشت به حساب</Link></p></header>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {auth.error ? <p className={styles.error} role="status">{auth.error}</p> : null}
    {!cart ? <p className={styles.muted}>در حال دریافت سبد…</p> : cart.items.length ? <>
      <section className={styles.cards}>{cart.items.map((item) => <article className={styles.card} key={item.id}>
        <h2>{item.products?.name || "محصول"}</h2>
        <p>{item.products?.brand} · {item.product_variants?.title}<br />تعداد: {item.quantity.toLocaleString("fa-IR")}</p>
        <div className={styles.cardActions}>
          <button type="button" disabled={item.quantity >= 99} onClick={() => {
            if (!auth.accessToken || item.quantity >= 99) return;
            void accountApi.updateCartItem(auth.accessToken, item.id, item.quantity + 1).then(() => setCart((current) => current ? { ...current, items: current.items.map((x) => x.id === item.id ? { ...x, quantity: item.quantity + 1 } : x) } : current)).catch((e: unknown) => setError(e instanceof Error ? e.message : "به‌روزرسانی تعداد ناموفق بود."));
          }}>افزایش تعداد +</button>
          <button type="button" disabled={item.quantity <= 1} onClick={() => {
            if (!auth.accessToken || item.quantity <= 1) return;
            void accountApi.updateCartItem(auth.accessToken, item.id, item.quantity - 1).then(() => setCart((current) => current ? { ...current, items: current.items.map((x) => x.id === item.id ? { ...x, quantity: item.quantity - 1 } : x) } : current)).catch((e: unknown) => setError(e instanceof Error ? e.message : "به‌روزرسانی تعداد ناموفق بود."));
          }}>کاهش تعداد −</button>
          <button type="button" onClick={() => {
            if (!auth.accessToken) return;
            void accountApi.removeCartItem(auth.accessToken, item.id).then(() => setCart((current) => current ? { ...current, items: current.items.filter((x) => x.id !== item.id) } : current)).catch((e: unknown) => setError(e instanceof Error ? e.message : "حذف قلم ناموفق بود."));
          }}>حذف از سبد</button>
        </div>
      </article>)}</section>
      <div className={styles.links}><Link href="/checkout">ادامه برای ثبت سفارش ←</Link></div>
      <p className={styles.muted}>قیمت نهایی هنگام ثبت سفارش از پایگاه داده و فهرست قیمت معتبر محاسبه می‌شود.</p>
    </> : <section className={styles.panel}><h2>سبد حساب خالی است.</h2><p className={styles.muted}>برای افزودن اقلام باید محصول و گونه معتبر از کاتالوگ فعال انتخاب شود.</p><Link href="/products">مشاهده کاتالوگ</Link></section>}
    {pendingLocalItems.length > 0 ? <section className={styles.panel} style={{ marginTop: 16 }}>
      <h2>اقلام محلی که هنوز منتقل نشده‌اند</h2>
      <button type="button" onClick={auth.retryCartSync}>تلاش مجدد برای انتقال امن</button>
      <p className={styles.muted}>این اقلام هنوز از طرف پایگاه داده تأیید نشده‌اند؛ بنابراین در مرورگر حفظ شده‌اند و وارد سفارش نمی‌شوند. می‌توانید انتقال را دوباره امتحان کنید.</p>
      <div className={styles.cards}>{pendingLocalItems.map(({ entry, product }) => <article className={styles.card} key={`${entry.productId}-${entry.variantId ?? "default"}-${entry.color ?? "default"}`}>
        <h2>{product?.name ?? entry.productId}</h2>
        <p>{entry.variantId ? product?.variants.find((variant) => variant.id === entry.variantId)?.value ?? entry.variantId : entry.color ?? "گونه پیش‌فرض"} · تعداد: {entry.quantity.toLocaleString("fa-IR")}</p>
        <button type="button" onClick={() => localStore?.removeFromCart(entry.productId, entry.variantId, entry.color)}>حذف از سبد محلی</button>
      </article>)}</div>
    </section> : null}
  </main>;
}
