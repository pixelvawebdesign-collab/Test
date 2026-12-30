"use client";

import { useMemo, useState } from "react";
import type { NavigationItem, NavigationLinkItem } from "@/features/header-studio/types";
import {
  addNavigationItem,
  moveNavigationItem,
  removeNavigationSubtree,
  updateNavigationItem,
} from "@/features/header-studio/navigation-tree";
import styles from "./navigation-manager.module.css";

type Props = {
  items: NavigationItem[];
  onChange: (items: NavigationItem[]) => void;
};

function createLink(order: number, parentId: string | null = null): NavigationLinkItem {
  return {
    id: `nav-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    type: "link",
    titleFa: "لینک جدید",
    href: "/products",
    enabled: true,
    visibility: { mode: "all" },
    parentId,
    order,
  };
}

export function NavigationManager({ items, onChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const orderedItems = useMemo(() => {
    const result: Array<{ item: NavigationItem; depth: number }> = [];
    const visit = (parentId: string | null, depth: number) => {
      items
        .filter((item) => item.parentId === parentId)
        .sort((a, b) => a.order - b.order)
        .forEach((item) => {
          result.push({ item, depth });
          visit(item.id, depth + 1);
        });
    };
    visit(null, 0);
    return result;
  }, [items]);

  function addItem(parentId: string | null = null) {
    const siblings = items.filter((item) => item.parentId === parentId);
    const next = createLink(Math.max(-1, ...siblings.map((item) => item.order)) + 1, parentId);
    onChange(addNavigationItem(items, next));
    setSelectedId(next.id);
  }

  function update(patch: Partial<NavigationLinkItem>) {
    if (!selected) return;
    onChange(updateNavigationItem(items, selected.id, patch));
  }

  function move(direction: -1 | 1) {
    if (!selected) return;
    const siblings = [...items].filter((item) => item.parentId === selected.parentId).sort((a, b) => a.order - b.order);
    const index = siblings.findIndex((item) => item.id === selected.id);
    const target = siblings[index + direction];
    if (!target) return;
    const reordered = moveNavigationItem(items, target.id, selected.parentId, selected.order);
    onChange(moveNavigationItem(reordered, selected.id, selected.parentId, target.order));
  }

  function remove() {
    if (!selected) return;
    const next = removeNavigationSubtree(items, selected.id);
    onChange(next);
    setSelectedId(next[0]?.id ?? null);
  }

  return (
    <section className={styles.manager} aria-label="مدیریت ناوبری">
      <div className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>NAVIGATION / TREE EDITOR</span>
          <h3>مدیریت آیتم‌های ناوبری</h3>
          <p>آیتم‌ها را اضافه، ویرایش، مرتب یا غیرفعال کن. تغییرات در پیش‌نویس Header Studio باقی می‌مانند.</p>
        </div>
        <button type="button" onClick={() => addItem(null)}>افزودن لینک اصلی</button>
      </div>
      <div className={styles.workspace}>
        <div className={styles.tree} role="group" aria-label="درخت ناوبری">
          {orderedItems.map(({ item, depth }, index) => (
            <button
              type="button"
              key={item.id}
              className={selected?.id === item.id ? styles.selected : styles.treeItem}
              style={{ paddingInlineStart: 10 + depth * 18 }}
              aria-pressed={selected?.id === item.id}
              onClick={() => setSelectedId(item.id)}
            >
              <span className={styles.order}>{String(index + 1).padStart(2, "0")}</span>
              <span>{item.titleFa}</span>
              <small>{item.type === "mega-menu" ? "مگامنو" : item.type === "dropdown" ? "زیرمنو" : "لینک"}</small>
              {!item.enabled ? <small>غیرفعال</small> : null}
            </button>
          ))}
          {orderedItems.length === 0 ? <p className={styles.empty}>هنوز آیتمی وجود ندارد.</p> : null}
        </div>
        {selected ? (
          <div className={styles.editor}>
            <label>
              <span>عنوان فارسی</span>
              <input value={selected.titleFa} onChange={(event) => update({ titleFa: event.target.value })} />
            </label>
            {selected.type === "link" || selected.type === "external-link" ? (
              <label>
                <span>نشانی مقصد</span>
                <input dir="ltr" value={selected.href} onChange={(event) => update({ href: event.target.value })} />
              </label>
            ) : null}
            <div className={styles.actions}>
              <label className={styles.toggle}>
                <input type="checkbox" checked={selected.enabled} onChange={(event) => update({ enabled: event.target.checked })} />
                <span>فعال</span>
              </label>
              <div>
                {selected.type === "dropdown" || selected.type === "mega-menu" ? <button type="button" onClick={() => addItem(selected.id)}>افزودن زیرلینک</button> : null}
                <button type="button" onClick={() => move(-1)} disabled={items.filter((item) => item.parentId === selected.parentId).sort((a, b) => a.order - b.order).findIndex((item) => item.id === selected.id) <= 0}>بالا</button>
                <button type="button" onClick={() => move(1)} disabled={items.filter((item) => item.parentId === selected.parentId).sort((a, b) => a.order - b.order).findIndex((item) => item.id === selected.id) >= items.filter((item) => item.parentId === selected.parentId).length - 1}>پایین</button>
                <button type="button" className={styles.remove} onClick={remove}>حذف</button>
              </div>
            </div>
            <p className={styles.hint}>برای جلوگیری از لینک ناامن، مقصدها هنگام ذخیره و اعتبارسنجی پیکربندی بررسی می‌شوند.</p>
          </div>
        ) : (
          <div className={styles.editor}><p className={styles.empty}>برای شروع، یک آیتم را انتخاب یا لینک جدید اضافه کن.</p></div>
        )}
      </div>
    </section>
  );
}
