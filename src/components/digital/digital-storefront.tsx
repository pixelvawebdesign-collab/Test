"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { novaApi } from "@/lib/api/client";
import { useAuth } from "@/components/account/auth-provider";
import styles from "./digital.module.css";

type Product = {
  id: string; slug: string; title: string; summary: string | null; description: string | null;
  category: "vpn" | "software" | "subscription" | "gift-card" | "other";
  duration_label: string | null; delivery_type: string; display_price_toman: number | string;
  stock_available: boolean; stock_label: string;
};
const categories = [{id:"all",label:"همه محصولات"},{id:"vpn",label:"VPN"},{id:"software",label:"نرم‌افزار"},{id:"subscription",label:"اشتراک‌ها"},{id:"gift-card",label:"گیفت‌کارت"}] as const;
const price = (n:number|string) => new Intl.NumberFormat("fa-IR").format(Number(n)) + " تومان";
const categoryName = (s:string) => ({vpn:"شبکه خصوصی",software:"نرم‌افزار",subscription:"اشتراک دیجیتال","gift-card":"گیفت‌کارت",other:"سرویس دیجیتال"}[s] || "سرویس دیجیتال");

export function DigitalStorefront() {
  const [products,setProducts]=useState<Product[]>([]);
  const [category,setCategory]=useState("all");
  const [selected,setSelected]=useState<Product|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState<string|null>(null);
  const [checkoutMessage,setCheckoutMessage]=useState<string|null>(null);
  const {accessToken,user}=useAuth();
  useEffect(()=>{
    let active=true;
    void novaApi.request<{items:Product[]}>("/api/v1/digital/products").then(r=>{
      if(!active)return;
      if("error" in r)setError(r.error.message); else setProducts(r.data.items);
    }).catch(()=>{if(active)setError("دریافت محصولات دیجیتال ممکن نشد.");}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  const filtered=useMemo(()=>category==="all"?products:products.filter(p=>p.category===category),[category,products]);
  async function checkout(product:Product) {
    setCheckoutMessage(null);
    const r=await novaApi.request("/api/v1/digital/checkout",{method:"POST",headers:accessToken?{authorization:"Bearer "+accessToken}:undefined,body:{product_id:product.id,quantity:1}});
    setCheckoutMessage("error" in r?r.error.message:"درخواست خرید ثبت شد.");
  }
  return <main className={styles.page}>
    <section className={styles.hero}>
      <div className={styles.heroCopy}>
        <span className={styles.eyebrow}>NOVA / DIGITAL GOODS</span>
        <h1>دنیای دیجیتال،<br/><em>در دسترس تو.</em></h1>
        <p>اشتراک‌ها، ابزارهای نرم‌افزاری و سرویس‌های دیجیتال؛ با قیمت شفاف، موجودی قابل بررسی و تحویل تعریف‌شده.</p>
        <div className={styles.heroMeta}><span><i/> کاتالوگ مدیریت‌شده</span><span>قیمت‌ها به تومان</span><span>تحویل پس از پرداخت</span></div>
      </div>
      <div className={styles.heroVisual} aria-hidden="true"><div className={styles.orbit}/><div className={styles.core}><span>N</span><small>DIGITAL</small></div><b className={styles.floatTag}>ACCESS / 01</b><b className={styles.floatCode}>NOVA DIGITAL SYSTEM</b></div>
    </section>
    <section className={styles.catalog}>
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>CURATED CATALOGUE</span><h2>محصولات دیجیتال</h2></div><span className={styles.count}>{loading?"…":filtered.length.toLocaleString("fa-IR")+" محصول"}</span></div>
      <div className={styles.filters} role="group" aria-label="فیلتر دسته‌بندی">{categories.map(c=><button key={c.id} type="button" className={category===c.id?styles.filterActive:""} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.label}</button>)}</div>
      {loading?<div className={styles.state}>در حال دریافت کاتالوگ…</div>:null}
      {!loading&&error?<div className={styles.state} role="alert">{error}<button type="button" onClick={()=>window.location.reload()}>تلاش دوباره</button></div>:null}
      {!loading&&!error&&!filtered.length?<div className={styles.empty}><strong>کاتالوگ در حال آماده‌سازی است.</strong><p>محصول پس از بررسی مجوز فروش، ثبت قیمت و تأیید انتشار در این بخش نمایش داده می‌شود.</p></div>:null}
      <div className={styles.grid}>{filtered.map((p,i)=><article className={styles.productCard} key={p.id}>
        <div className={styles.productArt}><span className={styles.productIndex}>0{i+1}</span><span className={styles.productGlyph}>{p.category==="vpn"?"⌁":p.category==="software"?"▣":p.category==="gift-card"?"◇":"◈"}</span><span className={styles.productCategory}>{categoryName(p.category)}</span></div>
        <div className={styles.productBody}><h3>{p.title}</h3><p>{p.summary||"سرویس دیجیتال تأییدشده در کاتالوگ NOVA."}</p>
          <div className={styles.productMeta}><span className={p.stock_available?styles.available:styles.unavailable}>{p.stock_label}</span>{p.duration_label?<span>{p.duration_label}</span>:null}</div>
          <div className={styles.productBottom}><strong>{price(p.display_price_toman)}</strong><button type="button" onClick={()=>{setSelected(p);setCheckoutMessage(null);}}>جزئیات <span>↗</span></button></div>
        </div></article>)}</div>
    </section>
    <section className={styles.trustStrip}><div><strong>01</strong><span>تأیید مجوز فروش</span></div><div><strong>02</strong><span>قیمت‌گذاری شفاف</span></div><div><strong>03</strong><span>تحویل امن پس از پرداخت</span></div></section>
    {selected?<div className={styles.modalBackdrop} role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="digital-title">
      <button type="button" className={styles.modalClose} onClick={()=>setSelected(null)} aria-label="بستن">×</button><span className={styles.eyebrow}>{categoryName(selected.category)}</span><h2 id="digital-title">{selected.title}</h2><p>{selected.description||selected.summary||"اطلاعات تکمیلی این محصول در حال تکمیل است."}</p>
      <dl><div><dt>مدت اعتبار</dt><dd>{selected.duration_label||"طبق مشخصات محصول"}</dd></div><div><dt>روش تحویل</dt><dd>{selected.delivery_type==="license-key"?"کلید فعال‌سازی":selected.delivery_type==="manual"?"تحویل دستی":selected.delivery_type==="account"?"حساب کاربری":"کد دیجیتال"}</dd></div><div><dt>موجودی</dt><dd>{selected.stock_label}</dd></div></dl>
      <div className={styles.modalBottom}><strong>{price(selected.display_price_toman)}</strong><button type="button" disabled={!selected.stock_available} onClick={()=>void checkout(selected)}>ادامه خرید</button></div>
      {checkoutMessage?<p className={styles.checkoutNotice} role="status">{checkoutMessage}</p>:null}
      {!user?<p className={styles.checkoutHint}>برای خرید باید وارد حساب کاربری شوی. <Link href="/account/login">ورود به حساب</Link></p>:null}
    </section></div>:null}
  </main>;
}

type ProviderMapping = { provider_product_id: string; stock_count: number | null; stock_unlimited: boolean; wholesale_price_usd: number; eligibility_status: string; };
type AdminProduct = Product & { resale_approved: boolean; is_published: boolean; is_active: boolean; created_at: string; provider: ProviderMapping | null; };

export function DigitalAdminPanel() {
  const {accessToken,user,isReady}=useAuth();
  const [items,setItems]=useState<AdminProduct[]>([]);
  const [profile,setProfile]=useState<{name:string;balance:number;totalSpent:number}|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  const request=useCallback(async <T,>(path:string,method:"GET"|"POST"|"PATCH"="GET",body?:unknown) => {
    return novaApi.request<T>(path as "/api/v1/admin/digital/products",{method,...(accessToken?{headers:{authorization:"Bearer "+accessToken}}:{}),...(body!==undefined?{body}:{})});
  },[accessToken]);
  const refresh=useCallback(async () => {
    const [productsResult,profileResult]=await Promise.all([
      request<{items:AdminProduct[]}>("/api/v1/admin/digital/products"),
      request<{name:string;balance:number;totalSpent:number}>("/api/v1/admin/digital/profile")
    ]);
    return {productsResult,profileResult};
  },[request]);
  useEffect(()=>{
    if(!isReady||!accessToken)return;
    let active=true;
    void refresh().then(({productsResult,profileResult})=>{
      if(!active)return;
      if("error" in productsResult)setError(productsResult.error.message);else setItems(productsResult.data.items);
      if(!("error" in profileResult))setProfile(profileResult.data);else setError(profileResult.error.message);
    }).catch(()=>{if(active)setError("دریافت اطلاعات پنل مدیریت ممکن نشد.");});
    return ()=>{active=false;};
  },[isReady,accessToken,refresh]);
  async function load() {
    setBusy(true);setError(null);
    const {productsResult,profileResult}=await refresh();
    if("error" in productsResult)setError(productsResult.error.message);else setItems(productsResult.data.items);
    if(!("error" in profileResult))setProfile(profileResult.data);else setError(profileResult.error.message);
    setBusy(false);
  }
  async function sync() {
    setBusy(true);setError(null);setMessage(null);
    const result=await request<{seen:number;created:number;updated:number}>("/api/v1/admin/digital/sync","POST",{});
    if("error" in result)setError(result.error.message);else setMessage(result.data.seen+" محصول بررسی شد؛ "+result.data.created+" محصول جدید و "+result.data.updated+" محصول به‌روزرسانی شد.");
    await load();
  }
  async function save(item:AdminProduct,form:HTMLFormElement) {
    const data=new FormData(form);
    const body={
      title:String(data.get("title")||""),
      summary:String(data.get("summary")||""),
      category:String(data.get("category")||"other"),
      duration_label:String(data.get("duration_label")||"")||null,
      display_price_toman:Number(data.get("display_price_toman"))||null,
      resale_approved:data.get("resale_approved")==="on",
      is_published:data.get("is_published")==="on",
      is_active:data.get("is_active")==="on"
    };
    setBusy(true);setError(null);setMessage(null);
    const result=await request("/api/v1/admin/digital/products/"+item.id,"PATCH",body);
    if("error" in result)setError(result.error.message);else setMessage("تغییرات محصول ذخیره شد.");
    await load();
  }
  if(!isReady)return <main className={styles.adminPage}>در حال بررسی نشست…</main>;
  if(!user||!accessToken)return <main className={styles.adminPage}><h1>پنل مدیریت دیجیتال</h1><p>برای دسترسی ابتدا وارد حساب مدیریتی شو.</p><Link href="/account/login">ورود به حساب</Link></main>;
  return <main className={styles.adminPage}>
    <div className={styles.adminHeader}><div><span className={styles.eyebrow}>NOVA / OPERATIONS</span><h1>مدیریت محصولات دیجیتال</h1><p>همگام‌سازی Bunny، بررسی مجوز فروش و تعیین قیمت نهایی.</p></div><button type="button" disabled={busy} onClick={()=>void sync()}>{busy?"در حال انجام…":"همگام‌سازی کاتالوگ Bunny"}</button></div>
    {profile?<div className={styles.providerBalance}><span>تأمین‌کننده: {profile.name}</span><strong>موجودی کیف پول: {profile.balance.toFixed(2)} USD</strong><small>هزینه مصرف‌شده: {profile.totalSpent.toFixed(2)} USD</small></div>:null}
    {message?<p className={styles.adminSuccess} role="status">{message}</p>:null}
    {error?<p className={styles.adminError} role="alert">{error}</p>:null}
    <div className={styles.adminNote}>محصولات تازه به‌صورت پیش‌نویس وارد می‌شوند. تا زمان تأیید مجوز بازفروش، تعیین قیمت و انتشار توسط مدیر، در فروشگاه عمومی نمایش داده نمی‌شوند. هیچ سفارشی به Bunny ارسال نمی‌شود.</div>
    {!items.length&&!busy?<div className={styles.empty}>هنوز محصولی همگام‌سازی نشده است.</div>:null}
    <div className={styles.adminList}>{items.map(item=><form className={styles.adminCard} key={item.id} onSubmit={event=>{event.preventDefault();void save(item,event.currentTarget);}}>
      <div className={styles.adminCardTop}><div><strong>{item.title}</strong><small>شناسه تأمین‌کننده: {item.provider?.provider_product_id||"—"} · بهای تأمین: {item.provider?item.provider.wholesale_price_usd.toFixed(2)+" USD":"—"} · {item.provider?.stock_unlimited?"موجودی نامحدود":"موجودی "+(item.provider?.stock_count??0)}</small></div><span>{item.is_published?"منتشرشده":"پیش‌نویس"}</span></div>
      <div className={styles.adminFields}>
        <label>عنوان<input name="title" defaultValue={item.title} maxLength={180} required/></label>
        <label>خلاصه<input name="summary" defaultValue={item.summary||""} maxLength={300}/></label>
        <label>دسته‌بندی<select name="category" defaultValue={item.category}><option value="vpn">VPN</option><option value="software">نرم‌افزار</option><option value="subscription">اشتراک</option><option value="gift-card">گیفت‌کارت</option><option value="other">سایر</option></select></label>
        <label>مدت اعتبار<input name="duration_label" defaultValue={item.duration_label||""} maxLength={80} placeholder="مثلاً ۳۰ روز"/></label>
        <label>قیمت فروش (تومان)<input name="display_price_toman" type="number" min="1000" step="1000" defaultValue={item.display_price_toman||""}/></label>
      </div>
      <div className={styles.adminChecks}><label><input name="resale_approved" type="checkbox" defaultChecked={item.resale_approved}/> مجوز بازفروش و شرایط این محصول را بررسی و تأیید کرده‌ام.</label><label><input name="is_published" type="checkbox" defaultChecked={item.is_published}/> انتشار در فروشگاه (نیازمند مجوز و قیمت)</label><label><input name="is_active" type="checkbox" defaultChecked={item.is_active}/> فعال</label></div>
      <button className={styles.saveButton} type="submit" disabled={busy}>ذخیره محصول</button>
    </form>)}</div>
  </main>;
}
