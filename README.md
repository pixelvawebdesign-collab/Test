# NOVA — Premium Digital Store

NOVA is an independent, Persian-first RTL digital-product catalog preview. This repository is separate from the Pixelva project and must remain isolated.

## Release profile

The current release is a **static frontend catalog preview**, not a transactional online shop. Product discovery, search, filters, comparison and the browser-local cart work without a backend. There is no checkout, payment, account, order submission, inventory sync or server-side form handling.

## Stack

- Next.js 16, React 19 and TypeScript
- CSS Modules and centralized design tokens
- Style Dictionary token generation
- Storybook using the Next.js + Vite framework
- Storybook accessibility addon, axe-core and eslint-plugin-jsx-a11y foundations
- Optional Chromatic visual regression publishing

## Requirements and local development

- Node.js 22.12+
- npm 10+

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run tokens:build
npm run build
npm test
npm run build-storybook
```

The static route smoke tests run after `npm run build` and inspect the generated `out/` directory.

## GitHub Pages deployment

The project is configured for the repository URL:

https://pixelvawebdesign-collab.github.io/Test/

1. In GitHub, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Push or merge a change to `main`.
4. The workflow runs lint, type checking, token generation, static build, route smoke tests and Storybook build. Only after all checks pass does it deploy the `out/` artifact.
5. The deployed URL is reported by the `github-pages` environment and the deployment workflow.

The GitHub Pages workflow requires the repository's Pages deployment setting to be enabled once by a repository administrator. Pull requests and feature branches validate the site but do not publish it.

## Design tokens and Storybook

Edit `src/design-tokens/tokens.json`, then run `npm run tokens:build`. Style Dictionary writes generated CSS variables to `src/styles/generated/tokens.css`; do not edit generated output manually.

```bash
npm run storybook
npm run build-storybook
```

Chromatic publishing is optional and requires a user-created project plus the `CHROMATIC_PROJECT_TOKEN` GitHub Actions secret. No token is stored in this repository.

## Implemented frontend scope

- NOVA visual identity, Persian RTL homepage and responsive layout foundation.
- The customer-facing catalog currently contains 41 named, source-linked products from multiple manufacturers. The internal data modules retain 49 generic 3D reference records, 16 generic accessory placeholders; these remain unpublished until exact SKUs and manufacturer photography are sourced. Three exact Anker products are now published with official product-page galleries, pending manual image-integrity review.
- The 32 existing transparent 1200 × 1200 PNG cutouts from Mint's CC0 1.0 library remain internal reference art. They are generic renders, not manufacturer-specific product photographs, and are excluded from the customer-facing catalog.
- Search, keyboard-accessible suggestions, recent searches, brand/category/color filters, sorting and progressive catalog listing.
- Brand/category archives, product detail pages and metadata.
- Local cart with variant/color selection, quantity changes, remove/clear actions and localStorage persistence.
- Product comparison (up to four items), browser-local favorites, related products and accessory discovery.
- Lazy-loaded React Three Fiber scenes for the homepage and category visual language, plus an interactive GLB viewer for individually verified and licensed product models.
- Editorial pages: about, contact, FAQ, privacy, terms, new arrivals, accessories and best-sellers notice.
- Storybook stories for core Button, ProductCard and ProductVisual components.
- Reduced-motion and keyboard-focus foundations.
- Static sitemap, robots metadata, favicon and exported route smoke tests.

## Publication limitations that must remain visible

- This build is frontend-only. It does not accept or process real orders, payments, contact messages or newsletter subscriptions.
- Iranian Toman prices are shown only when exact-configuration Iranian listings are comparable and current. No public product currently has a validated numeric price; the Xiaomi Pad 8 8/256 GB price was withheld because current seller evidence conflicts. Availability remains unknown and no stock claims are fabricated.
- Most published product records still need a manual, per-file audit of exact model, finish, image integrity and reuse terms. Their research status is deliberately `partially-verified`; the three-image iPhone 18 Pro gallery is sourced from the official Apple product page and separately recorded.
- The 3D scene layer is abstract decoration. Exact product GLB/GLTF files remain opt-in and require a verified source plus explicit redistribution rights before a product viewer is enabled.
- Product media uses `public/images/products/` for the existing local assets and direct manufacturer CDN URLs for thirty verified 3-image or 3–5 image galleries (Apple, Canon, Google, Samsung, Xiaomi, OnePlus, Nothing, GoPro, DJI, Sony, JBL, ASUS, PlayStation and TP-Link). Three Anker products additionally use 3-image official product-page galleries; these are explicitly marked unverified until manual file-integrity and rights review. The duplicate local iPhone 18 Pro PNG was deleted; the Pro Max local asset remains assigned to that model only.
- The current image set is not yet a complete 3–6 image gallery for every product: 8 of the 41 published products still have only one provisional image; the three newly published Anker galleries contain official source-page images but remain marked unverified pending manual file-integrity review. Thirty products now have three or more source-linked official images, totalling 102 official product images. Three Anker products remain unpublished until genuine model-specific imagery and provenance are added.
- Privacy and terms pages are explicitly marked as drafts and require legal review before operating a commercial service.
- Runtime axe scans and manual screen-reader/keyboard testing across the complete journey remain outstanding.
- Chromatic baselines and Lighthouse/Core Web Vitals measurements have not been completed.
- Storybook does not yet cover every UI component and state.
- Dependency versions are not fully pinned and a committed lockfile is still required for fully reproducible installs.

## Product media integrity

Approved local product images belong in `public/images/products/` and must be referenced with root-relative URLs (for example, `/images/products/model-colour-front.webp`). See [the product media workflow](docs/product-media.md) for naming, licensing, metadata and deployment requirements. Local static assets are included in the GitHub Pages export; no backend is needed.



Generic Mint images are CC0 1.0 internal 3D reference assets only; generic model records and generic accessory placeholders are filtered out of the public product export. A generic render is never represented as an exact manufacturer device. See [the dated catalog audit](docs/catalog-audit-2026-12-22.md) for counts, pricing coverage and remaining image/specification verification.

## Project isolation

Do not reuse or modify Pixelva repository code, assets, backend, database or infrastructure. Keep this repository independent.


## Automated testing

The repository includes fast component tests with Vitest and React Testing Library, plus browser-level storefront and axe accessibility smoke tests with Playwright. See [Development and quality tooling](docs/DEVELOPMENT-TOOLING.md) for installation, commands, and CI details.

Run unit/component tests with `npm run test:unit`. After building the static export, run browser tests with `npm run test:e2e`. Install the Chromium browser once with `npx playwright install chromium`.


### New real product records added in the current rollout

Ten exact retail models replaced generic category examples in the customer-facing catalog. Each has three manufacturer-hosted product images, a precise model name, sourced specifications, an official product page, and an explicit `model3d: null` value for this phase:

- Cameras: Canon EOS 90D DSLR, Canon EOS R50 mirrorless, GoPro HERO13 Black, DJI Mini 4 Pro.
- Audio: Sony WH-1000XM6 headphones, JBL Charge 6 speaker.
- Computers: Apple MacBook Air 15-inch M4 (2025), ASUS ROG Zephyrus G14 (2025) GA403WR.
- Gaming: PlayStation 5 Slim Disc Edition 1TB.
- Networking: TP-Link Archer BE550 Wi-Fi 7 router.

The catalog now contains 41 public products. Thirty have three or more official image records (102 images total); eight still need expanded image galleries, and three Anker galleries await manual image-integrity review. No numeric Iranian prices or stock claims were added.
