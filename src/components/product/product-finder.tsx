"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { brandLabels, categoryLabels, products } from "@/data/products";
import type { ProductBrand, ProductCategory } from "@/types/product";
import { deviceModels, compatibilityRecords } from "@/data/device-compatibility";
import { compatibilityRelationLabels, getVerifiedCompatibilityRecords } from "@/lib/device-compatibility";
import { groupDeviceModels } from "@/lib/device-model-groups";
import { normalizeSearchText } from "@/lib/search-normalization";
import { ProductCard } from "@/components/product/product-card";
import styles from "./product-finder.module.css";

type SortMode = "catalog" | "newest" | "name";

export function ProductFinder() {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<ProductBrand | "all">("all");
  const [category, setCategory] = useState<ProductCategory | "all">("all");
  const [color, setColor] = useState("all");
  const [sort, setSort] = useState<SortMode>("catalog");
  const [deviceId, setDeviceId] = useState("all");
  const deviceModelGroups = useMemo(() => groupDeviceModels(deviceModels), []);
  const compatibilityByProductId = useMemo(() => {
    if (deviceId === "all") return null;
    return new Map(getVerifiedCompatibilityRecords(deviceId, compatibilityRecords).map((record) => [record.productId, record] as const));
  }, [deviceId]);

  const colors = useMemo(
    () => [...new Set(products.flatMap((product) => product.colors))].sort((a, b) => a.localeCompare(b, "fa")),
    [],
  );

  const normalizedQuery = normalizeSearchText(query);

  const results = useMemo(() => {
    const matching = products.filter((product) => {
      const searchable = normalizeSearchText([
        product.name,
        product.model,
        product.brand,
        product.summary,
        categoryLabels[product.category],
        ...product.specifications.map((spec) => spec.label + " " + spec.value),
      ].join(" "));

      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (brand === "all" || product.brand === brand) &&
        (category === "all" || product.category === category) &&
        (color === "all" || product.colors.includes(color)) &&
        (compatibilityByProductId === null || compatibilityByProductId.has(product.id))
      );
    });

    if (sort === "newest") {
      matching.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
    } else if (sort === "name") {
      matching.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    }

    return matching;
  }, [brand, category, color, compatibilityByProductId, normalizedQuery, sort]);

  function reset() {
    setQuery("");
    setBrand("all");
    setCategory("all");
    setColor("all");
    setSort("catalog");
    setDeviceId("all");
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی"><span>N</span> NOVA</Link>
        <nav className={styles.nav} aria-label="راهنمای انتخاب">
          <Link href="/products">کاتالوگ</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/compare">مقایسه</Link>
        </nav>
        <span className={styles.headerNote}>PRODUCT FINDER / LOCAL</span>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>DISCOVERY / PRODUCT FINDER</p>
        <h1>انتخاب بعدی شما، <span>از اینجا شروع می‌شود.</span></h1>
        <p>
          با چند ویژگی ثبت‌شده در کاتالوگ، گزینه‌ها را محدود کنید. نتایج از داده‌های محلی NOVA ساخته می‌شوند؛
          این ابزار رتبه‌بندی فروش یا پیشنهاد هوش مصنوعی نیست.
        </p>
      </section>

      <section className={styles.finder} aria-label="تنظیم ترجیحات انتخاب محصول">
        <div className={styles.finderHeading}>
          <div>
            <p className={styles.kicker}>01 / YOUR PREFERENCES</p>
            <h2>چه چیزی برایتان مهم است؟</h2>
          </div>
          <button type="button" className={styles.reset} onClick={reset}>پاک‌کردن انتخاب‌ها</button>
        </div>

        <div className={styles.fields}>
          <label>
            <span>دسته‌بندی</span>
            <select value={category} onChange={(event) => setCategory(event.target.value as ProductCategory | "all")}>
              <option value="all">همه دسته‌بندی‌ها</option>
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>برند</span>
            <select value={brand} onChange={(event) => setBrand(event.target.value as ProductBrand | "all")}>
              <option value="all">همه برندها</option>
              {Object.entries(brandLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>رنگ معرفی‌شده</span>
            <select value={color} onChange={(event) => setColor(event.target.value)}>
              <option value="all">تمام رنگ‌ها</option>
              {colors.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <span>مدل دقیق دستگاه</span>
            <select value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
              <option value="all">همه دستگاه‌ها</option>
              {deviceModelGroups.map((group) => (
                <optgroup key={group.id} label={group.label}>
                  {group.models.map((device) => (
                    <option key={device.id} value={device.id}>{device.model}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            <span>جست‌وجوی دقیق‌تر</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="نام، مدل یا مشخصه..."
            />
          </label>
          <label>
            <span>ترتیب نمایش</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
              <option value="catalog">ترتیب کاتالوگ</option>
              <option value="newest">سال معرفی جدیدتر</option>
              <option value="name">نام محصول</option>
            </select>
          </label>
        </div>

        <p className={styles.note}>
          {deviceId === "all"
            ? "با انتخاب مدل دقیق دستگاه، فقط لوازمی نمایش داده می‌شوند که سازگاری آن‌ها در منبع سازنده تأیید شده است."
            : "نتایج این فیلتر فقط شامل ارتباط‌های سازگاری تأییدشده با مدل انتخابی است؛ موارد نامشخص یا حدسی نمایش داده نمی‌شوند."}
          {" "}فیلتر قیمت فعال نیست، چون قیمت معتبر برای محصولات در کاتالوگ ثبت نشده است. موجودی نیز نامشخص است.
        </p>
      </section>

      <section className={styles.results} aria-live="polite" aria-labelledby="finder-results-title">
        <div className={styles.resultsHeading}>
          <div>
            <p className={styles.kicker}>02 / VERIFIED DEVICE MATCHES</p>
            <h2 id="finder-results-title">گزینه‌های منطبق</h2>
          </div>
          <strong><span>{results.length.toLocaleString("fa-IR")}</span> محصول</strong>
        </div>

        {results.length > 0 ? (
          <div className={styles.grid}>
            {results.map((product) => {
              const compatibility = compatibilityByProductId?.get(product.id);
              return (
                <div className={styles.productResult} key={product.id}>
                  {compatibility ? (
                    <div className={styles.compatibilityMeta}>
                      <span>{compatibilityRelationLabels[compatibility.relationType]}</span>
                      <a href={compatibility.evidence[0].sourceUrl} target="_blank" rel="noreferrer">
                        مشاهده منبع سازنده
                      </a>
                    </div>
                  ) : null}
                  <ProductCard product={product} />
                </div>
              );
            })}
          </div>
        ) : (
          <div className={styles.empty}>
            <span>NO MATCHES / 00</span>
            <h3>با این ترکیب، محصولی پیدا نشد.</h3>
            <p>یکی از ترجیحات را تغییر دهید یا همه انتخاب‌ها را پاک کنید.</p>
            <button type="button" onClick={reset}>نمایش همه محصولات</button>
          </div>
        )}
      </section>

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>LOCAL PRODUCT DISCOVERY / NO PERSONAL DATA SENT</span>
      </footer>
    </main>
  );
}
