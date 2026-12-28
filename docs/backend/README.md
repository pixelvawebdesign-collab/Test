# NOVA backend — API and environment guide

This directory documents the current NOVA backend, not only the original read-only Worker phase. The canonical Worker source and environment-specific Wrangler configurations live under `infra/cloudflare/`. The current implementation includes public catalog reads, email/password authentication, account/profile/address operations, cart synchronization, order history, guarded checkout, and a Bunny digital-products integration.

For current completion status and remaining launch gates, see [IMPLEMENTATION-ROADMAP.md](./IMPLEMENTATION-ROADMAP.md).

## Environment map

| Environment | Worker | Supabase project | Rate-limit namespace |
| --- | --- | --- | --- |
| Primary / integration | `nova-test-api` | `Test` (`kxkjgmbcgwszhsbkalrj`) | `2026122602` |
| Staging | `nova-staging-api` | `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`) | `2026122601` |

Both Workers use the shared NOVA source modules. Supabase URL, rate-limit namespace and `SUPABASE_ANON_KEY` are configured independently. The legacy `test-api` Worker is not part of NOVA and must not be changed or reused.

## Implemented API surface

All API paths below are under `/api/v1`.

| Area | Methods and paths |
|---|---|
| Health | `GET /health`, `GET /health` (versioned API health), `GET /ready` |
| Public catalog | `GET /catalog/products`, `GET /catalog/products/:slug`, `GET /catalog/brands`, `GET /catalog/categories`, `GET /catalog/devices` |
| Authentication | `POST /auth/signup`, `/auth/login`, `/auth/refresh`, `/auth/recover`, `/auth/logout`; `GET /auth/user`; `PATCH /auth/password` |
| Account | `GET/PATCH /account/profile`; `GET/POST /account/addresses`; `PATCH/DELETE /account/addresses/:id`; `POST /account/addresses/:id/default` |
| Cart | `GET /account/cart`; `POST /account/cart/items`; `POST /account/cart/merge`; `PATCH/DELETE /account/cart/items/:id` |
| Orders and checkout | `GET /account/orders`; `GET /account/orders/:id`; `POST /account/checkout` |
| Digital products | Public `GET /digital/products`; protected admin profile, product list, sync and product review/update routes; digital checkout is intentionally disabled until payment is configured. |

Successful responses use a structured data/meta envelope; errors use a stable code, message and request ID. Exact route contracts and checkout/security details are documented in [phase4-auth-commerce.md](./phase4-auth-commerce.md) and [NOVA-DIGITAL-BUNNY.md](./NOVA-DIGITAL-BUNNY.md).

## Security and runtime boundaries

- Browser requests go to a NOVA Cloudflare Worker. The browser never calls Supabase directly.
- Workers use their environment's publishable/anon key; never expose service-role or secret keys to browser code.
- Bearer tokens are verified through Supabase Auth. User JWTs are forwarded to PostgREST so RLS enforces ownership.
- Admin authorization uses server-controlled database role records, not user-editable profile metadata.
- Auth and general API rate limits are separate; CORS is restricted to the NOVA GitHub Pages origin.
- Checkout does not trust client-supplied prices, shipping totals, order status or customer snapshots.
- Checkout fails closed unless active server-side prices, stock and shipping configuration exist.
- No live payment gateway or real charge is configured. Orders remain pending payment.
- Bunny supplier API access is server-side only. Imported digital SKUs remain unpublished and resale-unapproved until reviewed.

## Database status verified 2026-12-28

Both Supabase projects are ACTIVE_HEALTHY on PostgreSQL 17 in `eu-west-1`. Each reports 15 applied migrations, 47 public tables and RLS enabled on all 47 tables. Security, performance and health advisor checks reported no issues at audit time. The catalog, cart, order, inventory and digital-product tables currently contain no operational records; no fake data has been seeded. See [INFRASTRUCTURE-AUDIT.md](./INFRASTRUCTURE-AUDIT.md).

## Deployment

Worker deployments must use the matching environment config:

```bash
npx wrangler deploy --config infra/cloudflare/nova-test-api/wrangler.jsonc
npx wrangler deploy --config infra/cloudflare/nova-staging-api/wrangler.jsonc
```

Secrets are configured separately as Cloudflare Worker secrets. Never commit secret values or place them in frontend `NEXT_PUBLIC_*` variables.

## Validation

Repository CI validates Worker source, database tests, frontend quality and browser accessibility checks. Live environment smoke tests and staging integration tests are separate gates; a green static build does not prove a live checkout or payment flow.

## Deferred / incomplete work

- Genuine catalog ingestion, media verification and approved Storage upload workflows.
- SMTP and Auth redirect configuration in both Supabase projects.
- Real price, inventory and shipping configuration.
- Payment provider sandbox, signed callback/webhook verification, reconciliation and refunds.
- General admin operations, notification delivery, monitoring/alerts and recovery drills.
- Full staging end-to-end and final production approval.