# NOVA backend implementation roadmap

Last verified: 2026-12-28 (admin bootstrap and live Worker smoke checks)  
Repository: `pixelvawebdesign-collab/Test`  
Branch baseline: `main` (commit `c996c75104481caf3dbd571a57dd4e95a00b0af6` at audit time)

This roadmap reflects merged repository work and live Supabase project metadata checked on 2026-12-28. A merged implementation is not automatically equivalent to production readiness; operational setup and end-to-end verification are tracked separately.

## Current environment state

| Environment | Supabase | Cloudflare Worker | State |
|---|---|---|---|
| Primary / integration | `Test` (`kxkjgmbcgwszhsbkalrj`) | `nova-test-api` | Supabase ACTIVE_HEALTHY; Worker is the production Pages API target, not a separately approved production environment |
| Staging | `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`) | `nova-staging-api` | Supabase ACTIVE_HEALTHY; isolated pre-release environment |

Both Supabase projects are PostgreSQL 17 in `eu-west-1`. Each currently reports 15 applied migrations, 47 public tables, and RLS enabled on all 47 tables. The latest primary security advisor reports informational RLS-without-policy findings on restricted internal tables and a warning that leaked-password protection is disabled; these remain review items. Core catalog, customer, commerce and digital-product tables exist, but product/catalog/order/customer operational data is not populated. Both projects currently have zero rows in product, media, brand, category, device, cart, order, inventory and digital product tables; the primary admin role/permission seed tables contain their baseline records.

## Stage 1 — Secure infrastructure and data foundation

Status: **Implemented; backup/restore exercise remains open.**

- [x] Architecture and environment topology documented.
- [x] Migration history represented in Git and applied to primary and staging.
- [x] Primary and staging projects are ACTIVE_HEALTHY.
- [x] Both projects have 47 public tables and RLS enabled on all 47.
- [x] Both projects have 15 migration records.
- [x] Security, performance and health advisor checks report no issues.
- [x] No fake catalog, price, inventory or order data seeded.
- [x] Development/integration and staging boundaries documented.
- [ ] Verify backup retention and perform an isolated restore drill.
- [ ] Review the legacy public Storage bucket and decide a separately approved media-storage design; do not rename or change it without inventory and access review.

Exit gate: migration parity, RLS/security checks and a tested recovery procedure.

## Stage 2 — API runtime and catalog

Status: **Core Worker and frontend catalog integration implemented; catalog data and media operations remain incomplete.**

- [x] Primary and staging NOVA Workers deployed with separate Supabase targets, secrets and rate-limit namespaces.
- [x] Shared Worker source of truth and environment-specific Wrangler configs merged (PR #68).
- [x] Public catalog API for products, product detail, brands, categories and device models.
- [x] Request validation, CORS allow-list, rate limiting, health/readiness and error/request-ID handling.
- [x] Typed frontend catalog API adapter connected to the primary Worker in production Pages builds (PR #69).\n- [x] Homepage product, category and brand sections now read from the same live catalog API instead of hard-coded local product fixtures (PR #84).\n- [x] Primary catalog draft administration schema, permission mapping, and audit trigger applied to the primary Supabase project (PR #82 / migration `primary_catalog_admin`).
- [x] No service-role key or Supabase secret exposed to the browser.
- [ ] Add reviewed, genuine catalog records and verified media; current live catalog is empty. Live API smoke check on 2026-12-28 returned HTTP 200 but zero products, brands, categories and device models.
- [ ] Complete controlled Storage upload/delete and admin media workflows after storage target and policies are approved.
- [ ] Re-run live contract and browser checks against populated staging data.

## Stage 3 — Commerce engine

Status: **Core customer and checkout foundations implemented; primary email confirmation and sign-in have now been exercised successfully by the owner. Operational commerce is not launch-ready.**

- [x] Email/password Auth routes: signup, login, refresh, recovery, logout, current user and password change.
- [x] Profile and delivery-address operations, including default-address selection.
- [x] User-scoped account cart APIs and order-history/detail APIs.
- [x] Guest cart merge with idempotency and atomic database upsert.
- [x] Server-authoritative checkout validates address, active server-side prices, stock and shipping configuration.
- [x] Transactional order creation, order snapshots, 15-minute stock reservation and idempotency controls.
- [x] Checkout fails closed when required prices, stock or shipping configuration is missing.
- [x] Primary account: confirmation email was received, the owner completed the confirmation flow and signed in successfully; Supabase records a confirmed email and a recent successful sign-in. This verifies the primary confirmation-and-login path, not password recovery or every redirect/error case.
- [ ] Verify primary password-recovery email and reset flow, plus review the primary Auth redirect allow-list and email templates. Staging Auth testing is deferred and is not a blocker for the next primary-project work.
- [ ] Populate verified product/variant data, Toman prices, inventory and shipping rates.
- [ ] Select and integrate an Iranian payment provider; implement server-side payment creation, signed webhook/callback verification, idempotency, reconciliation, refund and failure handling.
- [ ] Perform end-to-end tests with real test accounts and synthetic staging catalog/stock/shipping data.

Orders remain `pending_payment`; no live payment gateway or real charge is configured. Do not describe checkout as live.

## Stage 4 — Administration and operations

Status: **RBAC foundation and digital-provider admin slice implemented; general store operations remain incomplete.**

- [x] Seeded admin roles, permissions and role-permission mappings.
- [x] Server-side admin authorization foundations and audit-log schema.
- [x] Bunny digital provider integration, protected admin API and digital product review/publication flow.
- [x] Digital products default to unpublished and resale-unapproved; public visibility requires explicit approval and a valid price.
- [x] Bootstrap the registered, email-confirmed primary NOVA admin account with least-privilege `catalog_manager`; verified through the role mapping and `public.is_digital_admin()` authorization function. No super-administrator role granted.
- [ ] Staging admin account and end-to-end testing are deferred by the project owner; they are not in the immediate primary-project delivery scope.
- [x] Repository code for primary physical catalog draft administration (list/create/edit/archive), RBAC and audit events merged (PR #82); the primary Worker was deployed as version 8 on 2026-12-28 with both existing secret bindings preserved; unauthenticated live requests return 401.\n- [ ] Complete general catalog publication review, media, pricing, inventory, order, shipment and refund admin workflows.
- [ ] Implement and verify operational audit-log events, notification delivery, monitoring and alerts.
- [ ] Document incident response, backup/restore and operational runbooks.
- [ ] Verify the Bunny API key rotation and staging/primary secret separation; do not copy the exposed historical key.

## Stage 5 — Frontend integration and launch

Status: **Primary account confirmation and sign-in have been exercised; production catalog, commerce operations and launch gates remain open.**

- [x] Static GitHub Pages frontend remains compatible with base path `/Test`.
- [x] Public product index uses the primary Worker in production builds; PR/local builds use deterministic fixtures for test isolation.\n- [x] Homepage now uses live primary Worker API data rather than static product records (PR #84; Pages deployment follows its successful merge).
- [x] Signup/login entry points and authenticated checkout redirect implemented.
- [x] Cart persistence and guest-to-account synchronization implemented.
- [x] CI includes lint, typecheck, static build, unit/component tests, Playwright/axe and Storybook.
- [ ] Confirm latest main-branch CI and GitHub Pages deployment are successful after the latest merge.
- [x] Verify primary and Staging Worker `/api/v1/health` and `/api/v1/ready` endpoints; verify the static `/Test/auth/callback` route is deployed.
- [x] Primary confirmation email and sign-in were completed by the owner.
- [ ] Validate primary cart persistence/merge and guarded checkout with the owner account; no real payment may be attempted.
- [ ] Validate populated catalog, verified images, price/inventory/shipping consistency and payment sandbox.
- [ ] Complete security, accessibility, performance and recovery checks.
- [ ] Obtain explicit production approval before real customer data or live payment credentials are enabled.

## Immediate next work — primary project first (ordered)

1. Complete primary account recovery verification and inspect the primary Auth redirect allow-list/templates. The owner has already received the confirmation email, confirmed the account and signed in; Staging is intentionally deferred.
2. [In progress] Primary physical catalog administration: authenticated catalog-manager product draft creation/list/edit/archive, source URL provenance, least-privilege RBAC and audit events. Public routes remain read-only; publication is deliberately blocked until verified media, pricing, inventory and shipping checks are implemented. Brand/category/device CRUD and formal review/publish remain follow-up work.
3. Implement a controlled primary media workflow: approve a storage target and policies, upload/verify/reorder/delete media through authenticated admin APIs, and preserve provenance. Do not use the unreviewed legacy public bucket until its contents and access are audited.
4. Populate the primary catalog only from reviewed, traceable product sources and licensed/verified images. Add exact Toman prices, variants, stock and shipping only when verified; no placeholders or invented availability.
5. Run primary account/cart/order/checkout smoke tests. Checkout must continue to fail closed if price, inventory or shipping prerequisites are missing.
6. Implement an Iranian payment-provider sandbox, signed callbacks/webhooks, idempotency, reconciliation and refund/failure paths before any live-payment setup.
7. Complete production monitoring/alerts and backup/restore drills, then run the launch gate. Staging remains a later optional validation environment and is not the immediate delivery target.

## Delivery discipline

Every repository change uses a dedicated feature branch and pull request. Never merge with failed required checks. A successful build alone is not proof of functional or security correctness. No live payment credentials or customer checkout before the production launch gate is satisfied.