# NOVA infrastructure audit

Audit date: 2026-12-26  
Repository: `pixelvawebdesign-collab/Test`  
Branch reviewed: `backend/phase-1-foundation-clean`  
Scope: infrastructure audit and isolated Staging verification. The existing development project and production resources were not modified.

## Executive summary

The repository, development Supabase project `Test`, and new isolated Supabase project `NOVA-Staging` are active. The complete version-controlled migration chain was applied to Staging: 42 public tables, RLS on all 42, five migration records, Persian search normalization, and explicit least-privilege grants were verified. The development project `Test` was not modified. The backend is not production-ready: the staging Worker and object-storage separation are not configured, R2 is not enabled, and runtime customer-ownership tests remain covered by disposable PostgreSQL CI fixtures rather than real Auth accounts. The existing Supabase Storage bucket is named `product-media P` and is public; it is not the expected `product_media` name and must not be renamed or deleted without ownership and object-impact review.

## Verified resource inventory

| System | Resource | Observed state | Notes |
|---|---|---|---|
| GitHub | `pixelvawebdesign-collab/Test` | Public, default branch `main`, read/write connection | Existing frontend repository; preserve static export |
| GitHub | `workers/api/` | Present | Minimal Worker package, source and Wrangler config |
| GitHub | `infra/` | Present | Local PostgreSQL Compose and one checked-in migration on main |
| GitHub | `.github/workflows/` | CI, CodeQL, infrastructure config and secret scan | Existing frontend CI must remain independent |
| Supabase | Project `Test` | `ACTIVE_HEALTHY` | Project ref `kxkjgmbcgwszhsbkalrj`, region `eu-west-1`, PostgreSQL 17 |
| Supabase | Project `NOVA-Staging` | `ACTIVE_HEALTHY` | Project ref `gdmhqcwbhgvakerbjfvi`, region `eu-west-1`, PostgreSQL 17; isolated from `Test` |\n| Supabase | Staging public schema | 42 tables | Full catalog and commerce foundation; no real catalog/customer/order data seeded |\n| Supabase | Staging migration history | Five records | Base catalog, security baseline, catalog visibility, commerce foundation, phase-1 hardening |\n| Supabase | Staging RLS | Enabled on all 42 public tables | 22 tables have explicit policies; 20 internal/privileged tables intentionally have no browser policies (default deny) |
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
| Database | local disposable PostgreSQL 17 | Supabase `NOVA-Staging` (synthetic data only) | separate approved Supabase project (not created) |
| Data | synthetic fixtures only | synthetic/anonymized test data | real customer data only after launch gate |
| Worker | local Wrangler | not yet provisioned | production Worker and secrets (not created) |
| Storage | local/test bucket | not yet provisioned | approved production bucket (not approved) |
| Payments | no live credentials | provider sandbox | only explicitly approved merchant credentials |
| Deploy | CI only | gated automatic/manual deploy | owner approval required |

## Secret handling

Only variable and binding names may appear in documentation. Secret values, access tokens, database passwords, signing keys and merchant credentials were not requested, copied or printed. Do not commit any secret to GitHub or expose privileged values through `NEXT_PUBLIC_*`.

## Plan and quota findings

The connected Supabase organization reports the **Free** plan. The published Free-plan limits currently include two projects per organization, 500 MB database size per project, 1 GB Storage, 5 GB uncached and 5 GB cached egress, and 500,000 Edge Function invocations. These are plan ceilings, not measured current usage. Supabase Preview Branches incur variable usage charges (including compute) and are not covered by the Spend Cap; none was created. A separate Staging project was created after a $0/month creation quote; the organization now uses its two-project Free-plan allowance. Keep CI validation on disposable PostgreSQL and monitor actual usage; do not create another project or paid branch without explicit approval. References: [Supabase billing and quotas](https://supabase.com/docs/guides/platform/billing-on-supabase), [Branching usage](https://supabase.com/docs/guides/platform/manage-your-usage/branching).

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
- [x] Staging database provisioned and isolated from development; production resources remain intentionally uncreated.\n- [x] Full migration chain applied to Staging and structural/RLS/grant checks verified.
- [ ] Backup and restore tested in an isolated environment.
