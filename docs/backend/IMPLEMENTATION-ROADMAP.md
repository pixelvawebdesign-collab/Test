# NOVA backend implementation roadmap

This roadmap groups the backend into five delivery stages. The current work is Stage 1 only.

## Stage 1 — Secure infrastructure and data foundation

Includes audit, architecture, PostgreSQL domain model, migration reconciliation, constraints/indexes, RLS, Persian search normalization, and development/staging/production separation.

Exit gate:
- [ ] Audit and architecture documents reviewed.
- [ ] Existing Supabase migration history is represented in Git.
- [ ] Full schema migration applies to isolated PostgreSQL 17.
- [ ] RLS and grant tests pass for anonymous, authenticated and owner contexts.
- [ ] Persian normalization/search tests pass.
- [ ] No fake catalog, price or inventory data.
- [ ] Environment boundaries and quota limitations documented.
- [ ] PR checks pass and owner approves merge.
- [ ] Staging database is available before any remote migration is applied.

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
