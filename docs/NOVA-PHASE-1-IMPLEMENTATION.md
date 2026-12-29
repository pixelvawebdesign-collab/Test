# NOVA Phase 1 — Implementation Record

**Branch:** `feat/nova-phase-1-design-system`  
**Base:** `main`  
**Scope:** Design system, global shell, card foundations and motion tokens. API, database, Worker, checkout and 3D scenes are excluded.

## Implemented in this branch

- Added semantic background, surface, divider, hover, typography scale and motion-distance tokens while retaining legacy names.
- Changed `color.status.success` to the approved Signal value `#A7F06B`; replaced decorative Signal use in the shared intro/progress UI with Electric and kept Signal on positive status indicators. The out-of-scope legacy `scene.highlight` remains unchanged.
- Regenerated Style Dictionary CSS from the JSON source. A parity check reproduced the existing Style Dictionary output byte-for-byte before applying the new tokens.
- Added shared typography utility roles and explicit LTR isolation for technical strings/prices.
- Refined shared header, mobile navigation, footer, product-card and live catalog styles to consume semantic tokens and reduce hardcoded palette literals.
- Added keyboard focus states and active/pressed feedback while preserving route destinations and store/provider state ownership.
- Expanded token tests for new semantic roles, generated CSS variables and contrast checks.
- Updated the design-system reference.

## Deliberately unchanged

- Next.js static export, `basePath`, `assetPrefix`, trailing-slash behavior and `/Test` deployment configuration.
- API client, Worker, Supabase, schema, product data, pricing calculations, authentication, cart, wishlist, comparison and checkout contracts.
- Homepage cinematic 3D hero, 3D product viewer, exploded views, scroll story and major product-page storytelling. The existing scene highlight token is deliberately frozen until the 3D phase.

## Evidence and known constraints

- The repository has no tracked local Vazirmatn font file (`woff`, `woff2`, `ttf` or `otf`). CSS still declares Vazirmatn followed by Persian-compatible system fallbacks; actual Vazirmatn loading is **not verified** and remains an acceptance blocker.
- The connected Figma seat reports **View** access and no target NOVA file was supplied/discoverable from the connected tools. No Figma variables, components or styles were mutated; Figma/code parity remains blocked.
- Product Design screenshot capture/browser access is unavailable in this execution surface. No before/after browser screenshots are claimed.
- MagicPath exploration is a private editable wireframe project, not the production source of truth. No real product imagery is embedded.
- Canva has no existing NOVA Brand Kit. Creating a new AI-generated Canva design may consume design credits; it is deferred under the no-credit-generation-without-approval constraint.
- WCAG contrast values in the design-system document are computed for named foreground/background pairs. They do not certify every interactive state or page.
- Live deployment and browser behavior remain unverified until the PR checks complete and the Pages deployment is inspected.

## Acceptance status

This branch is an implementation slice, not a Phase 1 completion declaration. Figma parity, verified font loading, full desktop/tablet/mobile browser review, accessibility review of rendered states, successful CI and deployed `/Test` verification remain required before Phase 1 can be marked complete.
