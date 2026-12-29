# NOVA Phase 3 — Unified Product Stage & TECH REVEALED

**Status:** Approved direction — Path A (Unified Product Stage)  
**Date:** 2026-12-29  
**Repository:** `pixelvawebdesign-collab/Test`  
**Base:** `main` at `bebc8e2ef46b71eb79179c8f18ebc4c2d512c599`  
**Scope:** Product-detail presentation, gallery interaction, 3D entry/fallback, structured technical discovery and responsive/accessibility hardening.

## 1. Intent

Turn NOVA product detail pages into a premium, image-first technology showroom. The product remains the hero; actual commerce controls and product confidence information remain clear and accessible. The system should feel like one composed experience rather than a gallery followed by a second unrelated 3D widget.

## 2. Current repository facts

- Product detail is a statically generated App Router route at `src/app/products/[slug]/page.tsx`.
- Its left column currently renders `ProductMediaGallery` and then a separate `ProductViewer3D` panel when `model3d` is present. A second lower section explains model availability, producing duplicated stage/status content.
- `ProductMediaGallery` already owns source-aware image eligibility, thumbnails, keyboard navigation, loading/error handling, a native dialog, focus restoration and reduced-motion styling. It does not currently implement touch swipe or image pan/zoom controls inside the dialog.
- `ProductViewer3D` already lazy-loads its R3F canvas, waits until the viewer is near the viewport, supports orbit/zoom/reset, loading/error fallback, lighting presets and only exposes material, hotspot or exploded controls when per-model metadata exists.
- The 3D model record explicitly distinguishes `exact` from `illustrative`; generic illustrative models must remain visibly identified as non-exact.
- Product specifications currently have only `label` and `value`; product-level source URLs exist, but there is no per-specification source/type field. UI must not pretend that it can attribute individual rows or label their source category more precisely than the data allows.
- `ProductActions` and `StoreProvider` own local cart, favorite, compare, quantity and selection behavior. These must remain the single source of interaction state.
- Product categories, colors, variants, prices, availability and media verification are typed in `src/types/product.ts`; product facts must be derived from these real records.
- Existing design tokens are in `src/design-tokens/tokens.json` and generated CSS. The current stack is Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, Three.js 0.187.0, R3F 9.8.2, Drei 10.7.9 and Motion 15.0.3.
- Static export and the `/Test` GitHub Pages base path are already configured in `next.config.mjs`.

## 3. Goals

1. Compose one reusable Product Stage around the existing gallery and 3D viewer.
2. Keep the real image gallery as the initial/default mode.
3. Offer the 3D mode only when a model record contains a usable URL, source URL and license; load the model only after the user enters that mode.
4. Preserve explicit disclosure for illustrative models and provide a safe image fallback on WebGL/model failure.
5. Give the gallery swipe navigation, fullscreen-style dialog, and useful zoom/pan controls without replacing or fabricating photographs.
6. Replace the unstructured specifications list with TECH REVEALED: category-aware groups generated only from actual specification labels/values, with source links shown from recorded product metadata.
7. Add category-based stage composition profiles as presentation-only styling; these profiles must not imply unsupported product capabilities.
8. Preserve all existing purchase, cart, favorite, compare, compatibility and recently-viewed behavior.
9. Keep HTML product facts available independently of WebGL and honor RTL, keyboard access, focus visibility and reduced motion.
10. Validate the existing static export, `/Test` asset paths and current CI pipeline.

## 4. Non-goals

- No new product photographs, synthetic product angles, generated product renders, unsupported product facts, fabricated source attributions, ratings, reviews, discounts, stock or shipping promises.
- No new backend, API, database, authentication, payment or order-processing behavior.
- No generic 3D models assigned to named manufacturers.
- No new runtime dependency or framework/major-version upgrade.
- No duplicated cart, wishlist, comparison or product-variant state.
- No broad redesign of catalog, header, checkout, admin or homepage.

## 5. Unified experience design

### 5.1 Product Stage

The media column becomes one composed `ProductStage`:

- A dark Obsidian/Graphite architectural frame with restrained Electric accents, metallic platform cues and low-noise geometry using existing semantic tokens.
- The source-aware `ProductMediaGallery` is visible by default.
- When a usable model exists, a compact mode selector switches between `تصاویر` and `سه‌بعدی`. The stage must not mount the 3D canvas before this explicit selection.
- An `illustrative` model is labelled as a generic/category reference and must not be described as the exact product.
- If model loading or WebGL fails, the user sees the existing image-based experience with a plain explanatory fallback; shopping and product data remain usable.
- Presentation profile is selected from `product.category` (smartphone, wearable, tablet, audio, accessory, or general). Profiles alter framing/decoration only, not product facts or model geometry.
- No model means no 3D toggle. A single verified image remains a clean single-image gallery.

### 5.2 Advanced gallery

Enhance the existing gallery rather than replacing it:

- Keep verified/pending-media eligibility logic and all current provenance labels.
- Add pointer/touch swipe navigation with a threshold and ignore gestures originating on controls.
- Expand the existing native dialog to a fullscreen-style media viewer.
- Add zoom-in, zoom-out and reset controls with bounded scale; support drag-to-pan only while zoomed; keep image aspect ratio intact.
- Escape closes the dialog; opening/closing preserves focus; navigation controls remain keyboard accessible.
- Loading and error states remain present and respect reduced motion.

### 5.3 TECH REVEALED

Create a reusable disclosure section from `product.specifications`:

- Group from actual specification labels using a category-aware keyword map. Never synthesize missing rows.
- Include a catch-all group for labels that do not match a known category.
- Omit empty groups and omit the section when no specifications are recorded.
- Use accessible native disclosure semantics or equivalent keyboard-accessible accordion controls.
- Preserve exact labels and values, including mixed RTL/LTR strings.
- Show product-level source links from `research.specificationSources`, `specificationSources` and the existing primary source as applicable. Clearly describe them as sources recorded for the product; do not imply per-row provenance.
- Existing 3D hotspots remain owned by the model's verified metadata. Do not invent 2D hotspot coordinates or link specification rows to a model region without explicit mapping.

### 5.4 Commerce and product confidence

- Keep product name, brand, recorded price, availability disclosure, color/variant selectors and existing `ProductActions` visible in the details column.
- Keep existing cart/favorite/compare/store provider logic unchanged.
- Keep product confidence counts and image/specification/price provenance.
- Preserve the exact compatibility recommendations and manufacturer evidence links already supplied by the compatibility registry.
- The cart continues to be explicitly described as browser-local; this phase does not imply checkout or payment is active.

## 6. Visual and interaction language

- Use existing palette tokens: Obsidian `#090D12`, Graphite `#111923`, Steel `#202C38`, Electric `#43D9E8`, Signal `#A7F06B` only for meaningful positive status, Mist `#E9EEF2`, Snow `#F7F9FA`, Muted `#8494A4`.
- Do not use large glowing gradients, excessive glass, noisy particles or continuous ambient movement.
- Image transitions and control feedback are short, non-blocking and disabled/reduced when `prefers-reduced-motion` applies.
- Desktop keeps a balanced two-column media/purchase layout; tablet adapts widths; mobile prioritizes the product image, compact stage controls and readable purchase controls.
- Maintain Persian-first RTL layout and isolate model codes, source URLs and numerical technical values appropriately.

## 7. Technical boundaries

- Preserve the current Next.js/React/R3F/Drei/Motion versions; verify the installed API surface before changing it.
- Reuse existing CSS Modules and design tokens.
- Keep R3F browser-only and lazy. Do not render a Canvas on initial product-page load.
- Do not preload every product GLB. Keep resource disposal and visibility-aware rendering in the existing viewer.
- Preserve `output: "export"`, `basePath`, `assetPrefix`, trailing slash and existing static routes.
- Local assets must resolve under `/Test`; external media URLs remain unchanged.
- Do not touch Worker, Supabase, Cloudflare, Bunny, API contracts, pricing logic or backend configuration.

## 8. Acceptance criteria

- Product detail shows a single unified media stage; the previous stacked gallery + separate 3D presentation is removed.
- Image mode is selected initially; 3D canvas/model is not mounted until selected.
- No 3D mode is offered without a usable model record; illustrative models remain explicitly disclosed.
- Model failure and WebGL unavailability leave a usable image experience.
- Gallery supports mouse/touch swipe, keyboard navigation, fullscreen-style dialog, bounded zoom/pan, Escape and focus restoration.
- TECH REVEALED groups only real specification records, includes unknown labels in an "other" group and exposes recorded source links without fabricated attribution.
- Cart, quantity, variants, wishlist and comparison continue to use existing StoreProvider/ProductActions state.
- No invented photos, details, ratings, stock or discounts are added.
- Lint, TypeScript, token build, static build/route smoke, unit/component, Playwright/axe and Storybook CI checks pass.
- Screenshots/evidence are captured at 1440, 1024, 768, 390 and 360 widths where the available preview tooling supports them; any unmeasured Core Web Vitals or physical-device performance is explicitly marked unmeasured.
- GitHub Pages `/Test` asset paths remain correct.

## 9. Deferred/asset-dependent capabilities

- Exact product-specific material changes, 3D hotspots and exploded views remain conditional on reviewed per-model mesh names, positions, provenance and license.
- 2D product hotspots are deferred until the catalog contains reviewed image-coordinate annotations. Never guess coordinates.
- Per-specification provenance/type labels require a future data-model change; this phase shows only source lists that are actually present.
- LCP/INP/CLS and GPU/memory/mobile frame-time measurements require a real browser/device profiling session and are not inferred from build size or CI success.
