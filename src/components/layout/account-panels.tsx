"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import styles from "./account-panels.module.css";

type PanelKind = "account" | "login" | "orders" | "addresses" | "admin";
type Address = { id: string; title: string; recipient: string; city: string; details: string; postalCode: string; isDefault: boolean };
type AddressDraft = Omit<Address, "id">;
const EMPTY_ADDRESS: AddressDraft = { title: "", recipient: "", city: "", details: "", postalCode: "", isDefault: false };
type Profile = { name: string; email: string; phone: string };

const ADDRESS_KEY = "nova-demo-addresses-v1";
const PROFILE_KEY = "nova-demo-profile-v1";
const DEMO_STORAGE_EVENT = "nova-demo-storage-change";

function subscribeToDemoStorage(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener("storage", callback);
  window.addEventListener(DEMO_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DEMO_STORAGE_EVENT, callback);
  };
}

function getProfileSnapshot() {
  try {
    return window.localStorage.getItem(PROFILE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getAddressSnapshot() {
  try {
    return window.localStorage.getItem(ADDRESS_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerSnapshot() {
  return "";
}

function writeDemoSnapshot(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(DEMO_STORAGE_EVENT));
    return true;
  } catch {
    return false;
  }
}

function parseProfile(snapshot: string): Profile {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (typeof parsed !== "object" || parsed === null) {
      return { name: "", email: "", phone: "" };
    }
    const value = parsed as Record<string, unknown>;
    return {
      name: typeof value.name === "string" ? value.name : "",
      email: typeof value.email === "string" ? value.email : "",
      phone: typeof value.phone === "string" ? value.phone : "",
    };
  } catch {
    return { name: "", email: "", phone: "" };
  }
}

function parseAddresses(snapshot: string): Address[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];

    const valid: Address[] = parsed.flatMap((item): Address[] => {
      if (typeof item !== "object" || item === null) return [];
      const value = item as Record<string, unknown>;
      if (
        typeof value.id !== "string" ||
        typeof value.title !== "string" ||
        typeof value.recipient !== "string" ||
        typeof value.city !== "string" ||
        typeof value.details !== "string" ||
        typeof value.postalCode !== "string"
      ) return [];

      return [{
        id: value.id,
        title: value.title,
        recipient: value.recipient,
        city: value.city,
        details: value.details,
        postalCode: value.postalCode,
        isDefault: value.isDefault === true,
      }];
    });

    const defaultId = valid.find((item) => item.isDefault)?.id ?? valid[0]?.id;
    return valid.map((item) => ({ ...item, isDefault: item.id === defaultId }));
  } catch {
    return [];
  }
}

export function AccountPanels({ kind }: { kind: PanelKind }) {
  const profileSnapshot = useSyncExternalStore(subscribeToDemoStorage, getProfileSnapshot, getServerSnapshot);
  const addressesSnapshot = useSyncExternalStore(subscribeToDemoStorage, getAddressSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(subscribeToDemoStorage, () => true, () => false);
  const profile = useMemo(() => parseProfile(profileSnapshot), [profileSnapshot]);
  const addresses = useMemo(() => parseAddresses(addressesSnapshot), [addressesSnapshot]);
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [address, setAddress] = useState<AddressDraft>({ ...EMPTY_ADDRESS });
  const [loginEmail, setLoginEmail] = useState("");

  function changeProfile(field: keyof Profile, value: string) {
    writeDemoSnapshot(PROFILE_KEY, { ...profile, [field]: value });
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(
      writeDemoSnapshot(PROFILE_KEY, profile)
        ? "اطلاعات نمایشی پروفایل در همین مرورگر ذخیره شد."
        : "ذخیره‌سازی در این مرورگر در دسترس نیست.",
    );
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = editingId ?? String(Date.now());
    const nextAddress: Address = { ...address, id };
    const merged = [...addresses.filter((item) => item.id !== editingId), nextAddress];
    const defaultId = nextAddress.isDefault
      ? id
      : addresses.find((item) => item.isDefault)?.id ?? id;
    const next = merged.map((item) => ({ ...item, isDefault: item.id === defaultId }));

    if (!writeDemoSnapshot(ADDRESS_KEY, next)) {
      setMessage("ذخیره‌سازی نشانی در این مرورگر ممکن نشد.");
      return;
    }
    setAddress({ ...EMPTY_ADDRESS });
    setEditingId(null);
    setMessage(nextAddress.isDefault ? "نشانی ذخیره شد و به‌عنوان پیش‌فرض انتخاب شد." : "نشانی در همین مرورگر ذخیره شد.");
  }

  function removeAddress(id: string) {
    const remaining = addresses.filter((item) => item.id !== id);
    const defaultId = remaining.find((item) => item.isDefault)?.id ?? remaining[0]?.id;
    const next = remaining.map((item) => ({ ...item, isDefault: item.id === defaultId }));
    setMessage(
      writeDemoSnapshot(ADDRESS_KEY, next)
        ? "نشانی حذف شد."
        : "حذف نشانی ممکن نشد.",
    );
  }

  function chooseDefaultAddress(id: string) {
    const next = addresses.map((item) => ({ ...item, isDefault: item.id === id }));
    setMessage(
      writeDemoSnapshot(ADDRESS_KEY, next)
        ? "نشانی پیش‌فرض در همین مرورگر تغییر کرد."
        : "ذخیره نشانی پیش‌فرض ممکن نشد.",
    );
  }

  if (kind === "login") {
    return (
      <section className={styles.panel}>
        <h2>ورود نمایشی</h2>
        <p>این فرم فقط رابط کاربری را نمایش می‌دهد؛ حساب کاربری یا احراز هویت واقعی وجود ندارد.</p>
        <form className={styles.form} onSubmit={(event) => {
          event.preventDefault();
          setMessage(`درخواست ورود برای ${loginEmail} فقط به‌صورت نمایشی بررسی شد؛ هیچ حسابی ایجاد یا احراز هویت نشد.`);
        }}>
          <label>ایمیل<input type="email" autoComplete="email" required value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} /></label>
          <label>رمز عبور<input type="password" autoComplete="current-password" minLength={8} required /></label>
          <button type="submit">ادامه نمایشی</button>
        </form>
        <p className={styles.status} role="status" aria-live="polite">{message}</p>
      </section>
    );
  }

  if (kind === "orders") {
    return (
      <section className={styles.panel}>
        <h2>سفارش‌های نمایشی</h2>
        <p>این پروژه به سامانه سفارش متصل نیست و هیچ سفارش واقعی ثبت یا بازیابی نمی‌کند.</p>
        <div className={styles.empty}>
          <strong>هنوز سفارشی برای نمایش وجود ندارد.</strong>
          <span>پس از اتصال بک‌اند مجاز، تاریخچه سفارش‌ها از منبع واقعی نمایش داده خواهد شد.</span>
        </div>
      </section>
    );
  }

  if (kind === "addresses") {
    return (
      <section className={styles.panel}>
        <h2>دفترچه نشانی</h2>
        <p>نشانی‌ها فقط در localStorage همین مرورگر ذخیره می‌شوند و برای ارسال کالا استفاده نمی‌شوند.</p>
        {!ready ? <p role="status">در حال بازیابی نشانی‌ها…</p> : null}
        <form className={styles.form} onSubmit={saveAddress}>
          <label>عنوان نشانی<input required value={address.title} onChange={(event) => setAddress({ ...address, title: event.target.value })} placeholder="مثلاً خانه" /></label>
          <label>نام گیرنده<input required value={address.recipient} onChange={(event) => setAddress({ ...address, recipient: event.target.value })} /></label>
          <label>شهر<input required value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} /></label>
          <label>نشانی کامل<textarea required rows={3} value={address.details} onChange={(event) => setAddress({ ...address, details: event.target.value })} /></label>
          <label>کد پستی<input required inputMode="numeric" pattern="[0-9۰-۹]{5,10}" value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value })} /></label>
          <label className={styles.checkboxField}>
            <input type="checkbox" checked={address.isDefault} onChange={(event) => setAddress({ ...address, isDefault: event.target.checked })} />
            <span>انتخاب این نشانی به‌عنوان پیش‌فرض</span>
          </label>
          <div className={styles.actions}>
            <button type="submit">{editingId ? "ذخیره ویرایش" : "افزودن نشانی"}</button>
            {editingId ? <button type="button" className={styles.secondary} onClick={() => { setEditingId(null); setAddress({ ...EMPTY_ADDRESS }); }}>انصراف</button> : null}
          </div>
        </form>
        <div className={styles.addressList}>
          {addresses.map((item) => (
            <article key={item.id}>
              <div><strong>{item.title} {item.isDefault ? <small className={styles.defaultLabel}>نشانی پیش‌فرض</small> : null}</strong><span>{item.recipient} · {item.city}</span><p>{item.details}</p><small>کد پستی: {item.postalCode}</small></div>
              <div className={styles.actions}>
                {!item.isDefault ? <button type="button" className={styles.secondary} onClick={() => chooseDefaultAddress(item.id)}>تنظیم پیش‌فرض</button> : null}
                <button type="button" className={styles.secondary} onClick={() => { setEditingId(item.id); setAddress({ title: item.title, recipient: item.recipient, city: item.city, details: item.details, postalCode: item.postalCode, isDefault: item.isDefault }); }}>ویرایش</button>
                <button type="button" className={styles.danger} onClick={() => removeAddress(item.id)}>حذف</button>
              </div>
            </article>
          ))}
          {ready && addresses.length === 0 ? <p className={styles.empty}>هنوز نشانی‌ای ذخیره نشده است.</p> : null}
        </div>
        <p className={styles.status} role="status" aria-live="polite">{message}</p>
      </section>
    );
  }

  if (kind === "admin") {
    return (
      <section className={styles.panel}>
        <h2>پیش‌نمایش مدیریت</h2>
        <p>این داشبورد صرفاً نمایشی است؛ هیچ دسترسی مدیریتی، عملیات سرور یا داده تجاری واقعی ندارد.</p>
        <div className={styles.metrics}>
          <article><span>وضعیت کاتالوگ</span><strong>داده محلی</strong></article>
          <article><span>قیمت‌ها</span><strong>ثبت نشده</strong></article>
          <article><span>موجودی</span><strong>تأیید نشده</strong></article>
          <article><span>سفارش‌های واقعی</span><strong>در دسترس نیست</strong></article>
        </div>
        <p className={styles.status} role="note">برای فعال‌سازی پنل واقعی، احراز هویت و API امن لازم است؛ در این فاز پیاده‌سازی نمی‌شوند.</p>
      </section>
    );
  }

  return (
    <section className={styles.panel}>
      <h2>پروفایل نمایشی</h2>
      <p>اطلاعات زیر فقط در مرورگر فعلی ذخیره می‌شوند و به حساب کاربری یا سرور متصل نیستند.</p>
      {!ready ? <p role="status">در حال بازیابی پروفایل…</p> : null}
      <form className={styles.form} onSubmit={saveProfile}>
        <label>نام و نام خانوادگی<input required value={profile.name} onChange={(event) => changeProfile("name", event.target.value)} /></label>
        <label>ایمیل<input type="email" autoComplete="email" required value={profile.email} onChange={(event) => changeProfile("email", event.target.value)} /></label>
        <label>شماره تماس<input type="tel" autoComplete="tel" value={profile.phone} onChange={(event) => changeProfile("phone", event.target.value)} /></label>
        <button type="submit">ذخیره محلی پروفایل</button>
      </form>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <div className={styles.links}>
        <Link href="/login">ورود نمایشی</Link><Link href="/orders">سفارش‌ها</Link><Link href="/addresses">نشانی‌ها</Link>
      </div>
    </section>
  );
}
