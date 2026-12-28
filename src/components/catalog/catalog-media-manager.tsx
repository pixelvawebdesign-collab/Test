"use client";
/* eslint-disable @next/next/no-img-element */

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/account/auth-provider";
import { novaApi } from "@/lib/api/client";
import styles from "./catalog-admin.module.css";

type MediaItem = {
  id: string;
  alt_text: string;
  verification_status: "pending" | "verified" | "rejected";
  sort_order: number;
  public_url: string | null;
  source: { source_url: string; source_name: string | null; license_name: string | null; attribution: string | null } | null;
};
type MediaResponse = { items: MediaItem[] };
type ApiResult<T> = { data: T } | { error: { message: string } };

async function mediaRequest<T>(token: string, path: string, method: "GET" | "POST" | "PATCH" | "DELETE" = "GET", body?: unknown): Promise<ApiResult<T>> {
  return novaApi.request<T>(path as `/api/v1/${string}`, {
    method,
    headers: { authorization: "Bearer " + token },
    ...(body !== undefined ? { body } : {}),
  }) as Promise<ApiResult<T>>;
}

const labels = { pending: "در انتظار بررسی", verified: "تأییدشده", rejected: "ردشده" } as const;

export function CatalogMediaManager({ productId }: { productId: string }) {
  const { accessToken } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    if (!accessToken) return;
    setBusy(true); setError("");
    const result = await mediaRequest<MediaResponse>(accessToken, `/api/v1/admin/catalog/products/${productId}/media`);
    if ("error" in result) setError(result.error.message);
    else setItems(result.data.items);
    setBusy(false);
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) await load();
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    data.set("product_id", productId);
    setBusy(true); setError(""); setMessage("");
    const result = await mediaRequest<MediaItem>(accessToken, "/api/v1/admin/catalog/media", "POST", data);
    if ("error" in result) setError(result.error.message);
    else { setMessage("تصویر بارگذاری شد و تا بررسی انسانی منتشر نمی‌شود."); form.reset(); await load(); }
    setBusy(false);
  }

  async function patch(item: MediaItem, patchData: Record<string, unknown>) {
    if (!accessToken) return;
    setBusy(true); setError(""); setMessage("");
    const result = await mediaRequest<MediaItem>(accessToken, `/api/v1/admin/catalog/media/${item.id}`, "PATCH", patchData);
    if ("error" in result) setError(result.error.message);
    else { setMessage("تغییرات رسانه ذخیره شد."); await load(); }
    setBusy(false);
  }

  async function remove(item: MediaItem) {
    if (!accessToken || !window.confirm("این تصویر از کاتالوگ حذف شود؟")) return;
    setBusy(true); setError(""); setMessage("");
    const result = await mediaRequest<{ deleted: boolean; storage_cleanup_pending: boolean }>(accessToken, `/api/v1/admin/catalog/media/${item.id}`, "DELETE");
    if ("error" in result) setError(result.error.message);
    else { setMessage(result.data.storage_cleanup_pending ? "رکورد حذف شد؛ پاک‌سازی فایل ذخیره‌سازی نیازمند بررسی است." : "تصویر حذف شد."); await load(); }
    setBusy(false);
  }

  return <section className={styles.mediaManager}>
    <button type="button" className={styles.mediaToggle} onClick={() => void toggle()}>{open ? "بستن مدیریت تصاویر" : "مدیریت تصاویر محصول"}</button>
    {open ? <>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {message ? <p className={styles.success} role="status">{message}</p> : null}
      <form className={styles.mediaForm} onSubmit={upload}>
        <label>فایل تصویر (JPEG / PNG / WebP / AVIF، حداکثر ۵ مگابایت)<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required /></label>
        <label>متن جایگزین تصویر<input name="alt_text" minLength={2} maxLength={300} required /></label>
        <label>صفحه منبع تصویر (HTTPS)<input name="source_url" type="url" required dir="ltr" /></label>
        <label>نام منبع<input name="source_name" maxLength={160} /></label>
        <label>نوع منبع<select name="source_type" defaultValue="manufacturer"><option value="manufacturer">سازنده</option><option value="licensed">دارای مجوز</option><option value="retailer">فروشنده</option><option value="user_supplied">ارائه‌شده توسط کاربر</option><option value="other">سایر</option></select></label>
        <label>نام مجوز / اجازه استفاده<input name="license_name" minLength={2} maxLength={160} required /></label>
        <label className={styles.mediaWide}>متن انتساب / اعتباردهی<input name="attribution" maxLength={500} /></label>
        <button type="submit" disabled={busy}>{busy ? "در حال انجام…" : "بارگذاری تصویر"}</button>
      </form>
      <div className={styles.mediaList}>
        {busy && !items.length ? <p>در حال دریافت رسانه‌ها…</p> : null}
        {!busy && !items.length ? <p>هنوز تصویری برای این محصول ثبت نشده است.</p> : null}
        {items.map((item, index) => <article className={styles.mediaItem} key={item.id}>
          {item.public_url ? <img src={item.public_url} alt={item.alt_text} loading="lazy" /> : null}
          <div className={styles.mediaMeta}>
            <strong>{item.alt_text}</strong>
            <span data-status={item.verification_status}>{labels[item.verification_status]}</span>
            <small>{item.source?.license_name || "مجوز ثبت نشده"} · {item.source?.source_name || "منبع ثبت‌شده"}</small>
            <div className={styles.mediaActions}>
              <button type="button" disabled={busy || index === 0} onClick={() => void patch(item, { sort_order: Math.max(0, item.sort_order - 1) })}>بالا</button>
              <button type="button" disabled={busy || index === items.length - 1} onClick={() => void patch(item, { sort_order: item.sort_order + 1 })}>پایین</button>
              <button type="button" disabled={busy || item.verification_status === "verified"} onClick={() => void patch(item, { verification_status: "verified" })}>تأیید</button>
              <button type="button" disabled={busy || item.verification_status === "rejected"} onClick={() => void patch(item, { verification_status: "rejected" })}>رد</button>
              <button type="button" disabled={busy} onClick={() => void remove(item)}>حذف</button>
            </div>
          </div>
        </article>)}
      </div>
    </> : null}
  </section>;
}
