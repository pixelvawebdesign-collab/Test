# NOVA Phase 0 — Repository, Runtime & Experience Audit

**Audit date:** 2026-12-29  
**Repository:** `pixelvawebdesign-collab/Test`  
**Branch baseline:** `main`  
**Baseline commit:** `75c59956565890bac2e1b0263e901fce94f05dc6`  
**Audit scope:** Repository architecture, live storefront, API/data state, Supabase, Cloudflare Worker, 3D/motion, CI, accessibility and performance readiness.  
**Change scope:** Audit and documentation only. No application behavior, database schema, credentials, or deployment configuration was changed.

---

## 1. Executive summary

NOVA has a substantial implementation foundation: Next.js 16 / React 19, a Persian RTL storefront, a token-based design system, a reusable Three.js / React Three Fiber scene layer, a typed Worker API client, Cloudflare Workers, Supabase, account and commerce foundations, admin routes, and automated CI.

The repository is **not accurately described by its older project instructions**. `AGENTS.md` and parts of `README.md` still characterize NOVA as a frontend-only static catalog and prohibit backend, account, checkout and payment work. The current source tree and backend documentation include those systems. The current owner-approved NOVA blueprint must become the governing product direction, and repository instructions need reconciliation before further autonomous implementation.

The most important production issue is not visual: the live primary catalog API responds successfully but currently returns **zero products, zero brands and zero categories**. At the same time, category and brand archive routes still render statically generated local fixture data. The live homepage and live catalog therefore disagree with category pages. A customer can see products in one route while the primary catalog says there are none.

A second confirmed defect is a homepage editorial image path that omits the GitHub Pages `/Test` base path and returns HTTP 404. The correctly prefixed asset returns HTTP 200.

The 3D foundation is already present and should be improved rather than replaced. The current priority is to establish one trustworthy production catalog source, complete media governance, close infrastructure/security gaps, and create measurable visual/performance baselines before the large visual redesign.

**Overall verdict:** strong implementation foundation, but **not ready to begin a broad visual rebuild** until the P0 catalog/data-source and operational gates below are resolved.

## 2. Evidence and repository baseline

### Git and CI

- Default branch: `main`.
- Audited main commit: `75c5995`, which includes PR #84 (live homepage catalog integration).
- The latest main workflow runs observed on this commit were successful:
  - NOVA frontend validation and GitHub Pages deployment — run #576.
  - NOVA Worker API validation — run #49.
  - NOVA infrastructure configuration — run #108.
  - CodeQL security analysis — run #306.
  - Secret scanning — run #305.
- The only open pull request observed was PR #83, “controlled primary product media workflow.” Its six reported CI workflows completed successfully, but GitHub reported `mergeable: false`. Do not merge until the mergeability state is rechecked and the PR diff is reviewed.
- PR #83 adds the controlled media workflow and a database migration. Its own description states that the migration has not yet been applied to the primary database. Operational upload, review, RLS-denial and deletion tests remain post-merge gates.

### CI coverage in the repository

The main frontend workflow runs:

- Python image-pipeline lint, unit checks and product-image provenance audit.
- ESLint, TypeScript, Style Dictionary token generation and Next.js static export.
- Static route smoke tests, Vitest component/unit tests, Chromium Playwright E2E and axe smoke checks.
- Storybook production build.
- GitHub Pages artifact deployment after successful main-branch quality checks.

Separate workflows cover Worker API, database migrations, infrastructure configuration, CodeQL and secret scanning.

**Verification limitation:** this audit used GitHub Actions results as remote evidence. Local commands were not executed in this session. A green CI run proves the configured pipeline passed for that commit; it does not prove complete manual, device, accessibility or Core Web Vitals coverage.

## 3. Current architecture

### Frontend

The repository uses:

- Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3.
- Next.js App Router, CSS Modules and centralized Style Dictionary tokens.
- Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9 and `@react-three/postprocessing`.
- Motion 15.0.3.
- Storybook 9.1.21, Vitest 5.1.2, Playwright 1.66.1 and axe-core 4.14.1.
- Static export with GitHub Pages base path `/Test`; production API origin is injected at build time.

The existing code has separate app routes, components, contracts, data, hooks, libraries, design tokens, styles and types. This is a useful separation to preserve.

### Backend and data

The live architecture uses a static GitHub Pages frontend calling a Cloudflare Worker API, with Supabase PostgreSQL as the data source. The repository includes API adapters, account routes, checkout, admin catalog, a shared Worker implementation, environment-specific Worker configurations and database migrations.

The primary and staging Supabase projects are both reported as `ACTIVE_HEALTHY` in `eu-west-1`.

Current primary database inspection:

- 49 public tables; RLS is enabled on all inspected public tables.
- 16 applied migrations.
- The core primary catalog tables `products`, `product_media`, `brands`, `categories`, `device_models` and `accessory_compatibility` currently contain zero rows.
- The primary project contains its baseline account and RBAC records; this does not represent a populated retail catalog.

Current staging database inspection:

- 48 public tables; RLS is enabled on all inspected public tables.
- 15 applied migrations.
- No warning-level Supabase issues were returned by the current advisor check.

The primary has one more public table and one more migration than staging. The latest primary-only migration is `primary_catalog_admin`. This may be intentional, but migration parity must be explicitly tracked rather than assumed.

### Supabase advisor findings — primary

The current primary advisor check returned two warnings:

1. **Leaked Password Protection Disabled** — enable Supabase Auth's compromised-password protection after reviewing the Auth configuration and impact.
2. **Multiple Permissive Policies** — `public.products` has multiple permissive SELECT policies for the `authenticated` role. Review whether both are required and consolidate if safe.

These are findings to triage, not proof of an exploitable vulnerability. Preserve the existing authorization model while investigating. Do not weaken RLS to make the catalog work.

### Cloudflare Worker

The deployed `nova-test-api` Worker has logging and tracing enabled. The source configuration also sets `observability.redact_query_string: false`; review whether query strings can contain sensitive values and whether redaction should be enabled. Existing rate-limit bindings are configured separately for general API and authentication traffic.

The live catalog endpoints were reachable and returned HTTP 200. This confirms endpoint availability, not catalog readiness or data completeness.

## 4. Confirmed production findings

### P0 — live and static catalog sources disagree

Live production requests returned:

| Endpoint | HTTP | Result |
|---|---:|---|
| `/api/v1/catalog/products?page=0&pageSize=8` | 200 | 0 items |
| `/api/v1/catalog/brands` | 200 | 0 items |
| `/api/v1/catalog/categories` | 200 | 0 items |

The primary database confirms zero rows in the corresponding catalog tables.

The deployed homepage and `/products/` correctly show an empty live catalog. However:

- `src/app/categories/[category]/page.tsx` imports `products` from local `@/data/products` and renders a static archive.
- `src/app/brands/[brand]/page.tsx` also builds static archives from local product fixtures.
- `src/app/products/[slug]/page.tsx` statically generates detail pages from local product fixtures.
- `src/app/products/page.tsx` switches to the live API when `NOVA_API_ENABLED` is true.
- `src/app/page.tsx` switches homepage catalog sections to the live API in production.

The live `/products/` page showed zero products, while the static accessories category page showed 16 local products. This is a confirmed source-of-truth inconsistency.

**Required decision:** choose and document one production catalog source for homepage, category archives, brand archives, search, product detail, compatibility and product discovery. Local fixtures may remain for local development and deterministic tests, but must not leak into production routes as if they were live catalog records.

### P0 — production catalog is empty

The primary API and database currently contain no published product, brand, category, device-model, media or compatibility records. The existing admin and media workflows provide a foundation, but they do not populate the public store by themselves.

Do not seed invented products, prices, stock, ratings, specifications, reviews or image permissions. Populate the primary catalog only after product identity, exact model/variant, source provenance, image rights, price and availability are reviewed.

### P1 — broken GitHub Pages image URL

The homepage editorial image in `src/app/page.tsx` uses:

`/images/products/sony-wh-1000xm6.png`

The deployed unprefixed URL returns HTTP 404:

`https://pixelvawebdesign-collab.github.io/images/products/sony-wh-1000xm6.png`

The expected base-path URL returns HTTP 200:

`https://pixelvawebdesign-collab.github.io/Test/images/products/sony-wh-1000xm6.png`

Other category image code already explicitly prefixes the configured base path. The editorial image should use the same safe base-path strategy or an equivalent Next.js-compatible approach.

### P1 — repository instructions and product direction are stale

- `AGENTS.md` says NOVA is a frontend-only static catalog and explicitly disallows backend, accounts, checkout, payments and backend integrations.
- `README.md` repeats that the current release has no accounts, checkout, orders or backend.
- Current code and `docs/backend/` contain Worker APIs, Supabase, authentication, account/cart/order operations, checkout guards, admin workflows and digital-product operations.
- Older visual direction documentation describes “Obsidian Tech × Swiss Tech”; the current approved blueprint is “OBSIDIAN ARCHITECTURE × ORBITAL FUTURE”.

These conflicts can misdirect future coding agents. Update the instructions and product documentation to match the current owner-approved scope, while preserving the static GitHub Pages frontend and its `/Test` base path.

### P1 — media workflow is not operationally complete

PR #83 is open, reports `mergeable: false`, and has green CI results. Its migration has not yet been applied to primary. The primary `product_media` table currently has zero rows.

After review and mergeability resolution, the migration still needs controlled application and live permission tests: ordinary customer denial, catalog-manager upload/list/reorder/verify/reject/delete, public visibility rules, provenance and audit-event verification. Unverified media must remain hidden from public product results.

### P1 — database and security review gates

- Triage the two primary Supabase warnings.
- Explain and track the primary/staging migration difference (16 vs 15) and table difference (49 vs 48).
- Review query-string observability redaction on the primary Worker.
- Preserve least-privilege RBAC, RLS and the no-service-role-in-browser boundary.

### P2 — visual, 3D, accessibility and performance baselines

Existing design tokens already include the core Obsidian, Graphite, Steel, Electric, Signal, Mist and Snow colors. However, the current status-success token is `#69D6A0`, while the approved blueprint reserves Signal `#A7F06B` for meaningful success/availability states. Review semantic token roles rather than replacing colors indiscriminately.

The existing 3D layer includes `HeroScene`, `CategoryScene`, `ProductViewer3D`, `ProductViewerCanvas`, `SceneBoundary` and `SceneProvider`. Product viewer code is dynamically imported, the scene layer has a WebGL fallback boundary, and reduced-motion handling exists. The hero uses an always-running frame loop when motion is allowed and demand rendering for reduced motion. This needs real-device GPU, memory, battery and frame-time profiling before increasing scene complexity.

The Playwright configuration currently defines a Chromium project. CI axe tests are smoke coverage, not a full WCAG 2.2 AA audit. No current Lighthouse/Core Web Vitals baseline was evidenced in this audit.

## 5. Prioritized remediation plan

| Priority | Workstream | Required outcome | Exit evidence |
|---|---|---|---|
| P0 | Catalog source-of-truth | All production catalog routes use one live source and agree on product visibility | Browser/API tests prove the same published set across home, category, brand, search and product detail |
| P0 | Real catalog population | Publish reviewed products, brands, categories and media through approved admin workflows | Exact source, image rights, price and availability evidence for each published record |
| P1 | Media workflow | Resolve PR #83 mergeability, review and operational migration/test gates | Green CI, reviewed diff, migration parity decision and role-based upload/public-visibility smoke tests |
| P1 | Base-path asset fix | Correct editorial image URL and audit all local image/font/model links under `/Test` | No broken local assets in production browser/network checks |
| P1 | Supabase and Worker security | Triage Auth password protection, duplicate policies and query redaction | Advisor checks re-run; policy and observability decisions documented |
| P1 | Documentation truth | Reconcile `AGENTS.md`, `README.md`, visual direction and backend roadmap | One authoritative project scope and architecture description |
| P2 | Experience baseline | Record route-level screenshots and responsive states before redesign | Desktop/tablet/mobile evidence across key routes |
| P2 | Performance and accessibility | Establish reproducible budgets and full journey tests | Lighthouse/Web Vitals measurements, axe route coverage and manual keyboard/screen-reader results |
| P2 | 3D readiness | Profile current scenes before adding more geometry or shaders | Device-class performance report and reduced-motion/WebGL fallback tests |

## 6. Gate into PHASE 1 — Design System & Brand Signature

Do not start a broad visual rewrite until these conditions are met:

1. Production catalog routes have one source of truth and no local fixture leakage.
2. The public catalog empty state is intentional and the primary data-population workflow is ready for reviewed records.
3. PR #83 is reviewed, mergeable, and operationally verified before its media migration is treated as complete.
4. Supabase warnings and primary/staging migration differences are triaged.
5. The GitHub Pages base-path image defect and any other discovered asset-path defects are fixed.
6. Repository instructions and design direction documents match the current NOVA blueprint.
7. Baseline responsive, accessibility and performance measurements are recorded.

### PHASE 1 execution sequence

1. **Token audit:** map every existing color, typography, spacing, radius, shadow, motion and z-index token to a semantic role. Reconcile dark/light surfaces and reserve Signal for meaningful status.
2. **Typography and RTL:** verify Persian font delivery, font loading, hierarchy, line-height, numerals, mixed Latin/Persian strings and focus visibility.
3. **Surface system:** define consistent page, raised, card, overlay, inverse and editorial surfaces; eliminate unintended white backgrounds and arbitrary one-off values.
4. **Shared shell:** refine header, mobile navigation, search, footer, cart drawer and compare tray without breaking current commerce state.
5. **Component system:** audit buttons, fields, cards, dialogs, badges, product imagery and empty/loading/error states; document variants in Storybook.
6. **Motion system:** define reusable duration/easing/interaction rules and reduced-motion behavior; avoid adding another animation dependency without measured need.
7. **Regression and review:** add visual baselines, responsive checks, axe checks and verify all current shopping and account flows before merging.

## 7. Technical guardrails

- Preserve Next.js static export and GitHub Pages `/Test` base path.
- Keep the browser free of Supabase secret/service-role credentials.
- Do not use invented product data or unverified media.
- Keep local fixtures isolated to development/test builds.
- Prefer current dependencies and existing patterns; no GSAP, Tailwind, new state manager or other dependency is justified by this audit alone.
- Use Context7 version-aware documentation before implementing framework/library API changes. The retrieved Next.js static-export documentation notes that server-runtime features are not available in `output: 'export'`; the retrieved React Three Fiber 9.8.2 documentation supports demand rendering and Canvas fallback patterns.
- Keep changes incremental and reviewable. Merge only after required checks and human review.
- Do not claim local, manual, device, deployment or production checks that were not performed.

## 8. Audit conclusion

Phase 0 has produced a current repository/runtime baseline, verified live production findings, a prioritized remediation sequence and explicit entry gates for the visual redesign.

The next engineering effort should focus on **production catalog consistency and data readiness**, not on adding more 3D effects. Once the P0/P1 gates are closed, PHASE 1 can establish the final NOVA design system on top of a stable, truthful storefront.
