"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { accountApi, type AccountOrder } from "@/lib/api/account";
import styles from "./account-form.module.css";

const statusLabels: Record<string, string> = {
  pending_payment: "در انتظار پرداخت", paid: "پرداخت‌شده", processing: "در حال آماده‌سازی",
  ready_to_ship: "آماده ارسال", shipped: "ارسال‌شده", delivered: "تحویل‌شده",
  cancelled: "لغوشده", payment_failed: "پرداخت ناموفق", refunded: "بازپرداخت‌شده",
  partially_refunded: "بازپرداخت جزئی",
};
export function OrdersPage() {
  const auth = useAuth();
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!auth.accessToken) return;
    let active = true;
    void accountApi.orders(auth.accessToken).then((r) => { if (active) setOrders(r.items); }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت سفارش‌ها ناموفق بود."); });
    return () => { active = false; };
  }, [auth.accessToken]);
  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.user) return <main className={styles.page}><Link href="/account/login">ابتدا وارد حساب شوید.</Link></main>;
  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / ORDER HISTORY</p><h1>سفارش‌های من</h1><p><Link href="/account">بازگشت به حساب</Link></p></header>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    <section className={styles.cards}>{orders.length ? orders.map((order) => <article className={styles.card} key={order.id}>
      <h2>{order.order_number}</h2>
      <p>وضعیت: {statusLabels[order.status] || order.status}<br />مبلغ: {Number(order.total_toman).toLocaleString("fa-IR")} تومان<br />تاریخ: {new Date(order.created_at).toLocaleDateString("fa-IR")}</p>
      <Link href={"/account/orders/view?id=" + order.id}>جزئیات سفارش ←</Link>
    </article>) : <p className={styles.muted}>هنوز سفارشی برای این حساب ثبت نشده است.</p>}</section>
  </main>;
}
