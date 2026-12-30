import { beforeEach, describe, expect, it } from "vitest";
import {
  createBrowserHeaderDraftRepository,
  HeaderDraftConflictError,
  HEADER_DRAFT_STORAGE_KEY,
} from "./repository";
import { NOVA_DEFAULT_HEADER_CONFIG } from "./default-config";

describe("browser header draft repository", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("keeps the published configuration on the bundled safe default", async () => {
    const repository = createBrowserHeaderDraftRepository();
    await expect(repository.loadPublished()).resolves.toEqual(NOVA_DEFAULT_HEADER_CONFIG);
  });

  it("saves and reloads a validated local draft with a revision", async () => {
    const repository = createBrowserHeaderDraftRepository();
    const draft = { ...NOVA_DEFAULT_HEADER_CONFIG, layout: "minimal" as const };
    const saved = await repository.saveDraft(draft, 0);

    expect(saved.revision).toBe(1);
    await expect(repository.loadDraft()).resolves.toEqual(saved);
    expect(window.localStorage.getItem(HEADER_DRAFT_STORAGE_KEY)).toContain('"layout":"minimal"');
  });

  it("rejects stale draft writes instead of silently overwriting newer edits", async () => {
    const repository = createBrowserHeaderDraftRepository();
    await repository.saveDraft(NOVA_DEFAULT_HEADER_CONFIG, 0);
    await expect(repository.saveDraft(NOVA_DEFAULT_HEADER_CONFIG, 0)).rejects.toBeInstanceOf(HeaderDraftConflictError);
  });
});
