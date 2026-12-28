# NOVA Worker API — runtime and current scope

Status: **Core primary and staging Workers deployed; public catalog and protected account/commerce APIs are implemented in the shared Worker source.** Current deployment health and application behavior must be verified independently after each change.

## Environment targets

| Environment | Worker | Supabase project |
|---|---|---|
| Primary / integration | `nova-test-api` | `Test` (`kxkjgmbcgwszhsbkalrj`) |
| Staging | `nova-staging-api` | `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`) |

- Primary API origin: `https://nova-test-api.pixelva-web-design.workers.dev`
- Staging API origin: `https://nova-staging-api.pixelva-web-design.workers.dev`
- Allowed storefront origin: `https://pixelvawebdesign-collab.github.io`

The two NOVA Workers use the same source modules but separate Supabase targets, secrets and rate-limit namespaces. The legacy `test-api` Worker is not part of NOVA and must not be overwritten.

## API scope

All versioned routes are under `/api/v1`.

| Area | Routes |
|---|---|
| Health/readiness | `GET /health`, `GET /api/v1/health`, `GET /api/v1/ready` |
| Catalog | `GET /catalog/products`, `GET /catalog/products/:slug`, `GET /catalog/brands`, `GET /catalog/categories`, `GET /catalog/devices` |
| Auth | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/recover`, `/auth/logout`; `GET /auth/user`; `PATCH /auth/password` |
| Account | `GET/PATCH /account/profile`; `GET/POST /account/addresses`; `PATCH/DELETE /account/addresses/:id`; `POST /account/addresses/:id/default` |
| Cart | `GET /account/cart`; `POST /account/cart/items`; `POST /account/cart/merge`; `PATCH/DELETE /account/cart/items/:id` |
| Orders/checkout | `GET /account/orders`; `GET /account/orders/:id`; `POST /account/checkout` |
| Digital | Public digital product reads and protected admin profile, product sync/list/review routes; digital checkout intentionally fails closed while payment is unconfigured. |

Detailed authentication, account and checkout invariants are in [phase4-auth-commerce.md](./phase4-auth-commerce.md). Bunny review and fulfillment constraints are in [NOVA-DIGITAL-BUNNY.md](./NOVA-DIGITAL-BUNNY.md).

## Security controls

- Browser -> Cloudflare Worker only; no direct browser-to-Supabase calls.
- Workers use their environment's publishable/anon key; no service-role key in public code.
- Protected account requests validate Supabase Auth bearer tokens and forward the user JWT to PostgREST so RLS enforces ownership.
- Admin authorization uses server-controlled database role records, not user-editable metadata.
- Exact-origin CORS allow-list; bounded inputs and request validation.
- General API rate limit is separate from the dedicated Auth rate limit.
- Request IDs and safe error envelopes; logs must not include passwords, tokens, API keys, email or customer payloads.
- Checkout accepts an address identifier and idempotency key, obtains prices and shipping values from the server, validates inventory, and reserves stock transactionally.
- Checkout creates a pending-payment order only. No live gateway is configured.

## Storage boundary

The legacy public Supabase Storage bucket named `product-media P` has not been reviewed and is not used by the current Worker media adapter. Cloudflare R2 is not enabled. Upload, delete, signed URL and object-proxy operations remain disabled until a dedicated Staging storage target and its policies are reviewed and approved. Do not rename or alter the legacy bucket without an object/access audit.

## Current database state

As verified on 2026-12-28, both Supabase projects are ACTIVE_HEALTHY and each has 15 applied migrations, 47 public tables, and RLS enabled on all 47. The schema includes Auth/account, cart, inventory, order, payment and digital-product structures. The operational catalog and commerce data are currently empty; empty public catalog responses are expected and do not indicate API failure.

## Validation and release gates

- Repository CI includes Worker tests, database tests, frontend lint/typecheck/build, unit/component tests, Playwright/axe and Storybook.
- PR browser tests use deterministic local fixtures. The main-branch Pages artifact is rebuilt with the primary Worker origin.
- A green PR does not prove that the Pages deployment completed or that live Auth/checkout works.
- Re-run live health/readiness, CORS, rate-limit and API contract smoke tests after Worker deployments.
- Staging account/cart/checkout E2E must pass before production launch.
- No payment credentials or supplier order creation before signed payment verification and fulfillment safety are complete.