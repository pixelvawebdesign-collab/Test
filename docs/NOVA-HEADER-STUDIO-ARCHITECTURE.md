# NOVA Header Studio — Phase 0 Architecture Audit

**Repository:** `pixelvawebdesign-collab/Test`  
**Audited ref:** `main`  
**Audit date:** 2026-12-30  
**Implementation branch:** `feat/nova-header-studio-foundation`

## 1. Verified project constraints

- Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3.
- App Router, CSS Modules, centralized Style Dictionary tokens.
- Motion 15.0.3 is already installed; no additional animation package is justified.
- Static export is enabled in `next.config.mjs`. GitHub Actions adds `basePath: "/Test"` and `assetPrefix: "/Test/"`.
- Root document is Persian-first: `lang="fa"`, `dir="rtl"`.
- Existing project instructions explicitly prohibit importing Pixelva assets, code, infrastructure, credentials, or configuration.
- Existing stack and dependency versions must be preserved.

## 2. Baseline behavior inventory

### Global shell and entry points

- `src/app/layout.tsx` mounts one global `StoreHeader`, `StoreMobileNavigation`, `StoreFooter`, `StoreProvider`, `AuthProvider`, `CartDrawer`, and `CompareTray`.
- The global header is therefore shared across storefront routes; there is no evidence that individual product pages own a separate global header.
- `src/app/admin/page.tsx` renders the existing `AdminDashboard`.
- Existing admin subroutes include `/admin/catalog` and `/admin/digital`.

### Desktop header

- `src/components/layout/store-header.tsx` owns the desktop shell and the shared category-menu panel.
- Navigation destinations are currently declared in a local static array: products, digital products, finder, brands, and account.
- Category-menu content is a second local static array, with category cards and a finder CTA.
- The category menu opens by click, enters focus into its first link, closes on Escape, restores focus to the exact trigger, and closes on outside pointer interaction.
- Active route detection strips the configured `NEXT_PUBLIC_BASE_PATH` before matching.
- Header utility actions include search, account, favorites, compare, cart, and a conditional admin link.
- The current desktop category menu is not a general-purpose menu/block renderer.

### Mobile navigation

- `src/components/layout/store-mobile-navigation.tsx` is a separate fixed bottom navigation with home, products, search, favorites, cart, and compare.
- It reads cart/favorite/compare counts from the existing store provider.
- The top header also has a mobile menu trigger; it currently opens the same category panel.
- Existing responsive breakpoints are implemented in the header and mobile-navigation CSS Modules; the main header switches at 760px.
- Existing mobile tests cover route state and navigation destinations. Existing docs describe 44px targets, focus behavior, and narrow viewport safeguards.

### Existing state and integrations

- `StoreProvider` exposes cart, compare, favorites, recently viewed, and their existing local-browser actions. Its storage is browser-local and must not be reimplemented by Header Studio.
- `AuthProvider` is the current authentication integration. Header Studio must consume the established provider and must not create another auth system.
- The current admin dashboard uses `novaApi` for the admin catalog and displays a local catalog fallback in its read-only preview.
- Catalog data is already available through `src/data/products.ts` and typed product models. Mega-menu product cards must resolve from this source/API boundary rather than defining a parallel product catalogue.
- No existing header-configuration persistence endpoint was established by this audit. Header Studio must not claim remote persistence until an authenticated API is implemented and verified.

### Icons, styling, motion, and tests

- Header icons use the project-owned `StoreIcon` registry in `src/components/layout/store-icon.tsx`; extend it only when needed rather than adding an icon package.
- Header styles use CSS Modules and existing NOVA design tokens.
- Motion is already available through the installed `motion` package; respect reduced motion and avoid adding another animation engine.
- Header tests: `store-header.test.tsx`, `store-mobile-navigation.test.tsx`, and corresponding Storybook stories.
- Browser coverage lives in `tests/e2e/storefront.spec.ts`, including global-shell, responsive, keyboard, and admin-preview behavior.
- Unit/component tests use Vitest + Testing Library; browser tests use Playwright; accessibility tooling includes axe.

## 3. Reuse / adapt / preserve decisions

| Existing surface | Decision | Reason |
| --- | --- | --- |
| `StoreProvider` / `AuthProvider` | Preserve and adapt through explicit adapters | Existing store and auth behavior is authoritative. |
| `StoreIcon` | Reuse and extend | Avoid a duplicate icon infrastructure. |
| Design tokens / CSS Modules | Reuse | Avoid a second design system. |
| `StoreHeader` | Gradually replace its hardcoded content with the dynamic renderer | Preserve its existing interactions while migrating. |
| `StoreMobileNavigation` | Preserve as a distinct mobile navigation surface initially | It is a bottom navigation, not the same thing as the header's top mobile drawer. |
| Existing category menu | Migrate its content and behavior into validated menu configuration | Preserve behavior and current links as the baseline published configuration. |
| `AdminDashboard` | Extend its existing sidebar/navigation | Do not create a second admin application or auth boundary. |
| Product catalog | Resolve actual products from existing typed catalog data | Do not duplicate or fabricate products. |

## 4. Target architecture

The implementation should be split into the following layers:

1. **Domain model:** versioned discriminated TypeScript types for header zones, navigation items, menu blocks, responsive rules, styles, motion, and published versions.
2. **Validation and normalization:** runtime parsing of untrusted JSON, safe defaults, URL checks, ID/reference checks, supported block registry, and migrations.
3. **Repository boundary:** `HeaderConfigurationRepository` with explicit `loadDraft`, `saveDraft`, `loadPublished`, `publish`, `listVersions`, and `restoreVersion` contracts. A local adapter is not remote persistence.
4. **Integration adapters:** existing search, cart, account, favorites, compare, and catalog access. Config data can select registered actions but cannot supply executable code.
5. **Renderer:** one `NovaDynamicHeader` rendering foundation shared by the public storefront and the editor preview. Responsive presentation can have desktop and mobile sub-renderers.
6. **Admin modules:** configuration, navigation, mega menu, visual editor, responsive, style/motion, and publishing/version history. These should be independently testable components.
7. **Editor state:** isolated draft state with undo/redo and dirty-state tracking. Preview must not mutate the published configuration.

## 5. Persistence and security boundary

The site is a static export. Client-side local storage can support a clearly labelled local draft for development, but it cannot provide secure multi-user publishing, server-side authorization, atomic remote publish, or cross-device version history. The existing NOVA API boundary should be inspected for a header configuration contract before any remote adapter is written. If none exists, the initial adapter must be explicitly described as local/static and must never imply that publishing changed the deployed storefront.

Publishing over a remote backend must be authorized by the backend, use revision checks, and retain a last-known-good published configuration. A client-side email or role check is not a security boundary. Imported JSON and stored configuration are untrusted: validate schema, URLs, assets, references, and block types; never render arbitrary HTML or execute JavaScript.

## 6. Implementation sequence

- Phase 0: audit and baseline inventory — this document.
- Phase 1: shared versioned schema, validators, normalization, safe default configuration, persistence interfaces, and tests.
- Phase 2: navigation tree operations and Navigation Manager.
- Phase 3: typed mega-menu model, block registry, catalog product resolver, and Mega Menu Builder.
- Phase 4: shared dynamic renderer and storefront migration with regression tests.
- Phase 5: editor preview, selection, undo/redo, and draft isolation.
- Phase 6: responsive settings and RTL verification.
- Phase 7: style/motion controls using existing tokens and Motion.
- Phase 8: draft/published workflow, version history, import/export, and rollback according to the actual adapter capabilities.
- Phase 9: admin integration, full unit/component/browser/accessibility/static-export QA.

## 7. Known audit limitations

This is a source-level audit of the repository's current `main` tree. It does not claim that tests or builds were executed in a local runtime, nor does it claim a deployed-site visual inspection. Runtime verification is required during implementation. The exact existing admin authorization policy and any unpublished backend header-configuration capability must be verified before remote publishing is implemented.
