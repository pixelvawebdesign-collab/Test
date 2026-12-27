"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { accountApi, type AccountAddress, type AccountCart } from "@/lib/api/account";
import styles from "./account-form.module.css";

export function CheckoutPage() {
  const auth = useAuth();
  const [cart, setCart] = useState<AccountCart | null>(null);
  const [addresses, setAddresses] = useState<AccountAddress[]>([]);
  const [addressId, setAddressId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<{ order_number: string; status: string; total_toman: number } | null>(null);
  useEffect(() => {
    if (!auth.accessToken) return;
    let active = true;
    Promise.all([accountApi.cart(auth.accessToken), accountApi.addresses(auth.accessToken)]).then(([nextCart, nextAddresses]) => {
      if (!active) return;
      setCart(nextCart); setAddresses(nextAddresses.items);
      setAddressId(nextAddresses.items.find((a) => a.is_default)?.id || nextAddresses.items[0]?.id || "");
    }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت اطلاعات پرداخت ناموفق بود."); });
    return () => { active = false; };
  }, [auth.accessToken]);
  async function submit() {
    if (!auth.accessToken || !addressId) return;
    setBusy(true); setError(null);
    try {
      const result = await accountApi.checkout(auth.accessToken, addressId, crypto.randomUUID());
      setOrder(result);
    } catch (e) { setError(e instanceof Error ? e.message : "ثبت سفارش انجام نشد."); }
    finally { setBusy(false); }
  }
  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.user) return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / SECURE CHECKOUT</p><h1>برای ثبت سفارش وارد شوید</h1><p>پس از ورود یا ساخت حساب، مستقیماً به همین مرحله بازمی‌گردید.</p></header>
    <section className={styles.panel}>
      <div className={styles.links}>
        <Link href="/account/login?next=%2Fcheckout">ورود به حساب</Link>
        <Link href="/account/register?next=%2Fcheckout">ساخت حساب جدید</Link>
      </div>
    </section>
  </main>;
  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / SECURE CHECKOUT</p><h1>ثبت سفارش</h1><p><Link href="/account/cart">بازگشت به سبد</Link></p></header>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {order ? <section className={styles.panel}><p className={styles.success}>سفارش {order.order_number} ایجاد شد و در انتظار پرداخت است.</p><p className={styles.muted}>درگاه پرداخت هنوز پیکربندی نشده؛ هیچ تراکنشی انجام نشده است.</p><Link href="/account/orders">مشاهده سفارش‌ها</Link></section> : <>
      <section className={styles.panel}>
        <h2>اقلام سبد</h2>
        {!cart ? <p className={styles.muted}>در حال بارگذاری…</p> : cart.items.length ? cart.items.map((item) => <p key={item.id}>{item.products?.name} · {item.product_variants?.title} × {item.quantity}</p>) : <p className={styles.muted}>سبد حساب خالی است.</p>}
      </section>
      <section className={styles.panel} style={{ marginTop: 16 }}>
        <h2>نشانی ارسال</h2>
        {addresses.length ? <label className={styles.field}>انتخاب نشانی<select value={addressId} onChange={(e) => setAddressId(e.target.value)}>{addresses.map((a) => <option value={a.id} key={a.id}>{a.recipient_name} — {a.province}، {a.city} {a.is_default ? "(پیش‌فرض)" : ""}</option>)}</select></label> : <p className={styles.muted}>برای ثبت سفارش ابتدا نشانی اضافه کنید. <Link href="/account/addresses">مدیریت نشانی‌ها</Link></p>}
        <button className={styles.button} type="button" disabled={busy || !addressId || !cart?.items.length} onClick={() => void submit()}>{busy ? "در حال ثبت…" : "ثبت سفارش و محاسبه مبلغ معتبر"}</button>
        <p className={styles.muted}>قیمت، موجودی و هزینه ارسال فقط در سمت پایگاه داده محاسبه می‌شود. در صورت نبود قیمت یا روش ارسال فعال، سفارش ثبت نخواهد شد.</p>
      </section>
    </>}
  </main>;
}
