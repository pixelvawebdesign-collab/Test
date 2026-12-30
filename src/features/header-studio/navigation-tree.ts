import type { NavigationItem } from "./types";

export class NavigationTreeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NavigationTreeError";
  }
}

function getDescendantIds(items: readonly NavigationItem[], rootId: string): Set<string> {
  const descendants = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of items) {
      if (item.parentId && descendants.has(item.parentId) && !descendants.has(item.id)) {
        descendants.add(item.id);
        changed = true;
      }
    }
  }
  return descendants;
}

export function addNavigationItem(
  items: readonly NavigationItem[],
  item: NavigationItem,
): NavigationItem[] {
  if (items.some((current) => current.id === item.id)) {
    throw new NavigationTreeError("شناسه آیتم ناوبری باید یکتا باشد.");
  }
  if (item.parentId) {
    const parent = items.find((current) => current.id === item.parentId);
    if (!parent || (parent.type !== "dropdown" && parent.type !== "mega-menu")) {
      throw new NavigationTreeError("والد انتخاب‌شده وجود ندارد یا قابلیت داشتن فرزند ندارد.");
    }
  }
  return [...items, { ...item }];
}

export function updateNavigationItem(
  items: readonly NavigationItem[],
  id: string,
  patch: Partial<Omit<NavigationItem, "id" | "type">>,
): NavigationItem[] {
  if (!items.some((item) => item.id === id)) {
    throw new NavigationTreeError("آیتم موردنظر پیدا نشد.");
  }
  return items.map((item) => item.id === id ? { ...item, ...patch, id: item.id, type: item.type } as NavigationItem : item);
}

export function removeNavigationSubtree(
  items: readonly NavigationItem[],
  id: string,
): NavigationItem[] {
  if (!items.some((item) => item.id === id)) return [...items];
  const removed = getDescendantIds(items, id);
  return items.filter((item) => !removed.has(item.id));
}

export function moveNavigationItem(
  items: readonly NavigationItem[],
  id: string,
  parentId: string | null,
  order: number,
): NavigationItem[] {
  const moving = items.find((item) => item.id === id);
  if (!moving) throw new NavigationTreeError("آیتم موردنظر پیدا نشد.");
  if (!Number.isFinite(order)) throw new NavigationTreeError("ترتیب آیتم معتبر نیست.");

  if (parentId) {
    const parent = items.find((item) => item.id === parentId);
    if (!parent || (parent.type !== "dropdown" && parent.type !== "mega-menu")) {
      throw new NavigationTreeError("والد مقصد معتبر نیست.");
    }
    if (getDescendantIds(items, id).has(parentId)) {
      throw new NavigationTreeError("انتقال آیتم به زیرمجموعه خودش مجاز نیست.");
    }
  }

  return items.map((item) => item.id === id ? { ...item, parentId, order } : item);
}

export function duplicateNavigationSubtree(
  items: readonly NavigationItem[],
  id: string,
  createId: (originalId: string) => string,
): NavigationItem[] {
  const source = items.find((item) => item.id === id);
  if (!source) throw new NavigationTreeError("آیتم موردنظر پیدا نشد.");

  const subtreeIds = getDescendantIds(items, id);
  const sourceItems = items.filter((item) => subtreeIds.has(item.id));
  const idMap = new Map<string, string>();
  for (const item of sourceItems) {
    const nextId = createId(item.id);
    if (!nextId || idMap.has(nextId) || items.some((existing) => existing.id === nextId)) {
      throw new NavigationTreeError("شناسه جدید برای کپی باید یکتا و غیرخالی باشد.");
    }
    idMap.set(item.id, nextId);
  }

  const copies = sourceItems.map((item) => ({
    ...item,
    id: idMap.get(item.id) as string,
    parentId: item.id === id ? item.parentId : item.parentId ? idMap.get(item.parentId) ?? null : null,
    titleFa: item.id === id ? `${item.titleFa} (کپی)` : item.titleFa,
    order: item.id === id
      ? Math.max(-1, ...items.filter((candidate) => candidate.parentId === item.parentId).map((candidate) => candidate.order)) + 1
      : item.order,
  } as NavigationItem));

  return [...items, ...copies];
}
