"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/components/store/store-provider";
import styles from "./store-mobile-navigation.module.css";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function StoreMobileNavigation() {
  const pathname = usePathname() ?? "/";
  const currentPath = BASE_PATH && pathname.startsWith(BASE_PATH)
    ? pathname.slice(BASE_PATH.length) || "/"
    : pathname;
  const { cart, favoriteIds, compareIds } = useStore();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const items = [
    { href: "/", label: "خانه", icon: "⌂" },
    { href: "/products", label: "محصولات", icon: "▦" },
    { href: "/search", label: "جست‌وجو", icon: "⌕" },
    { href: "/favorites", label: "علاقه‌مندی", icon: "♡", count: favoriteIds.length },
    { href: "/cart", label: "سبد خرید", icon: "▱", count: cartCount },
    { href: "/compare", label: "مقایسه", icon: "⇄", count: compareIds.length },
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
              <span className={styles.icon} aria-hidden="true">{item.icon}</span>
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
