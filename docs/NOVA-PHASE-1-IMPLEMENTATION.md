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
- Raised interactive header controls and mobile navigation targets to at least 44px, and added Playwright assertions for target dimensions at all four required widths.
- Preserved the product card's 3D badge and pointer tilt affordance while refactoring its surfaces.
- Expanded token tests for new semantic roles, generated CSS variables and contrast checks.
- Updated the design-system reference.

## Deliberately unchanged

- Next.js static export, `basePath`, `assetPrefix`, trailing-slash behavior and `/Test` deployment configuration.
- API client, Worker, Supabase, schema, product data, pricing calculations, authentication, cart, wishlist, comparison and checkout contracts.
- Homepage cinematic 3D hero, 3D product viewer, exploded views, scroll story and major product-page storytelling. The existing scene highlight token is deliberately frozen until the 3D phase.

## Evidence and known constraints

- The repository has no tracked local Vazirmatn font file (`woff`, `woff2`, `ttf` or `otf`). CSS still declares Vazirmatn followed by Persian-compatible system fallbacks; actual Vazirmatn loading is **not verified** and remains an acceptance blocker.
- A new canonical Figma draft was created: [NOVA — Phase 1 Design System](https://www.figma.com/design/g4F7Lb2IpnAccMPjMNbmoR/NOVA---Phase-1-Design-System). It contains five NOVA collections (79 variables total), 30 semantic color aliases with zero broken targets, eight Vazirmatn text styles, three effect styles, and seven responsive component sets (34 variants). Existing team, Material 3 and Simple Design System libraries were searched before authoring. The Figma Starter plan restricts collections to one mode and files to three pages, so the Color collection currently has Dark only. The Starter MCP call limit prevented screenshot export after authoring; visual screenshot QA remains pending.
- Product Design browser screenshot capture is unavailable in this execution surface. The Figma screenshot tool call limit was also reached after creating the design assets. No before/after production-browser screenshots are claimed.
- MagicPath exploration is a private editable wireframe project, not the production source of truth: https://www.magicpath.ai/files/488620693307662336. It contains desktop/mobile navigation and product/category card wireframes. No real product imagery is embedded.
- Canva has no existing NOVA Brand Kit. A new editable guide was not created because Canva generation credit usage was not confirmed and the user prohibited paid/credit-consuming generation without approval.
- WCAG contrast values in the design-system document are computed for named foreground/background pairs. They do not certify every interactive state or page.
- Live deployment and browser behavior remain unverified until the PR checks complete and the Pages deployment is inspected.

## Acceptance status

This branch is an implementation slice, not a Phase 1 completion declaration. Figma parity, verified font loading, full desktop/tablet/mobile browser review, accessibility review of rendered states, successful CI and deployed `/Test` verification remain required before Phase 1 can be marked complete.
