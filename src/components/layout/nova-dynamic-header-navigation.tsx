"use client";

import Link from "next/link";
import type { RefObject } from "react";
import type { HeaderConfiguration, MenuContentBlock } from "@/features/header-studio/types";
import { StoreIcon } from "./store-icon";
import styles from "./store-header.module.css";

type Props = {
  config: HeaderConfiguration;
  pathname: string;
  menuOpen: boolean;
  onToggle: (trigger: HTMLButtonElement) => void;
  onNavigate: () => void;
  panelRef: RefObject<HTMLDivElement | null>;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

function isCurrentPath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function renderBlock(block: MenuContentBlock, onNavigate: () => void) {
  switch (block.type) {
    case "heading":
      return <h3 className={styles.dynamicMenuHeading} key={block.id}>{block.text}</h3>;
    case "text":
      return <p className={styles.dynamicMenuText} key={block.id}>{block.text}</p>;
    case "link-list":
      return (
        <div className={styles.dynamicMenuLinks} key={block.id}>
          {block.title ? <h4>{block.title}</h4> : null}
          {block.links.map((link) => (
            <Link key={link.id} href={link.href} className={styles.dynamicMenuLink} onClick={onNavigate}>
              <span>{link.label}</span><StoreIcon name="arrow" size={15} />
            </Link>
          ))}
        </div>
      );
    case "cta":
      return <Link key={block.id} href={block.href} className={styles.finderCard} aria-label={block.href === "/finder" ? "راهنمای سازگاری دستگاه" : block.text} onClick={onNavigate}><strong>{block.text}</strong><StoreIcon name="arrow" size={17} /></Link>;
    case "divider":
      return <hr className={styles.dynamicMenuDivider} key={block.id} />;
    case "spacer":
      return <div className={styles.dynamicMenuSpacer} key={block.id} aria-hidden="true" />;
    case "image":
    case "image-caption":
      return block.href
        ? <Link key={block.id} href={block.href} className={styles.dynamicMenuLink} onClick={onNavigate}>{block.caption || block.alt}</Link>
        : <p key={block.id} className={styles.dynamicMenuText}>{block.caption || block.alt}</p>;
    case "banner":
      return block.ctaHref
        ? <Link key={block.id} href={block.ctaHref} className={styles.dynamicMenuLink} onClick={onNavigate}><strong>{block.title || block.ctaText || "مشاهده"}</strong><span>{block.subtitle}</span></Link>
        : <div key={block.id} className={styles.dynamicMenuText}><strong>{block.title}</strong><span>{block.subtitle}</span></div>;
    case "product-card":
    case "product-collection":
      return <p key={block.id} className={styles.dynamicMenuText}>محصولات این بخش از کاتالوگ NOVA خوانده می‌شوند؛ نمایش کارت محصول در ماژول مگامنو تکمیل خواهد شد.</p>;
    default:
      return null;
  }
}

export function NovaDynamicHeaderNavigation({
  config,
  pathname,
  menuOpen,
  onToggle,
  onNavigate,
  panelRef,
  triggerRef,
}: Props) {
  const rootItems = [...config.navigation]
    .filter((item) => item.enabled && item.parentId === null)
    .sort((a, b) => a.order - b.order);
  const menuTrigger = rootItems.find((item) => item.type === "mega-menu" || item.type === "dropdown");
  const menu = menuTrigger?.type === "mega-menu"
    ? config.megaMenus.find((candidate) => candidate.id === menuTrigger.menuId && candidate.enabled)
    : undefined;

  return (
    <>
      <div className={styles.navigationRow}>
        <div className={styles.inner}>
          <nav className={styles.navigation} aria-label="ناوبری اصلی">
            {menuTrigger ? (
              <button
                ref={triggerRef}
                className={styles.categoryTrigger}
                type="button"
                aria-expanded={menuOpen}
                aria-controls="nova-global-menu"
                onClick={(event) => onToggle(event.currentTarget)}
              >
                <StoreIcon name="grid" size={17} />
                {menuTrigger.titleFa}
                <span className={styles.chevron} aria-hidden="true">⌄</span>
              </button>
            ) : null}
            {rootItems.filter((item) => item.id !== menuTrigger?.id).map((item) => {
              if (item.type === "link" || item.type === "external-link") {
                return item.type === "external-link" ? (
                  <a key={item.id} className={styles.navLink} href={item.href} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={onNavigate}>{item.titleFa}</a>
                ) : (
                  <Link key={item.id} className={styles.navLink} href={item.href} aria-current={isCurrentPath(pathname, item.href) ? "page" : undefined} onClick={onNavigate}>{item.titleFa}</Link>
                );
              }
              return null;
            })}
          </nav>
          <p className={styles.navStatement}>TECHNOLOGY, CHOSEN WITH INTENTION.</p>
        </div>
      </div>
      <div ref={panelRef} id="nova-global-menu" className={styles.menuPanel} role="region" aria-label="منوی اصلی فروشگاه" hidden={!menuOpen}>
        <div className={styles.menuInner}>
          <div className={styles.menuHeading}>
            <div>
              <span className={styles.menuEyebrow}>EXPLORE NOVA / 01</span>
              <h2>{menu?.name || "مسیرهای کشف NOVA"}</h2>
              <p>دسته‌ها و مسیرهای کشف محصول را بررسی کن.</p>
            </div>
            <Link href="/products" className={styles.menuAll} onClick={onNavigate}>همه محصولات <StoreIcon name="arrow" size={16} /></Link>
          </div>
          <div className={styles.dynamicMenuColumns}>
            {menu?.columns.map((column) => (
              <section key={column.id} className={styles.dynamicMenuColumn} style={{ flex: Math.max(1, column.width) }}>
                {column.title ? <h3>{column.title}</h3> : null}
                {column.description ? <p className={styles.dynamicMenuText}>{column.description}</p> : null}
                {column.blocks.map((block) => renderBlock(block, onNavigate))}
              </section>
            ))}
          </div>
          {menuTrigger ? config.navigation.filter((item) => item.enabled && item.parentId === menuTrigger.id).length > 0 ? (
            <div className={styles.dynamicMenuLinks} aria-label="زیرشاخه‌های ناوبری">
              {config.navigation.filter((item) => item.enabled && item.parentId === menuTrigger.id).sort((a, b) => a.order - b.order).map((item) => (
                item.type === "external-link"
                  ? <a key={item.id} className={styles.dynamicMenuLink} href={item.href} target={item.openInNewTab ? "_blank" : undefined} rel={item.openInNewTab ? "noopener noreferrer" : undefined} onClick={onNavigate}>{item.titleFa}</a>
                  : item.type === "link"
                    ? <Link key={item.id} className={styles.dynamicMenuLink} href={item.href} onClick={onNavigate}>{item.titleFa}</Link>
                    : null
              ))}
            </div>
          ) : null : null}
          <div className={styles.menuFooter}>
            <Link href="/brands" onClick={onNavigate}>برندهای کاتالوگ</Link>
            <Link href="/search" onClick={onNavigate}>جست‌وجوی محصولات</Link>
            <Link href="/compare" onClick={onNavigate}>مقایسه محصولات</Link>
          </div>
        </div>
      </div>
    </>
  );
}
