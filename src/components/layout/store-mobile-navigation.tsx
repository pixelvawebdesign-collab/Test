"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/store/store-provider";
import { StoreIcon, type StoreIconName } from "./store-icon";
import styles from "./store-mobile-navigation.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function StoreMobileNavigation() {
  const pathname = usePathname() ?? "/";
  const hasBasePath = BASE_PATH && (pathname === BASE_PATH || pathname.startsWith(`${BASE_PATH}/`));
  const currentPath = hasBasePath ? pathname.slice(BASE_PATH.length) || "/" : pathname;
  const { cart, favoriteIds, compareIds } = useStore();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const items: { href: string; label: string; icon: StoreIconName; count?: number }[] = [
    { href: "/", label: "خانه", icon: "home" },
    { href: "/products", label: "محصولات", icon: "grid" },
    { href: "/search", label: "جست‌وجو", icon: "search" },
    { href: "/favorites", label: "علاقه‌مندی", icon: "heart", count: favoriteIds.length },
    { href: "/cart", label: "سبد خرید", icon: "cart", count: cartCount },
    { href: "/compare", label: "مقایسه", icon: "compare", count: compareIds.length },
  ];

  return (
    <nav className={styles.navigation} aria-label="ناوبری موبایل">
      {items.map((item) => {
        const count = item.count ?? 0;
        const active = item.href === "/"
          ? currentPath === "/"
          : currentPath === item.href || currentPath.startsWith(item.href + "/");

        return (
          <Link
            className={styles.item}
            href={item.href}
            key={item.href}
            aria-current={active ? "page" : undefined}
          >
            <span className={styles.iconWrap}>
              <StoreIcon name={item.icon} size={20} />
              {count > 0 ? (
                <span className={styles.count}>{count > 99 ? "99+" : count}</span>
              ) : null}
            </span>
            <span className={styles.label}>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
