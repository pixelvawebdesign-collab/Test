# NOVA Phase 3 Unified Product Stage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the stacked product gallery/3D panels with one premium image-first Product Stage and add accurate, accessible TECH REVEALED discovery while preserving existing commerce behavior.

**Architecture:** Keep `ProductMediaGallery` and `ProductViewer3D` as the underlying verified image and model engines. Add a `ProductStage` client composition that mounts 3D only after explicit user entry, add pure category-aware specification grouping helpers and a `TechRevealed` component, and integrate both into the existing statically generated product route.

**Tech Stack:** Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, CSS Modules, Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, Motion 15.0.3, Vitest 5.1.2, Playwright 1.66.1, axe-core 4.14.1.

**Spec:** `docs/superpowers/specs/2026-12-29-nova-phase-3-product-stage-design.md`

## Global Constraints

- Preserve the current package versions; no dependency additions or framework upgrades.
- Preserve static export, `/Test` basePath/assetPrefix, routing and RTL.
- Use existing Product/StoreProvider/ProductActions state and source-aware media selector.
- Never fabricate product images, specs, source attributions, variants, pricing, stock or discounts.
- 3D is optional and user-initiated; exact and illustrative models must remain distinguishable.
- Keep product facts available in HTML; WebGL failure cannot break commerce.
- Do not change API, backend, Worker, Supabase, Cloudflare, Bunny or pricing behavior.
- Respect keyboard access, visible focus, reduced motion and responsive layouts.

## Review Focus

- Model record is missing/partial or an illustrative category asset is attached: no misleading 3D control or exact-product claims.
- Gallery has one image, no eligible image, broken image or product changes while dialog is open: keep a clean fallback and reset state.
- Pointer swipe begins on a control or image is zoomed: do not accidentally change gallery selection or trigger page gestures.
- Specification label is unknown or overlaps keyword groups: include it exactly once in the catch-all/most-specific group.
- Static export builds with `/Test` and mixed Persian/Latin content: no broken asset path or directionality regression.

---

### Task 1: Product specification grouping model

**Files:**
- Create: `src/lib/product-specifications.ts`
- Create: `src/lib/product-specifications.test.ts`

**Interfaces:**
- Consumes: `ProductCategory` and `ProductSpecification` from `@/types/product`.
- Produces: `groupProductSpecifications(category: ProductCategory, specifications: readonly ProductSpecification[]): ProductSpecificationGroup[]`, where each group has stable `id`, Persian `label` and ordered `items`.

- [ ] **Step 1: Write tests first.** Cover category-specific labels, unknown labels, empty input, stable ordering, no duplicated specifications and overlapping keyword precedence.
- [ ] **Step 2: Run** `npm run test:unit -- src/lib/product-specifications.test.ts`; expected: fail because the helper is not present.
- [ ] **Step 3: Implement** a pure keyword-map helper. Preserve exact label/value; place unmatched records in one `other` group; omit empty groups.
- [ ] **Step 4: Run** `npm run test:unit -- src/lib/product-specifications.test.ts`; expected: all focused tests pass.
- [ ] **Step 5: Commit** `feat(product): add category-aware specification grouping`.

### Task 2: Unified Product Stage composition

**Files:**
- Create: `src/components/product/product-stage.tsx`
- Create: `src/components/product/product-stage.module.css`
- Create: `src/components/product/product-stage.test.tsx`
- Modify: `src/components/three/ProductViewer3D.tsx` only if a focused fallback hook is needed.

**Interfaces:**
- Consumes: `product: Product`; existing `ProductMediaGallery`, `ProductViewer3D`, `usePrefersReducedMotion` and category.
- Produces: default image mode, accessible image/3D mode selector, category presentation profile and explicit model disclosure.

- [ ] **Step 1: Write tests first.** Image is always default; 3D option exists only for a complete model URL/source/license record; no model means no 3D button; illustrative model has a generic-reference notice; selecting 3D mounts the lazy viewer; switching to images unmounts it.
- [ ] **Step 2: Run** `npm run test:unit -- src/components/product/product-stage.test.tsx`; expected: fail before component creation.
- [ ] **Step 3: Implement** stage composition around existing gallery/viewer; create the viewer only after explicit mode selection; use category data for presentation-only CSS profile; retain exact/illustrative disclosure.
- [ ] **Step 4: Run** the focused test; expected: pass.
- [ ] **Step 5: Commit** `feat(product): compose unified image-first product stage`.

### Task 3: Advanced gallery gestures and full-screen zoom

**Files:**
- Modify: `src/components/product/product-media-gallery.tsx`
- Modify: `src/components/product/product-media-gallery.module.css`
- Modify: `src/components/product/product-media-gallery.test.tsx`

**Interfaces:**
- Consumes: existing `getDisplayableProductImages`, active-image state and native dialog.
- Produces: swipe navigation; fullscreen-style dialog; bounded zoom, pan and reset controls; Escape and focus restoration retained.

- [ ] **Step 1: Add failing tests** for pointer swipe next/previous, ignoring swipe from buttons, zoom bounds, reset transform, pan disabled at scale 1, dialog Escape and focus restoration.
- [ ] **Step 2: Run** `npm run test:unit -- src/components/product/product-media-gallery.test.tsx`; expected: new assertions fail on existing implementation.
- [ ] **Step 3: Implement** pointer down/up threshold handling (no state updates on every move), safe wheel/zoom state, transform origin and drag pan only while zoomed. Do not prevent normal page scroll except during an active horizontal swipe in the gallery.
- [ ] **Step 4: Run** the focused gallery suite; expected: pass and prior gallery tests remain green.
- [ ] **Step 5: Commit** `feat(product): enhance gallery swipe and fullscreen zoom`.

### Task 4: TECH REVEALED disclosure

**Files:**
- Create: `src/components/product/tech-revealed.tsx`
- Create: `src/components/product/tech-revealed.module.css`
- Create: `src/components/product/tech-revealed.test.tsx`

**Interfaces:**
- Consumes: `product: Product`, `groupProductSpecifications`, actual product source URLs.
- Produces: accessible expandable specification groups, empty-state omission and source list with product-level attribution wording.

- [ ] **Step 1: Write failing tests** for category grouping, exact values, unknown labels, omitted empty state, one source link per unique URL and absence of fabricated rows.
- [ ] **Step 2: Run** `npm run test:unit -- src/components/product/tech-revealed.test.tsx`; expected: fail because component is not present.
- [ ] **Step 3: Implement** semantic `details/summary` groups or controlled accessible disclosure, with source links derived only from product metadata. Do not claim individual-row provenance.
- [ ] **Step 4: Run** the focused tests; expected: pass.
- [ ] **Step 5: Commit** `feat(product): add TECH REVEALED specification explorer`.

### Task 5: Product route and commerce integration

**Files:**
- Modify: `src/app/products/[slug]/page.tsx`
- Modify: `src/app/products/[slug]/page.module.css`
- Modify: related route/component tests if present.

**Interfaces:**
- Consumes: `ProductStage`, `TechRevealed`, existing pricing/provenance, `ProductActions`, recommendations and compatibility registry.
- Produces: one media stage and one purchase/details column; no duplicate 3D section or duplicated specification table.

- [ ] **Step 1: Add/adjust route tests** to assert the stage appears once, existing ProductActions remain, TECH REVEALED appears only for populated specs, existing sources/confidence/recommendations remain.
- [ ] **Step 2: Run** the targeted route/component test; expected: fail while the old stacked layout remains.
- [ ] **Step 3: Replace** the stacked gallery + viewer panels with ProductStage, replace simple specs list with TechRevealed, remove obsolete duplicated 3D status block, preserve price/availability disclosure and ProductActions unchanged.
- [ ] **Step 4: Run** route, store provider, product action, compatibility and recommendation tests; expected: pass.
- [ ] **Step 5: Commit** `feat(product): integrate unified product discovery page`.

### Task 6: Responsive, motion and accessibility hardening

**Files:**
- Modify: `src/components/product/product-stage.module.css`
- Modify: `src/components/product/product-media-gallery.module.css`
- Modify: `src/components/product/tech-revealed.module.css`
- Modify: `src/app/products/[slug]/page.module.css`
- Modify: relevant Playwright product-route specs.

**Interfaces:**
- Consumes: existing semantic tokens, `prefers-reduced-motion`, global focus styles, RTL root and existing app layout.
- Produces: tested desktop/tablet/mobile presentation and keyboard-accessible controls.

- [ ] **Step 1: Add Playwright checks** for 1440, 1024, 768, 390 and 360 widths; check no horizontal overflow, mode-switch visibility, gallery touch target size, RTL layout, disclosure keyboard use and reduced-motion state.
- [ ] **Step 2: Run** the targeted Playwright project; expected: newly added tests fail before layout adjustments.
- [ ] **Step 3: Implement** responsive CSS profiles and short transitions with reduced-motion overrides; keep all purchase controls reachable and prevent sticky/overlay UI from covering content.
- [ ] **Step 4: Run** Playwright + axe checks; expected: pass with no new critical/serious violations.
- [ ] **Step 5: Commit** `test(product): cover responsive and accessible product stage`.

### Task 7: Documentation and final quality gate

**Files:**
- Create: `docs/NOVA-PHASE-3-PRODUCT-STAGE.md`
- Modify only if required: `docs/3d-assets.md`, `docs/NOVA-PRODUCT-DETAIL-EXPERIENCE.md`.

**Interfaces:**
- Consumes: final implementation and test evidence.
- Produces: implementation record, feature/limitation matrix, test evidence and PR summary.

- [ ] **Step 1: Verify** `npm run lint`, `npm run typecheck`, `npm run tokens:build`, `npm run build`, `npm test`, `npm run test:unit`, `npm run test:e2e`, `npm run build-storybook`.
- [ ] **Step 2: Verify** CI jobs for Python image audit, quality/static export, Playwright/axe, Storybook, CodeQL and secret scanning.
- [ ] **Step 3: Verify** the `/Test` static output path and source/image/model URL behavior.
- [ ] **Step 4: Capture** responsive preview screenshots where the preview tooling exposes them; explicitly report device metrics that were not measured.
- [ ] **Step 5: Create** a focused PR to `main` with test evidence. Do not merge until required checks pass and review findings are resolved.

## Execution notes

- The implementation environment in this session exposes GitHub repository operations and Actions evidence, but no checked-out local working tree or local browser. Run all validation through the repository's actual CI workflow and report it as CI evidence, not as local command execution.
- Preserve a task-by-task commit history on `feat/nova-phase-3-product-stage`.
- Do not alter or merge the unrelated, divergent PR #83 as part of this phase.
