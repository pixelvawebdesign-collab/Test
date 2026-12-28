# NOVA infrastructure and backend status audit

Audit date: 2026-12-28  
Repository: `pixelvawebdesign-collab/Test`  
Branch baseline: `main`  
Scope: Supabase primary/Staging metadata and advisors, backend migrations/tables, merged GitHub implementation and current operational gaps.

## Executive summary

NOVA has progressed beyond the original infrastructure and read-only catalog stages. The repository now includes shared Cloudflare Worker runtime code, public catalog APIs, email/password authentication, user-scoped profile/address/cart/order APIs, guest-cart merge, guarded transactional checkout and a Bunny digital-products provider/admin slice.

Both Supabase projects are `ACTIVE_HEALTHY`, PostgreSQL 17, region `eu-west-1`. Live project metadata reports 15 applied migrations and 47 public tables in each project, with RLS enabled on every public table. Supabase security, performance and health advisor checks returned no issues at audit time. These checks do not replace application-level penetration tests or recovery drills.

The implementation is **not production-commerce ready**. Product, media, brand, category, device, cart, inventory, order and digital product tables are empty in both environments. Checkout correctly fails closed until active server-side prices, inventory and shipping rates exist. No payment provider is configured; orders remain `pending_payment`. The primary admin account is now email-confirmed and assigned the least-privilege `catalog_manager` role; the authorization function returns true for that account. The Staging Auth project still has no test users. SMTP delivery and the Supabase Auth redirect allow-list remain unverified/unconfigured through available project tools, alongside media storage review, backup/restore, general admin operations and end-to-end staging verification.

## Verified Supabase state (2026-12-28)

| Property | Primary Test | NOVA-Staging |
|---|---|---|
| Project ref | `kxkjgmbcgwszhsbkalrj` | `gdmhqcwbhgvakerbjfvi` |
| Status | ACTIVE_HEALTHY | ACTIVE_HEALTHY |
| Region | eu-west-1 | eu-west-1 |
| PostgreSQL | 17 | 17 |
| Applied migrations | 15 | 15 |
| Public tables | 47 | 47 |
| Public tables with RLS | 47 | 47 |
| Security advisor | No issues | No issues |
| Performance advisor | No issues | No issues |
| Health advisor | No issues | No issues |

Core catalog, customer, commerce and digital-product tables exist in both projects. At audit time, the following operational tables had zero rows in both: products, product_media, device_models, accessory_compatibility, brands, categories, product_variants, profiles, addresses, carts, cart_items, inventory, stock_reservations, product_prices, orders, order_items, payments, digital_products, digital_provider_products and digital_orders. Primary admin role, permission and role-permission seed tables contain their baseline records. Zero rows in these tables means schema is present, not that the feature is configured or operational.

## Verified Auth/admin bootstrap and live Worker checks

- Primary Auth user registration was found and email confirmation is present; the account has one `catalog_manager` role mapping. No `administrator` or `super_administrator` role was granted.
- The `public.is_digital_admin()` authorization function returns `true` for the verified primary admin user under that user's UUID claim.
- The NOVA primary and Staging Workers both return `ok` for `/health` and `/api/v1/health`, and `ready` for `/api/v1/ready`.
- The static GitHub Pages callback route `/Test/auth/callback/` is deployed and renders the expected no-token state when opened without an email token.
- The Staging Auth project currently contains no users; a separate staging account is required for end-to-end Auth tests.
- SMTP and Supabase Auth Redirect URLs could not be inspected or changed through the connected Supabase project tools; successful live email delivery is not claimed.

## Verified repository implementation

Merged work includes:
- PR #68: shared Worker source of truth and separate primary/staging configurations.
- PR #69: typed frontend catalog API integration with production Worker origin.
- PR #70: Phase 4 Auth, account, addresses, orders and server-authoritative checkout foundations.
- PR #71–#74: Bunny provider/digital storefront/admin implementation and digital RLS hardening.
- PR #75–#77: account entry, checkout login gate and cart persistence/synchronization work.
- PR #78: deterministic local fixture use for PR browser tests, followed by a production API-enabled Pages build on main.

The above are merged code changes; they do not prove all dashboard configuration, real user journeys or payment flows have been completed.

## Resource inventory

| System | Resource | Observed state | Notes |
|---|---|---|---|
| GitHub | `pixelvawebdesign-collab/Test` | Public, default branch `main` | Preserve static export and `/Test` base path |
| Supabase | `Test` | ACTIVE_HEALTHY | Primary/integration database |
| Supabase | `NOVA-Staging` | ACTIVE_HEALTHY | Isolated pre-release validation database |
| Cloudflare | `nova-test-api` | Dedicated NOVA Worker | Targets primary Test project |
| Cloudflare | `nova-staging-api` | Dedicated NOVA Worker | Targets NOVA-Staging |
| Cloudflare | `test-api` | Legacy Worker | Not part of NOVA; leave untouched |
| Supabase Storage | `product-media P` | Legacy public bucket, 5 MiB limit | Contents/access intent not reviewed; do not rename/change visibility |
| Cloudflare R2 | — | Not enabled | No claim of isolated R2 storage readiness |

## Security and operational boundaries

- Primary and Staging URLs, keys, rate-limit namespaces and data remain separate.
- Public Worker catalog routes use only the project's publishable/anon key and RLS.
- Protected account routes validate the bearer token and forward the user's JWT to PostgREST.
- Admin authorization must use server-controlled role records; do not grant roles from user-editable metadata.
- Do not print or commit secret values. Never expose a service-role key in browser code.
- The legacy public Storage bucket was not reviewed and is not approved as the new NOVA media-storage design.
- No live payment credentials or real payment processing are configured.
- Bunny supplier order creation must remain disabled until payment verification, idempotent fulfillment, encrypted delivery storage and failure/refund handling are complete.

## Remaining audit gates

1. Configure and test SMTP, confirmation/recovery templates and Auth redirect allow-list in both Supabase projects.
2. Add reviewed real catalog and verified media records; stage synthetic test fixtures separately.
3. Configure server-side price, inventory, shipping and reservation data.
4. Run account/cart/checkout end-to-end tests against staging with real test accounts.
5. Choose a payment provider and complete sandbox callbacks/webhook signature validation, reconciliation and refund tests.
6. Review Storage objects and access rules; approve a dedicated media target before enabling writes.
7. Perform backup-retention review and an isolated restore drill.
8. Complete general admin, notifications, monitoring, alerts and incident runbooks.
9. Verify latest GitHub Actions and Pages deployment after main merges; deployment status is a separate check from PR merge status.

## Audit limitations

This audit verifies GitHub merged PR metadata, Supabase project/migration/table/RLS state and Supabase advisor responses. It does not claim that SMTP delivery, live user ownership journeys, media uploads, payment callbacks, backup restoration or production incident procedures have been exercised.