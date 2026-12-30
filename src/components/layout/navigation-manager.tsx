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

function createLink(order: number): NavigationLinkItem {
  return {
    id: `nav-${Date.now().toString(36)}`,
    type: "link",
    titleFa: "لینک جدید",
    href: "/products",
    enabled: true,
    visibility: { mode: "all" },
    parentId: null,
    order,
  };
}

export function NavigationManager({ items, onChange }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const roots = useMemo(
    () => [...items].filter((item) => item.parentId === null).sort((a, b) => a.order - b.order),
    [items],
  );

  function addItem() {
    const next = createLink(Math.max(-1, ...roots.map((item) => item.order)) + 1);
    onChange(addNavigationItem(items, next));
    setSelectedId(next.id);
  }

  function update(patch: Partial<NavigationLinkItem>) {
    if (!selected) return;
    onChange(updateNavigationItem(items, selected.id, patch));
  }

  function move(direction: -1 | 1) {
    if (!selected) return;
    const siblings = roots;
    const index = siblings.findIndex((item) => item.id === selected.id);
    const target = siblings[index + direction];
    if (!target) return;
    onChange(moveNavigationItem(items, selected.id, null, target.order));
    onChange(moveNavigationItem(
      moveNavigationItem(items, target.id, null, selected.order),
      selected.id,
      null,
      target.order,
    ));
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
        <button type="button" onClick={addItem}>افزودن لینک</button>
      </div>
      <div className={styles.workspace}>
        <div className={styles.tree} role="list" aria-label="درخت ناوبری">
          {roots.map((item, index) => (
            <button
              type="button"
              role="listitem"
              key={item.id}
              className={selected?.id === item.id ? styles.selected : styles.treeItem}
              aria-pressed={selected?.id === item.id}
              onClick={() => setSelectedId(item.id)}
            >
              <span className={styles.order}>{String(index + 1).padStart(2, "0")}</span>
              <span>{item.titleFa}</span>
              <small>{item.type === "mega-menu" ? "مگامنو" : item.type === "dropdown" ? "زیرمنو" : "لینک"}</small>
              {!item.enabled ? <small>غیرفعال</small> : null}
            </button>
          ))}
          {roots.length === 0 ? <p className={styles.empty}>هنوز آیتمی وجود ندارد.</p> : null}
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
                <button type="button" onClick={() => move(-1)} disabled={roots.findIndex((item) => item.id === selected.id) <= 0}>بالا</button>
                <button type="button" onClick={() => move(1)} disabled={roots.findIndex((item) => item.id === selected.id) >= roots.length - 1}>پایین</button>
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
