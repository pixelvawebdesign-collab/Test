"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import styles from "./account-panels.module.css";

type PanelKind = "account" | "login" | "orders" | "addresses" | "admin";
type Address = { id: string; title: string; recipient: string; city: string; details: string; postalCode: string };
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
    return parsed.filter((item): item is Address =>
      typeof item === "object" && item !== null &&
      typeof (item as Address).id === "string" &&
      typeof (item as Address).title === "string" &&
      typeof (item as Address).recipient === "string" &&
      typeof (item as Address).city === "string" &&
      typeof (item as Address).details === "string" &&
      typeof (item as Address).postalCode === "string"
    );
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
  const [address, setAddress] = useState({ title: "", recipient: "", city: "", details: "", postalCode: "" });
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
    const next = editingId
      ? addresses.map((item) => item.id === editingId ? { ...address, id: editingId } : item)
      : [...addresses, { ...address, id: String(Date.now()) }];
    if (!writeDemoSnapshot(ADDRESS_KEY, next)) {
      setMessage("ذخیره‌سازی نشانی در این مرورگر ممکن نشد.");
      return;
    }
    setAddress({ title: "", recipient: "", city: "", details: "", postalCode: "" });
    setEditingId(null);
    setMessage("نشانی در همین مرورگر ذخیره شد.");
  }

  function removeAddress(id: string) {
    const next = addresses.filter((item) => item.id !== id);
    setMessage(
      writeDemoSnapshot(ADDRESS_KEY, next)
        ? "نشانی حذف شد."
        : "حذف نشانی ممکن نشد.",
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
          <div className={styles.actions}>
            <button type="submit">{editingId ? "ذخیره ویرایش" : "افزودن نشانی"}</button>
            {editingId ? <button type="button" className={styles.secondary} onClick={() => { setEditingId(null); setAddress({ title: "", recipient: "", city: "", details: "", postalCode: "" }); }}>انصراف</button> : null}
          </div>
        </form>
        <div className={styles.addressList}>
          {addresses.map((item) => (
            <article key={item.id}>
              <div><strong>{item.title}</strong><span>{item.recipient} · {item.city}</span><p>{item.details}</p><small>کد پستی: {item.postalCode}</small></div>
              <div className={styles.actions}>
                <button type="button" className={styles.secondary} onClick={() => { setEditingId(item.id); setAddress({ title: item.title, recipient: item.recipient, city: item.city, details: item.details, postalCode: item.postalCode }); }}>ویرایش</button>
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
