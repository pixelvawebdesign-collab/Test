"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/account/auth-provider";
import { novaApi } from "@/lib/api/client";
import styles from "./admin-dashboard.module.css";

type AdminProduct = {
  id: string; slug: string; name: string; brand: string; category: string;
  publication_status: "draft" | "published" | "archived"; updated_at: string;
  specifications?: readonly { name: string; value: string }[];
};
type AdminResult = { items: AdminProduct[]; totalItems: number };

async function readAdminCatalog(token: string) {
  return novaApi.request<AdminResult>("/api/v1/admin/catalog/products" as "/api/v1/admin/catalog/products", {
    method: "GET", headers: { authorization: "Bearer " + token },
  });
}

export function AdminDashboard() {
  const { accessToken, user, isReady } = useAuth();
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!isReady) return;
    if (!accessToken) { setLoading(false); return; }
    let active = true;
    void readAdminCatalog(accessToken).then((result) => {
      if (!active) return;
      if ("error" in result) setError(result.error.message);
      else { setItems(result.data.items); setError(""); }
      setLoading(false);
    }).catch(() => { if (active) { setError("ارتباط با API مدیریت برقرار نشد."); setLoading(false); } });
    return () => { active = false; };
  }, [accessToken, isReady]);

  const published = items.filter((item) => item.publication_status === "published").length;
  const drafts = items.filter((item) => item.publication_status === "draft").length;
  const archived = items.filter((item) => item.publication_status === "archived").length;
  const specCount = items.reduce((total, item) => total + (item.specifications?.length || 0), 0);
  const recent = [...items].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)).slice(0, 6);

  if (!isReady) return <main className={styles.page}><p>در حال بررسی نشست…</p></main>;
  if (!user || !accessToken) return <main className={styles.page}><section className={styles.login}><h1>NOVA CONTROL</h1><p>برای ورود به داشبورد مدیریت، ابتدا وارد حساب شوید.</p><Link href="/account/login">ورود به حساب ↗</Link></section></main>;

  return <main className={styles.page} dir="rtl">
    <aside className={styles.sidebar}>
      <Link href="/admin" className={styles.logo}><span>N</span><strong>NOVA</strong><small>CONTROL</small></Link>
      <p className={styles.sideLabel}>WORKSPACE</p>
      <Link href="/admin" className={styles.activeNav}>◈ <span>نمای کلی</span></Link>
      <Link href="/admin/catalog" className={styles.navLink}>▦ <span>کاتالوگ فیزیکی</span></Link>
      <Link href="/admin/digital" className={styles.navLink}>◇ <span>محصولات دیجیتال</span></Link>
      <div className={styles.sideBottom}><span className={styles.online}></span><span>اتصال زنده به بک‌اند</span><Link href="/">بازگشت به فروشگاه ↗</Link></div>
    </aside>
    <section className={styles.main}>
      <header className={styles.header}>
        <div><p className={styles.eyebrow}>NOVA / ADMINISTRATION</p><h1>مرکز فرماندهی.</h1><p>مدیریت داده‌های فروشگاه و کنترل کاتالوگ از یک نقطه.</p></div>
        <div className={styles.user}><span className={styles.avatar}>N</span><div><strong>{user.email || "مدیر NOVA"}</strong><small>نشست احراز هویت‌شده</small></div></div>
      </header>
      {error ? <div className={styles.error} role="alert">{error}<p>برای مشاهده داده‌ها، مجوز مدیریتی و اتصال API را بررسی کنید.</p></div> : null}
      <div className={styles.sectionTitle}><div><span className={styles.eyebrow}>SYSTEM OVERVIEW</span><h2>وضعیت کاتالوگ</h2></div><span className={styles.live}><i></i>{loading ? "در حال همگام‌سازی" : error ? "اتصال ناموفق" : "داده زنده از بک‌اند"}</span></div>
      <div className={styles.metrics}>
        <article className={styles.metric}><span>کل محصولات</span><strong>{loading ? "—" : items.length.toLocaleString("fa-IR")}</strong><small>رکوردهای متصل به Supabase</small><span className={styles.metricIcon}>▦</span></article>
        <article className={styles.metric}><span>منتشرشده</span><strong>{loading ? "—" : published.toLocaleString("fa-IR")}</strong><small>نمایش در API عمومی فروشگاه</small><span className={styles.metricIcon}>↗</span></article>
        <article className={styles.metric}><span>پیش‌نویس</span><strong>{loading ? "—" : drafts.toLocaleString("fa-IR")}</strong><small>در انتظار تکمیل / انتشار</small><span className={styles.metricIcon}>✎</span></article>
        <article className={styles.metric}><span>مشخصات فنی</span><strong>{loading ? "—" : specCount.toLocaleString("fa-IR")}</strong><small>ویژگی‌های ذخیره‌شده</small><span className={styles.metricIcon}>⌘</span></article>
      </div>
      <div className={styles.columns}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><span className={styles.eyebrow}>QUICK ACCESS</span><h2>دسترسی سریع</h2></div></div>
          <div className={styles.quickLinks}>
            <Link href="/admin/catalog"><span className={styles.quickIcon}>▦</span><span><strong>مدیریت کاتالوگ</strong><small>افزودن، ویرایش، انتشار و بایگانی محصولات</small></span><b>↗</b></Link>
            <Link href="/admin/digital"><span className={styles.quickIcon}>◇</span><span><strong>فروشگاه دیجیتال</strong><small>مدیریت محصولات دیجیتال و همگام‌سازی</small></span><b>↗</b></Link>
            <Link href="/products"><span className={styles.quickIcon}>⌂</span><span><strong>مشاهده فروشگاه</strong><small>بررسی تجربه عمومی کاتالوگ و محصولات</small></span><b>↗</b></Link>
          </div>
          <div className={styles.statusLine}><span className={styles.online}></span><span>احراز هویت از Supabase Auth</span><span>·</span><span>مجوز از نقش‌های پایگاه داده</span></div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><span className={styles.eyebrow}>RECENTLY UPDATED</span><h2>آخرین محصولات</h2></div><Link href="/admin/catalog">مشاهده همه ↗</Link></div>
          {loading ? <p className={styles.placeholder}>در حال دریافت اطلاعات…</p> : recent.length ? <div className={styles.recent}>{recent.map((item) => <div key={item.id}><span className={styles.productMark}>N</span><span><strong>{item.name}</strong><small>{item.brand} · {item.category}</small></span><em data-status={item.publication_status}>{item.publication_status === "published" ? "منتشرشده" : item.publication_status === "draft" ? "پیش‌نویس" : "بایگانی"}</em></div>)}</div> : <p className={styles.placeholder}>{error ? "داده‌ها در دسترس نیستند." : "هنوز محصولی وجود ندارد."}</p>}
        </section>
      </div>
      <div className={styles.bottomNote}><span>SECURE BY DESIGN</span><p>دسترسی مدیریتی در سمت دیتابیس کنترل می‌شود؛ نقش‌ها از جدول‌های امن RBAC خوانده می‌شوند و هیچ کلید محرمانه‌ای در مرورگر قرار نمی‌گیرد.</p><span>{archived.toLocaleString("fa-IR")} رکورد بایگانی‌شده</span></div>
    </section>
  </main>;
}
