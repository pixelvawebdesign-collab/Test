"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/account/auth-provider";
import { novaApi } from "@/lib/api/client";
import styles from "./catalog-admin.module.css";
import { CatalogMediaManager } from "./catalog-media-manager";

type CatalogProduct = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand: string;
  category: string;
  model_name: string | null;
  description: string | null;
  source_url: string | null;
  publication_status: "draft" | "published" | "archived";
  created_at: string;
  updated_at: string;
};
type DraftInput = {
  slug: string; sku: string; name: string; brand: string; category: string;
  model_name: string; description: string; source_url: string;
};
const emptyDraft: DraftInput = {
  slug: "", sku: "", name: "", brand: "", category: "case",
  model_name: "", description: "", source_url: "",
};
const statusLabel = { draft: "پیش‌نویس", published: "منتشرشده", archived: "بایگانی" } as const;

async function adminRequest<T>(accessToken: string, path: string, method: "GET" | "POST" | "PATCH" = "GET", body?: unknown) {
  return novaApi.request<T>(path as "/api/v1/admin/catalog/products", {
    method,
    headers: { authorization: "Bearer " + accessToken },
    ...(body !== undefined ? { body } : {}),
  });
}

export function CatalogAdminPanel() {
  const { accessToken, user, isReady } = useAuth();
  const [items, setItems] = useState<CatalogProduct[]>([]);
  const [draft, setDraft] = useState<DraftInput>({ ...emptyDraft });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    const result = await adminRequest<{ items: CatalogProduct[] }>(accessToken, "/api/v1/admin/catalog/products");
    if ("error" in result) setError(result.error.message);
    else { setItems(result.data.items); setError(""); }
    setLoading(false);
  }, [accessToken]);

  useEffect(() => {
    if (!isReady || !accessToken) return;
    let active = true;
    void adminRequest<{ items: CatalogProduct[] }>(accessToken, "/api/v1/admin/catalog/products")
      .then((result) => {
        if (!active) return;
        if ("error" in result) setError(result.error.message);
        else { setItems(result.data.items); setError(""); }
      })
      .catch(() => { if (active) setError("دریافت محصولات کاتالوگ ممکن نشد."); });
    return () => { active = false; };
  }, [isReady, accessToken]);

  function updateDraft(key: keyof DraftInput, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products", "POST", {
      ...draft,
      sku: draft.sku.trim() || null,
      model_name: draft.model_name.trim() || null,
      description: draft.description.trim() || null,
    });
    if ("error" in result) setError(result.error.message);
    else {
      setDraft({ ...emptyDraft });
      setMessage("پیش‌نویس محصول در پایگاه داده اصلی ذخیره شد.");
      await refresh();
    }
    setSaving(false);
  }

  async function updateProduct(product: CatalogProduct, form: HTMLFormElement) {
    if (!accessToken) return;
    const data = new FormData(form);
    const body = {
      name: String(data.get("name") || ""),
      brand: String(data.get("brand") || ""),
      category: String(data.get("category") || ""),
      model_name: String(data.get("model_name") || "") || null,
      sku: String(data.get("sku") || "") || null,
      source_url: String(data.get("source_url") || ""),
      description: String(data.get("description") || "") || null,
    };
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products/" + product.id, "PATCH", body);
    if ("error" in result) setError(result.error.message);
    else { setMessage("اطلاعات محصول به‌روزرسانی شد."); await refresh(); }
    setSaving(false);
  }

  async function archiveProduct(product: CatalogProduct) {
    if (!accessToken || product.publication_status === "archived") return;
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products/" + product.id, "PATCH", { publication_status: "archived" });
    if ("error" in result) setError(result.error.message);
    else { setMessage("محصول به بایگانی منتقل شد."); await refresh(); }
    setSaving(false);
  }

  if (!isReady) return <main className={styles.page}><p>در حال بررسی نشست کاربری…</p></main>;
  if (!user || !accessToken) return <main className={styles.page}><section className={styles.login}><h1>مدیریت کاتالوگ NOVA</h1><p>برای دسترسی به ابزار مدیریت محصولات وارد حساب مدیریتی شو.</p><Link href="/account/login">ورود به حساب</Link></section></main>;

  return <main className={styles.page} dir="rtl">
    <header className={styles.header}>
      <div><span className={styles.eyebrow}>NOVA / CATALOG OPERATIONS</span><h1>مدیریت کاتالوگ فیزیکی</h1><p>ثبت و ویرایش پیش‌نویس محصولات در پایگاه داده اصلی.</p></div>
      <Link href="/">بازگشت به فروشگاه</Link>
    </header>

    {message ? <p className={styles.success} role="status">{message}</p> : null}
    {error ? <p className={styles.error} role="alert">{error}</p> : null}

    <section className={styles.panel}>
      <div className={styles.panelHeading}><h2>افزودن محصول</h2><span>ذخیره به‌صورت پیش‌نویس</span></div>
      <form className={styles.form} onSubmit={createProduct}>
        <label>نام محصول<input required minLength={2} maxLength={180} value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} /></label>
        <label>شناسه انگلیسی (Slug)<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} placeholder="phone-case-model" value={draft.slug} onChange={(e) => updateDraft("slug", e.target.value)} dir="ltr" /></label>
        <label>برند<input required maxLength={100} value={draft.brand} onChange={(e) => updateDraft("brand", e.target.value)} /></label>
        <label>دسته‌بندی<input required maxLength={100} value={draft.category} onChange={(e) => updateDraft("category", e.target.value)} /></label>
        <label>مدل دستگاه<input maxLength={120} value={draft.model_name} onChange={(e) => updateDraft("model_name", e.target.value)} /></label>
        <label>SKU<input maxLength={100} value={draft.sku} onChange={(e) => updateDraft("sku", e.target.value)} dir="ltr" /></label>
        <label className={styles.wide}>منبع معتبر محصول (HTTPS)<input required type="url" placeholder="https://manufacturer.example/product" value={draft.source_url} onChange={(e) => updateDraft("source_url", e.target.value)} dir="ltr" /></label>
        <label className={styles.wide}>توضیحات<textarea rows={3} maxLength={10000} value={draft.description} onChange={(e) => updateDraft("description", e.target.value)} /></label>
        <button type="submit" disabled={saving}>{saving ? "در حال ذخیره…" : "ثبت پیش‌نویس"}</button>
      </form>
    </section>

    <section className={styles.listSection}>
      <div className={styles.panelHeading}><h2>محصولات ثبت‌شده</h2><span>{items.length.toLocaleString("fa-IR")} رکورد</span></div>
      {loading ? <p className={styles.empty}>در حال دریافت محصولات…</p> : null}
      {!loading && !items.length ? <p className={styles.empty}>هنوز محصولی ثبت نشده است.</p> : null}
      <div className={styles.list}>
        {items.map((product) => <article className={styles.product} key={product.id}>
          <div className={styles.productTop}><div><strong>{product.name}</strong><small>{product.slug} · {product.created_at ? new Date(product.created_at).toLocaleDateString("fa-IR") : "—"}</small></div><span data-status={product.publication_status}>{statusLabel[product.publication_status]}</span></div>
          <form onSubmit={(e) => { e.preventDefault(); void updateProduct(product, e.currentTarget); }}>
          <div className={styles.form}>
            <label>نام<input name="name" required defaultValue={product.name} /></label>
            <label>برند<input name="brand" required defaultValue={product.brand} /></label>
            <label>دسته‌بندی<input name="category" required defaultValue={product.category} /></label>
            <label>مدل<input name="model_name" defaultValue={product.model_name || ""} /></label>
            <label>SKU<input name="sku" defaultValue={product.sku || ""} dir="ltr" /></label>
            <label className={styles.wide}>منبع HTTPS<input name="source_url" type="url" required defaultValue={product.source_url || ""} dir="ltr" /></label>
            <label className={styles.wide}>توضیحات<textarea name="description" rows={2} defaultValue={product.description || ""} /></label>
          </div>
          <div className={styles.actions}><button type="submit" disabled={saving}>ذخیره تغییرات</button><button type="button" className={styles.archive} disabled={saving || product.publication_status === "archived"} onClick={() => void archiveProduct(product)}>انتقال به بایگانی</button></div>
          </form>
          <CatalogMediaManager productId={product.id} />
        </article>)}
      </div>
    </section>
    <p className={styles.note}>انتشار عمومی در این مرحله عمداً غیرفعال است؛ تا زمانی که رسانه تأییدشده، قیمت معتبر، موجودی و شرایط ارسال متصل و بررسی نشده‌اند، هیچ محصولی منتشر نمی‌شود. تمام تغییرات محصول در رویدادهای مدیریتی ثبت می‌شوند.</p>
  </main>;
}
