"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/account/auth-provider";
import { categoryLabels, products as localProducts } from "@/data/products";
import { novaApi } from "@/lib/api/client";
import styles from "./admin-dashboard.module.css";

type AdminProduct = {
  id: string; slug: string; name: string; brand: string; category: string;
  publication_status: "draft" | "published" | "archived"; updated_at: string;
  specifications?: readonly { name: string; value: string }[];
};
type AdminResult = { items: AdminProduct[]; totalItems: number };

async function readAdminCatalog(token: string) {
  return novaApi.request<AdminResult>("/api/v1/admin/catalog/products", {
    method: "GET", headers: { authorization: "Bearer " + token },
  });
}


type PreviewProduct = {
  slug: string;
  name: string;
  brand: string;
  category: string;
  model: string;
};

function normalizeCatalogSearch(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .toLocaleLowerCase("fa")
    .trim();
}

function AdminCatalogPreview({ products }: { products: readonly PreviewProduct[] }) {
  const [activeTab, setActiveTab] = useState<"products" | "categories">("products");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const term = normalizeCatalogSearch(query);
    if (!term) return products;
    return products.filter((product) => normalizeCatalogSearch([
      product.name, product.brand, product.model, product.category,
      categoryLabels[product.category as keyof typeof categoryLabels] ?? "",
    ].join(" ")).includes(term));
  }, [products, query]);
  const categories = useMemo(() => Object.entries(categoryLabels).map(([id, label]) => ({
    id, label, count: products.filter((product) => product.category === id).length,
  })).filter((category) => category.count > 0), [products]);

  return <section className={styles.preview} aria-labelledby="admin-preview-title">
    <div className={styles.panelHeader}>
      <div><span className={styles.eyebrow}>READ-ONLY CATALOG SNAPSHOT</span><h2 id="admin-preview-title">پیش‌نمایش مدیریت NOVA</h2></div>
      <span className={styles.previewNote}>نمایش فقط‌خواندنی کاتالوگ محلی</span>
    </div>
    <div className={styles.previewTabs} role="tablist" aria-label="بخش‌های پیش‌نمایش مدیریت">
      <button type="button" role="tab" aria-selected={activeTab === "products"} onClick={() => setActiveTab("products")}>محصولات</button>
      <button type="button" role="tab" aria-selected={activeTab === "categories"} onClick={() => setActiveTab("categories")}>دسته‌بندی‌ها</button>
    </div>
    {activeTab === "products" ? <>
      <label className={styles.previewSearch}>جست‌وجوی کاتالوگ
        <input aria-label="جست‌وجوی کاتالوگ" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام، برند، مدل یا دسته‌بندی…" />
      </label>
      <div className={styles.previewTableWrap}>
        <table className={styles.previewTable}>
          <thead><tr><th>محصول</th><th>برند</th><th>مدل</th><th>دسته‌بندی</th></tr></thead>
          <tbody>
            {filtered.map((product) => <tr key={product.slug}>
              <td><Link href={"/products/" + product.slug + "/"}>{product.name}</Link></td>
              <td>{product.brand}</td><td>{product.model}</td>
              <td>{categoryLabels[product.category as keyof typeof categoryLabels] ?? product.category}</td>
            </tr>)}
            {!filtered.length ? <tr><td colSpan={4}>محصولی با این عبارت پیدا نشد.</td></tr> : null}
          </tbody>
        </table>
      </div>
      <span className={styles.previewCount}>{filtered.length.toLocaleString("fa-IR")} از {products.length.toLocaleString("fa-IR")} محصول</span>
    </> : <div className={styles.categoryGrid}>
      {categories.map((category) => <article key={category.id}>
        <strong>{category.label}</strong>
        <span>{category.count.toLocaleString("fa-IR")} محصول در کاتالوگ محلی</span>
      </article>)}
    </div>}
  </section>;
}

export function AdminDashboard() {
  const { accessToken, user, isReady } = useAuth();
  const [items, setItems] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!isReady) return;
    if (!accessToken) return;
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
  const previewProducts = useMemo<readonly PreviewProduct[]>(() =>
    items.length
      ? items.map((item) => ({ slug: item.slug, name: item.name, brand: item.brand, category: item.category, model: item.specifications?.find((spec) => /^(model|مدل)$/i.test(spec.name.trim()))?.value || "" }))
      : localProducts.map((item) => ({ slug: item.slug, name: item.name, brand: item.brand, category: item.category, model: item.model })),
  [items]);

  if (!isReady) return <main className={styles.page}><p>در حال بررسی نشست…</p></main>;
  if (!user || !accessToken) return <main className={styles.page} dir="rtl"><section className={styles.login}><h1>NOVA CONTROL</h1><p>برای ورود به ابزارهای مدیریتی و ویرایش محصولات، ابتدا وارد حساب مدیر شوید.</p><Link href="/account/login">ورود به حساب ↗</Link></section><section className={styles.main}><AdminCatalogPreview products={previewProducts} /></section></main>;

  return <main className={styles.page} dir="rtl">
    <aside className={styles.sidebar}>
      <Link href="/admin" className={styles.logo}><span>N</span><strong>NOVA</strong><small>CONTROL</small></Link>
      <p className={styles.sideLabel}>WORKSPACE</p>
      <Link href="/admin" className={styles.activeNav}>◈ <span>نمای کلی</span></Link>
      <Link href="/admin/catalog" className={styles.navLink}>▦ <span>کاتالوگ فیزیکی</span></Link>
      <Link href="/admin/digital" className={styles.navLink}>◇ <span>محصولات دیجیتال</span></Link>
      <Link href="/admin/header" className={styles.navLink}>⌘ <span>Header Studio</span></Link>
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
            <Link href="/admin/header"><span className={styles.quickIcon}>⌘</span><span><strong>Header Studio</strong><small>پیکربندی پیش‌نویس هدر و ساختار ناوبری</small></span><b>↗</b></Link>
            <Link href="/products"><span className={styles.quickIcon}>⌂</span><span><strong>مشاهده فروشگاه</strong><small>بررسی تجربه عمومی کاتالوگ و محصولات</small></span><b>↗</b></Link>
          </div>
          <div className={styles.statusLine}><span className={styles.online}></span><span>احراز هویت از Supabase Auth</span><span>·</span><span>مجوز از نقش‌های پایگاه داده</span></div>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><span className={styles.eyebrow}>RECENTLY UPDATED</span><h2>آخرین محصولات</h2></div><Link href="/admin/catalog">مشاهده همه ↗</Link></div>
          {loading ? <p className={styles.placeholder}>در حال دریافت اطلاعات…</p> : recent.length ? <div className={styles.recent}>{recent.map((item) => <div key={item.id}><span className={styles.productMark}>N</span><span><strong>{item.name}</strong><small>{item.brand} · {item.category}</small></span><em data-status={item.publication_status}>{item.publication_status === "published" ? "منتشرشده" : item.publication_status === "draft" ? "پیش‌نویس" : "بایگانی"}</em></div>)}</div> : <p className={styles.placeholder}>{error ? "داده‌ها در دسترس نیستند." : "هنوز محصولی وجود ندارد."}</p>}
        </section>
      </div>
      <AdminCatalogPreview products={previewProducts} />
      <div className={styles.bottomNote}><span>SECURE BY DESIGN</span><p>دسترسی مدیریتی در سمت دیتابیس کنترل می‌شود؛ نقش‌ها از جدول‌های امن RBAC خوانده می‌شوند و هیچ کلید محرمانه‌ای در مرورگر قرار نمی‌گیرد.</p><span>{archived.toLocaleString("fa-IR")} رکورد بایگانی‌شده</span></div>
    </section>
  </main>;
}
