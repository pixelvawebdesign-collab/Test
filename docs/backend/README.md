# NOVA backend API — Phase 2

This directory documents the deployed Cloudflare Worker API. The canonical Worker source and the two environment-specific Wrangler configurations live under `infra/cloudflare/`.

## Environment map

| Environment | Worker | Supabase project | Rate-limit namespace |
| --- | --- | --- | --- |
| Primary | `nova-test-api` | `Test` (`kxkjgmbcgwszhsbkalrj`) | `2026122602` |
| Staging | `nova-staging-api` | `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`) | `2026122601` |

Both Workers use the same source modules. Their Supabase URL, rate-limit namespace, and `SUPABASE_ANON_KEY` secret are configured independently. The legacy `test-api` Worker is not part of NOVA and must not be changed.

## API contract

All data endpoints are read-only and accept GET. CORS preflight accepts OPTIONS.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Process health only; no database dependency |
| GET | `/api/v1/health` | Versioned process health |
| GET | `/api/v1/ready` | Checks Supabase Data API readiness |
| GET | `/api/v1/catalog/products?page=0&pageSize=24` | Published products with pagination; optional `q`, `brand`, `category` |
| GET | `/api/v1/catalog/products/:slug` | One published product and verified media |
| GET | `/api/v1/catalog/brands` | Active brands |
| GET | `/api/v1/catalog/categories` | Active categories |
| GET | `/api/v1/catalog/devices` | Device model catalog |

Successful responses use `{ data, meta }`; errors use `{ error: { code, message, requestId } }`. The API assigns a request ID and includes it in `x-request-id`.

The Worker normalizes Persian/Arabic character variants and Persian/Arabic digits in search input. Product media is queried only with `verification_status=verified`; the RLS policy additionally requires the related product to be published. Media URLs must be HTTPS and must not contain embedded credentials.

## Access and security model

- The Worker uses only the Supabase anon/publishable key. Never add a service-role or secret key to the Worker or frontend.
- Each Worker has its own `SUPABASE_ANON_KEY` secret and its own rate-limit namespace.
- The allowed browser origin is the GitHub Pages origin `https://pixelvawebdesign-collab.github.io`.
- Rate limiting is configured at 120 requests per 60 seconds per client IP key. Cloudflare documents this limit as approximate and location-scoped.
- The API currently exposes catalog reads only. Authentication, cart persistence, checkout, orders, inventory mutations and admin operations belong to later phases.
- An empty response is expected while the Supabase catalog is empty; it is not seeded with fake products.

## Deploying from this repository

Use Wrangler from the repository root and keep the two environments separate:

```bash
npx wrangler deploy --config infra/cloudflare/nova-test-api/wrangler.jsonc
npx wrangler deploy --config infra/cloudflare/nova-staging-api/wrangler.jsonc
```

The `SUPABASE_ANON_KEY` value is intentionally absent from both config files. It must remain a Cloudflare secret. If a new Worker/environment is provisioned, set it interactively with Wrangler's `secret put` command for that exact config. Never put the key in Git, a plain-text variable, or a frontend `NEXT_PUBLIC_*` variable.

## Smoke tests

The repository's `npm test` command includes `scripts/nova-worker.test.mjs`. For live checks after deployment, run:

```bash
for base in \
  https://nova-test-api.pixelva-web-design.workers.dev \
  https://nova-staging-api.pixelva-web-design.workers.dev
do
  for path in /health /api/v1/health /api/v1/ready \
    /api/v1/catalog/products /api/v1/catalog/brands \
    /api/v1/catalog/categories /api/v1/catalog/devices
  do
    printf '%s %s ' "$base" "$path"
    curl -sS -o /dev/null -w '%{http_code}\n' "$base$path"
  done
done
```

Expected results: health/readiness and catalog collection routes return 200 when their dependencies are available; empty collections are valid. Unknown paths return 404, invalid query parameters return 400, unsupported methods return 405, rate limiting returns 429, and upstream dependency failures return a generic 502.

## Deferred to later phases

- Phase 3: frontend API client, typed response models, loading/error/empty states, and controlled rollout.
- Phase 4: Supabase Auth and user-scoped operations with RLS-backed authorization.
- Phase 5: storage migration/media audit, backup ACL and object recovery, observability privacy/cost review, deployment secrets and production controls.
- Phase 6: end-to-end, negative, security, accessibility and regression audits.
