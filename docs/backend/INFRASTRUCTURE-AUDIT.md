# NOVA infrastructure audit

Audit date: 2026-12-25  
Repository: `pixelvawebdesign-collab/Test`  
Branch reviewed: `main`  
Scope: read-only audit of connected GitHub, Supabase and Cloudflare resources. No production resource was created, deleted, renamed or modified during this audit.

## Executive summary

The repository and connected Supabase project exist and are accessible. The Supabase project is active and healthy, and the Cloudflare Worker `test-api` is deployed. The backend is not production-ready: the database contains only the initial four-table catalog, the repository did not contain two migrations recorded by Supabase, no isolated staging environment was verified, and Cloudflare R2 is not enabled for the account. The existing Supabase Storage bucket is named `product-media P` and is public; it is not the expected `product_media` name and must not be renamed or deleted without ownership and object-impact review.

## Verified resource inventory

| System | Resource | Observed state | Notes |
|---|---|---|---|
| GitHub | `pixelvawebdesign-collab/Test` | Public, default branch `main`, read/write connection | Existing frontend repository; preserve static export |
| GitHub | `workers/api/` | Present | Minimal Worker package, source and Wrangler config |
| GitHub | `infra/` | Present | Local PostgreSQL Compose and one checked-in migration on main |
| GitHub | `.github/workflows/` | CI, CodeQL, infrastructure config and secret scan | Existing frontend CI must remain independent |
| Supabase | Project `Test` | `ACTIVE_HEALTHY` | Project ref `kxkjgmbcgwszhsbkalrj`, region `eu-west-1`, PostgreSQL 17 |
| Supabase | Public commerce schema | Four tables | products, product_media, device_models, accessory_compatibility |
| Supabase | Migration history | Three entries | 0001_catalog_core, 0002_security_baseline, 0003_catalog_visibility_and_indexes |
| Supabase | RLS | Enabled on all four public commerce tables | Public read policies are restricted to published products, verified media and verified compatibility |
| Supabase Storage | Bucket `product-media P` | Exists, public, 5 MiB limit | JPEG, PNG, WebP and AVIF allowlist; no object policies were returned for storage.objects |
| Cloudflare | Worker `test-api` | Deployed | workers.dev enabled; observability logs enabled; traces disabled |
| Cloudflare | R2 | Not enabled | Account API returned the explicit instruction to enable R2 in the Dashboard; no R2 bucket inventory could be read |

## Findings and remediation

### F-01 — Migration history drift (high)

Supabase records three migrations, but `main` contained only `infra/migrations/0001_catalog_core.sql`. The two missing SQL bodies were recovered read-only from Supabase's migration history and are being restored to version control as migrations 0002 and 0003. Do not reset or replay the live database. New migrations must be additive and tested on an isolated PostgreSQL instance before any remote application.

### F-02 — Storage bucket naming and exposure (high)

The actual Supabase Storage bucket is `product-media P`, not `product_media`, and is public. Public means object reads can be served without an authenticated Storage policy; the audit found no explicit policies on `storage.objects`. Do not create a duplicate bucket, rename this bucket, or change its visibility until the owner confirms the existing bucket's contents and intended public-read requirement. Restrict uploads through a server-authorized flow in the later media phase. Cloudflare R2 is currently unavailable because it is not enabled on the account.

### F-03 — Staging and production isolation (high)

Only the Supabase project `Test` was verified. No separate staging or production Supabase project was discovered in the connected project list. No staging Worker was verified. The current project must be treated as a development/integration resource until separate environments, secrets, data and deployment approvals are established.

### F-04 — Worker is a foundation placeholder (medium)

The deployed `test-api` returns a simple health response and a generic ready response. It has no database connection or application routes. Its current deployed configuration has workers.dev enabled and no verified Supabase binding. Do not treat the current Worker as a production API.

### F-05 — Catalog-only schema (medium)

Only four commerce tables exist. The remaining catalog relationships, customer, inventory, pricing, cart, shipping, order, payment, admin, audit and notification domains are not yet present. No business records were returned in the four existing tables; do not seed fabricated catalog or inventory data.

### F-06 — Existing database security baseline (positive)

All four current public commerce tables have RLS enabled. Public SELECT policies expose published products, verified media for published products, device models, and verified compatibility for published products. Anonymous and authenticated table grants are SELECT-only; service_role has server-side privileges. The callable permission on `public.rls_auto_enable()` is revoked for public roles. The function itself is SECURITY DEFINER, so it must remain non-callable by browser roles and be re-reviewed if changed.

### F-07 — Plan and quota evidence (open)

The connected project metadata confirms PostgreSQL 17 and region, but does not expose a reliable plan/quota breakdown in this audit response. Do not infer a plan or quota from project metadata. Confirm current database size, connection limits, storage, backup retention, branching and compute limits in the Supabase Dashboard before selecting production topology.

## Environment matrix

| Capability | Development | Staging | Production |
|---|---|---|---|
| Git branch | feature branches | protected release candidate | protected `main` |
| Database | local disposable PostgreSQL 17 | separate isolated Supabase project/branch after quota approval | separate approved Supabase project |
| Data | synthetic fixtures only | synthetic/anonymized test data | real customer data only after launch gate |
| Worker | local Wrangler | separate staging Worker and secrets | production Worker and secrets |
| Storage | local/test bucket | separate non-production bucket | approved production bucket |
| Payments | no live credentials | provider sandbox | only explicitly approved merchant credentials |
| Deploy | CI only | gated automatic/manual deploy | owner approval required |

## Secret handling

Only variable and binding names may appear in documentation. Secret values, access tokens, database passwords, signing keys and merchant credentials were not requested, copied or printed. Do not commit any secret to GitHub or expose privileged values through `NEXT_PUBLIC_*`.

## Plan and quota findings

The connected Supabase organization reports the **Free** plan. The published Free-plan limits currently include two projects per organization, 500 MB database size per project, 1 GB Storage, 5 GB uncached and 5 GB cached egress, and 500,000 Edge Function invocations. These are plan ceilings, not measured current usage. Supabase Preview Branches incur variable usage charges (including compute) and are not covered by the Spend Cap; no branch was created. Keep CI validation on disposable PostgreSQL and do not create a persistent staging project/branch until the owner reviews current usage and explicitly approves any additional resource or potential charge. References: [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase), [Branching usage](https://supabase.com/docs/guides/platform/manage-your-usage/branching).

## Audit limitations

- R2 inventory could not be queried because R2 is not enabled for the account.
- Actual current quota consumption and backup-retention settings were not available from the connected project metadata.
- No production database restore test was performed.
- No live data was modified.
- A deployed Worker architecture diagram was inspected; configuration visibility is not proof of request traffic or application correctness.

## Exit criteria

- [x] GitHub repository and default branch verified.
- [x] Supabase project identity, region, PostgreSQL version and health verified.
- [x] Current commerce tables, RLS state, public policies and grants inspected.
- [x] Migration history compared with repository files.
- [x] Supabase Storage bucket metadata inspected.
- [x] Cloudflare Worker deployment inspected.
- [x] R2 enablement gap identified.
- [ ] Staging and production resource isolation provisioned after quota/cost review.
- [ ] Backup and restore tested in an isolated environment.
