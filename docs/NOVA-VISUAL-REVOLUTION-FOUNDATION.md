# NOVA Visual Revolution — Frontend Foundation & Delivery Blueprint

**Status:** Approved implementation foundation  
**Target repository:** `pixelvawebdesign-collab/Test`  
**Working branch:** `chore/nova-visual-revolution-foundation`  
**Baseline:** `main` at `8bf494cc4ca720c652b71de3d92e5ad6db95b7e8`  
**Product direction:** Hybrid dark/light · cinematic motion · commerce-first · Iran / Persian RTL  
**Scope:** Frontend only. No backend implementation in this delivery.

---

## 1. Executive decision

NOVA will become a premium, Persian-first mobile-accessories storefront using an **Obsidian Tech × Swiss Tech** visual language. The experience combines a cinematic dark brand shell and hero with bright, highly legible shopping surfaces. Motion should feel cinematic at key moments, but commerce interactions must remain fast, predictable, accessible, and usable on mid-range Android devices.

The redesign is not a framework migration. It is a controlled evolution of the existing Next.js application, design tokens, CSS Modules, Motion layer, local store, product data, Storybook, Vitest, Playwright, axe checks, and GitHub Pages pipeline.

### Fixed product principles

1. Product discovery and shopping usability take priority over decorative visuals.
2. Persian and RTL are first-class, not a later translation pass.
3. Authentic product identity and media provenance must survive the redesign.
4. Unknown price, availability, compatibility, licensing, or specifications remain explicitly unknown.
5. The public website remains a static frontend on GitHub Pages under `/Test`.
6. Local browser state is a demo/persistence mechanism, not a customer account or server-side cart.
7. Every future backend connection must be designed separately after the frontend is approved.
8. NOVA is independent. No code, assets, credentials, data, or infrastructure from Pixelva may be reused.

## 2. Repository baseline — verified

The current default branch is `main`, with no open pull requests at the time of this audit. The last confirmed successful Pages workflow is run `51297343341`, on commit `8bf494cc4ca720c652b71de3d92e5ad6db95b7e8`.

### Existing stack to preserve

| Area | Current implementation |
|---|---|
| Framework | Next.js 16.5.1 App Router |
| UI runtime | React 19.2.4 |
| Language | TypeScript 5.9.3 |
| Styling | CSS Modules + generated CSS tokens |
| Token pipeline | Style Dictionary 4.4.0 |
| Motion | Motion 15.0.3 + existing CSS motion utilities |
| 3D | Three.js 0.182 + React Three Fiber 9.8 + Drei 10.7 |
| Component documentation | Storybook 9.1 |
| Unit/component tests | Vitest 5.1 + Testing Library |
| Browser tests | Playwright 1.66 + axe-core |
| Deployment | Static export to GitHub Pages, base path `/Test` |

### Existing infrastructure already present

- Persian-first root document with `lang="fa"` and `dir="rtl"`.
- Central token source at `src/design-tokens/tokens.json` and generated CSS at `src/styles/generated/tokens.css`.
- Product records and provenance types at `src/types/product.ts` and `src/data/`.
- Existing local cart, compare, favorites, and recently-viewed state in `src/components/store/store-provider.tsx`.
- Product card, media gallery, product visual, quick view, cart drawer, compare tray, product finder, mobile navigation, and motion components.
- Existing homepage and catalog/product/category/brand/search/cart/compare/favorites/finder/information routes.
- Storybook stories and tests.
- CI gates for lint, typecheck, token generation, static build, route smoke tests, Vitest, Playwright/axe, Storybook build, and Pages deployment.

**Do not recreate these systems. Audit, consolidate, and improve them.**

### Known baseline issues to account for

- The current token palette is primarily light/blue and needs a deliberate semantic expansion for the approved hybrid identity.
- The current homepage still presents a broad digital-electronics taxonomy. Reframe the primary shopping hierarchy around mobile accessories without deleting useful verified catalog records.
- Existing documentation has a stale lockfile statement: the repository tree contains `package-lock.json` and CI runs `npm ci`. Correct documentation when touching that area.
- Some existing account/admin experiences are frontend demonstrations only. Preserve their disclaimers; do not turn them into real authentication or privileged operations.
- Product image candidate labels and verification states must remain visible and truthful.

## 3. Design system specification

### 3.1 Visual identity

Use the following palette as the approved design direction. Before changing token source, map these values to semantic roles and check contrast for text, controls, borders, and focus states.

| Token | Value | Intended use |
|---|---|---|
| Obsidian | `#090D12` | Cinematic hero / deepest surface |
| Graphite | `#111923` | Header / dark navigation |
| Steel | `#202C38` | Dark elevated surface |
| Mist | `#E9EEF2` | Soft light section background |
| Snow | `#F7F9FA` | Main catalog surface |
| Electric | `#43D9E8` | Primary interactive accent |
| Signal | `#A7F06B` | Genuine positive state only |
| Muted | `#8494A4` | Secondary text on appropriate surfaces |

Do not use the accent on every element. Do not rely on color alone to communicate state. Validate each foreground/background pairing against WCAG 2.2 AA.

### 3.2 Theme and semantic token layers

Create semantic roles rather than hard-coding palette values in components:

- `color.background.canvas`
- `color.background.hero`
- `color.surface.default`
- `color.surface.raised`
- `color.surface.inverse`
- `color.text.primary`
- `color.text.secondary`
- `color.text.inverse`
- `color.border.subtle`
- `color.border.strong`
- `color.action.primary`
- `color.action.primaryHover`
- `color.focus.ring`
- `color.status.success / warning / error / info`

Support the hybrid page composition without introducing a global dark-mode toggle unless the product owner requests it. Theme is a page/section composition decision, not an extra user preference in this phase.

Keep existing typography, spacing, radius, shadow, motion, breakpoint, and z-index token families. Extend them only where the new design has a demonstrated need. Generated CSS must remain reproducible through `npm run tokens:build`.

### 3.3 Typography and Persian layout

- Preserve Vazirmatn as the current primary font unless an audited replacement is approved.
- Use a separate Latin fallback stack for brand/model names where necessary.
- Keep Persian labels, numerals, mixed Persian/Latin product model strings, and punctuation legible.
- Use logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) rather than left/right assumptions.
- Test long product names, mixed-direction serial/model strings, and price formatting.
- Never reverse product image/gallery order simply because the document is RTL; set visual order intentionally.

### 3.4 Motion language

Use the existing Motion and CSS motion infrastructure. No GSAP or second animation runtime.

- Cinematic: hero entrance, section transitions, selected editorial reveals, product-gallery transitions.
- Functional: short feedback for add/remove, filter selection, drawers, quick view, and navigation.
- Motion should explain state or create hierarchy; avoid constant movement and scroll-jacking.
- Respect `prefers-reduced-motion` and provide content-complete static fallbacks.
- Lazy-load 3D scenes, pause or demand-render offscreen scenes, dispose GPU resources, and never require WebGL for core shopping tasks.

## 4. Information architecture

The primary store is a **mobile accessories store**. Devices may remain as reference/catalog records for compatibility and discovery, but should not overpower accessory shopping.

### Primary navigation

- خانه
- قاب و کاور
- محافظ صفحه
- شارژر و آداپتور
- کابل و مبدل
- پاوربانک
- هندزفری و هدفون
- اسپیکر
- پایه و نگهدارنده
- لوازم جانبی ساعت هوشمند
- برندها
- راهنمای انتخاب

Use a compact desktop navigation / mega-menu where appropriate and a clear mobile navigation pattern. Do not force every category into the first-level header if it harms usability.

### Required route families

Preserve existing routes and map the new visual hierarchy onto them:

- Home
- Product listing / catalog
- Category archive
- Brand archive
- Product detail
- Search results
- Device/accessory finder
- Cart demonstration
- Compare
- Favorites
- Editorial / information pages
- Existing account/admin demonstration routes, with explicit no-auth/no-privilege labels

Do not create a checkout or order-submission flow in this scope. The existing project boundary explicitly excludes checkout, payment, accounts backed by authentication, order submission, and inventory operations.

## 5. Page and component inventory

### Global shell

- Announcement strip only when content is real and useful.
- Responsive header with NOVA identity, category navigation, search, favorites, compare, and cart.
- Search overlay/command panel with keyboard support.
- Accessible mobile navigation.
- Global cart drawer and compare tray, reusing current providers.
- Footer with verified business/contact destinations only.

### Homepage sections

1. Cinematic hero with a clear accessory-shopping value proposition.
2. High-visibility category discovery.
3. Curated accessory collections.
4. New/featured products only where product records support those labels.
5. Shop by device / compatibility finder.
6. Brand collection.
7. Product comparison entry point.
8. Buying guides / editorial education.
9. Recently viewed products when local history exists.
10. Footer and policy navigation.

Avoid fake bestseller labels, countdowns, discount claims, sales numbers, review counts, trust badges, and invented store promises.

### Product card

- Consistent image stage with accurate object-fit and neutral surfaces.
- Product name, brand, relevant device compatibility, and category.
- Price only when numeric price metadata is sufficiently verified.
- Stock only when a future trusted source exists; current availability remains unknown.
- Favorite, compare, and quick-view actions with accessible names and state.
- Clear image provenance/verification treatment where relevant.
- No false discount, rating, or promotional ribbon.

### Product detail

- Gallery built only from matching product media.
- Clear model identity, brand, variants, colors, and specifications.
- Explicit compatibility information and source attribution.
- Price/availability states that do not imply a real offer where none exists.
- Related accessories only when compatibility/category evidence exists.
- 3D viewer only for exact, licensed, product-specific model assets; otherwise keep it absent or clearly illustrative outside a named product identity.

### Commerce interaction layer

Reuse and improve current local-only behavior:

- Cart: browser-local demo state, quantity editing, remove, clear, and clear persistence disclaimer.
- Favorites: browser-local save/remove.
- Compare: maximum four products, accessible compare tray, aligned attributes.
- Search: normalized Persian/Latin query, suggestions, keyboard navigation, empty state.
- Filters: category, brand, compatible device, color, and verified attributes. Price range only when valid numeric prices exist.
- Quick view: accessible dialog, focus management, escape close, and body-scroll handling.
- Finder: local compatibility dataset with evidence-based matches only.

All UI must disclose that local state is stored in this browser and is not synchronized to an account or server.

## 6. Frontend architecture and future backend seam

Keep the existing App Router, CSS Modules, tokens, product types, and local store. Avoid a directory migration for cosmetic reasons.

Recommended logical boundaries:

- `app/`: routes and page composition.
- `components/layout/`: global shell and navigation.
- `components/product/`: product cards, gallery, details, finder.
- `components/store/`: cart, compare, favorites interactions.
- `components/ui/`: accessible primitives.
- `components/motion/`: DOM motion helpers.
- `components/three/`: optional 3D scenes.
- `data/`: local typed records and curated collections.
- `types/`: domain and view types.
- `lib/`: formatting, normalization, filtering, and pure helpers.
- `store/` or existing provider: browser-local UI state only.
- `services/`: future integration boundary only if needed; no HTTP clients or endpoints in this phase.

### Future-ready contracts (design only)

Define stable TypeScript domain boundaries where they improve separation:

- ProductRepository (read catalog records)
- CompatibilityRepository (read device/accessory matches)
- PricingDisplayModel (verified amount, currency, condition, source, timestamp)
- CartStatePort (local demo adapter now; future server adapter later)
- SearchProvider (local index now; future API adapter later)

Do not add endpoint URLs, fetch clients, authentication tokens, database SDKs, payment SDKs, server actions, or environment secrets. A future backend design must be a separate reviewed phase with its own security and data model.

### Iran-market display rules

- Currency display unit: تومان, with explicit conversion rules if source data is in ریال.
- Keep canonical integer amount and source metadata separate from formatted display text.
- Use `Intl.NumberFormat("fa-IR")` only after testing browser output and the desired digit style; support a consistent Latin/Persian digit policy.
- Never infer a live market price from stale or unverified data.
- Display researched date, condition, configuration, source, and confidence when price research exists.
- Date UI may support Jalali formatting, but do not add a date library unless a real date requirement and compatibility review justify it.
- Do not display delivery estimates, shipping costs, payment methods, warranty promises, or return claims without verified store policy data.

## 7. Asset and product-data integrity

The product catalog and its source records are part of the product's trust model.

For each product image retain:
- Exact product/model identity.
- Exact color/variant where identifiable.
- Original source page and source asset URL.
- Source/creator name.
- License or owner-confirmed permission record.
- Dimensions and file integrity where available.
- Human verification state.

Rules:
- Never use generic stock photos as actual product photos.
- Never use AI-generated product images to depict real commercial products.
- Do not remove pending-review labels until human verification is complete.
- Do not treat manufacturer-hosted media as automatically licensed for redistribution.
- Do not use unrelated imagery as a fallback for a named product.
- Preserve alt text that describes the actual image, not SEO keyword stuffing.
- Optimize local copies only after source, rights, and exact product identity have been reviewed.
- Use the existing GitHub Pages-compatible local asset paths and verify the `/Test` base path.

## 8. Accessibility, responsiveness, and performance budgets

### Accessibility — WCAG 2.2 AA target

- Semantic landmarks and one clear H1 per page.
- Keyboard-operable navigation, dialogs, menus, filters, and galleries.
- Visible focus styles on all interactive elements.
- Correct labels, descriptions, validation messages, and accessible names.
- Dialog focus trap/restore and Escape behavior.
- Contrast verification for both dark and light surfaces.
- Reduced-motion support.
- No state communicated by color alone.
- RTL screen-reader order must match intended reading order.

### Responsive breakpoints

Use existing token breakpoints as the starting point. Verify at:
- Small phone: 320–360 CSS px.
- Typical phone: 375–430 CSS px.
- Large phone / small tablet: 600–768 CSS px.
- Laptop: 1024–1440 CSS px.
- Wide desktop: 1600 CSS px and above.

Mobile must not be a compressed desktop layout. Recompose sections and controls for touch.

### Performance objectives

Measure before and after. Targets for representative production routes:
- LCP: <= 2.5 s
- INP: <= 200 ms
- CLS: <= 0.1
- No horizontal overflow at tested widths.
- No mandatory WebGL or large model downloads for core browsing.
- Product images use explicit dimensions/aspect ratios and lazy loading below the fold.
- Avoid layout shifts from font/image loading.
- Respect low-power and reduced-motion preferences.

Treat these as targets to measure, not claims about current performance.

## 9. Quality gates and definition of done

Required repository checks:

```bash
npm run lint
npm run typecheck
npm run tokens:build
npm run build
npm test
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run build-storybook
```

Add or extend tests for:
- Header and mobile navigation.
- Search normalization and keyboard interaction.
- Product filters and sort correctness.
- Product card actions.
- Product detail gallery and pending media states.
- Cart/favorites/compare persistence and cross-tab behavior.
- Compare maximum and removal.
- Finder compatibility evidence.
- Dialog focus and keyboard behavior.
- RTL layout and mixed-direction product names.
- Static route coverage under `/Test`.
- axe scans on representative dark and light pages.

Acceptance requires:
- All existing routes remain valid or intentional redirects/fallbacks are documented.
- All controls perform the action their labels promise.
- No dead buttons or fake transaction success states.
- All primary shopping journeys work in browser tests.
- No critical or serious automated accessibility violations on tested routes; manual keyboard review is recorded.
- Build and Pages deployment succeed.
- Product/media provenance remains intact.
- A before/after performance report is attached.
- PR contains a concise summary, screenshots, test evidence, and known limitations.

Never weaken CI gates to make a PR green. Never merge autonomously; leave the PR for owner review.

## 10. Delivery sequence

### Workstream 0 — Foundation (this branch)
- Confirm current architecture and repository guardrails.
- Record approved design direction and token mapping.
- Define page inventory, component inventory, interaction contracts, data boundaries, and quality gates.
- Prepare the implementation sequence and agent responsibilities.
- Foundation planning is documented; the shared design tokens and global storefront shell are now being implemented in Workstream 1.

### Workstream 1 — Design tokens and shared shell
- Semantic hybrid tokens and contrast review.
- Typography/RTL refinements.
- Header, navigation, footer, overlay layers.
- Storybook foundation stories.

### Workstream 2 — Homepage commerce transformation
- Hero composition and fallbacks.
- Accessory-first category discovery.
- Curated product sections and brand strip.
- Device finder entry point and editorial blocks.

### Workstream 3 — Catalog and product experience
- Product card system.
- Catalog/search/filter UX.
- Product details and gallery.
- Compatibility display and provenance states.

### Workstream 4 — Shopping interactions
- Cart drawer and cart page.
- Favorites and compare.
- Quick view and finder refinements.
- Browser-local persistence and explicit demo disclosures.

### Workstream 5 — Remaining routes and polish
- Brand/category/info pages.
- Existing account/admin demo route consistency.
- Empty/loading/error states.
- Responsive and RTL polish.

### Workstream 6 — Verification and release
- Unit/component and E2E expansion.
- axe and manual accessibility checks.
- Performance measurements.
- Static export and Pages verification.
- Reviewable PR; no automatic merge.

## 11. Agent responsibilities

Use the repository's existing NOVA role profiles and skills; they are already present.

| Role | Responsibility | Must not do |
|---|---|---|
| Frontend Architect | Architecture, shared contracts, route integration | Framework migration or backend |
| UX Designer | Persian RTL, hierarchy, responsive flows, component states | Fake commerce claims |
| Performance Engineer | Image loading, 3D isolation, Core Web Vitals | Add effects without measurement |
| QA Engineer | Vitest, Playwright, axe, route regression | Disable failing checks |

Parallelize research and review, not conflicting edits to the same files. One implementation owner integrates changes and resolves design/architecture decisions.

## 12. Connected-tool and plugin readiness

The available integrations were checked during preparation. Use each only where its access and capability genuinely support NOVA.

| Tool | Observed state | Appropriate NOVA use |
|---|---|---|
| GitHub | Repository access and push permission available | Source of truth, branches, PRs, CI, deployment verification |
| Figma | Connected; returned team seat is View | Read/inspect design references if shared; editing/design-system publication requires an editable seat |
| Canva | Connected; no Brand Kits returned | Optional marketing/social collateral only; not a substitute for product UI implementation |
| MagicPath | Connected; personal project exists but is unrelated; API quota returned zero available balance | Do not create a project or spend calls until quota/ownership is resolved |
| Notion | Connected; no relevant NOVA pages or workspace instructions returned | Optional project documentation if a relevant workspace is later available |
| Firecrawl | Available | Verify official product/source pages when catalog research is explicitly scheduled |
| Context7 | Available | Resolve exact version-specific docs before adopting unfamiliar APIs |
| Code Tytor Python | Available | Optional isolated scripts/data validation; not a replacement for repository CI |
| Sentry / PostHog / Railway / Supabase | Available connectors, but no current frontend need | Do not connect or add them in this phase; revisit only after backend/observability scope is approved |

No third-party connector is automatically entitled to modify NOVA. Figma's current seat does not authorize file edits; MagicPath reported zero remaining calls; Canva returned no existing Brand Kit. Do not claim those services created project artifacts.

## 13. Risk register

| Risk | Mitigation |
|---|---|
| Visual overhaul breaks static export | Validate `output: export`, route paths, and `/Test` base path in CI |
| Cinematic effects hurt mobile performance | Motion tiers, lazy loading, reduced-motion fallback, real measurements |
| RTL regressions | Logical CSS properties and Playwright at multiple widths |
| Product images are misleading | Preserve provenance, pending-review state, exact model checks |
| Product catalog becomes unfocused | Accessory-first navigation; retain device records as compatibility/reference data |
| Mock UI implies real commerce | Explicit local-demo labels; no fake checkout/order/payment success |
| Toolchain upgrade incompatibility | Preserve pinned versions; check official docs before any version change |
| Parallel agents create conflicting code | Assign file/feature ownership and integrate through one implementation branch |

## 14. Immediate next action

After this foundation is reviewed, begin Workstream 1 on a dedicated implementation branch from the latest `main`. Do not merge this planning branch automatically. The implementation PR must include:
- Semantic token diff and contrast report.
- Shared shell screenshots at mobile and desktop widths.
- Storybook stories for changed primitives.
- Tests and exact CI evidence.
- A list of any unresolved asset/licensing questions.

**Final instruction:** Build NOVA as a fast, credible, premium Iranian mobile-accessories shopping experience. Commerce clarity, authentic product data, Persian RTL, accessibility, and performance outrank visual spectacle. The backend is a later, separately designed phase.


## 15. Workstream 1 — implementation record

The first implementation slice establishes the shared design foundation and global shell:

- Replaced the previous blue-first token values with the approved Obsidian / Graphite / Steel and Mist / Snow / Electric palette.
- Added brand, dark-surface, action, and cinematic motion semantic tokens to the Style Dictionary source.
- Refreshed the generated CSS token file and retained the existing Style Dictionary build pipeline.
- Added a reusable responsive StoreHeader with active-route state, search/favorites/compare/cart entry points, and browser-local cart/favorite/compare counts.
- Installed the shared header in the root layout and removed duplicate page-level headers from home, catalog, product detail, cart, compare, favorites, search, and information routes.
- Updated mobile bottom navigation to include comparison as a primary shopping destination and applied the dark shell palette.
- Added a keyboard skip link and a focusable main-content target.
- Updated social metadata to describe NOVA as a mobile-accessories storefront.
- Added Storybook coverage for the shared header and unit/E2E coverage for shared navigation and mobile comparison access.
- Kept the existing local-only store, static export, product records, provenance, and GitHub Pages base path intact.

This record describes code committed to the working branch; it is not a claim that CI or production deployment has passed. Final validation is determined by the workflow run attached to the implementation PR.
