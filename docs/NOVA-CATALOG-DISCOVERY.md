# NOVA Catalog & Product Discovery — Stage 3

## Scope
This stage improves the existing catalog experience without changing product facts, image assets, prices, stock state, or the backend boundary.

## Catalog improvements
- Normalize Persian and Arabic letter variants during catalog filtering using the shared search normalizer.
- Add a compact, keyboard-accessible category rail for the primary storefront categories: mobile accessories and audio.
- Show category counts from the current product dataset; these are catalog counts, not sales or stock counts.
- Keep the complete product reference catalog available while making accessories and audio the first discovery shortcuts.
- Preserve brand, category, color, query, and sort filters with removable active-filter chips.
- Keep pagination reset behavior consistent whenever a filter or sort changes.
- Offer price sorting only when at least two products have traceable, comparable prices. Unverified prices remain at the end and are never treated as zero.
- Keep the price-range control unavailable until a meaningful comparable price distribution exists.

## Product card integrity
- Clarify that an illustrative 3D asset is a conceptual model, not exact manufacturer geometry.
- Preserve product image provenance, pending-review state, verified pricing display, quick view, favorites, comparison, and browser-local cart behavior.

## Explicit non-goals
No product records, image URLs, specifications, pricing, availability, 3D assets, dependencies, backend services, or payment/order claims are added or changed. Product detail and search architecture remain intact.

## Validation
Run lint, TypeScript, unit/component tests, design-token build, static build, route smoke tests, Playwright + axe, Storybook, CodeQL, and secret scanning before merge.
