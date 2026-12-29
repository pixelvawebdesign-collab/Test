"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { useAuth } from "@/components/account/auth-provider";
import { novaApi } from "@/lib/api/client";
import { StoreIcon } from "./store-icon";
import styles from "./store-header.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const navigation = [
  { href: "/products", label: "فروشگاه" },
  { href: "/digital", label: "محصولات دیجیتال" },
  { href: "/finder", label: "راهنمای سازگاری" },
  { href: "/brands", label: "برندها" },
  { href: "/account", label: "حساب کاربری" },
];

const categoryLinks = [
  { href: "/categories/accessories", label: "لوازم جانبی موبایل", english: "MOBILE ACCESSORIES", icon: "shield" as const, detail: "شارژ، محافظت و ابزارهای روزمره" },
  { href: "/categories/audio", label: "صوت و هدفون", english: "AUDIO & HEADPHONES", icon: "headphones" as const, detail: "تجهیزات شنیداری و لوازم صوتی" },
];

function isCurrentPath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function StoreHeader() {
  const rawPathname = usePathname() ?? "/";
  const hasBasePath = BASE_PATH && (rawPathname === BASE_PATH || rawPathname.startsWith(`${BASE_PATH}/`));
  const pathname = hasBasePath ? rawPathname.slice(BASE_PATH.length) || "/" : rawPathname;
  const { cart, favoriteIds, compareIds } = useStore();
  const { user, accessToken, isReady: authReady } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const accountHref = user
    ? "/account"
    : authReady
      ? `/account/login?next=${encodeURIComponent(pathname)}`
      : "/account";
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const menuOpen = openMenuPath === pathname;
  const headerRef = useRef<HTMLElement | null>(null);
  const menuPanelRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement | null>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lastMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  useEffect(() => {
    if (!authReady || !user || !accessToken) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    setIsAdmin(false);
    void novaApi.request<{ items: unknown[]; totalItems: number }>(
      "/api/v1/admin/catalog/products?page=0&pageSize=1",
      { method: "GET", headers: { authorization: "Bearer " + accessToken } },
    ).then((result) => {
      if (active) setIsAdmin(!("error" in result));
    }).catch(() => {
      if (active) setIsAdmin(false);
    });
    return () => { active = false; };
  }, [authReady, user?.id, accessToken]);


  useEffect(() => {
    if (!menuOpen) return;
    menuPanelRef.current?.querySelector<HTMLAnchorElement>("a[href]")?.focus();
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setOpenMenuPath(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenuPath(null);
        lastMenuTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className={styles.header} ref={headerRef}>
      <div className={styles.utilityBar}>
        <div className={styles.inner}>
          <span className={styles.utilityMessage}><span className={styles.statusDot} /> انتخاب دقیق‌تر، تجربه بهتر</span>
          <span className={styles.utilityNote}>DISCOVER · EXPLORE · SHOP</span>
        </div>
      </div>

      <div className={styles.mainRow}>
        <div className={styles.inner}>
          <Link className={styles.brand} href="/" aria-label="NOVA، صفحه اصلی">
            <span className={styles.brandMark} aria-hidden="true">N</span>
            <span className={styles.brandText}>
              <strong>NOVA</strong>
              <small>TECHNOLOGY, REDEFINED</small>
            </span>
          </Link>

          <Link className={styles.searchLink} href="/search">
            <StoreIcon name="search" size={18} />
            <span>جست‌وجو در NOVA</span>
          </Link>

          <div className={styles.actions} aria-label="ابزارهای فروشگاه">
            {isAdmin ? (
              <Link className={styles.adminAction} href="/admin" aria-label="ورود به پنل مدیریت NOVA">
                <StoreIcon name="settings" size={17} />
                <span>مدیریت</span>
                <span className={styles.adminIndicator} aria-hidden="true" />
              </Link>
            ) : null}
            <Link
              className={styles.accountAction}
              href={accountHref}
              aria-label={user ? "حساب کاربری" : authReady ? "ورود به حساب کاربری" : "حساب کاربری"}
            >
              <StoreIcon name="user" size={18} />
              <span className={styles.accountLabel}>{user || !authReady ? "حساب کاربری" : "ورود"}</span>
            </Link>
            <Link className={styles.iconAction} href="/favorites" aria-label={`علاقه‌مندی‌ها، ${favoriteIds.length} مورد`}>
              <StoreIcon name="heart" />
              {favoriteIds.length > 0 ? <span className={styles.count}>{favoriteIds.length > 99 ? "99+" : favoriteIds.length}</span> : null}
            </Link>
            <Link className={styles.iconAction} href="/compare" aria-label={`مقایسه، ${compareIds.length} محصول`}>
              <StoreIcon name="compare" />
              {compareIds.length > 0 ? <span className={styles.count}>{compareIds.length > 99 ? "99+" : compareIds.length}</span> : null}
            </Link>
            <Link className={styles.cartAction} href="/cart" aria-label={`سبد خرید، ${cartCount} کالا`}>
              <StoreIcon name="cart" />
              <span className={styles.cartLabel}>سبد خرید</span>
              <span className={styles.cartCount}>{cartCount > 99 ? "99+" : cartCount}</span>
            </Link>
          </div>

          <button
            ref={mobileMenuButtonRef}
            className={styles.mobileMenuButton}
            type="button"
            aria-label={menuOpen ? "بستن منوی فروشگاه" : "باز کردن منوی فروشگاه"}
            aria-expanded={menuOpen}
            aria-controls="nova-global-menu"
            onClick={(event) => {
              lastMenuTriggerRef.current = event.currentTarget;
              setOpenMenuPath((openPath) => openPath === pathname ? null : pathname);
            }}
          >
            <StoreIcon name={menuOpen ? "close" : "menu"} size={21} />
          </button>
        </div>
      </div>

      <div className={styles.navigationRow}>
        <div className={styles.inner}>
          <nav className={styles.navigation} aria-label="ناوبری اصلی">
            <button
              ref={categoryTriggerRef}
              className={styles.categoryTrigger}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="nova-global-menu"
              onClick={(event) => {
                lastMenuTriggerRef.current = event.currentTarget;
                setOpenMenuPath((openPath) => openPath === pathname ? null : pathname);
              }}
            >
              <StoreIcon name="grid" size={17} />
              دسته‌بندی‌ها
              <span className={styles.chevron} aria-hidden="true">⌄</span>
            </button>
            {navigation.map((item) => (
              <Link
                className={styles.navLink}
                href={item.href}
                key={item.href}
                aria-current={isCurrentPath(pathname, item.href) ? "page" : undefined}
                onClick={() => setOpenMenuPath(null)}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <p className={styles.navStatement}>TECHNOLOGY, CHOSEN WITH INTENTION.</p>
        </div>
      </div>

      <div ref={menuPanelRef} id="nova-global-menu" className={styles.menuPanel} role="region" aria-label="منوی اصلی فروشگاه" hidden={!menuOpen}>
        <div className={styles.menuInner}>
          <div className={styles.menuHeading}>
            <div>
              <span className={styles.menuEyebrow}>EXPLORE NOVA / 01</span>
              <h2>از نیازت شروع کن.</h2>
              <p>دسته‌ها و مسیرهای کشف محصول را بررسی کن.</p>
            </div>
            <Link href="/products" className={styles.menuAll} onClick={() => setOpenMenuPath(null)}>
              همه محصولات <StoreIcon name="arrow" size={16} />
            </Link>
          </div>
          <div className={styles.menuGrid}>
            {categoryLinks.map((item, index) => (
              <Link className={styles.categoryCard} href={item.href} key={item.href} onClick={() => setOpenMenuPath(null)}>
                <span className={styles.categoryNumber}>0{index + 1}</span>
                <span className={styles.categoryIcon}><StoreIcon name={item.icon} size={23} /></span>
                <span className={styles.categoryEnglish}>{item.english}</span>
                <strong>{item.label}</strong>
                <span className={styles.categoryDetail}>{item.detail}</span>
                <StoreIcon name="arrow" size={17} className={styles.categoryArrow} />
              </Link>
            ))}
            <Link className={styles.finderCard} href="/finder" onClick={() => setOpenMenuPath(null)}>
              <span className={styles.finderEyebrow}>NOVA INTELLIGENCE</span>
              <span className={styles.finderIcon}><StoreIcon name="compass" size={25} /></span>
              <strong>لوازم سازگار با دستگاهت را پیدا کن.</strong>
              <span>راهنمای سازگاری دستگاه</span>
              <StoreIcon name="arrow" size={17} />
            </Link>
          </div>
          <div className={styles.menuFooter}>
            <Link href="/brands" onClick={() => setOpenMenuPath(null)}>برندهای کاتالوگ</Link>
            <Link href="/search" onClick={() => setOpenMenuPath(null)}>جست‌وجوی محصولات</Link>
            <Link href="/compare" onClick={() => setOpenMenuPath(null)}>مقایسه محصولات</Link>
          </div>
        </div>
      </div>
    </header>
  );
}
