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

- Node.js 22.12+ and npm 10+ for the Next.js application and frontend tooling.
- Python 3.11 for the isolated product-image processing pipeline.
- Ruff 0.17.7 for Python lint checks (install with `python -m pip install -r requirements-dev.txt`).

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
- The customer-facing catalog currently contains 49 named, source-linked products from multiple manufacturers. This phase added eight exact mobile-accessory SKUs from Anker, UGREEN, Spigen and Belkin. The 16 generic accessory placeholders were removed from `src/data/mobile-accessories.ts` rather than relabelled; only researched, model-specific products remain in that module. The 49 generic reference models retained by the separate 3D data module are internal illustrative assets only and are not retail listings.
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
- Published product records still need a manual, per-file audit of exact model, finish, image integrity and reuse terms. The 22 images added with the eight new accessory SKUs are linked to official manufacturer product pages but remain `verified: false` until file integrity and reuse rights are reviewed.
- The 3D scene layer is abstract decoration. Exact product GLB/GLTF files remain opt-in and require a verified source plus explicit redistribution rights before a product viewer is enabled.
- Product media uses `public/images/products/` for the existing local assets and direct manufacturer CDN URLs for thirty verified 3-image or 3–5 image galleries (Apple, Canon, Google, Samsung, Xiaomi, OnePlus, Nothing, GoPro, DJI, Sony, JBL, ASUS, PlayStation and TP-Link). Three Anker products additionally use 3-image official product-page galleries; these are explicitly marked unverified until manual file-integrity and rights review. The duplicate local iPhone 18 Pro PNG was deleted; the Pro Max local asset remains assigned to that model only.
- The current image set is not yet a complete 3–6 image gallery for every product. Thirty products have three or more source-linked, verified images, totalling 102 images. The eight new accessory products add 22 official manufacturer-hosted image records; seven have three distinct product-page images and one Spigen bundle currently has one. All 22 remain unverified pending manual file-integrity and rights review.
- Privacy and terms pages are explicitly marked as drafts and require legal review before operating a commercial service.
- Runtime axe scans and manual screen-reader/keyboard testing across the complete journey remain outstanding.
- Chromatic baselines and Lighthouse/Core Web Vitals measurements have not been completed.
- Storybook does not yet cover every UI component and state.
- JavaScript dependencies are pinned in `package.json` and `package-lock.json`; CI installs them with `npm ci`. Python development lint tooling is pinned in `requirements-dev.txt`.\n- CodeQL, Gitleaks and Dependabot workflows provide automated static security analysis, secret scanning and dependency update proposals.

## Product media integrity

Approved local product images belong in `public/images/products/` and must be referenced with root-relative URLs (for example, `/images/products/model-colour-front.webp`). See [the product media workflow](docs/product-media.md) for naming, licensing, metadata and deployment requirements. Local static assets are included in the GitHub Pages export; no backend is needed.



Generic Mint images are CC0 1.0 internal 3D reference assets only; generic model records and generic accessory placeholders are filtered out of the public product export. A generic render is never represented as an exact manufacturer device. See [the dated catalog audit](docs/catalog-audit-2026-12-22.md) for counts, pricing coverage and remaining image/specification verification.

## Project isolation

Do not reuse or modify Pixelva repository code, assets, backend, database or infrastructure. Keep this repository independent.


## Automated testing

The repository includes fast component tests with Vitest and React Testing Library, plus browser-level storefront and axe accessibility smoke tests with Playwright. See [Development and quality tooling](docs/DEVELOPMENT-TOOLING.md) for installation, commands, and CI details.

Run unit/component tests with `npm run test:unit`. After building the static export, run browser tests with `npm run test:e2e`. Install the Chromium browser once with `npx playwright install chromium`.


### Previously added real product records

Ten exact retail models replaced generic category examples in the customer-facing catalog. Each has three manufacturer-hosted product images, a precise model name, sourced specifications, an official product page, and an explicit `model3d: null` value for this phase:

- Cameras: Canon EOS 90D DSLR, Canon EOS R50 mirrorless, GoPro HERO13 Black, DJI Mini 4 Pro.
- Audio: Sony WH-1000XM6 headphones, JBL Charge 6 speaker.
- Computers: Apple MacBook Air 15-inch M4 (2025), ASUS ROG Zephyrus G14 (2025) GA403WR.
- Gaming: PlayStation 5 Slim Disc Edition 1TB.
- Networking: TP-Link Archer BE550 Wi-Fi 7 router.

The catalog now contains 49 public products. Thirty have three or more verified official image records (102 images total). The eight accessory additions use official manufacturer-hosted images but are still marked unverified pending manual review. No numeric Iranian prices or stock claims were added.


### Real mobile-accessory expansion — 2026-12-23

Eight exact products were added using manufacturer product pages and manufacturer-hosted image assets:

- Anker Nano Car Charger 75W with Retractable USB-C Cable (A2738).
- UGREEN Nexode 65W 3-Port GaN Charger.
- UGREEN Nexode Car Charger 90W with Retractable USB-C Cable.
- UGREEN Nexode Power Bank 20000mAh 100W (SKU 25188).
- Spigen Rugged Armor Case for Apple AirPods Pro 2 (ACS05482).
- Spigen GLAS.tR EZ Fit Sensor Protected for iPhone 16 Pro (AGL07928).
- Spigen Ultra Hybrid MagFit Pack for iPhone 16 Pro Max (ACS08141).
- Belkin BoostCharge Pro 3-in-1 Magnetic Wireless Charging Stand with Qi2 15W (WIZ023ttWH).

All eight are unpriced and have unknown availability. Their 22 image records are deliberately marked unverified until per-file review. The previous 16 generic accessory examples were deleted instead of being cosmetically renamed. The 49 generic 3D reference models remain illustrative-only and are not represented as exact branded product geometry.
