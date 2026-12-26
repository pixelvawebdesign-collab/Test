# NOVA frontend API integration

## Runtime boundary

The GitHub Pages frontend remains a static export. Browser requests go only to a Cloudflare Worker origin; the browser never connects directly to Supabase and never receives a Supabase key.

- Production Worker: `https://nova-test-api.pixelva-web-design.workers.dev`
- Staging Worker: `https://nova-staging-api.pixelva-web-design.workers.dev`
- API prefix: `/api/v1`

The production GitHub Actions build injects the primary Worker origin as the public, non-secret `NEXT_PUBLIC_NOVA_API_BASE_URL`. Pull-request builds leave it unset and continue to exercise the existing fixture-backed storefront. A staging build can set the same variable to the staging Worker origin.

## Implemented read operations

`ApiCatalogRepository` exposes typed methods for:

- `GET /api/v1/catalog/products` with page, pageSize, q, brand and category.
- `GET /api/v1/catalog/products/:slug`.
- `GET /api/v1/catalog/brands`.
- `GET /api/v1/catalog/categories`.
- `GET /api/v1/catalog/devices`.

The product index uses this API repository when the public Worker origin is configured. If no origin is configured (local development and pull-request validation), the existing fixture-backed catalog remains active.

## Transport guarantees

- HTTPS-only API origins (localhost HTTP is permitted only in development).
- Credentials are omitted; no browser-side Supabase access.
- 10-second request timeout and caller cancellation.
- JSON envelope and error normalization, including request IDs.
- No automatic retries for reads; the UI exposes an explicit retry action.
- Query values are encoded with URLSearchParams.
- The API response is not coerced into the richer local `Product` model. Missing price, stock, ratings, specifications and image provenance remain absent rather than being fabricated.

## Environment setup

For local staging verification, create an untracked `.env.local` file:

```dotenv
NEXT_PUBLIC_NOVA_API_BASE_URL=https://nova-staging-api.pixelva-web-design.workers.dev
```

Never add Supabase URLs with credentials, anon keys, service-role keys, or other secrets to `NEXT_PUBLIC_*` variables. The Worker owns all Supabase communication.

## Deferred to later phases

Authentication, profile/address writes, cart persistence, checkout, orders and payments are intentionally not implemented here. Those require the phase-four authorization and business-operation design. This phase only connects public, published catalog reads.
