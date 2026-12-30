"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/account/auth-provider";
import {
  createBrowserHeaderDraftRepository,
  HeaderDraftConflictError,
} from "@/features/header-studio/repository";
import { NOVA_DEFAULT_HEADER_CONFIG } from "@/features/header-studio/default-config";
import type { HeaderConfiguration, HeaderLayoutPreset } from "@/features/header-studio/types";
import styles from "./header-studio.module.css";
import { NavigationManager } from "./navigation-manager";

const repository = createBrowserHeaderDraftRepository();
const layouts: Array<{ value: HeaderLayoutPreset; label: string }> = [
  { value: "classic", label: "کلاسیک" },
  { value: "centered-logo", label: "لوگوی مرکزی" },
  { value: "split-navigation", label: "ناوبری دوطرفه" },
  { value: "minimal", label: "مینیمال" },
  { value: "commerce-focused", label: "تجارت‌محور" },
  { value: "cinematic-nova", label: "سینمایی NOVA" },
];

function cloneConfig(config: HeaderConfiguration): HeaderConfiguration {
  return JSON.parse(JSON.stringify(config)) as HeaderConfiguration;
}

export function HeaderStudio() {
  const { user, accessToken, isReady } = useAuth();
  const [config, setConfig] = useState<HeaderConfiguration>(() => cloneConfig(NOVA_DEFAULT_HEADER_CONFIG));
  const [savedRevision, setSavedRevision] = useState(0);
  const [hasChanges, setHasChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    void repository.loadDraft().then((draft) => {
      if (!active) return;
      if (draft) {
        setConfig(draft);
        setSavedRevision(draft.revision);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const dirty = hasChanges;

  async function saveDraft() {
    setSaving(true);
    setStatus("");
    try {
      const saved = await repository.saveDraft(config, savedRevision);
      setConfig(saved);
      setSavedRevision(saved.revision);
      setHasChanges(false);
      setStatus("پیش‌نویس در حافظه محلی همین مرورگر ذخیره شد؛ هنوز منتشر نشده است.");
    } catch (error) {
      setStatus(error instanceof HeaderDraftConflictError
        ? error.message
        : "ذخیره پیش‌نویس ناموفق بود. فضای ذخیره‌سازی مرورگر را بررسی کنید.");
    } finally {
      setSaving(false);
    }
  }

  function updateGeneral<K extends keyof HeaderConfiguration["general"]>(
    key: K,
    value: HeaderConfiguration["general"][K],
  ) {
    setConfig((current) => ({
      ...current,
      general: { ...current.general, [key]: value },
    }));
    setHasChanges(true);
    setStatus("");
  }

  if (!isReady || loading) {
    return <main className={styles.page} dir="rtl"><p className={styles.loading}>در حال آماده‌سازی Header Studio…</p></main>;
  }

  if (!user || !accessToken) {
    return <main className={styles.page} dir="rtl"><section className={styles.login}>
      <span className={styles.eyebrow}>NOVA / HEADER STUDIO</span>
      <h1>ورود مدیر الزامی است.</h1>
      <p>برای دسترسی به تنظیمات هدر، ابتدا وارد حساب مدیریتی NOVA شوید.</p>
      <Link href="/account/login?next=%2Fadmin%2Fheader">ورود به حساب ↗</Link>
    </section></main>;
  }

  return (
    <main className={styles.page} dir="rtl">
      <aside className={styles.sidebar}>
        <Link href="/admin" className={styles.back}>← بازگشت به مرکز مدیریت</Link>
        <span className={styles.eyebrow}>NOVA CONTROL</span>
        <h2>Header Studio</h2>
        <p>مدیریت ساختار و تجربه هدر فروشگاه</p>
        <nav aria-label="بخش‌های Header Studio">
          <a className={styles.activeNav} href="#configuration">تنظیمات اصلی</a>
          <a href="#modules">ماژول‌های استودیو</a>
          <a href="#publishing">ذخیره و انتشار</a>
        </nav>
        <div className={styles.sidebarNote}><span /> پیش‌نویس محلی</div>
      </aside>

      <section className={styles.main}>
        <header className={styles.header}>
          <div>
            <span className={styles.eyebrow}>NOVA / EXPERIENCE SYSTEMS</span>
            <h1>Header Studio<span>.</span></h1>
            <p>ساختار هدر NOVA را از یک نقطه پیکربندی کن.</p>
          </div>
          <div className={styles.headerMeta}>
            <span className={dirty ? styles.unsaved : styles.saved}>{dirty ? "تغییرات ذخیره‌نشده" : "پیش‌نویس همگام است"}</span>
            <small>{user.email || "مدیر NOVA"}</small>
          </div>
        </header>

        <section className={styles.panel} id="configuration">
          <div className={styles.panelHeading}>
            <div><span className={styles.eyebrow}>01 / FOUNDATION</span><h2>تنظیمات اصلی هدر</h2></div>
            <span className={styles.version}>SCHEMA V1</span>
          </div>
          <div className={styles.fields}>
            <label className={styles.field}>
              <span>پریست چیدمان</span>
              <select value={config.layout} onChange={(event) => { setConfig((current) => ({ ...current, layout: event.target.value as HeaderLayoutPreset })); setHasChanges(true); setStatus(""); }}>
                {layouts.map((layout) => <option value={layout.value} key={layout.value}>{layout.label}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span>ارتفاع هدر دسکتاپ · px</span>
              <input type="number" min={48} max={180} value={config.general.height} onChange={(event) => updateGeneral("height", Math.min(180, Math.max(48, Number(event.target.value))))} />
            </label>
            <label className={styles.field}>
              <span>حداکثر عرض محتوا · px</span>
              <input type="number" min={720} max={1920} value={config.general.maxWidth} onChange={(event) => updateGeneral("maxWidth", Math.min(1920, Math.max(720, Number(event.target.value))))} />
            </label>
            <label className={styles.field}>
              <span>ترازبندی کلی</span>
              <select value={config.general.alignment} onChange={(event) => updateGeneral("alignment", event.target.value as HeaderConfiguration["general"]["alignment"])}>
                <option value="space-between">فاصله‌گذاری متوازن</option>
                <option value="start">ابتدا</option>
                <option value="center">مرکز</option>
                <option value="end">انتها</option>
              </select>
            </label>
          </div>
          <div className={styles.toggles}>
            <label><input type="checkbox" checked={config.enabled} onChange={(event) => { setConfig((current) => ({ ...current, enabled: event.target.checked })); setHasChanges(true); setStatus(""); }} /><span>هدر فعال باشد</span></label>
            <label><input type="checkbox" checked={config.general.sticky} onChange={(event) => updateGeneral("sticky", event.target.checked)} /><span>هدر چسبان</span></label>
            <label><input type="checkbox" checked={config.general.transparent} onChange={(event) => updateGeneral("transparent", event.target.checked)} /><span>پس‌زمینه شفاف</span></label>
            <label><input type="checkbox" checked={config.general.showOnScroll} onChange={(event) => updateGeneral("showOnScroll", event.target.checked)} /><span>رفتار وابسته به اسکرول</span></label>
            <label><input type="checkbox" checked={config.general.border} onChange={(event) => updateGeneral("border", event.target.checked)} /><span>نمایش مرز هدر</span></label>
            <label><input type="checkbox" checked={config.general.shadow} onChange={(event) => updateGeneral("shadow", event.target.checked)} /><span>سایه هدر</span></label>
          </div>
        </section>

        <section className={styles.panel} id="modules">
          <div className={styles.panelHeading}>
            <div><span className={styles.eyebrow}>02 / WORKSPACE</span><h2>ماژول‌های Header Studio</h2></div>
            <span className={styles.version}>8 MODULES</span>
          </div>
          <NavigationManager
            items={config.navigation}
            onChange={(navigation) => {
              setConfig((current) => ({ ...current, navigation }));
              setHasChanges(true);
              setStatus("");
            }}
          />
          <div className={styles.moduleGrid}>
            {[
              ["01", "Header Configuration", "ساختار، ابعاد و ناحیه‌های هدر", "active"],
              ["02", "Navigation Manager", "درخت لینک‌ها، ترتیب و روابط والد/فرزند", "active"],
              ["03", "Mega Menu Builder", "ستون‌ها، بلوک‌ها و محصولات کاتالوگ", "next"],
              ["04", "Visual Editor", "انتخاب عناصر و پیش‌نمایش Renderer", "next"],
              ["05", "Responsive Manager", "تنظیمات نمایش دسکتاپ و موبایل", "next"],
              ["06", "Style & Motion", "توکن‌ها، حالت‌ها و حرکت", "next"],
              ["07", "Publish & Versioning", "نسخه‌ها، اعتبارسنجی و بازگشت", "next"],
              ["08", "Dynamic Renderer", "موتور مشترک رندر هدر عمومی و پیش‌نمایش", "next"],
            ].map(([number, title, description, state]) => (
              <article className={styles.module} key={number} data-state={state}>
                <span>{number}</span><div><h3>{title}</h3><p>{description}</p></div>
                <small>{state === "active" ? "قابل استفاده در پیش‌نویس" : "در فاز پیاده‌سازی"}</small>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.publishPanel} id="publishing">
          <div><span className={styles.eyebrow}>03 / DRAFT WORKFLOW</span><h2>ذخیره پیش‌نویس</h2><p>این نسخه فقط در حافظه محلی همین مرورگر ذخیره می‌شود. انتشار عمومی و تاریخچه نسخه‌ها تا اتصال آداپتور امن بک‌اند فعال نیست.</p></div>
          <button type="button" onClick={() => void saveDraft()} disabled={saving || !dirty}>{saving ? "در حال ذخیره…" : "ذخیره پیش‌نویس"}</button>
        </section>
        {status && status !== "unsaved" ? <p className={styles.status} role="status">{status}</p> : null}
      </section>
    </main>
  );
}
