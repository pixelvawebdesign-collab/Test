import type { HeaderConfiguration } from "./types";

export const NOVA_DEFAULT_HEADER_CONFIG: HeaderConfiguration = {
  schemaVersion: 1,
  revision: 1,
  enabled: true,
  layout: "cinematic-nova",
  general: {
    height: 82,
    maxWidth: 1440,
    alignment: "space-between",
    sticky: true,
    transparent: false,
    showOnScroll: true,
    border: true,
    shadow: false,
  },
  zones: [
    { id: "zone-logo", kind: "logo", enabled: true, order: 0, visibility: { mode: "all" } },
    { id: "zone-navigation", kind: "primary-navigation", enabled: true, order: 1, visibility: { mode: "desktop-tablet" } },
    { id: "zone-search", kind: "search", enabled: true, order: 2, visibility: { mode: "all" } },
    { id: "zone-utilities", kind: "utility-actions", enabled: true, order: 3, visibility: { mode: "all" } },
  ],
  navigation: [
    { id: "nav-products", type: "link", titleFa: "فروشگاه", href: "/products", enabled: true, visibility: { mode: "all" }, parentId: null, order: 0 },
    { id: "nav-digital", type: "link", titleFa: "محصولات دیجیتال", href: "/digital", enabled: true, visibility: { mode: "all" }, parentId: null, order: 1 },
    { id: "nav-finder", type: "link", titleFa: "راهنمای سازگاری", href: "/finder", enabled: true, visibility: { mode: "all" }, parentId: null, order: 2 },
    { id: "nav-brands", type: "link", titleFa: "برندها", href: "/brands", enabled: true, visibility: { mode: "all" }, parentId: null, order: 3 },
    { id: "nav-account", type: "link", titleFa: "حساب کاربری", href: "/account", enabled: true, visibility: { mode: "all" }, parentId: null, order: 4 },
    { id: "nav-categories", type: "mega-menu", titleFa: "دسته‌بندی‌ها", menuId: "menu-categories", enabled: true, visibility: { mode: "desktop-tablet" }, parentId: null, order: -1 },
  ],
  megaMenus: [
    {
      id: "menu-categories",
      name: "دسته‌بندی‌های NOVA",
      type: "cinematic-nova",
      enabled: true,
      columns: [
        {
          id: "column-accessories",
          title: "لوازم جانبی",
          width: 1,
          align: "start",
          spacing: 12,
          blocks: [
            { id: "block-accessories-heading", type: "heading", text: "لوازم جانبی موبایل", level: 3 },
            { id: "block-accessories-links", type: "link-list", links: [
              { id: "link-accessories", label: "لوازم جانبی موبایل", href: "/categories/accessories", icon: "shield" },
              { id: "link-audio", label: "صوت و هدفون", href: "/categories/audio", icon: "headphones" },
            ] },
          ],
        },
        {
          id: "column-discovery",
          title: "کشف هوشمند",
          width: 1,
          align: "start",
          spacing: 12,
          blocks: [
            { id: "block-finder-heading", type: "heading", text: "NOVA Intelligence", level: 3 },
            { id: "block-finder-cta", type: "cta", text: "لوازم سازگار با دستگاهت را پیدا کن", href: "/finder", icon: "compass" },
          ],
        },
      ],
    },
  ],
  responsive: {
    breakpoints: { mobileMax: 760, tabletMax: 1100 },
    desktop: { height: 82, menuWidth: "wide", itemSpacing: 24, hoverToOpen: true },
    mobile: { height: 68, logoSize: 44, drawerDirection: "inline-start", drawerWidth: "full", accordion: true, itemSpacing: 12 },
  },
  style: {
    background: "var(--color-bg-canvas)",
    surface: "var(--color-surface-primary)",
    border: "var(--color-border-subtle)",
    text: "var(--color-text-primary)",
    mutedText: "var(--color-text-secondary)",
    accent: "var(--color-accent-primary)",
    radius: 16,
    shadow: "subtle",
    fontFamily: "project-default",
  },
  motion: {
    preset: "cinematic-reveal",
    durationMs: 220,
    delayMs: 0,
    staggerMs: 35,
    easing: "standard",
    enabled: true,
  },
};
