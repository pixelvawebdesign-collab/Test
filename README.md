# NOVA — Premium Digital Store

An independent, Persian-first RTL storefront for discovering premium consumer technology. This repository is separate from the Pixelva project and must remain isolated.

## Stack

- Next.js 16, React 19 and TypeScript
- CSS Modules and centralized design tokens
- Style Dictionary token generation
- Storybook using the Next.js + Vite framework
- Storybook accessibility addon, axe-core and eslint-plugin-jsx-a11y foundations
- Optional Chromatic visual regression publishing

## Requirements

- Node.js 22.12+
- npm 10+

## Local development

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
npm run build-storybook
```

## Design tokens

Edit `src/design-tokens/tokens.json`, then run `npm run tokens:build`. Style Dictionary writes generated CSS variables to `src/styles/generated/tokens.css`; do not edit generated output manually.

## Storybook

```bash
npm run storybook
npm run build-storybook
```

## Optional Chromatic

Chromatic publishing requires a user-created Chromatic project and the `CHROMATIC_PROJECT_TOKEN` GitHub Actions secret. No token is stored in this repository and Chromatic is not required for normal builds.

## Current frontend scope

Implemented in this branch:
- NOVA visual identity, Persian RTL homepage and responsive layout foundation.
- Typed local catalog across Apple, Samsung, Xiaomi, Google, OnePlus, Nothing and CMF.
- Search, keyboard-accessible suggestions, recent searches, filters, sorting and progressive catalog listing.
- Brand/category archives, product detail pages and metadata.
- Local cart with variant/color selection, quantity changes, remove/clear actions and localStorage persistence.
- Product comparison (up to three items), related products and accessory discovery.
- Editorial pages: about, contact, FAQ, privacy, terms, new arrivals, accessories and best-sellers notice.
- Storybook coverage for core Button, ProductCard and ProductVisual components.
- Reduced-motion and keyboard-focus foundations.

## Known limitations — not production-ready

- This is a frontend-only prototype. There is no backend, API, database, authentication, payment processing, inventory sync or real order creation.
- Prices and availability are intentionally unknown; no commercial totals or stock claims are fabricated.
- Product image URLs and their attribution are recorded, but external hotlinking and redistribution permissions must be verified before production use. Locally hosted, optimized assets are preferred for release.
- Product-specific 3D models are not bundled. The 3D viewer remains disabled until exact, licensed GLB/GLTF assets are available.
- Automated axe scans and manual screen-reader/keyboard testing across the complete journey remain outstanding.
- Chromatic baselines and Lighthouse/Core Web Vitals measurements have not been completed.
- Storybook does not yet cover every UI component and state.
- Mobile navigation, filter drawer and cart drawer need further interaction and device-level QA.
- Dependency versions are not fully pinned and a committed lockfile is still required for reproducible installs.

## Product media integrity

A filename or asset-page title alone is not proof of model, color, generation or usage rights. Verify each asset visually and record its source and license before production use. Never represent a generic 3D model as an exact device.

## Project isolation

Do not reuse or modify Pixelva repository code, assets, backend, database or infrastructure. Keep this repository independent.
