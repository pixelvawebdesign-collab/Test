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
- Typed catalog across Apple, Samsung, Xiaomi, Google, OnePlus, Nothing and CMF, plus 32 unbranded reference listings across smartphones, tablets, wearables, audio, cameras, computers, gaming, networking and displays.
- 32 transparent 1200 × 1200 PNG cutouts from Mint's CC0 1.0 library. They are generic 3D renders, not manufacturer-specific product photographs, and are clearly labeled in the catalog.
- Search, keyboard-accessible suggestions, recent searches, brand/category/color filters, sorting and progressive catalog listing.
- Brand/category archives, product detail pages and metadata.
- Local cart with variant/color selection, quantity changes, remove/clear actions and localStorage persistence.
- Product comparison (up to three items), browser-local favorites, related products and accessory discovery.
- Lazy-loaded React Three Fiber scenes for the homepage and category visual language, plus an interactive GLB viewer for individually verified and licensed product models.
- Editorial pages: about, contact, FAQ, privacy, terms, new arrivals, accessories and best-sellers notice.
- Storybook stories for core Button, ProductCard and ProductVisual components.
- Reduced-motion and keyboard-focus foundations.
- Static sitemap, robots metadata, favicon and exported route smoke tests.

## Publication limitations that must remain visible

- This build is frontend-only. It does not accept or process real orders, payments, contact messages or newsletter subscriptions.
- Prices and availability are intentionally unknown; no commercial totals or stock claims are fabricated.
- Manufacturer-specific products still require exact model/colour-matched imagery before they can be represented as photographed product listings. Generic CC0 reference renders must not be assigned to Apple/Samsung/Xiaomi model records.
- The 3D scene layer is abstract decoration. Exact product GLB/GLTF files remain opt-in and require a verified source plus explicit redistribution rights before a product viewer is enabled.
- Product media now has a canonical local asset destination at `public/images/products/` and a documented static-file workflow in `docs/product-media.md`. This requires no backend. Existing generic Mint PNGs and the two existing iPhone image URLs remain remote until their binary files are deliberately added and verified; no broken local paths are introduced.
- Exact product-specific photos for the Apple, Samsung, Xiaomi and other named manufacturer listings still need matching, rights-cleared assets. Do not assign a generic render to one of these models.
- Privacy and terms pages are explicitly marked as drafts and require legal review before operating a commercial service.
- Runtime axe scans and manual screen-reader/keyboard testing across the complete journey remain outstanding.
- Chromatic baselines and Lighthouse/Core Web Vitals measurements have not been completed.
- Storybook does not yet cover every UI component and state.
- Dependency versions are not fully pinned and a committed lockfile is still required for fully reproducible installs.

## Product media integrity

Approved local product images belong in `public/images/products/` and must be referenced with root-relative URLs (for example, `/images/products/model-colour-front.webp`). See [the product media workflow](docs/product-media.md) for naming, licensing, metadata and deployment requirements. Local static assets are included in the GitHub Pages export; no backend is needed.



Generic Mint images are CC0 1.0 cutouts and are only used for unbranded reference listings. Their source page, direct model page, dimensions and license are recorded in product data. A generic render is never represented as an exact Apple, Samsung, Xiaomi or other manufacturer device. Branded model records still require exact model/colour matching and confirmed usage rights.

## Project isolation

Do not reuse or modify Pixelva repository code, assets, backend, database or infrastructure. Keep this repository independent.


## Automated testing

The repository includes fast component tests with Vitest and React Testing Library, plus browser-level storefront and axe accessibility smoke tests with Playwright. See [Development and quality tooling](docs/DEVELOPMENT-TOOLING.md) for installation, commands, and CI details.

Run unit/component tests with `npm run test:unit`. After building the static export, run browser tests with `npm run test:e2e`. Install the Chromium browser once with `npx playwright install chromium`.
