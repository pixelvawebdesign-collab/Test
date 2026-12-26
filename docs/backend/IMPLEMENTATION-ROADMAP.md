# NOVA backend implementation roadmap

This roadmap groups the backend into five delivery stages. Stage 1 implementation is on its final verification gate; Stage 2 has not started.

## Stage 1 — Secure infrastructure and data foundation

Includes audit, architecture, PostgreSQL domain model, migration reconciliation, constraints/indexes, RLS, Persian search normalization, and development/staging/production separation.

Exit gate:
- [x] Audit and architecture documents updated with the verified Staging topology.
- [x] Existing Supabase migration history is represented in Git.
- [x] Full schema migration applied to isolated Supabase PostgreSQL 17 Staging; disposable PostgreSQL 17 CI rerun is pending.
- [x] Staging RLS and least-privilege grants verified; owner-context behavioral tests run against disposable PostgreSQL CI fixtures.
- [x] Persian/Arabic character and digit normalization verified on Staging; search indexes present.
- [x] No fake catalog, price or inventory data seeded.
- [x] Development/Staging/Production boundaries and Free-plan project limit documented.
- [ ] All PR checks pass and owner approves merge.
- [x] Staging database provisioned before migrations; only the isolated Staging project was changed.

## Stage 2 — API runtime and catalog

Cloudflare Worker API v1, request validation, CORS, rate limiting, health/readiness, catalog read/admin APIs, compatibility evidence workflows, storage adapter and Supabase Auth integration.

## Stage 3 — Commerce engine

Addresses, authoritative carts, SKU inventory and reservations, integer-Toman pricing, discounts, shipping calculation, order snapshots, payment-provider adapters, server-side verification, reconciliation and refunds.

## Stage 4 — Administration and operations

Role-based admin services, dashboard endpoints, catalog/inventory/order management, audit logs, notifications, monitoring, alerts, backups, restore drills and incident procedures.

## Stage 5 — Frontend integration and launch

Incremental frontend API adapters, demo fallback, contract/integration/E2E/security/performance testing, staging validation, production approval and final launch gate.

## Delivery discipline

Every stage uses a dedicated feature branch and pull request. Never merge with failed required checks. A successful build alone is not proof of functional or security correctness. No live payment credentials or customer checkout before the production launch gate is satisfied.
