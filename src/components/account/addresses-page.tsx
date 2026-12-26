"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "./auth-provider";
import { accountApi, type AccountAddress } from "@/lib/api/account";
import styles from "./account-form.module.css";

const empty = { recipient_name: "", phone: "", province: "", city: "", street_address: "", postal_code: "", delivery_instructions: "" };
export function AddressesPage() {
  const auth = useAuth();
  const [items, setItems] = useState<AccountAddress[]>([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!auth.accessToken) return;
    let active = true;
    void accountApi.addresses(auth.accessToken).then((r) => { if (active) setItems(r.items); }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : "دریافت نشانی‌ها ناموفق بود."); });
    return () => { active = false; };
  }, [auth.accessToken]);
  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!auth.accessToken) return;
    setBusy(true); setError(null); setMessage(null);
    try {
      if (editingId) {
        const updated = await accountApi.updateAddress(auth.accessToken, editingId, { ...form, delivery_instructions: form.delivery_instructions || null });
        setItems((current) => current.map((item) => item.id === editingId ? { ...item, ...updated } : item));
        setMessage("نشانی به‌روزرسانی شد.");
      } else {
        const created = await accountApi.addAddress(auth.accessToken, { ...form, delivery_instructions: form.delivery_instructions || null });
        setItems((current) => [...current, created]);
        setMessage("نشانی ثبت شد.");
      }
      setForm(empty); setEditingId(null);
    } catch (e) { setError(e instanceof Error ? e.message : "ثبت نشانی ناموفق بود."); }
    finally { setBusy(false); }
  }
  function edit(item: AccountAddress) {
    setEditingId(item.id);
    setForm({ recipient_name: item.recipient_name, phone: item.phone, province: item.province, city: item.city, street_address: item.street_address, postal_code: item.postal_code, delivery_instructions: item.delivery_instructions || "" });
    setError(null); setMessage(null);
  }
  async function setDefault(id: string) {
    if (!auth.accessToken) return;
    try { await accountApi.setDefaultAddress(auth.accessToken, id); setItems((current) => current.map((item) => ({ ...item, is_default: item.id === id }))); }
    catch (e) { setError(e instanceof Error ? e.message : "تغییر نشانی پیش‌فرض ناموفق بود."); }
  }
  async function remove(id: string) {
    if (!auth.accessToken) return;
    try { await accountApi.deleteAddress(auth.accessToken, id); setItems((current) => current.filter((item) => item.id !== id)); }
    catch (e) { setError(e instanceof Error ? e.message : "حذف نشانی ناموفق بود."); }
  }
  if (!auth.isReady) return <main className={styles.page}><p className={styles.muted}>در حال بررسی نشست…</p></main>;
  if (!auth.user) return <main className={styles.page}><Link href="/account/login">ابتدا وارد حساب شوید.</Link></main>;
  return <main className={styles.page}>
    <header className={styles.heading}><p className={styles.kicker}>NOVA / DELIVERY</p><h1>نشانی‌های من</h1><p><Link href="/account">بازگشت به حساب</Link></p></header>
    {error ? <p className={styles.error} role="alert">{error}</p> : null}
    {message ? <p className={styles.success} role="status">{message}</p> : null}
    <section className={styles.cards}>{items.length ? items.map((item) => <article className={styles.card} key={item.id}>
      <h2>{item.recipient_name} {item.is_default ? "· پیش‌فرض" : ""}</h2>
      <p>{item.phone} · {item.province}، {item.city}<br />{item.street_address}<br />کد پستی: {item.postal_code}</p>
      <div className={styles.cardActions}><button type="button" onClick={() => edit(item)}>ویرایش</button>{!item.is_default && <button type="button" onClick={() => void setDefault(item.id)}>انتخاب به‌عنوان پیش‌فرض</button>}<button type="button" onClick={() => void remove(item.id)}>حذف نشانی</button></div>
    </article>) : <p className={styles.muted}>هنوز نشانی ثبت نکرده‌اید.</p>}</section>
    <section className={styles.panel} style={{ marginTop: 24 }}>
      <h2>{editingId ? "ویرایش نشانی" : "افزودن نشانی"}</h2>
      <form className={styles.form} onSubmit={add}>
        <div className={styles.grid}>
          <label className={styles.field}>نام گیرنده<input required maxLength={120} value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} /></label>
          <label className={styles.field}>شماره همراه<input required pattern="09[0-9]{9}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className={styles.field}>استان<input required maxLength={80} value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} /></label>
          <label className={styles.field}>شهر<input required maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></label>
        </div>
        <label className={styles.field}>نشانی کامل<textarea required minLength={6} maxLength={500} value={form.street_address} onChange={(e) => setForm({ ...form, street_address: e.target.value })} /></label>
        <label className={styles.field}>کد پستی ۱۰ رقمی<input required pattern="[0-9]{10}" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} /></label>
        <label className={styles.field}>توضیحات ارسال (اختیاری)<textarea maxLength={500} value={form.delivery_instructions} onChange={(e) => setForm({ ...form, delivery_instructions: e.target.value })} /></label>
        <div className={styles.cardActions}><button className={styles.button} disabled={busy} type="submit">{busy ? "در حال ذخیره…" : editingId ? "ذخیره تغییرات" : "ثبت نشانی"}</button>{editingId ? <button className={styles.secondary} type="button" onClick={() => { setEditingId(null); setForm(empty); }}>انصراف از ویرایش</button> : null}</div>
      </form>
    </section>
  </main>;
}
