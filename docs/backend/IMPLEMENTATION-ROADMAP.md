# NOVA backend implementation roadmap

The NOVA backend uses two complementary Supabase projects: `Test` is the primary development/integration project connected to the GitHub repository; `NOVA-Staging` is the isolated pre-release validation environment. Both have the five-migration, 42-table foundation.

## Stage 1 — Secure infrastructure and data foundation

Includes audit, architecture, PostgreSQL domain model, migration reconciliation, constraints/indexes, RLS, Persian search normalization, and development/staging separation.

Exit gate:
- [x] Architecture and environment topology documented.
- [x] Existing Supabase migration history represented in Git.
- [x] Full schema applied to both Test and NOVA-Staging.
- [x] Both projects have 42 public tables and RLS enabled on all 42.
- [x] Five migration records verified on both projects.
- [x] Persian/Arabic character and digit normalization and search indexes included.
- [x] No fake catalog, price or inventory data seeded.
- [x] Development, Staging and Production boundaries documented.
- [ ] Backup and restore tested in an isolated environment.

## Stage 2 — API runtime and catalog

Cloudflare Worker API v1, request validation, CORS, rate limiting, health/readiness and public catalog read routes.

- [x] `nova-staging-api` deployed and smoke-tested against NOVA-Staging.
- [x] `nova-test-api` deployed against primary Test and its deployed modules matched the source files on `main`.
- [x] Live smoke tests: `/health`, `/ready`, products, brands, categories and devices all returned HTTP 200.
- [x] CORS verified: approved preflight returned 204 and unapproved Origin returned 403.
- [x] Negative behavior verified: unknown route 404, unsupported method 405 and invalid pagination 400.
- [x] Rate limiter verified with a bounded sequential burst; HTTP 429 observed at the configured threshold.
- [x] Primary Worker configuration and environment documentation merged to `main` (PR #66).
- [ ] Frontend API adapter switched to primary Test only after contract and E2E checks.
- [ ] Storage uploads, Auth-protected routes and admin write APIs remain later work; the current media adapter is read-only.

## Stage 3 — Commerce engine

Addresses, authoritative carts, SKU inventory and reservations, integer-Toman pricing, discounts, shipping calculation, order snapshots, payment-provider adapters, server-side verification, reconciliation and refunds.

## Stage 4 — Administration and operations

Role-based admin services, dashboard endpoints, catalog/inventory/order management, audit logs, notifications, monitoring, alerts, backups, restore drills and incident procedures.

## Stage 5 — Frontend integration and launch

Incremental frontend API adapters, demo fallback, contract/integration/E2E/security/performance testing, staging validation, production approval and final launch gate.

## Delivery discipline

Every repository change uses a dedicated feature branch and pull request. Never merge with failed required checks. A successful build alone is not proof of functional or security correctness. No live payment credentials or customer checkout before the production launch gate is satisfied.
