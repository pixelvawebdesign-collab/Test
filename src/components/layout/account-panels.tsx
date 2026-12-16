"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./account-panels.module.css";

type PanelKind = "account" | "login" | "orders" | "addresses" | "admin";
type Address = { id: string; title: string; recipient: string; city: string; details: string; postalCode: string };
const ADDRESS_KEY = "nova-demo-addresses-v1";
const PROFILE_KEY = "nova-demo-profile-v1";

export function AccountPanels({ kind }: { kind: PanelKind }) {
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [profile, setProfile] = useState({ name: "", email: "", phone: "" });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [address, setAddress] = useState({ title: "", recipient: "", city: "", details: "", postalCode: "" });
  const [loginEmail, setLoginEmail] = useState("");

  useEffect(() => {
    try {
      const savedProfile = window.localStorage.getItem(PROFILE_KEY);
      const savedAddresses = window.localStorage.getItem(ADDRESS_KEY);
      if (savedProfile) {
        const parsed: unknown = JSON.parse(savedProfile);
        if (typeof parsed === "object" && parsed !== null) {
          const value = parsed as Record<string, unknown>;
          setProfile({
            name: typeof value.name === "string" ? value.name : "",
            email: typeof value.email === "string" ? value.email : "",
            phone: typeof value.phone === "string" ? value.phone : "",
          });
        }
      }
      if (savedAddresses) {
        const parsed: unknown = JSON.parse(savedAddresses);
        if (Array.isArray(parsed)) {
          setAddresses(parsed.filter((item): item is Address =>
            typeof item === "object" && item !== null &&
            typeof (item as Address).id === "string" &&
            typeof (item as Address).title === "string" &&
            typeof (item as Address).recipient === "string" &&
            typeof (item as Address).city === "string" &&
            typeof (item as Address).details === "string" &&
            typeof (item as Address).postalCode === "string"
          ));
        }
      }
    } catch {
      setMessage("بازیابی اطلاعات محلی ممکن نشد؛ می‌توانید دوباره آن‌ها را وارد کنید.");
    }
    setReady(true);
  }, []);

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      setMessage("اطلاعات نمایشی پروفایل در همین مرورگر ذخیره شد.");
    } catch {
      setMessage("ذخیره‌سازی در این مرورگر در دسترس نیست.");
    }
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = editingId
      ? addresses.map((item) => item.id === editingId ? { ...address, id: editingId } : item)
      : [...addresses, { ...address, id: String(Date.now()) }];
    try {
      window.localStorage.setItem(ADDRESS_KEY, JSON.stringify(next));
      setAddresses(next);
      setAddress({ title: "", recipient: "", city: "", details: "", postalCode: "" });
      setEditingId(null);
      setMessage("نشانی در همین مرورگر ذخیره شد.");
    } catch {
      setMessage("ذخیره‌سازی نشانی در این مرورگر ممکن نشد.");
    }
  }

  function removeAddress(id: string) {
    const next = addresses.filter((item) => item.id !== id);
    try {
      window.localStorage.setItem(ADDRESS_KEY, JSON.stringify(next));
      setAddresses(next);
      setMessage("نشانی حذف شد.");
    } catch {
      setMessage("حذف نشانی ممکن نشد.");
    }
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
        <label>نام و نام خانوادگی<input required value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
        <label>ایمیل<input type="email" autoComplete="email" required value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
        <label>شماره تماس<input type="tel" autoComplete="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
        <button type="submit">ذخیره محلی پروفایل</button>
      </form>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
      <div className={styles.links}>
        <a href="/login">ورود نمایشی</a><a href="/orders">سفارش‌ها</a><a href="/addresses">نشانی‌ها</a>
      </div>
    </section>
  );
}
