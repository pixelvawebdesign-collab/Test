# NOVA Homepage Experience — Stage 4

## Goals
- Make the homepage communicate NOVA's accessories-first identity immediately.
- Bring product photography into primary category discovery, rather than relying only on abstract 3D category shapes.
- Keep catalog counts derived from the local product dataset; they are not sales, inventory, or popularity claims.
- Preserve image provenance: verified product images are labeled as verified, while manufacturer-sourced images awaiting review remain explicitly pending.
- Keep the existing featured products, compatibility finder, and local-only storefront interactions intact.

## Implementation
- Category cards select a representative product only when its image metadata is available and either verified or tied to the product's manufacturer source.
- The image uses the source metadata's alt text and remains unoptimized by Next Image to preserve compatibility with the current static deployment and external source URLs.
- A neutral visual fallback is retained when a category has no eligible source image.
- Category counts are calculated from the currently published local catalog.
- Responsive card sizing and reduced-motion behavior are preserved.

## Boundaries
- No new product records, image URLs, pricing, availability, ratings, sales claims, dependencies, APIs, backend services, or payment/order flows are introduced.
- Existing product image provenance and verification states are not upgraded or rewritten.
- This remains a frontend-only experience.

## Validation
- Lint and TypeScript checks.
- Unit/component tests.
- Static build and route smoke tests.
- Playwright end-to-end and axe accessibility checks.
- Storybook build, CodeQL, and secret scanning.
