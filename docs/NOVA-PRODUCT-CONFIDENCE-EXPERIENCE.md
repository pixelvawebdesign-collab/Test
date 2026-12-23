# NOVA Product Confidence Experience — Stage 5

## Goals
- Make product identity, image verification, specification sources, pricing confidence and research dates easier to understand before interacting with the local cart.
- Keep unknown stock, unverified prices and pending image candidates visibly unknown.
- Clearly separate a browser-local cart preview from a real order, checkout or payment system.

## Implementation
- Add a product-detail confidence panel derived only from existing product metadata.
- Show counts of verified and eligible pending-review images, specification-source count, pricing-source count/confidence and the catalog's recorded research date.
- Explain that the stock state is unverified and that metadata summaries are not sales, stock or fulfillment promises.
- Add a persistent disclosure beside product actions explaining that the cart is local to the current browser and that order submission, payment and stock checks are not enabled.
- Preserve existing product gallery, zoom, variant, color, compare and favorite interactions.

## Boundaries
- No product facts, image URLs, source records, prices, stock claims, customer data, dependencies, APIs, backend services, payment or order-processing logic are added.
- No image candidate is promoted to verified.
- No Pixelva code, assets, data or infrastructure is used.

## Validation
- Lint and TypeScript checks.
- Unit/component tests.
- Static build and route smoke tests.
- Playwright end-to-end and axe accessibility checks.
- Storybook build, CodeQL and secret scanning.
