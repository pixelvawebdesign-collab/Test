"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { categoryLabels } from "@/data/products";
import type { ProductCategory } from "@/types/product";
import styles from "./admin-product-drafts.module.css";

export type AdminProductDraft = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: ProductCategory;
  sourceUrl: string;
  createdAt: string;
};

type DraftInput = Omit<AdminProductDraft, "id" | "createdAt">;

const STORAGE_KEY = "nova-admin-product-drafts-v1";
const EMPTY_INPUT: DraftInput = {
  name: "",
  brand: "",
  model: "",
  category: "accessories",
  sourceUrl: "",
};

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", callback);
  window.addEventListener("nova-admin-drafts-change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("nova-admin-drafts-change", callback);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot() {
  return "[]";
}

export function parseAdminProductDrafts(snapshot: string): AdminProductDraft[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    if (!Array.isArray(value)) return [];
    return value.flatMap((item): AdminProductDraft[] => {
      if (typeof item !== "object" || item === null) return [];
      const draft = item as Record<string, unknown>;
      if (
        typeof draft.id !== "string" ||
        typeof draft.name !== "string" ||
        typeof draft.brand !== "string" ||
        typeof draft.model !== "string" ||
        typeof draft.category !== "string" ||
        !Object.hasOwn(categoryLabels, draft.category) ||
        typeof draft.sourceUrl !== "string" ||
        !isHttpsSourceUrl(draft.sourceUrl) ||
        typeof draft.createdAt !== "string"
      ) return [];
      return [{
        id: draft.id,
        name: draft.name,
        brand: draft.brand,
        model: draft.model,
        category: draft.category as ProductCategory,
        sourceUrl: draft.sourceUrl,
        createdAt: draft.createdAt,
      }];
    });
  } catch {
    return [];
  }
}

export function isHttpsSourceUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function persistDrafts(drafts: AdminProductDraft[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
    window.dispatchEvent(new Event("nova-admin-drafts-change"));
    return true;
  } catch {
    return false;
  }
}

export function AdminProductDrafts() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const drafts = useMemo(() => parseAdminProductDrafts(snapshot), [snapshot]);
  const [input, setInput] = useState<DraftInput>({ ...EMPTY_INPUT });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function resetForm() {
    setInput({ ...EMPTY_INPUT });
    setEditingId(null);
    setError("");
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = input.name.trim();
    const brand = input.brand.trim();
    const model = input.model.trim();
    const sourceUrl = input.sourceUrl.trim();

    if (!name || !brand || !model) {
      setError("نام محصول، برند و مدل الزامی هستند.");
      return;
    }
    if (!isHttpsSourceUrl(sourceUrl)) {
      setError("منبع باید یک نشانی معتبر HTTPS باشد.");
      return;
    }

    const existing = drafts.find((draft) => draft.id === editingId);
    const draft: AdminProductDraft = {
      id: editingId ?? `draft-${Date.now()}`,
      name,
      brand,
      model,
      category: input.category,
      sourceUrl,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    const next = editingId
      ? drafts.map((item) => item.id === editingId ? draft : item)
      : [draft, ...drafts];

    if (!persistDrafts(next)) {
      setError("ذخیره پیش‌نویس در این مرورگر ممکن نشد. فضای ذخیره‌سازی را بررسی کنید.");
      return;
    }
    resetForm();
    setMessage(editingId ? "پیش‌نویس محصول به‌روزرسانی شد." : "پیش‌نویس محصول در همین مرورگر ذخیره شد.");
  }

  function editDraft(draft: AdminProductDraft) {
    setInput({
      name: draft.name,
      brand: draft.brand,
      model: draft.model,
      category: draft.category,
      sourceUrl: draft.sourceUrl,
    });
    setEditingId(draft.id);
    setMessage("");
    setError("");
  }

  function removeDraft(id: string) {
    if (!persistDrafts(drafts.filter((draft) => draft.id !== id))) {
      setError("حذف پیش‌نویس ممکن نشد.");
      return;
    }
    if (editingId === id) resetForm();
    setMessage("پیش‌نویس حذف شد.");
  }

  return (
    <section className={styles.section} aria-labelledby="admin-product-drafts-title">
      <div className={styles.heading}>
        <div>
          <h3 id="admin-product-drafts-title">پیش‌نویس محصولات</h3>
          <p>ثبت و ویرایش محلی برای آماده‌سازی کاتالوگ؛ این موارد منتشر نمی‌شوند و به محصولات فروشگاه اضافه نخواهند شد.</p>
        </div>
        <span className={styles.count}>{drafts.length.toLocaleString("fa-IR")} پیش‌نویس</span>
      </div>

      <form className={styles.form} onSubmit={saveDraft}>
        <label>نام نمایشی محصول
          <input required minLength={2} maxLength={120} value={input.name} onChange={(event) => setInput({ ...input, name: event.target.value })} />
        </label>
        <label>برند
          <input required minLength={2} maxLength={60} value={input.brand} onChange={(event) => setInput({ ...input, brand: event.target.value })} />
        </label>
        <label>مدل دقیق
          <input required minLength={2} maxLength={80} value={input.model} onChange={(event) => setInput({ ...input, model: event.target.value })} />
        </label>
        <label>دسته‌بندی
          <select value={input.category} onChange={(event) => setInput({ ...input, category: event.target.value as ProductCategory })}>
            {Object.entries(categoryLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className={styles.sourceField}>منبع معتبر محصول (HTTPS)
          <input required type="url" inputMode="url" placeholder="https://manufacturer.example/product" value={input.sourceUrl} onChange={(event) => setInput({ ...input, sourceUrl: event.target.value })} />
        </label>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        <div className={styles.actions}>
          <button type="submit">{editingId ? "ذخیره تغییرات" : "ذخیره پیش‌نویس"}</button>
          {editingId ? <button type="button" className={styles.secondary} onClick={resetForm}>انصراف از ویرایش</button> : null}
        </div>
      </form>

      <p className={styles.status} role="status" aria-live="polite">{message}</p>

      {drafts.length === 0 ? (
        <div className={styles.empty}>
          <strong>هنوز پیش‌نویسی ثبت نشده است.</strong>
          <span>برای آماده‌سازی یک رکورد جدید، اطلاعات و منبع رسمی آن را در فرم بالا وارد کنید.</span>
        </div>
      ) : (
        <ul className={styles.list}>
          {drafts.map((draft) => (
            <li key={draft.id}>
              <div className={styles.details}>
                <strong>{draft.name}</strong>
                <span>{draft.brand} · {draft.model} · {categoryLabels[draft.category]}</span>
                <a href={draft.sourceUrl} target="_blank" rel="noreferrer">مشاهده منبع ↗</a>
              </div>
              <div className={styles.actions}>
                <button type="button" className={styles.secondary} onClick={() => editDraft(draft)}>ویرایش</button>
                <button type="button" className={styles.danger} onClick={() => removeDraft(draft.id)}>حذف</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.note}>محدوده امن: ذخیره‌سازی فقط در localStorage؛ هیچ API، احراز هویت، انتشار محصول، قیمت‌گذاری یا تغییر در کاتالوگ اصلی انجام نمی‌شود.</p>
    </section>
  );
}
