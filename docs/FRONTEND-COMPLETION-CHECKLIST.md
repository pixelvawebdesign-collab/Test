# Frontend Completion Checklist — NOVA / Mobile Accessories Store

This checklist tracks the existing implementation against the approved Persian RTL, light-theme, mobile-first storefront scope. It is evidence-based: an item is complete only after implementation and verification.

## Repository baseline

- [x] Confirm repository: `pixelvawebdesign-collab/Test`.
- [x] Historical implementation work used `feat/mobile-accessories-frontend-completion`; it was integrated before the current delivery.
- [x] Active delivery branch is `main`; current implementation changes are committed directly to `main`.
- [x] Confirm stack: Next.js 16 App Router, React 19, TypeScript strict, CSS Modules, Style Dictionary tokens, Storybook 9.
- [x] Confirm frontend-only scope; no backend, database, authentication service, payments, or real order processing.
- [x] Confirm a committed npm lockfile (lockfileVersion 3) is used by `npm ci`.
- [x] Confirm the repository has a static-export GitHub Pages workflow.
- [x] Implement persistent browser-local favorites to match the existing product-action components.
- [x] Add the completion branch to the CI push trigger.
- [x] Verify CI on the completion branch (Run #80).

## Existing implementation — preserve and verify

- [x] Persian RTL root layout and light color scheme.
- [x] Centralized color, typography, spacing, radius, shadow, motion, breakpoint, and z-index tokens.
- [x] Homepage with hero, brands, categories, featured products, editorial section, newsletter demo, and footer.
- [x] Typed local product catalog and source references.
- [x] Catalog search, brand/category/color filters, sorting, filter reset, and progressive listing.
- [x] Search suggestions, keyboard navigation, recent-session searches, and empty results.
- [x] Product detail routes, variants, colors, technical specs, source links, related products, and explicit media fallbacks.
- [x] Browser-local cart with variant/color identity, quantity controls, remove/clear actions, and localStorage persistence.
- [x] Product comparison with a three-item limit and aligned specifications.
- [x] Product quick actions for cart, comparison, and favorites.
- [x] Brand and category archive routes.
- [x] Editorial routes for about, contact, FAQ, privacy, terms, new arrivals, best-sellers notice, and accessories.
- [x] Frontend-only account/profile, login demo, orders empty state, browser-local address book, and admin preview routes.
- [x] Account, login, orders, addresses, and admin demo routes are excluded from search indexing.
- [x] Contact and newsletter demo forms clearly disclose that they do not submit data.
- [x] Reduced-motion CSS and visible keyboard focus foundation.
- [x] Storybook stories for Button, ProductCard, and ProductVisual.
- [x] Sitemap, robots metadata, icon, and static-export route smoke test.
- [x] Expose the account route from the primary storefront navigation.

## Remaining implementation

### P0 — functional correctness and route coverage

- [x] Fix the favorites provider contract mismatch and persist favorite IDs in localStorage.
- [x] Add the frontend-only account/profile route.
- [x] Add frontend-only sign-in UI with a clear no-authentication disclaimer.
- [x] Add mock orders UI with an explicit empty state.
- [x] Add a browser-local address book with add/edit/remove validation.
- [x] Add a mock admin dashboard with no privileged access or server operations.
- [x] Add static route smoke-test coverage for account, login, orders, addresses, and admin.
- [ ] Verify favorite add/remove and address/profile persistence in a real browser session.
- [ ] Verify every approved route and navigation link, including unknown-route behavior, in browser QA.

### P1 — shopping experience completeness

- [ ] Add price-range filtering only if reliable numeric price data is explicitly available; do not fabricate prices.
- [x] Add an accessible mobile filter disclosure that keeps the desktop filter panel intact.
- [x] Show active filter/sort chips and allow each active control to be cleared independently.
- [ ] Review sort modes and ensure labels accurately describe the actual ordering.
- [ ] Review pagination/progressive listing behavior and reset behavior after filter changes.
- [ ] Consolidate repeated page headers/footers into shared layout components where this can be done without regressions.
- [ ] Verify all button/link targets and remove any dead controls.
- [ ] Verify cart and comparison behavior at the three-product limit and across browser reloads/tabs.
- [ ] Add clear loading, empty, validation, and error states where appropriate.

### P1 — product media integrity

- [x] Add 32 generic transparent CC0 PNG reference assets across expanded device categories; label them as generic 3D renders, not exact manufacturer product photos.
- [ ] Obtain and visually verify product-specific images for each branded catalog entry.
- [ ] Record asset source, model/color match, license, and dimensions for every image.
- [ ] Build product galleries only from verified matching images.
- [ ] Add exact 3D assets only when the model identity and usage rights are verified.
- [ ] Never replace a missing product asset with an unrelated or generic device image.

### P2 — quality, accessibility, and performance

- [x] Run branch CI: dependency install, ESLint, TypeScript, token generation, static production build, static route smoke tests, and Storybook build all passed.
- [ ] Add component/unit tests for store state, product actions, filters, search, forms, and reusable UI.
- [ ] Add Playwright end-to-end coverage for the core shopping journeys and responsive navigation.
- [ ] Add automated axe scans and manually inspect keyboard/screen-reader behavior.
- [ ] Audit contrast, accessible names, focus order, dialog behavior, and form errors against WCAG 2.2 AA.
- [ ] Run Lighthouse/Core Web Vitals measurements on representative desktop and mobile routes.
- [ ] Review actual responsive rendering at small mobile, standard mobile, tablet, laptop, and desktop sizes.
- [ ] Expand Storybook coverage for component states and interactions.
- [x] Pin direct dependencies and commit a reproducible npm lockfile; CI uses `npm ci`.
- [ ] Review image/font loading, layout stability, and unnecessary client-side JavaScript.

## Verification record

| Check | Status | Evidence |
|---|---|---|
| Repository/branch audit | Complete | GitHub tree and branch metadata inspected |
| Favorites provider mismatch | Fixed | `35bd266ff88d6e1d24b9fdd4590741266fb63405` |
| CI branch trigger | Fixed | `d33016d431960b703a8727b2bc2f8041f38ac9dc` |
| Account and admin demo routes | Implemented | `4d3e366efcecbe7ac4f2712c9484a2a097524e65` |
| Static route smoke coverage | Updated | `d415a728704f3f5448f4d46659f53be889587099` |
| Lint | Passed | Run #80, job `quality` |
| TypeScript | Passed | Run #80, job `quality` |
| Token generation | Passed | Run #80, job `quality` |
| Static production build | Passed | Run #80, job `quality` |
| Static route smoke tests | Passed | Run #80, job `quality` |
| Storybook build | Passed | Run #80, job `quality` |
| Browser interaction QA | Partially covered | Playwright E2E runs in CI; full route/state/manual device coverage remains outstanding |
| Accessibility audit | Partially covered | Playwright + axe smoke checks run in CI; manual WCAG 2.2 AA/screen-reader review remains outstanding |
| Performance audit | Not run | Lighthouse/Core Web Vitals and real-device profiling remain outstanding |

CI evidence (latest main after Stage 11 hardening, 2026-12-23): https://github.com/pixelvawebdesign-collab/Test/actions/runs/51428126079

## Scope guardrails

- All implementation changes for the current delivery are committed directly to `main`; do not create feature branches or pull requests.
- Keep the separate Pixelva repository and unrelated projects untouched.
- Keep this phase frontend-only. Mock UI must never imply real authentication, order submission, payment, stock, or server-side processing.
- Do not claim completion for any item without observable implementation and test evidence.


## Superseding cross-stage audit snapshot — 2026-12-23

This dated section supersedes older checkboxes and historical CI links above where they conflict with the current repository.

- Public catalog count: 53 named products, enforced by `src/data/products.test.ts`.
- Product photography: 38 local manifest-backed PNG files pass the technical file checks; technical validity is not visual model/finish verification. Thirty products currently have at least three source-linked image records marked verified (102 images); recently added accessory galleries remain incomplete or pending review.
- CI on current main: lint, TypeScript, token generation, static build, route smoke, unit/component tests, Playwright + axe, Storybook, Python image-pipeline checks, CodeQL, secret scanning and GitHub Pages deployment all passed in run 51428126079 and associated security runs.
- Manual verification still required: all route/link destinations and unknown-route behavior, browser persistence across tabs/reloads for all stores, complete keyboard/screen-reader checks, WCAG 2.2 AA manual audit, small-device/tablet visual review, Lighthouse/Core Web Vitals, and per-image model/finish/license review.
- Stage 8 search is expected to share the same Persian normalizer across catalog, search and product finder. The product finder and autocomplete keyboard regressions are being addressed in the current cross-stage audit PR.
- Public brand archive routes must exist for every published catalog brand; the canonical route map is tested against the catalog and reused by the sitemap.
