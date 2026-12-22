"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { brandLabels, categoryLabels, products } from "@/data/products";
import type { ProductBrand, ProductCategory } from "@/types/product";
import { ProductCard } from "@/components/product/product-card";
import styles from "./page.module.css";

const RECENT_SEARCH_KEY = "nova-search-history-v1";
const RECENT_SEARCH_EVENT = "nova-search-history-change";

function normalizeSearchText(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\\s+/g, " ")
    .trim()
    .toLocaleLowerCase("fa-IR");
}
let recentSearchMemorySnapshot = "[]";

function subscribeToRecentSearches(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;

  const handleStorage = (event: StorageEvent) => {
    if (event.key === RECENT_SEARCH_KEY || event.key === null) {
      recentSearchMemorySnapshot = event.newValue ?? "[]";
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(RECENT_SEARCH_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(RECENT_SEARCH_EVENT, callback);
  };
}

function getRecentSearchSnapshot() {
  try {
    const value = window.localStorage.getItem(RECENT_SEARCH_KEY);
    if (value !== null) {
      recentSearchMemorySnapshot = value;
      return value;
    }
  } catch {
    // Use the in-memory snapshot when browser storage is restricted.
  }

  return recentSearchMemorySnapshot;
}

function getServerRecentSearchSnapshot() {
  return "[]";
}

function parseRecentSearches(snapshot: string) {
  try {
    const value: unknown = JSON.parse(snapshot);
    if (!Array.isArray(value)) return [];
    const valid = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    return [...new Set(valid)].slice(0, 5);
  } catch {
    return [];
  }
}

function persistRecentSearches(values: string[]) {
  recentSearchMemorySnapshot = JSON.stringify(values);
  try {
    window.localStorage.setItem(RECENT_SEARCH_KEY, recentSearchMemorySnapshot);
  } catch {
    // In-memory history remains available for this browser session.
  }
  window.dispatchEvent(new Event(RECENT_SEARCH_EVENT));
}

type Suggestion = {
  id: string;
  kind: "product" | "brand" | "category";
  label: string;
  detail: string;
};

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState<ProductBrand | "all">("all");
  const [category, setCategory] = useState<ProductCategory | "all">("all");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const recentSearchSnapshot = useSyncExternalStore(
    subscribeToRecentSearches,
    getRecentSearchSnapshot,
    getServerRecentSearchSnapshot,
  );
  const recentQueries = useMemo(() => parseRecentSearches(recentSearchSnapshot), [recentSearchSnapshot]);

  const normalizedQuery = normalizeSearchText(query);

  const results = useMemo(() => {
    return products.filter((product) => {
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
        (category === "all" || product.category === category)
      );
    });
  }, [brand, category, normalizedQuery]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!normalizedQuery) return [];

    const productSuggestions = products
      .filter((product) =>
        normalizeSearchText(`${product.name} ${product.brand} ${product.model}`).includes(normalizedQuery),
      )
      .slice(0, 5)
      .map((product) => ({
        id: `product-${product.id}`,
        kind: "product" as const,
        label: product.name,
        detail: product.brand,
      }));

    const brandSuggestions = Object.entries(brandLabels)
      .filter(([, label]) => normalizeSearchText(label).includes(normalizedQuery))
      .map(([value, label]) => ({
        id: `brand-${value}`,
        kind: "brand" as const,
        label,
        detail: "برند",
      }));

    const categorySuggestions = Object.entries(categoryLabels)
      .filter(([, label]) => label.toLocaleLowerCase().includes(normalizedQuery))
      .map(([value, label]) => ({
        id: `category-${value}`,
        kind: "category" as const,
        label,
        detail: "دسته‌بندی",
      }));

    return [...productSuggestions, ...brandSuggestions, ...categorySuggestions].slice(0, 8);
  }, [normalizedQuery]);

  function rememberSearch(value: string) {
    const clean = value.trim();
    if (!clean) return;
    const next = [clean, ...recentQueries.filter((item) => item !== clean)].slice(0, 5);
    persistRecentSearches(next);
  }

  function selectSuggestion(suggestion: Suggestion) {
    rememberSearch(query);
    setSuggestionsOpen(false);
    setActiveIndex(0);

    if (suggestion.kind === "product") {
      const productId = suggestion.id.replace("product-", "");
      const product = products.find((item) => item.id === productId);
      if (product) router.push(`/products/${product.slug}`);
      return;
    }

    if (suggestion.kind === "brand") {
      setBrand(suggestion.id.replace("brand-", "") as ProductBrand);
      setCategory("all");
      setQuery("");
      return;
    }

    setCategory(suggestion.id.replace("category-", "") as ProductCategory);
    setBrand("all");
    setQuery("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setSuggestionsOpen(true);
      setActiveIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Escape") {
      setSuggestionsOpen(false);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (suggestionsOpen && suggestions[activeIndex]) {
        selectSuggestion(suggestions[activeIndex]);
      } else {
        rememberSearch(query);
        setSuggestionsOpen(false);
      }
    }
  }

  function clearRecentSearches() {
    persistRecentSearches([]);
  }

  function clearSearch() {
    setQuery("");
    setBrand("all");
    setCategory("all");
    setSuggestionsOpen(false);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/"><span>N</span> NOVA</Link>
        <nav className={styles.nav} aria-label="ناوبری">
          <Link href="/products">کاتالوگ</Link>
          <Link href="/search" aria-current="page">جست‌وجو</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/compare">مقایسه</Link>
          <Link href="/account">حساب کاربری</Link>
        </nav>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>02 / DISCOVER</p>
        <h1>دنبال چه چیزی <span>می‌گردید؟</span></h1>
        <p>نام مدل، برند یا دسته‌بندی را بنویسید؛ نتایج به‌صورت محلی نمایش داده می‌شوند.</p>

        <div className={styles.searchBox}>
          <label htmlFor="store-search">جست‌وجوی محصولات</label>
          <input
            id="store-search"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={suggestionsOpen && suggestions.length > 0}
            aria-controls={suggestionsOpen && suggestions.length > 0 ? "search-suggestions" : undefined}
            aria-activedescendant={suggestionsOpen && suggestions[activeIndex] ? suggestions[activeIndex].id : undefined}
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSuggestionsOpen(true);
              setActiveIndex(0);
              setBrand("all");
              setCategory("all");
            }}
            onFocus={() => setSuggestionsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="مثلاً iPhone، Samsung یا ساعت هوشمند..."
          />
          {suggestionsOpen && suggestions.length > 0 ? (
            <ul className={styles.suggestions} id="search-suggestions" role="listbox" aria-label="پیشنهادهای جست‌وجو">
              {suggestions.map((suggestion, index) => (
                <li
                  key={suggestion.id}
                  id={suggestion.id}
                  role="option"
                  aria-selected={activeIndex === index}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectSuggestion(suggestion)}
                  >
                    <span>{suggestion.label}</span>
                    <small>{suggestion.detail}</small>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {recentQueries.length > 0 ? (
          <div className={styles.recent}>
            <div className={styles.recentHeader}>
              <span>جست‌وجوهای اخیر</span>
              <button type="button" onClick={clearRecentSearches}>پاک‌کردن تاریخچه</button>
            </div>
            {recentQueries.map((recent) => (
              <button type="button" key={recent} onClick={() => setQuery(recent)}>
                {recent}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section className={styles.results} aria-live="polite">
        <div className={styles.resultsHeading}>
          <div>
            <p className={styles.kicker}>RESULTS / {results.length.toString().padStart(2, "0")}</p>
            <h2>{brand !== "all" ? brandLabels[brand] : category !== "all" ? categoryLabels[category] : "نتایج جست‌وجو"}</h2>
          </div>
          <button type="button" onClick={clearSearch}>پاک‌کردن جست‌وجو و فیلترها</button>
        </div>

        {results.length > 0 ? (
          <div className={styles.grid}>
            {results.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <div className={styles.empty}>
            <span>NO MATCHES / 00</span>
            <h3>نتیجه‌ای پیدا نشد.</h3>
            <p>نام محصول، برند یا دسته‌بندی دیگری را امتحان کنید.</p>
          </div>
        )}
      </section>

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>LOCAL SEARCH / NO THIRD-PARTY SERVICE</span>
      </footer>
    </main>
  );
}
