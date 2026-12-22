"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { brandLabels, categoryLabels, products } from "@/data/products";
import type { ProductBrand, ProductCategory } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import styles from "./page.module.css";

type SortMode = "featured" | "name-asc" | "newest";
type ActiveFilter = { id: "query" | "brand" | "category" | "color" | "sort"; label: string };

const availableCategoryOptions = Object.entries(categoryLabels).filter(([value]) =>
  products.some((product) => product.category === value),
);
const availableBrandOptions = Object.entries(brandLabels).filter(([value]) =>
  products.some((product) => product.brand === value),
);

export default function ProductsPage() {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<ProductBrand | "all">("all");
  const [category, setCategory] = useState<ProductCategory | "all">("all");
  const [color, setColor] = useState("all");
  const [sort, setSort] = useState<SortMode>("featured");
  const [visibleCount, setVisibleCount] = useState(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const availableColors = useMemo(
    () => [...new Set(products.flatMap((product) => product.colors))].sort(),
    [],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    const filtered = products.filter((product) => {
      const searchable = [
        product.name,
        product.model,
        product.brand,
        product.summary,
        ...product.specifications.map((spec) => `${spec.label} ${spec.value}`),
      ]
        .join(" ")
        .toLocaleLowerCase();

      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (brand === "all" || product.brand === brand) &&
        (category === "all" || product.category === category) &&
        (color === "all" || product.colors.includes(color))
      );
    });

    if (sort === "name-asc") {
      filtered.sort((a, b) => a.name.localeCompare(b.name, "fa"));
    } else if (sort === "newest") {
      filtered.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
    }

    return filtered;
  }, [brand, category, color, query, sort]);

  const activeFilters: ActiveFilter[] = [
    ...(query.trim() ? [{ id: "query" as const, label: `جست‌وجو: ${query.trim()}` }] : []),
    ...(brand !== "all" ? [{ id: "brand" as const, label: `برند: ${brandLabels[brand]}` }] : []),
    ...(category !== "all" ? [{ id: "category" as const, label: `دسته‌بندی: ${categoryLabels[category]}` }] : []),
    ...(color !== "all" ? [{ id: "color" as const, label: `رنگ: ${color}` }] : []),
    ...(sort !== "featured"
      ? [{ id: "sort" as const, label: `مرتب‌سازی: ${sort === "newest" ? "جدیدترین سال معرفی" : "نام محصول"}` }]
      : []),
  ];
  const hasFilters = activeFilters.length > 0;

  function clearActiveFilter(id: ActiveFilter["id"]) {
    if (id === "query") setQuery("");
    if (id === "brand") setBrand("all");
    if (id === "category") setCategory("all");
    if (id === "color") setColor("all");
    if (id === "sort") setSort("featured");
    setVisibleCount(12);
  }

  function clearFilters() {
    setQuery("");
    setBrand("all");
    setCategory("all");
    setColor("all");
    setSort("featured");
    setVisibleCount(12);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
          <span>N</span> NOVA
        </Link>
        <nav className={styles.nav} aria-label="ناوبری اصلی">
          <Link href="/">خانه</Link>
          <Link href="/products" aria-current="page">همه محصولات</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/compare">مقایسه</Link>
          <Link href="/account">حساب کاربری</Link>
        </nav>
        <span className={styles.headerNote}>PRODUCT INDEX / 2026</span>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>01 / PRODUCT INDEX</p>
        <div className={styles.headingRow}>
          <div>
            <h1>محصولات، <span>با جزئیات.</span></h1>
            <p>محصولات دارای هویت مدل و منبع تصویر ثبت‌شده؛ موارد فاقد عکس یا SKU مشخص تا تکمیل بررسی منتشر نمی‌شوند.</p>
          </div>
          <div className={styles.count}>
            <strong>{filteredProducts.length.toString().padStart(2, "0")}</strong>
            <span>محصول قابل نمایش</span>
          </div>
        </div>
      </section>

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
            <button type="button" onClick={clearFilters} disabled={!hasFilters}>
              پاک‌کردن
            </button>
          </div>

          <label className={styles.field}>
            <span>جست‌وجو</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(12);
              }}
              placeholder="نام محصول یا برند..."
            />
          </label>

          <label className={styles.field}>
            <span>دسته‌بندی</span>
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as ProductCategory | "all");
                setVisibleCount(12);
              }}
            >
              <option value="all">همه دسته‌بندی‌ها</option>
              {availableCategoryOptions.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>برند</span>
            <select
              value={brand}
              onChange={(event) => {
                setBrand(event.target.value as ProductBrand | "all");
                setVisibleCount(12);
              }}
            >
              <option value="all">همه برندها</option>
              {availableBrandOptions.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span>رنگ تأییدشده</span>
            <select
              value={color}
              onChange={(event) => {
                setColor(event.target.value);
                setVisibleCount(12);
              }}
            >
              <option value="all">همه رنگ‌ها</option>
              {availableColors.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>

          <div className={styles.disabledPrice}>
            <span>محدوده قیمت</span>
            <p>فیلتر قیمت تا زمانی که قیمت‌های قابل استناد برای تنوع بیشتری از محصولات ثبت نشوند غیرفعال است.</p>
            <input type="range" min="0" max="100" disabled aria-label="محدوده قیمت؛ غیرفعال تا ثبت قیمت‌ها" />
          </div>

          <label className={styles.field}>
            <span>مرتب‌سازی</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
              <option value="featured">ترتیب پیش‌فرض</option>
              <option value="newest">جدیدترین سال معرفی</option>
              <option value="name-asc">نام محصول</option>
            </select>
          </label>
        </aside>

        <div className={styles.results}>
          <div className={styles.resultsBar}>
            <span>{filteredProducts.length} نتیجه</span>
            <span>اطلاعات تأییدشده؛ بدون قیمت یا موجودی ساختگی</span>
          </div>

          {activeFilters.length > 0 ? (
            <ul className={styles.activeFilters} aria-label="فیلترهای فعال">
              {activeFilters.map((filter) => (
                <li className={styles.filterChip} key={filter.id}>
                  <span>{filter.label}</span>
                  <button
                    type="button"
                    aria-label={`حذف فیلتر ${filter.label}`}
                    onClick={() => clearActiveFilter(filter.id)}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {filteredProducts.length > 0 ? (
            <>
              <div className={styles.grid}>
                {filteredProducts.slice(0, visibleCount).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              {visibleCount < filteredProducts.length ? (
                <button
                  className={styles.loadMore}
                  type="button"
                  onClick={() => setVisibleCount((count) => count + 12)}
                >
                  نمایش محصولات بیشتر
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
        <span>INDEPENDENT DIGITAL STORE</span>
      </footer>
    </main>
  );
}
