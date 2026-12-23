"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { brandLabels, categoryLabels, products } from "@/data/products";
import { normalizeSearchText } from "@/lib/search-normalization";
import { getProductPriceAmount } from "@/lib/product-pricing";
import type { ProductBrand, ProductCategory } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import styles from "./page.module.css";

type SortMode = "featured" | "name-asc" | "newest" | "price-asc" | "price-desc";
type ActiveFilter = { id: "query" | "brand" | "category" | "color" | "sort"; label: string };

const availableCategoryOptions = Object.entries(categoryLabels).filter(([value]) =>
  products.some((product) => product.category === value),
);
const availableBrandOptions = Object.entries(brandLabels).filter(([value]) =>
  products.some((product) => product.brand === value),
);
const verifiedPriceCount = products.filter((product) => getProductPriceAmount(product) !== null).length;
const quickCategories: ProductCategory[] = ["accessories", "audio"];

export default function ProductsPage() {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<ProductBrand | "all">("all");
  const [category, setCategory] = useState<ProductCategory | "all">("all");
  const [color, setColor] = useState("all");
  const [sort, setSort] = useState<SortMode>("featured");
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const availableColors = useMemo(
    () => [...new Set(products.flatMap((product) => product.colors))].sort((a, b) => a.localeCompare(b, "fa")),
    [],
  );

  const categoryCounts = useMemo(
    () => Object.fromEntries(availableCategoryOptions.map(([value]) => [
      value,
      products.filter((product) => product.category === value).length,
    ])) as Partial<Record<ProductCategory, number>>,
    [],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeSearchText(query);
    const filtered = products.filter((product) => {
      const searchable = normalizeSearchText([
        product.name,
        product.model,
        product.brand,
        product.summary,
        categoryLabels[product.category],
        ...product.specifications.map((spec) => `${spec.label} ${spec.value}`),
      ].join(" "));

      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (brand === "all" || product.brand === brand) &&
        (category === "all" || product.category === category) &&
        (color === "all" || product.colors.includes(color))
      );
    });

    if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    if (sort === "newest") filtered.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
    if (sort === "price-asc" || sort === "price-desc") {
      filtered.sort((a, b) => {
        const aPrice = getProductPriceAmount(a);
        const bPrice = getProductPriceAmount(b);
        if (aPrice === null) return 1;
        if (bPrice === null) return -1;
        return sort === "price-asc" ? aPrice - bPrice : bPrice - aPrice;
      });
    }
    return filtered;
  }, [brand, category, color, query, sort]);

  const activeFilters: ActiveFilter[] = [
    ...(query.trim() ? [{ id: "query" as const, label: `جست‌وجو: ${query.trim()}` }] : []),
    ...(brand !== "all" ? [{ id: "brand" as const, label: `برند: ${brandLabels[brand]}` }] : []),
    ...(category !== "all" ? [{ id: "category" as const, label: `دسته‌بندی: ${categoryLabels[category]}` }] : []),
    ...(color !== "all" ? [{ id: "color" as const, label: `رنگ: ${color}` }] : []),
    ...(sort !== "featured"
      ? [{ id: "sort" as const, label: `مرتب‌سازی: ${sort === "newest" ? "جدیدترین سال معرفی" : sort === "name-asc" ? "نام محصول" : sort === "price-asc" ? "ارزان‌ترین قیمت معتبر" : "گران‌ترین قیمت معتبر"}` }]
      : []),
  ];
  const hasFilters = activeFilters.length > 0;

  function resetPagination() {
    setVisibleCount(12);
  }

  function clearActiveFilter(id: ActiveFilter["id"]) {
    if (id === "query") setQuery("");
    if (id === "brand") setBrand("all");
    if (id === "category") setCategory("all");
    if (id === "color") setColor("all");
    if (id === "sort") setSort("featured");
    resetPagination();
  }

  function clearFilters() {
    setQuery("");
    setBrand("all");
    setCategory("all");
    setColor("all");
    setSort("featured");
    resetPagination();
  }

  function selectCategory(next: ProductCategory | "all") {
    setCategory(next);
    resetPagination();
  }

  return (
    <main className={styles.page}>
      <section className={styles.intro}>
        <p className={styles.kicker}>01 / PRODUCT INDEX</p>
        <div className={styles.headingRow}>
          <div>
            <h1>محصولات، <span>با جزئیات.</span></h1>
            <p>کاتالوگ NOVA با تمرکز بر لوازم جانبی موبایل و تجهیزات صوتی؛ اطلاعات ناقص یا تأییدنشده شفاف نمایش داده می‌شوند.</p>
          </div>
          <div className={styles.count} aria-live="polite">
            <strong>{filteredProducts.length.toString().padStart(2, "0")}</strong>
            <span>محصول مطابق فیلترها</span>
          </div>
        </div>
      </section>

      <nav className={styles.categoryRail} aria-label="دسته‌بندی‌های اصلی فروشگاه">
        <button type="button" className={category === "all" ? styles.categoryActive : ""} aria-pressed={category === "all"} onClick={() => selectCategory("all")}>
          همه محصولات <span>{products.length}</span>
        </button>
        {quickCategories.filter((item) => categoryCounts[item]).map((item) => (
          <button type="button" key={item} className={category === item ? styles.categoryActive : ""} aria-pressed={category === item} onClick={() => selectCategory(item)}>
            {categoryLabels[item]} <span>{categoryCounts[item]}</span>
          </button>
        ))}
      </nav>

      <div className={styles.mobileFilterBar}>
        <button
          className={styles.mobileFilterToggle}
          type="button"
          aria-expanded={mobileFiltersOpen}
          aria-controls="product-filters"
          onClick={() => setMobileFiltersOpen((open) => !open)}
        >
          <span>{mobileFiltersOpen ? "بستن فیلترها" : "نمایش فیلترها"}</span>
          <span>{activeFilters.length} فیلتر فعال</span>
        </button>
      </div>

      <section className={styles.catalog} aria-label="فهرست محصولات">
        <aside
          id="product-filters"
          className={mobileFiltersOpen ? `${styles.filters} ${styles.filtersOpen}` : styles.filters}
          aria-label="فیلترهای محصولات"
        >
          <div className={styles.filterHeading}>
            <h2>فیلترها</h2>
            <button type="button" onClick={clearFilters} disabled={!hasFilters}>پاک‌کردن</button>
          </div>

          <label className={styles.field}>
            <span>جست‌وجو</span>
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); resetPagination(); }} placeholder="نام مدل، برند یا ویژگی..." />
          </label>

          <label className={styles.field}>
            <span>دسته‌بندی</span>
            <select value={category} onChange={(event) => selectCategory(event.target.value as ProductCategory | "all")}>
              <option value="all">همه دسته‌بندی‌ها</option>
              {availableCategoryOptions.map(([value, label]) => <option key={value} value={value}>{label} ({categoryCounts[value as ProductCategory]})</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span>برند</span>
            <select value={brand} onChange={(event) => { setBrand(event.target.value as ProductBrand | "all"); resetPagination(); }}>
              <option value="all">همه برندها</option>
              {availableBrandOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>

          <label className={styles.field}>
            <span>رنگ ثبت‌شده</span>
            <select value={color} onChange={(event) => { setColor(event.target.value); resetPagination(); }}>
              <option value="all">همه رنگ‌ها</option>
              {availableColors.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>

          <div className={styles.disabledPrice}>
            <span>فیلتر قیمت</span>
            <p>{verifiedPriceCount >= 2
              ? `${verifiedPriceCount} محصول دارای قیمت قابل استناد است؛ برای جلوگیری از مقایسه ناقص، فیلتر بازه تا تکمیل داده‌ها ارائه نمی‌شود.`
              : "قیمت معتبر و قابل‌مقایسه برای تعداد کافی از محصولات ثبت نشده است؛ قیمت ساختگی وارد نمی‌کنیم."}</p>
          </div>

          <label className={styles.field}>
            <span>مرتب‌سازی</span>
            <select value={sort} onChange={(event) => { setSort(event.target.value as SortMode); resetPagination(); }}>
              <option value="featured">ترتیب پیش‌فرض کاتالوگ</option>
              <option value="newest">جدیدترین سال معرفی</option>
              <option value="name-asc">نام محصول</option>
              {verifiedPriceCount >= 2 ? <>
                <option value="price-asc">ارزان‌ترین قیمت معتبر</option>
                <option value="price-desc">گران‌ترین قیمت معتبر</option>
              </> : null}
            </select>
          </label>
        </aside>

        <div className={styles.results}>
          <div className={styles.resultsBar}>
            <span>{filteredProducts.length} نتیجه</span>
            <span>قیمت و موجودی فقط در صورت تأیید نمایش داده می‌شوند</span>
          </div>

          {activeFilters.length > 0 ? (
            <ul className={styles.activeFilters} aria-label="فیلترهای فعال">
              {activeFilters.map((filter) => (
                <li className={styles.filterChip} key={filter.id}>
                  <span>{filter.label}</span>
                  <button type="button" aria-label={`حذف فیلتر ${filter.label}`} onClick={() => clearActiveFilter(filter.id)}>
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {filteredProducts.length > 0 ? (
            <>
              <div className={styles.grid}>
                {filteredProducts.slice(0, visibleCount).map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
              {visibleCount < filteredProducts.length ? (
                <button className={styles.loadMore} type="button" onClick={() => setVisibleCount((count) => count + 12)}>
                  نمایش {Math.min(12, filteredProducts.length - visibleCount)} محصول دیگر
                </button>
              ) : null}
            </>
          ) : (
            <div className={styles.empty}>
              <span>NO MATCHES / 00</span>
              <h2>محصولی پیدا نشد.</h2>
              <p>عبارت جست‌وجو یا فیلترها را تغییر دهید.</p>
              <button type="button" onClick={clearFilters}>پاک‌کردن همه فیلترها</button>
            </div>
          )}
        </div>
      </section>

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>ACCESSORIES FIRST / VERIFIED PRODUCT DATA</span>
      </footer>
    </main>
  );
}
