import {
  HEADER_SCHEMA_VERSION,
  type HeaderConfiguration,
  type HeaderValidationIssue,
  type HeaderValidationResult,
  type NavigationItem,
} from "./types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isVisibility(value: unknown) {
  if (!isRecord(value)) return false;
  return ["all", "desktop", "tablet", "mobile", "desktop-tablet", "custom"].includes(String(value.mode));
}

export function isSafeHeaderHref(href: string, external = false): boolean {
  const value = href.trim();
  if (!value || /[\u0000-\u001f\\]/.test(value)) return false;
  if (external) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && Boolean(url.hostname);
    } catch {
      return false;
    }
  }
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\");
}

function validateShape(input: unknown, issues: HeaderValidationIssue[]) {
  if (!isRecord(input)) {
    issues.push({ path: "$", code: "invalid-type", message: "تنظیمات هدر باید یک شیء معتبر باشد.", severity: "error" });
    return false;
  }

  if (input.schemaVersion !== HEADER_SCHEMA_VERSION) {
    issues.push({ path: "schemaVersion", code: "unsupported-version", message: "نسخه ساختار هدر پشتیبانی نمی‌شود.", severity: "error" });
  }
  if (typeof input.enabled !== "boolean") {
    issues.push({ path: "enabled", code: "invalid-type", message: "وضعیت فعال‌بودن هدر نامعتبر است.", severity: "error" });
  }
  if (!isNonEmptyString(input.layout)) {
    issues.push({ path: "layout", code: "missing-field", message: "چیدمان هدر مشخص نشده است.", severity: "error" });
  }

  const general = input.general;
  if (!isRecord(general) || !isFiniteNumber(general.height) || !isFiniteNumber(general.maxWidth)) {
    issues.push({ path: "general", code: "invalid-type", message: "تنظیمات ابعاد هدر معتبر نیست.", severity: "error" });
  }

  for (const key of ["zones", "navigation", "megaMenus"] as const) {
    if (!Array.isArray(input[key])) {
      issues.push({ path: key, code: "invalid-type", message: "فهرست داده‌های این بخش معتبر نیست.", severity: "error" });
    }
  }

  if (!isRecord(input.responsive) || !isRecord(input.style) || !isRecord(input.motion)) {
    issues.push({ path: "presentation", code: "invalid-type", message: "تنظیمات واکنش‌گرایی، ظاهر یا حرکت معتبر نیست.", severity: "error" });
  }
  return true;
}

function addUniqueId(
  id: unknown,
  path: string,
  ids: Set<string>,
  issues: HeaderValidationIssue[],
) {
  if (!isNonEmptyString(id)) {
    issues.push({ path, code: "missing-field", message: "شناسه پایدار و غیرخالی الزامی است.", severity: "error" });
    return;
  }
  if (ids.has(id)) {
    issues.push({ path, code: "duplicate-id", message: `شناسه تکراری است: ${id}`, severity: "error" });
  }
  ids.add(id);
}

function validateNavigation(
  navigation: unknown[],
  menuIds: Set<string>,
  ids: Set<string>,
  issues: HeaderValidationIssue[],
) {
  const itemById = new Map<string, UnknownRecord>();
  navigation.forEach((entry, index) => {
    const path = `navigation[${index}]`;
    if (!isRecord(entry)) {
      issues.push({ path, code: "invalid-type", message: "آیتم ناوبری معتبر نیست.", severity: "error" });
      return;
    }
    addUniqueId(entry.id, `${path}.id`, ids, issues);
    if (isNonEmptyString(entry.id)) itemById.set(entry.id, entry);
    if (!isNonEmptyString(entry.titleFa) || typeof entry.enabled !== "boolean" || !isVisibility(entry.visibility)) {
      issues.push({ path, code: "invalid-type", message: "عنوان، وضعیت یا قابلیت نمایش آیتم ناوبری معتبر نیست.", severity: "error" });
    }
    if (!isFiniteNumber(entry.order)) {
      issues.push({ path: `${path}.order`, code: "invalid-value", message: "ترتیب آیتم باید عدد معتبر باشد.", severity: "error" });
    }

    if (entry.type === "link" || entry.type === "external-link") {
      if (!isNonEmptyString(entry.href) || !isSafeHeaderHref(String(entry.href ?? ""), entry.type === "external-link")) {
        issues.push({ path: `${path}.href`, code: "invalid-url", message: "نشانی مقصد لینک معتبر یا امن نیست.", severity: "error" });
      }
    } else if (entry.type === "mega-menu" && (!isNonEmptyString(entry.menuId) || !menuIds.has(entry.menuId))) {
      issues.push({ path: `${path}.menuId`, code: "invalid-reference", message: "مگامنوی ارجاع‌شده وجود ندارد.", severity: "error" });
    } else if (entry.type === "action" && !isNonEmptyString(entry.actionId)) {
      issues.push({ path: `${path}.actionId`, code: "invalid-reference", message: "شناسه Action ثبت‌شده الزامی است.", severity: "error" });
    } else if (entry.type === "component-slot" && !isNonEmptyString(entry.componentKey)) {
      issues.push({ path: `${path}.componentKey`, code: "invalid-reference", message: "کلید کامپوننت ثبت‌شده الزامی است.", severity: "error" });
    } else if (!["link", "external-link", "dropdown", "mega-menu", "action", "component-slot"].includes(String(entry.type))) {
      issues.push({ path: `${path}.type`, code: "invalid-value", message: "نوع آیتم ناوبری پشتیبانی نمی‌شود.", severity: "error" });
    }
  });

  for (const [id, item] of itemById) {
    const parentId = item.parentId;
    if (parentId === null) continue;
    if (!isNonEmptyString(parentId) || !itemById.has(parentId)) {
      issues.push({ path: `navigation.${id}.parentId`, code: "invalid-hierarchy", message: "والد این آیتم در ناوبری وجود ندارد.", severity: "error" });
      continue;
    }
    if (parentId === id) {
      issues.push({ path: `navigation.${id}.parentId`, code: "invalid-hierarchy", message: "یک آیتم نمی‌تواند والد خودش باشد.", severity: "error" });
      continue;
    }
    const visited = new Set([id]);
    let cursor: string | null = parentId;
    while (cursor) {
      if (visited.has(cursor)) {
        issues.push({ path: `navigation.${id}.parentId`, code: "invalid-hierarchy", message: "چرخه در ساختار والد و فرزند شناسایی شد.", severity: "error" });
        break;
      }
      visited.add(cursor);
      const parent = itemById.get(cursor);
      cursor = parent && isNonEmptyString(parent.parentId) ? parent.parentId : null;
    }
  }
}

function validateMenus(
  menus: unknown[],
  ids: Set<string>,
  issues: HeaderValidationIssue[],
) {
  const supportedBlocks = new Set([
    "heading", "text", "link-list", "image", "image-caption", "banner",
    "product-card", "product-collection", "divider", "spacer", "cta",
  ]);
  menus.forEach((menu, menuIndex) => {
    const menuPath = `megaMenus[${menuIndex}]`;
    if (!isRecord(menu)) {
      issues.push({ path: menuPath, code: "invalid-type", message: "پیکربندی مگامنو معتبر نیست.", severity: "error" });
      return;
    }
    addUniqueId(menu.id, `${menuPath}.id`, ids, issues);
    if (!Array.isArray(menu.columns)) {
      issues.push({ path: `${menuPath}.columns`, code: "invalid-type", message: "ستون‌های مگامنو باید آرایه باشند.", severity: "error" });
      return;
    }
    menu.columns.forEach((column, columnIndex) => {
      const columnPath = `${menuPath}.columns[${columnIndex}]`;
      if (!isRecord(column)) {
        issues.push({ path: columnPath, code: "invalid-type", message: "ستون مگامنو معتبر نیست.", severity: "error" });
        return;
      }
      addUniqueId(column.id, `${columnPath}.id`, ids, issues);
      if (!Array.isArray(column.blocks)) {
        issues.push({ path: `${columnPath}.blocks`, code: "invalid-type", message: "بلوک‌های ستون باید آرایه باشند.", severity: "error" });
        return;
      }
      column.blocks.forEach((block, blockIndex) => {
        const blockPath = `${columnPath}.blocks[${blockIndex}]`;
        if (!isRecord(block)) {
          issues.push({ path: blockPath, code: "invalid-type", message: "بلوک محتوا معتبر نیست.", severity: "error" });
          return;
        }
        addUniqueId(block.id, `${blockPath}.id`, ids, issues);
        if (!supportedBlocks.has(String(block.type))) {
          issues.push({ path: `${blockPath}.type`, code: "unsupported-block", message: "نوع بلوک محتوا پشتیبانی نمی‌شود.", severity: "error" });
        }
        if (block.type === "link-list" && Array.isArray(block.links)) {
          block.links.forEach((link, linkIndex) => {
            if (!isRecord(link) || !isNonEmptyString(link.label) || !isNonEmptyString(link.href) || !isSafeHeaderHref(String(link.href ?? ""))) {
              issues.push({ path: `${blockPath}.links[${linkIndex}]`, code: "invalid-url", message: "لینک داخل مگامنو معتبر یا امن نیست.", severity: "error" });
            } else {
              addUniqueId(link.id, `${blockPath}.links[${linkIndex}].id`, ids, issues);
            }
          });
        }
      });
    });
  });
}

export function validateHeaderConfiguration(input: unknown): HeaderValidationResult {
  const issues: HeaderValidationIssue[] = [];
  if (!validateShape(input, issues) || issues.some((issue) => issue.severity === "error")) {
    return { valid: false, issues };
  }

  const record = input as UnknownRecord;
  const ids = new Set<string>();
  const zones = record.zones as unknown[];
  const navigation = record.navigation as unknown[];
  const menus = record.megaMenus as unknown[];

  zones.forEach((zone, index) => {
    if (!isRecord(zone)) {
      issues.push({ path: `zones[${index}]`, code: "invalid-type", message: "ناحیه هدر معتبر نیست.", severity: "error" });
      return;
    }
    addUniqueId(zone.id, `zones[${index}].id`, ids, issues);
    if (!isVisibility(zone.visibility) || typeof zone.enabled !== "boolean" || !isFiniteNumber(zone.order)) {
      issues.push({ path: `zones[${index}]`, code: "invalid-value", message: "تنظیمات ناحیه هدر معتبر نیست.", severity: "error" });
    }
  });

  const menuIds = new Set(menus.filter(isRecord).map((menu) => menu.id).filter(isNonEmptyString));
  validateNavigation(navigation, menuIds, ids, issues);
  validateMenus(menus, ids, issues);

  if (issues.some((issue) => issue.severity === "error")) return { valid: false, issues };
  return { valid: true, issues, value: input as HeaderConfiguration };
}

export function parseHeaderConfiguration(json: string): HeaderValidationResult {
  try {
    const value: unknown = JSON.parse(json);
    return validateHeaderConfiguration(value);
  } catch {
    return {
      valid: false,
      issues: [{ path: "$", code: "invalid-type", message: "فایل JSON قابل خواندن نیست.", severity: "error" }],
    };
  }
}

export function normalizeHeaderConfiguration(config: HeaderConfiguration): HeaderConfiguration {
  const navigation = [...config.navigation]
    .filter((item: NavigationItem) => item.enabled)
    .sort((a, b) => a.order - b.order);
  return {
    ...config,
    zones: [...config.zones].sort((a, b) => a.order - b.order),
    navigation,
    megaMenus: config.megaMenus.filter((menu) => menu.enabled),
  };
}
