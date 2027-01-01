# NOVA Performance Engineering Roadmap

**Repository:** `pixelvawebdesign-collab/Test`  
**Deployment:** GitHub Pages static export at `/Test`  
**Stack:** Next.js App Router, React, TypeScript, CSS Modules, Motion, React Three Fiber  
**Status:** Phase 0 instrumentation in progress. No Lighthouse/Core Web Vitals baseline is claimed yet.

## Non-negotiable constraints

- Keep NOVA independent from Pixelva. Do not reuse Pixelva code, media, infrastructure, credentials, or configuration.
- Preserve Persian-first RTL, current brand identity, storefront behavior, accessibility, and cinematic motion.
- Preserve `output: "export"`, `trailingSlash`, GitHub Pages `basePath: "/Test"`, and `assetPrefix`.
- Do not introduce server-only Next.js features or runtime image optimization that requires a Next server.
- Reuse the current Next.js, React, Motion, Three.js, React Three Fiber, CSS Modules, design tokens, and state providers. Do not add a competing state, styling, or animation stack without measured evidence.
- Keep product imagery traceable and rights-reviewed. Optimization may transform approved source assets but must never fabricate product imagery or silently mark media verified.
- Keep existing Cloudflare Worker/API contracts unchanged during frontend performance work.

## Verified source-level observations

1. `next.config.mjs` uses static export and globally sets `images.unoptimized: true`. This is compatible with GitHub Pages, but means the browser receives the referenced image asset rather than a Next image-optimization endpoint.
2. `ProductVisual` uses `next/image` with `unoptimized`, a fixed 1200 × 1200 intrinsic size, `sizes`, lazy loading, and async decoding. The image URLs can be local PNG cutouts or remote manufacturer-hosted media.
3. The homepage hero scene is already dynamically imported with SSR disabled and a visual fallback. `HeroScene` chooses a device profile, reduced-motion mode, page visibility and a demand/always/never render loop. Preserve this adaptive foundation and measure it before changing it.
4. `CinematicIntro` is mounted in the global layout, checks reduced-motion preference and session storage, and self-dismisses. Do not remove the brand intro without measuring its effect on LCP, INP and perceived loading.
5. The live homepage catalog starts product, brand and category requests concurrently and aborts them on unmount. Review whether non-critical metadata requests delay useful content, but preserve API error and cancellation behavior.
6. The current CI performs lint, typecheck, token generation, static build, route smoke tests, unit/component tests, Playwright/axe and Storybook build. It does not currently produce a Lighthouse or field Core Web Vitals baseline.

These are source observations, not proof of a measured runtime bottleneck.

## Delivery sequence (0–100)

### Phase 0 — Baseline and observability (0–10)
- [x] Inventory framework, static hosting, current tests, global shell, images, and 3D entry point.
- [x] Add a dependency-free static-export size auditor and CI report.
- [ ] Capture Lighthouse mobile/desktop runs on the deployed `/Test/` URL.
- [ ] Record LCP, INP, CLS, TTFB, FCP, TBT, JS/CSS transfer, image transfer, and 3D startup.
- [ ] Save the baseline artifact and establish budgets from actual results, not guessed thresholds.

### Phase 1 — Image and media delivery (10–25)
- Inventory every public image, source URL, dimensions, bytes, and visual use.
- Generate AVIF/WebP derivatives and responsive widths from approved local originals; preserve transparent alpha where required.
- Introduce a static-compatible `<picture>`/source strategy with a safe original fallback.
- Keep hero/LCP-critical media eager and correctly prioritized; keep below-fold product media lazy.
- Avoid loading duplicate manufacturer galleries before they are visible.
- Validate visual identity, alpha edges, crop, and rights metadata. Never change `verified` flags automatically.
- Gate on total image bytes, largest image, visual regression and product-image audit.

### Phase 2 — JavaScript and route delivery (25–40)
- Analyze emitted route bundles and identify duplicated client modules.
- Keep server-renderable/static content out of unnecessary client components.
- Split search, compare, cart, admin-only and product-detail interactions at route/interaction boundaries where beneficial.
- Defer non-critical widgets and third-party code.
- Preserve keyboard behavior, hydration correctness and static route coverage.
- Do not lazy-load essential content or controls in a way that harms accessibility.

### Phase 3 — Rendering and React work (40–52)
- Profile rerenders in StoreProvider consumers and large catalog/filter views.
- Avoid repeated linear lookups and derived work inside render loops; precompute stable maps/indexes where data size justifies them.
- Use memoization only where profiling shows useful avoided work.
- Virtualize only genuinely long lists and keep accessible fallbacks.
- Debounce user-driven search and cancel stale work; do not debounce visible feedback unnecessarily.

### Phase 4 — Search, catalog and cache (52–65)
- Build a normalized product lookup/index from existing typed catalog data.
- Cache only deterministic derived results with explicit invalidation/versioning.
- Keep browser-local cart, favorites, compare and recently viewed behavior authoritative.
- Respect API pagination, abort signals, stale responses, errors and Worker contracts.
- Do not introduce a client cache library until repeated network/render costs justify it.

### Phase 5 — 3D and motion resource management (65–80)
- Preserve the current dynamic hero import, fallback, reduced-motion and adaptive profile behavior.
- Measure GPU memory, shader compile, texture transfer, scene mount and frame-time on low/mid/high devices.
- Pause scenes when off-screen; dispose geometries, materials, textures and renderers on unmount.
- Use demand rendering for static states; reserve continuous frames for actual animation.
- Dynamically load product viewers only on product routes and near user intent.
- Provide stable non-3D fallback content on unsupported/low-power devices.
- Never sacrifice the selected cinematic art direction by indiscriminately removing motion.

### Phase 6 — Network, caching and static hosting (80–90)
- Verify GitHub Pages cache headers and compression behavior from real responses.
- Add content-hashed filenames for generated assets where the build pipeline permits.
- Preload only the true LCP asset and critical fonts; avoid speculative preloads for large 3D assets.
- Review font subsets, unicode coverage and font-display behavior for Persian.
- Keep all asset paths correct under `/Test` and local development.

### Phase 7 — Regression budgets and release validation (90–100)
- Add measured budgets for route JS, CSS, images, models and total export.
- Add repeatable Lighthouse CI or equivalent browser performance checks.
- Test mobile throttling, slow network, reduced motion, keyboard navigation and real device classes.
- Compare before/after artifacts and reject regressions in functionality, accessibility, visual quality or static export.
- Publish a release report with exact commit, test runs, metrics and deployment URL.

## Static bundle audit

Run after `npm run build`:

```bash
npm run perf:audit
```

Machine-readable output:

```bash
node scripts/audit-static-performance.mjs out --json
```

Optional future budget variables are expressed in KiB:

- `NOVA_PERF_MAX_TOTAL_KB`
- `NOVA_PERF_MAX_JS_KB`
- `NOVA_PERF_MAX_CSS_KB`
- `NOVA_PERF_MAX_IMAGES_KB`
- `NOVA_PERF_MAX_MODELS_KB`

No CI budget is enabled until Phase 0 records a trustworthy baseline. Brotli values printed by the audit are local estimates, not measured GitHub Pages transfer sizes.

## Release acceptance

A phase is complete only when its code is reviewed, the existing CI suite passes, static export paths are verified, browser tests cover affected behavior, and measured results demonstrate improvement without unacceptable visual or accessibility regressions. Source inspection alone is not a performance result.
