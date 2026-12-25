# NOVA infrastructure

This folder contains the database foundation for the independent **Test / NOVA** repository. The frontend remains a static Next.js export on GitHub Pages; it must not contain privileged database credentials.

## Hosted Supabase project

- Project: `Test`
- Project ref: `kxkjgmbcgwszhsbkalrj`
- Region: `eu-west-1`
- Project URL: `https://kxkjgmbcgwszhsbkalrj.supabase.co`
- PostgreSQL: 17

The initial hosted database foundation is applied through migrations `0001`–`0003`. Keep future schema changes versioned in `infra/migrations` and apply them to the intended project only.

## Database scope

The initial schema contains:

- `products`: product catalogue records and publication state
- `product_media`: image provenance, verification state and ordering
- `device_models`: exact phone/device model registry
- `accessory_compatibility`: evidence-backed accessory/device compatibility

Customer profiles, carts, orders, checkout, inventory reservations and payments are deliberately deferred until the backend phase.

## Access and security model

- RLS is enabled on every application table in the exposed `public` schema.
- Public and authenticated browser roles have read-only table grants.
- Public catalogue reads are restricted to published products, verified media, and verified compatibility records.
- Device model reference data is readable; browser-side writes are not granted.
- The Cloudflare Worker is the privileged application boundary for future writes. Use a Supabase secret key only as a Cloudflare Worker secret; never put it in a `NEXT_PUBLIC_*` variable, source file, GitHub Pages artifact, or committed `.env`.
- Default privileges for future `public` objects are revoked from API roles so new tables/functions are not exposed accidentally.
- The platform RLS auto-enable event trigger is retained, but its SECURITY DEFINER function is not callable through the public Data API.

Supabase's Data API requires both Postgres grants and RLS policies. Review both whenever a table, view, or function is added.

## Frontend environment

The root `.env.example` documents the public build-time variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_NOVA_API_BASE_URL`

The publishable key is intended for browser use and is not a secret. The service/secret key is never a frontend variable. For GitHub Pages, provide the public values as repository Actions variables/secrets used by the build workflow; Next.js embeds `NEXT_PUBLIC_*` values at build time.

## Worker integration (next backend phase)

The existing Worker at `workers/api` is the server-side API boundary. Before implementing database-backed routes:

1. Configure `SUPABASE_URL` as a Worker variable.
2. Store the Supabase secret key as a Cloudflare Worker secret (for example, `SUPABASE_SECRET_KEY`).
3. Validate request schemas, authentication and authorization in the Worker.
4. Use least-privilege database access and never return privileged credentials to clients.
5. Add integration tests for unauthenticated reads and protected writes.

The Worker is not yet connected to this database; its health route alone does not mean catalogue/auth/order APIs are live.

## Storage

A product-media bucket has not yet been created. Create it through the Supabase Storage API or Dashboard (not by editing internal `storage` tables). Recommended initial policy: public read for approved catalogue images, no anonymous uploads, image MIME types only, and a conservative per-file size limit. Worker-mediated uploads can be added in the backend phase.

## Local PostgreSQL

Requirements: Docker Engine and Docker Compose v2.

Start the local database from the repository root:

```sh
cp .env.example .env
# Keep local-only database credentials in .env.
docker compose --env-file .env -f infra/compose.yaml up -d --wait db
```

The plain local PostgreSQL container applies the portable catalogue schema only:

```sh
docker compose --env-file .env -f infra/compose.yaml exec -T db \
  sh -lc 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < infra/migrations/0001_catalog_core.sql
```

Migrations `0002` and `0003` are Supabase-hosted security migrations: they rely on Supabase roles and the platform's RLS event-trigger function, so do not apply them to the plain PostgreSQL container. For local RLS testing, use the Supabase local development stack.

Check readiness:

```sh
docker compose --env-file .env -f infra/compose.yaml exec db \
  sh -lc 'pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

The Compose port is bound to `127.0.0.1` only. Stop without deleting data using `docker compose --env-file .env -f infra/compose.yaml down`. Adding `-v` intentionally deletes the local database volume.

## Portability and secrets

- PostgreSQL remains the relational database; no vendor-specific SQL dependency is required for the catalogue schema beyond standard Supabase roles/policies.
- Keep production credentials in the selected provider's secret manager.
- Never commit a real `.env`, Supabase secret/service-role key, database password or Cloudflare API token.
