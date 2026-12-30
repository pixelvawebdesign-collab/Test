import { NOVA_DEFAULT_HEADER_CONFIG } from "./default-config";
import { parseHeaderConfiguration, validateHeaderConfiguration } from "./validation";
import type { HeaderConfiguration } from "./types";

export const HEADER_DRAFT_STORAGE_KEY = "nova-header-studio-draft-v1";

export interface HeaderDraftRepository {
  loadPublished(): Promise<HeaderConfiguration>;
  loadDraft(): Promise<HeaderConfiguration | null>;
  saveDraft(configuration: HeaderConfiguration, expectedRevision?: number): Promise<HeaderConfiguration>;
}

export class HeaderDraftConflictError extends Error {
  constructor() {
    super("پیش‌نویس هدر در تب یا نشست دیگری تغییر کرده است. ابتدا نسخه جدید را بارگذاری کنید.");
    this.name = "HeaderDraftConflictError";
  }
}

export class HeaderDraftStorageError extends Error {
  constructor() {
    super("ذخیره پیش‌نویس در فضای محلی مرورگر امکان‌پذیر نیست.");
    this.name = "HeaderDraftStorageError";
  }
}

/**
 * Browser-local draft adapter only. Published configuration remains the bundled,
 * last-known-good default until an authenticated remote publishing adapter exists.
 */
export function createBrowserHeaderDraftRepository(): HeaderDraftRepository {
  return {
    async loadPublished() {
      return NOVA_DEFAULT_HEADER_CONFIG;
    },

    async loadDraft() {
      if (typeof window === "undefined") return null;
      try {
        const raw = window.localStorage.getItem(HEADER_DRAFT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = parseHeaderConfiguration(raw);
        return parsed.valid ? parsed.value : null;
      } catch {
        return null;
      }
    },

    async saveDraft(configuration, expectedRevision) {
      const validation = validateHeaderConfiguration(configuration);
      if (!validation.valid) {
        throw new Error(validation.issues.map((issue) => issue.message).join(" "));
      }
      if (typeof window === "undefined") throw new HeaderDraftStorageError();

      try {
        const raw = window.localStorage.getItem(HEADER_DRAFT_STORAGE_KEY);
        const current = raw ? parseHeaderConfiguration(raw) : null;
        const currentRevision = current?.valid ? current.value.revision : 0;
        if (expectedRevision !== undefined && currentRevision !== expectedRevision) {
          throw new HeaderDraftConflictError();
        }
        const next = { ...configuration, revision: currentRevision + 1 };
        window.localStorage.setItem(HEADER_DRAFT_STORAGE_KEY, JSON.stringify(next));
        return next;
      } catch (error) {
        if (error instanceof HeaderDraftConflictError) throw error;
        throw new HeaderDraftStorageError();
      }
    },
  };
}
