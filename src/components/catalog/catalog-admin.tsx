"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/account/auth-provider";
import { novaApi } from "@/lib/api/client";
import { ProductAssetsEditor } from "./product-assets-editor";
import styles from "./catalog-admin.module.css";

type Specification = { id?: string; name: string; value: string; unit?: string | null; sort_order?: number };
type CatalogProduct = {
  id: string; slug: string; sku: string | null; name: string; brand: string; category: string;
  model_name: string | null; description: string | null; source_url: string | null;
  publication_status: "draft" | "published" | "archived"; created_at: string; updated_at: string;
  specifications: readonly Specification[];
};
type DraftInput = {
  slug: string; sku: string; name: string; brand: string; category: string;
  model_name: string; description: string; source_url: string;
};
type StatusFilter = "all" | CatalogProduct["publication_status"];
const emptyDraft: DraftInput = { slug: "", sku: "", name: "", brand: "", category: "accessories", model_name: "", description: "", source_url: "" };
const statusLabel = { draft: "پیش‌نویس", published: "منتشرشده", archived: "بایگانی" } as const;

async function adminRequest<T>(accessToken: string, path: string, method: "GET" | "POST" | "PATCH" = "GET", body?: unknown) {
  return novaApi.request<T>(path as "/api/v1/admin/catalog/products", {
    method, headers: { authorization: "Bearer " + accessToken },
    ...(body !== undefined ? { body } : {}),
  });
}

function SpecificationEditor({ items, onChange }: { items: Specification[]; onChange: (items: Specification[]) => void }) {
  function update(index: number, field: "name" | "value" | "unit", value: string) {
    onChange(items.map((item, current) => current === index ? { ...item, [field]: value } : item));
  }
  return <div className={styles.specEditor}>
    {items.map((item, index) => <div className={styles.specRow} key={item.id || "new-" + index}>
      <input aria-label={"عنوان مشخصه " + (index + 1)} placeholder="عنوان مشخصه" value={item.name} maxLength={120} onChange={(event) => update(index, "name", event.target.value)} />
      <input aria-label={"مقدار مشخصه " + (index + 1)} placeholder="مقدار / توضیح" value={item.value} maxLength={2000} onChange={(event) => update(index, "value", event.target.value)} />
      <button type="button" className={styles.removeSpec} aria-label="حذف مشخصه" onClick={() => onChange(items.filter((_, current) => current !== index))}>×</button>
    </div>)}
    <button type="button" className={styles.addSpec} onClick={() => onChange([...items, { name: "", value: "", sort_order: items.length }])}>+ افزودن مشخصه</button>
  </div>;
}

function ProductEditor({
  product, saving, onSave, onArchive, accessToken,
}: {
  product: CatalogProduct; saving: boolean; accessToken: string;
  onSave: (product: CatalogProduct, body: Record<string, unknown>) => Promise<void>;
  onArchive: (product: CatalogProduct) => void;
}) {
  const [specifications, setSpecifications] = useState<Specification[]>(product.specifications.map((item) => ({ ...item })));
  const [expanded, setExpanded] = useState(false);
  const validSpecCount = specifications.filter((item) => item.name.trim() && item.value.trim()).length;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = {
      name: String(data.get("name") || ""),
      brand: String(data.get("brand") || ""),
      category: String(data.get("category") || ""),
      model_name: String(data.get("model_name") || "").trim() || null,
      sku: String(data.get("sku") || "").trim() || null,
      source_url: String(data.get("source_url") || "").trim() || null,
      description: String(data.get("description") || "").trim() || null,
      publication_status: String(data.get("publication_status") || "draft"),
      specifications: specifications.filter((item) => item.name.trim() && item.value.trim()).map((item, index) => ({
        name: item.name.trim(), value: item.value.trim(), unit: item.unit || null, sort_order: index,
      })),
    };
    await onSave(product, body);
  }

  return <article className={styles.productCard}>
    <button type="button" className={styles.productSummary} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
      <span className={styles.productIdentity}>
        <strong>{product.name}</strong>
        <small>{product.brand} · {product.category} · <bdi>{product.slug}</bdi></small>
      </span>
      <span className={styles.productMeta}>
        <span className={styles.status} data-status={product.publication_status}>{statusLabel[product.publication_status]}</span>
        <span className={styles.specCount}>{product.specifications.length.toLocaleString("fa-IR")} مشخصه</span>
        <span className={styles.chevron}>{expanded ? "−" : "+"}</span>
      </span>
    </button>
    {expanded ? <><form className={styles.editor} onSubmit={submit}>
      <div className={styles.editorGrid}>
        <label>نام نمایشی محصول<input name="name" required minLength={2} maxLength={180} defaultValue={product.name} /></label>
        <label>برند<input name="brand" required maxLength={100} defaultValue={product.brand} /></label>
        <label>دسته‌بندی / شناسه دسته<input name="category" required maxLength={100} defaultValue={product.category} /></label>
        <label>نام مدل<input name="model_name" maxLength={120} defaultValue={product.model_name || ""} /></label>
        <label>SKU / شناسه سازنده<input name="sku" maxLength={100} defaultValue={product.sku || ""} dir="ltr" /></label>
        <label>وضعیت انتشار<select name="publication_status" defaultValue={product.publication_status}>
          <option value="draft">پیش‌نویس</option><option value="published">انتشار در فروشگاه</option><option value="archived">بایگانی</option>
        </select></label>
        <label className={styles.full}>منبع معتبر محصول (اختیاری)<input name="source_url" type="url" defaultValue={product.source_url || ""} placeholder="https://..." dir="ltr" /></label>
        <label className={styles.full}>توضیحات کوتاه<textarea name="description" rows={3} maxLength={10000} defaultValue={product.description || ""} /></label>
      </div>
      <div className={styles.specHeading}>
        <div><h3>مشخصات فنی</h3><span>{validSpecCount.toLocaleString("fa-IR")} مورد معتبر برای ذخیره</span></div>
        <span>این فهرست مستقیماً در Supabase ذخیره می‌شود.</span>
      </div>
      <SpecificationEditor items={specifications} onChange={setSpecifications} />
      <div className={styles.editorActions}>
        <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره همه تغییرات"}</button>
        {product.publication_status !== "archived" ? <button className={styles.secondaryButton} type="button" disabled={saving} onClick={() => onArchive(product)}>انتقال به بایگانی</button> : null}
        <span className={styles.readonly}>شناسه یکتا: <bdi>{product.id}</bdi></span>
      </div>
    </form>
    <ProductAssetsEditor productId={product.id} productName={product.name} accessToken={accessToken} />
    </> : null}
  </article>;
}

export function CatalogAdminPanel() {
  const { accessToken, user, isReady } = useAuth();
  const [items, setItems] = useState<CatalogProduct[]>([]);
  const [draft, setDraft] = useState<DraftInput>({ ...emptyDraft });
  const [draftSpecs, setDraftSpecs] = useState<Specification[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    const result = await adminRequest<{ items: CatalogProduct[]; totalItems: number }>(
      accessToken, "/api/v1/admin/catalog/products" + (params.size ? "?" + params.toString() : ""),
    );
    if ("error" in result) setError(result.error.message);
    else { setItems(result.data.items); setError(""); }
    setLoading(false);
  }, [accessToken, query, statusFilter]);

  useEffect(() => {
    if (!isReady || !accessToken) return;
    const timer = window.setTimeout(() => { void refresh(); }, query.trim() ? 220 : 0);
    return () => window.clearTimeout(timer);
  }, [isReady, accessToken, refresh, query]);

  const counts = useMemo(() => ({
    total: items.length,
    published: items.filter((item) => item.publication_status === "published").length,
    draft: items.filter((item) => item.publication_status === "draft").length,
    archived: items.filter((item) => item.publication_status === "archived").length,
  }), [items]);

  function updateDraft(key: keyof DraftInput, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  async function createProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products", "POST", {
      ...draft, sku: draft.sku.trim() || null, model_name: draft.model_name.trim() || null,
      description: draft.description.trim() || null, source_url: draft.source_url.trim() || null,
      specifications: draftSpecs.filter((item) => item.name.trim() && item.value.trim()).map((item, index) => ({
        name: item.name.trim(), value: item.value.trim(), unit: null, sort_order: index,
      })),
    });
    if ("error" in result) setError(result.error.message);
    else {
      setDraft({ ...emptyDraft }); setDraftSpecs([]); setShowCreate(false);
      setMessage("محصول و مشخصات فنی با موفقیت در پایگاه داده ثبت شد.");
      await refresh();
    }
    setSaving(false);
  }
  async function saveProduct(product: CatalogProduct, body: Record<string, unknown>) {
    if (!accessToken) return;
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products/" + product.id, "PATCH", body);
    if ("error" in result) setError(result.error.message);
    else { setMessage("اطلاعات و مشخصات محصول به‌روزرسانی شد."); await refresh(); }
    setSaving(false);
  }
  async function archiveProduct(product: CatalogProduct) {
    if (!accessToken || product.publication_status === "archived") return;
    setSaving(true); setError(""); setMessage("");
    const result = await adminRequest<CatalogProduct>(accessToken, "/api/v1/admin/catalog/products/" + product.id, "PATCH", { publication_status: "archived" });
    if ("error" in result) setError(result.error.message);
    else { setMessage("محصول به بایگانی منتقل شد؛ اطلاعات و مشخصات آن حفظ شده‌اند."); await refresh(); }
    setSaving(false);
  }

  if (!isReady) return <main className={styles.page}><p className={styles.loading}>در حال بررسی نشست کاربری…</p></main>;
  if (!user || !accessToken) return <main className={styles.page}><section className={styles.login}><span className={styles.eyebrow}>NOVA / ADMIN ACCESS</span><h1>ورود به فضای مدیریت</h1><p>برای مشاهده و مدیریت کاتالوگ، با حساب ثبت‌شده در بک‌اند وارد شوید.</p><Link href="/account/login">ورود به حساب کاربری ↗</Link></section></main>;

  return <main className={styles.page} dir="rtl">
    <header className={styles.header}>
      <div className={styles.brandLine}><span className={styles.brandMark}>N</span><span>NOVA CONTROL</span><span className={styles.dividerMark}>/</span><span>مدیریت کاتالوگ</span></div>
      <div className={styles.headerTools}><Link href="/admin">داشبورد مدیریت</Link><Link href="/">مشاهده فروشگاه ↗</Link></div>
    </header>
    <section className={styles.hero}>
      <div><p className={styles.eyebrow}>PRODUCT OPERATIONS / DATABASE LIVE</p><h1>مدیریت <span>کاتالوگ.</span></h1><p>مدیریت نام، مدل، برند، دسته‌بندی، وضعیت انتشار و تمام مشخصات فنی محصولات؛ داده‌ها مستقیماً در پایگاه داده NOVA ذخیره می‌شوند.</p></div>
      <button className={styles.createButton} type="button" onClick={() => setShowCreate((value) => !value)}>{showCreate ? "بستن فرم" : "+ افزودن محصول"}</button>
    </section>
    <div className={styles.accountBar}><span className={styles.liveDot}></span><span>نشست فعال مدیریتی</span><span className={styles.accountEmail}>{user.email || "حساب احراز هویت‌شده"}</span><button type="button" onClick={() => void refresh()}>↻ تازه‌سازی</button></div>
    {message ? <p className={styles.success} role="status">{message}</p> : null}
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    <section className={styles.stats}>
      <div className={styles.statCard}><span>کل رکوردهای کاتالوگ</span><strong>{counts.total.toLocaleString("fa-IR")}</strong><small>محصول در دیتابیس</small></div>
      <div className={styles.statCard}><span>منتشرشده</span><strong>{counts.published.toLocaleString("fa-IR")}</strong><small>قابل نمایش در API فروشگاه</small></div>
      <div className={styles.statCard}><span>پیش‌نویس</span><strong>{counts.draft.toLocaleString("fa-IR")}</strong><small>در انتظار تکمیل</small></div>
      <div className={styles.statCard}><span>بایگانی</span><strong>{counts.archived.toLocaleString("fa-IR")}</strong><small>حفظ‌شده و غیرفعال</small></div>
    </section>
    {showCreate ? <section className={styles.createPanel}>
      <div className={styles.panelTitle}><div><p className={styles.eyebrow}>NEW CATALOG ENTRY</p><h2>افزودن محصول جدید</h2></div><span>پیش‌نویس تا زمان انتشار</span></div>
      <form className={styles.createForm} onSubmit={createProduct}>
        <div className={styles.editorGrid}>
          <label>نام محصول<input required minLength={2} maxLength={180} value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} /></label>
          <label>Slug / نشانی محصول<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={120} value={draft.slug} onChange={(e) => updateDraft("slug", e.target.value)} dir="ltr" placeholder="brand-device-model" /></label>
          <label>برند<input required maxLength={100} value={draft.brand} onChange={(e) => updateDraft("brand", e.target.value)} /></label>
          <label>دسته‌بندی<input required maxLength={100} value={draft.category} onChange={(e) => updateDraft("category", e.target.value)} /></label>
          <label>مدل دستگاه<input maxLength={120} value={draft.model_name} onChange={(e) => updateDraft("model_name", e.target.value)} /></label>
          <label>SKU<input maxLength={100} value={draft.sku} onChange={(e) => updateDraft("sku", e.target.value)} dir="ltr" /></label>
          <label className={styles.full}>منبع معتبر محصول (اختیاری)<input type="url" value={draft.source_url} onChange={(e) => updateDraft("source_url", e.target.value)} dir="ltr" placeholder="https://manufacturer.com/product" /></label>
          <label className={styles.full}>توضیحات<textarea rows={3} maxLength={10000} value={draft.description} onChange={(e) => updateDraft("description", e.target.value)} /></label>
        </div>
        <div className={styles.specHeading}><div><h3>مشخصات فنی اولیه</h3><span>می‌توانید مشخصات را بعداً هم تغییر دهید.</span></div></div>
        <SpecificationEditor items={draftSpecs} onChange={setDraftSpecs} />
        <button className={styles.primaryButton} type="submit" disabled={saving}>{saving ? "در حال ثبت…" : "ثبت محصول در بک‌اند"}</button>
      </form>
    </section> : null}
    <section className={styles.catalog}>
      <div className={styles.catalogHeading}><div><p className={styles.eyebrow}>MASTER PRODUCT DATA</p><h2>محصولات ثبت‌شده</h2></div><span>{items.length.toLocaleString("fa-IR")} رکورد در نتایج</span></div>
      <div className={styles.toolbar}>
        <label className={styles.search}>⌕ <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جست‌وجو در نام، مدل، برند یا SKU…" /></label>
        <div className={styles.filters}>
          {(["all", "published", "draft", "archived"] as const).map((value) => <button key={value} type="button" aria-pressed={statusFilter === value} onClick={() => setStatusFilter(value)}>{value === "all" ? "همه وضعیت‌ها" : statusLabel[value]}</button>)}
        </div>
      </div>
      <div className={styles.list} aria-busy={loading}>
        {loading ? <p className={styles.loading}>در حال دریافت داده‌های بک‌اند…</p> : items.length ? items.map((product) => <ProductEditor key={product.id + product.updated_at} product={product} saving={saving} onSave={saveProduct} onArchive={archiveProduct} accessToken={accessToken} />) : <div className={styles.empty}><span>◇</span><h3>محصولی پیدا نشد</h3><p>عبارت جست‌وجو یا فیلتر وضعیت را تغییر دهید.</p></div>}
      </div>
    </section>
    <footer className={styles.footer}><span>NOVA CONTROL PLANE</span><span>تغییرات محصولات و انتشار از طریق API امن و مجوزهای دیتابیس کنترل می‌شود. تصاویر و مدل‌های سه‌بعدی در فضای رسانه‌ای اختصاصی ذخیره و با تأیید مدیر منتشر می‌شوند.</span><Link href="/admin">بازگشت به داشبورد</Link></footer>
  </main>;
}
