# NOVA Phase 3 — Product Stage / TECH REVEALED

**Implementation branch:** `feat/nova-phase-3-product-stage`  
**Pull request:** [#88 — Unified image-first Product Stage and TECH REVEALED](https://github.com/pixelvawebdesign-collab/Test/pull/88)  
**Base:** `main` — `bebc8e2ef46b71eb79179c8f18ebc4c2d512c599`  
**Architecture:** Path A — Unified Product Stage  
**Date:** 2026-12-29

## Experience architecture

The detail page now has one media environment rather than a gallery followed by a second unrelated 3D panel.

1. **Product Stage / image mode:** the source-aware existing gallery is the initial state. A category presentation profile supplies responsive Obsidian/Graphite framing and restrained orbital accents.
2. **3D mode:** the mode control is offered only for a complete model URL, source URL and license record. The canvas module is dynamically imported and mounted only after explicit user selection. Generic model records (brand `Generic` or `generic-cc0`) are disclosed as reference geometry even when their legacy record lacks an explicit `accuracy` field.
3. **Product details and commerce:** existing product confidence, price/availability disclosures, descriptive color/variant information and `ProductActions` remain on the detail page. `ProductActions` and `StoreProvider` remain the single owner of cart, favorites, comparison and quantity behavior.
4. **TECH REVEALED:** populated specification rows are grouped from their existing labels and category. Empty groups are omitted, unmatched labels are retained, and product-level source links are shown with an explicit note that the current data model does not attach source/type metadata to individual specification rows.
5. **Recommendations:** the existing exact-model / verified-compatibility recommendations remain after technical discovery.

## Gallery improvements

- Preserves verified/pending-media selection and per-image provenance labels.
- Adds horizontal pointer/touch swipe navigation while leaving vertical page scrolling available and ignoring gestures that start on controls.
- Uses a full-viewport native dialog for image inspection.
- Adds bounded 100–300% zoom, wheel/button zoom, pointer pan only when zoomed, reset, Escape, backdrop close and focus restoration.
- Retains active thumbnail, keyboard navigation, image loading/error state and single-image presentation without fabricated angles.

## 3D viewer improvements

- Keeps the existing React Three Fiber / Drei viewer and GLB/glTF model pipeline.
- Adds a browser Fullscreen API control with synchronized state and a graceful unsupported/denied message.
- Adds live loading progress from Drei's loader state.
- Keeps orbit controls, zoom/reset, lighting, optional configured material variants, configured hotspots and configured exploded parts.
- Removes the viewer's pale hard-coded Canvas background so its transparent canvas sits inside the Obsidian product stage.
- Preserves the existing WebGL error boundary and image gallery fallback. Returning to image mode unmounts the 3D viewer.
- Model downloads do not begin until the customer opens 3D mode.

## Technical discovery and accuracy

- `groupProductSpecifications` is a pure, category-aware helper. It preserves exact values and labels, preserves record order within groups and places unmatched labels in one catch-all group.
- TECH REVEALED shows only product records already in `product.specifications`; it creates no assumed/speculative rows.
- Source links are deduplicated from `research.specificationSources`, `specificationSources` and the existing primary product source.
- The UI does not claim per-row attribution because the current `ProductSpecification` data contract contains only `label` and `value`.
- Generic CC0 3D assets remain generic references. No generic geometry is described as the exact hardware of Apple, Samsung or another manufacturer.
- No AI-generated product images, angles or technical facts were added.

## Responsive, accessibility and performance behavior

- Desktop/tablet/mobile presentation retains RTL and existing Persian typography. The existing detail layout changes to one column below 700px.
- The plan and browser tests cover 1440, 1024, 768, 390 and 360 CSS-pixel widths.
- Gallery and stage controls use accessible names, focus states and native keyboard semantics. TECH REVEALED uses native `details/summary` disclosures.
- Gallery zoom has Escape/backdrop close and focus restoration; 3D fullscreen responds to Escape through the browser Fullscreen API.
- Product Stage entrance and control motion respect `prefers-reduced-motion`; the existing viewer also disables automatic rotation under reduced motion.
- Initial product rendering remains image-first. The 3D canvas is an explicit, lazy enhancement.
- LCP, INP, CLS, GPU memory, physical-device frame rates, thermal behavior and battery usage have **not** been measured in this implementation session. They must not be inferred from CI status.
- Screenshots are not claimed as captured; the repository browser checks are the evidence for responsive layout behavior.

## Preserved boundaries

- No changes to API contracts, pricing logic, Worker, Supabase, Cloudflare, Bunny, catalog records, checkout, payment or order behavior.
- No package/dependency upgrade or new runtime dependency.
- Static export, `/Test` basePath/assetPrefix and existing product route generation remain unchanged.
- Existing local cart disclosure and product confidence panel remain in place.

## Asset-dependent / deferred capabilities

- Branded exact-product GLB models, model-specific mesh mappings, material/finish mappings, hotspot positions and exploded-part offsets remain unavailable unless verified per asset.
- 2D image hotspots are deferred until reviewed image-coordinate annotations exist.
- Synchronizing a product purchase variant to a 3D material requires an explicit verified mapping between the catalog variant ID and the model material variant; no such mapping is inferred.
- Individual-specification source type, verification status and per-row citations require an explicit future data-contract extension.
- The existing compare action remains connected to the single `StoreProvider` state; no separate comparison state was introduced.

## Validation status

The frontend workflow's first run on the pre-fix branch commit failed at ESLint because the new `ProductStage` used `ProductMediaGallery` without importing it. This was corrected in the branch. CodeQL and secret scanning passed on the preceding implementation SHA. A fresh complete lint/typecheck/token/static-build/unit/Playwright+axe/Storybook run against the post-fix SHA is required before merge. No local commands or manual device measurements are claimed here.
