# NOVA Stage 2 — Worker API runtime

Status: Worker deployed to isolated Staging and live smoke-tested. PR #65 remains open until the complete repository CI run passes; this is not a production deployment.

## Staging target

- Worker: `nova-staging-api`
- Supabase project: `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`, `eu-west-1`)
- Public API base: `https://nova-staging-api.pixelva-web-design.workers.dev/api/v1`
- Allowed browser origin: `https://pixelvawebdesign-collab.github.io`
- The existing `test-api` Worker is a separate legacy/development deployment and must not be overwritten.

## Runtime routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Backward-compatible liveness response |
| GET | `/api/v1/health` | API liveness |
| GET | `/api/v1/ready` | Checks Supabase Data API connectivity without disclosing configuration |
| GET | `/api/v1/catalog/products` | Published products with bounded pagination and verified HTTPS media |
| GET | `/api/v1/catalog/products/:slug` | Published product detail |
| GET | `/api/v1/catalog/brands` | Active brands |
| GET | `/api/v1/catalog/categories` | Active categories |
| GET | `/api/v1/catalog/devices` | Device model lookup |

All routes are read-only. The Worker uses only the Staging project's publishable/anon API key; no service-role or secret key is used. PostgreSQL grants and RLS remain the authorization boundary. Unpublished products, unverified media and private commerce tables are not exposed.

## Request controls

- Exact-origin CORS allow-list; no wildcard or credentialed CORS.
- GET/OPTIONS only, bounded query parameters and pagination, eight-second upstream timeout.
- Cloudflare Rate Limiting binding: 120 requests per IP key per 60 seconds.
- Stable Persian error messages, request IDs, no-store for health/errors, short public catalog cache.
- Logs include request ID and upstream status only; no request body, API key, authorization header, email or customer data.
- Readiness reports only ready/unavailable; it never returns project, host, schema or secret details.

The Cloudflare simple rate limiter is an abuse-control layer, not a transactional quota or globally exact counter. Apply account-level WAF controls if stronger global enforcement is needed.

## Authentication and storage boundaries

The API phase establishes a Supabase Auth token-verification helper for future protected routes. Public catalog endpoints do not require a customer session. Authorization decisions must not trust user-editable user_metadata; role authorization will use server-controlled app_metadata/database role records and explicit ownership checks.

The media adapter exposes only verified HTTPS source URLs. The existing public Supabase Storage bucket has an irregular name and was not reviewed for contents; it is deliberately not used. Cloudflare R2 is not enabled. Upload, delete, signed URL and object proxy operations remain disabled until a separate Staging bucket and its policies are reviewed. No bucket was created, renamed, or modified.

## Live Staging verification (2026-12-26)\n\n- Worker deployment created and active; worker-specific CI passed before deployment.\n- `GET /health`: HTTP 200.\n- `GET /api/v1/ready`: HTTP 200; Supabase Data API connectivity verified.\n- Products, brands, categories and device lookups: HTTP 200 with empty arrays; no fake catalog records exist.\n- Approved storefront origin receives the exact CORS allow-origin header; an unapproved origin receives HTTP 403 with no allow-origin header.\n- Approved preflight receives HTTP 204 and `GET, OPTIONS` methods.\n- The existing `test-api` Worker and development Supabase project were not modified.\n\n## Required Staging bindings

- `SUPABASE_URL`: non-secret project URL in Wrangler vars.
- `ALLOWED_ORIGINS`: exact comma-separated origins in Wrangler vars.
- `SUPABASE_ANON_KEY`: Staging publishable/legacy anon key stored as a Cloudflare Worker secret binding. Never use `service_role` or `sb_secret_*`.

Do not configure the frontend to call the API until Staging health, readiness, CORS, rate limiting, catalog responses and browser E2E checks pass. The frontend remains in demo/mock mode.

## Validation

Run `npm ci --ignore-scripts`, `npm run build` and `npm test` from `workers/api`. CI runs the same commands on PRs touching this directory. Deployment is a separate gated operation and must be smoke-tested against Staging after CI passes.
