"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "./auth-provider";
import { accountApi } from "@/lib/api/account";
import styles from "./account-form.module.css";

function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}
function getOrderId() { return new URLSearchParams(window.location.search).get("id") || ""; }
export function OrderDetailPage() {
  const auth = useAuth();
  const id = useSyncExternalStore(subscribe, getOrderId, () => "");
  const [order, setOrder] = useState<{ order_number: string; status: string; total_toman: number; address_snapshot: Record<string, unknown>; order_items: Array<{ sku_snapshot: string; product_snapshot: Record<string, unknown>; quantity: number; line_total_toman: number }> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!auth.accessToken || !id) return;
    let active = true;
    void accountApi.order(auth.accessToken, id).then((value) => { if (active) setOrder(value); }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت سفارش ناموفق بود."); });
    return () => { active = false; };
  }, [auth.accessToken, id]);
  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.user) return <main className={styles.page}><Link href="/account/login">ابتدا وارد حساب شوید.</Link></main>;
  if (!id) return <main className={styles.page}><p className={styles.error}>شناسه سفارش معتبر نیست.</p></main>;
  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / ORDER DETAILS</p><h1>{order?.order_number || "جزئیات سفارش"}</h1><p><Link href="/account/orders">بازگشت به سفارش‌ها</Link></p></header>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {!order ? <p className={styles.muted}>در حال دریافت جزئیات…</p> : <>
      <section className={styles.panel}><h2>وضعیت: {order.status}</h2><p>مبلغ کل: {Number(order.total_toman).toLocaleString("fa-IR")} تومان</p><p>{String(order.address_snapshot.city || "")}، {String(order.address_snapshot.province || "")}<br />{String(order.address_snapshot.street_address || "")}</p></section>
      <section className={styles.cards}>{order.order_items.map((item, index) => <article className={styles.card} key={item.sku_snapshot + index}><h2>{String(item.product_snapshot.name || item.sku_snapshot)}</h2><p>تعداد: {item.quantity.toLocaleString("fa-IR")} · جمع: {Number(item.line_total_toman).toLocaleString("fa-IR")} تومان</p></article>)}</section>
    </>}
  </main>;
}
