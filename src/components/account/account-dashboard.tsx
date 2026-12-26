"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { accountApi, type AccountProfile } from "@/lib/api/account";
import styles from "./account-form.module.css";

export function AccountDashboard() {
  const auth = useAuth();
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!auth.accessToken) return;
    let active = true;
    void accountApi.profile(auth.accessToken).then((value) => {
      if (active) { setProfile(value); setName(value.display_name ?? ""); setPhone(value.phone_e164 ?? ""); }
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "دریافت پروفایل ناموفق بود."); });
    return () => { active = false; };
  }, [auth.accessToken]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!auth.accessToken) return;
    setBusy(true); setError(null); setMessage(null);
    try {
      const updated = await accountApi.updateProfile(auth.accessToken, { display_name: name, phone_e164: phone || null });
      setProfile(updated); setMessage("اطلاعات حساب ذخیره شد.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "ذخیره اطلاعات ناموفق بود."); }
    finally { setBusy(false); }
  }

  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.isEnabled) return <main className={styles.page}><p className={styles.error}>سرویس حساب کاربری در این محیط فعال نیست.</p></main>;
  if (!auth.user) return <main className={styles.page}><header className={styles.heading}><p className={styles.kicker}>NOVA / ACCOUNT</p><h1>حساب کاربری</h1><p>برای مشاهده سفارش‌ها و مدیریت نشانی‌ها وارد حساب شوید.</p></header><section className={styles.panel}><Link href="/account/login">ورود به حساب</Link> · <Link href="/account/register">ساخت حساب جدید</Link></section></main>;

  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / PERSONAL SPACE</p><h1>حساب کاربری</h1><p>{auth.user.email}</p></header>
    <div className={styles.grid}>
      <section className={styles.panel}>
        <h2>اطلاعات شخصی</h2>
        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        {message ? <p className={styles.success} role="status">{message}</p> : null}
        <form className={styles.form} onSubmit={save}>
          <label className={styles.field}>نام نمایشی<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={120} required /></label>
          <label className={styles.field}>شماره همراه با کد کشور<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+989123456789" pattern="\\+989[0-9]{9}" /></label>
          <button className={styles.button} disabled={busy || !profile} type="submit">{busy ? "در حال ذخیره…" : "ذخیره تغییرات"}</button>
        </form>
      </section>
      <section className={styles.cards}>
        <article className={styles.card}><h2>نشانی‌ها</h2><p>افزودن، ویرایش و انتخاب نشانی پیش‌فرض ارسال.</p><Link href="/account/addresses">مدیریت نشانی‌ها ←</Link></article>
        <article className={styles.card}><h2>سفارش‌ها</h2><p>مشاهده وضعیت و جزئیات سفارش‌های ثبت‌شده.</p><Link href="/account/orders">تاریخچه سفارش‌ها ←</Link></article>
        <article className={styles.card}><h2>سبد حساب</h2><p>سبد خرید همگام‌شده با حساب کاربری.</p><Link href="/account/cart">مشاهده سبد حساب ←</Link></article>
      </section>
    </div>
    <div className={styles.links}><button className={styles.secondary} type="button" onClick={() => void auth.signOut()}>خروج امن از حساب</button></div>
  </main>;
}
