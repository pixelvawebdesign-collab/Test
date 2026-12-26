# NOVA infrastructure audit

Audit date: 2026-12-26  
Repository: `pixelvawebdesign-collab/Test`  
Branch baseline: `main`  
Scope: Supabase primary/Staging topology, Worker separation and repository state.

## Executive summary

Both Supabase projects belong to NOVA. `Test` is the primary development/integration database and is connected to the GitHub repository. `NOVA-Staging` is the isolated pre-release validation database. Both are `ACTIVE_HEALTHY`, PostgreSQL 17, region `eu-west-1`, with 42 public tables, RLS enabled on all 42, and five migration records. The same additive commerce and security-hardening migrations have been applied to both projects without resetting either database.

Cloudflare has dedicated Workers for both NOVA environments: `nova-staging-api` for NOVA-Staging and primary `nova-test-api` for Test. The primary Worker is deployed and live-smoke-tested: health/readiness and all four catalog collection routes returned HTTP 200; approved CORS preflight returned 204; an unapproved Origin returned 403; invalid route/method/pagination returned 404/405/400; and a bounded sequential burst observed HTTP 429 from the configured rate limiter. Catalog responses are correctly empty because the primary database currently contains zero products, active brands, active categories, device models and verified media. The older `test-api` Worker is a legacy resource and remains untouched. Public catalog API credentials are publishable/anon keys only; no service-role key belongs in a public Worker. Production resources are not provisioned.

The existing Supabase Storage bucket is named `product-media P` and is public. It must not be renamed, deleted, duplicated or have its visibility changed until its objects and intended access are reviewed. Cloudflare R2 is not enabled. No real catalog, price, inventory, customer or order data has been seeded.

## Verified resource inventory

| System | Resource | Observed state | Notes |
|---|---|---|---|
| GitHub | `pixelvawebdesign-collab/Test` | Public, default branch `main`, read/write connection | Preserve static export under `/Test` |
| Supabase | Project `Test` | `ACTIVE_HEALTHY` | Primary NOVA database; ref `kxkjgmbcgwszhsbkalrj`, `eu-west-1`, PostgreSQL 17 |
| Supabase | Project `NOVA-Staging` | `ACTIVE_HEALTHY` | Staging database; ref `gdmhqcwbhgvakerbjfvi`, `eu-west-1`, PostgreSQL 17 |
| Supabase | Both public schemas | 42 tables each | Full catalog and commerce foundation |
| Supabase | Both migration histories | Five records each | Catalog core, security baseline, catalog visibility, commerce foundation, phase-1 hardening |
| Supabase | Both RLS states | Enabled on all 42 public tables | 22 tables have explicit policies; 20 internal/privileged tables intentionally default-deny |
| Supabase Storage | Bucket `product-media P` | Exists, public, 5 MiB limit | Legacy bucket; no rename/visibility changes approved |
| Cloudflare | Worker `nova-staging-api` | Deployed | Bound to NOVA-Staging URL, publishable key secret, exact Pages origin and independent rate limiter |
| Cloudflare | Worker `nova-test-api` | Deployed and live-smoke-tested | Bound only to Test URL, anon secret, exact Pages origin and independent rate limiter; logs/traces enabled |
| Cloudflare | Worker `test-api` | Legacy Worker remains deployed | Do not overwrite or use for NOVA primary |
| Cloudflare | R2 | Not enabled | Storage migration remains blocked pending owner action |

## Environment matrix

| Capability | Primary Development / Integration | Staging | Production |
|---|---|---|---|
| Database | Supabase `Test` | Supabase `NOVA-Staging` | Separate approved project (not created) |
| Worker | `nova-test-api` | `nova-staging-api` | Not created |
| Data | Development records; no fabricated seed data | Synthetic/anonymized validation data only | Real customer data only after launch gate |
| Storage | Legacy bucket is not used by current Worker adapter | Separate storage target not provisioned | Approved production bucket not provisioned |
| Payments | No live credentials | Provider sandbox only | Explicit owner approval required |

## Security and operational constraints

- Public Worker catalog routes use only the project's publishable/anon key and Supabase RLS.
- Never put a service-role/secret key in frontend code or public catalog Worker bindings.
- Keep Test and Staging URLs, keys, rate-limit namespaces and data isolated.
- The old `test-api` Worker currently has a privileged secret binding; it is not the NOVA API and must not be copied to either new Worker.
- Do not print or commit secret values.
- Do not create a third Supabase project; the Free organization allowance is already occupied by Test and NOVA-Staging.
- R2 remains disabled; do not claim object storage separation is complete.

## Audit limitations and remaining gates

- The existing legacy bucket contents and intended public-read requirements have not been reviewed.
- R2 inventory is unavailable because R2 is not enabled.
- Actual current quota consumption and backup-retention settings need dashboard review.
- No production database restore test was performed.
- Runtime user-ownership behavior remains to be tested with real Auth users before protected commerce APIs.
- Live primary Worker smoke tests completed on 2026-12-26. The API contract is validated, but catalog content remains empty until reviewed real catalog records and verified media are added.

