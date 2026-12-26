# NOVA backend architecture

Status: target architecture and current environment topology, verified 2026-12-26.

## Principles

- NOVA is independent of Pixelva.
- The GitHub Pages frontend remains a static, independently deployable Next.js export under `/Test`.
- Cloudflare Workers are the public API entry points, with separate Workers for primary Test and NOVA-Staging.
- Supabase PostgreSQL is the relational source of truth.
- Storage is accessed through an adapter; provider selection is pending the R2 enablement and existing-bucket review.
- Domain logic is separate from HTTP handlers and provider adapters.
- Browser clients never hold privileged credentials or determine prices, stock, order state or payment success.
- PostgreSQL uses standard SQL and UUID identifiers for portability.
- Financial values are integer Toman amounts and every API contract identifies `IRR_TOMAN`.
- All timestamps are stored as UTC `timestamptz`; Jalali formatting belongs in presentation code.

## Topology

```mermaid
flowchart TB
  Browser[Customer / Admin Browser]
  Frontend[GitHub Pages - static NOVA frontend]
  TestWorker[Cloudflare Worker - nova-test-api]
  StageWorker[Cloudflare Worker - nova-staging-api]
  TestDB[(Supabase Test - Primary)]
  StageDB[(Supabase NOVA-Staging)]
  Browser --> Frontend
  Frontend -->|Primary API| TestWorker
  TestWorker --> TestDB
  StageWorker --> StageDB
```

## Boundaries

### Frontend

Existing React/Next.js components use typed service contracts. Keep local demo repositories available until each live adapter passes integration and end-to-end checks. Never add Supabase secret keys or payment credentials to the browser.

### Worker API

The Worker validates request shape, origin, authentication, rate limits, payload size and idempotency. It assigns request IDs, emits structured redacted logs and translates domain errors to stable v1 response envelopes. Route handlers orchestrate domain services; they do not contain SQL or provider-specific payment logic.

### Database

- `public`: relational domain tables exposed selectively through explicit grants and RLS.
- `app_private`: internal normalization helpers and database-only implementation details; not an exposed Data API schema.
- Public catalog reads are limited to published products and reviewed media/compatibility.
- Customer-owned rows use `auth.uid()` ownership predicates.
- Inventory, price mutations, payments, admin permissions and audit writes are not available to browser roles.
- Immutable snapshots and event records preserve order/payment history.

### Storage

A storage adapter abstracts Supabase Storage or Cloudflare R2. The existing legacy Supabase Storage bucket is named `product-media P` and is public. Do not rename, delete, duplicate or change its visibility until its contents and intended access are reviewed. R2 is not enabled. The current Worker media adapter is read-only and does not access this legacy bucket.

### Environments

Both Supabase projects belong to NOVA and serve distinct purposes:

| Environment | Supabase | Worker | Purpose |
|---|---|---|---|
| Primary Development / Integration | `Test` (`kxkjgmbcgwszhsbkalrj`, `eu-west-1`) | `nova-test-api` | Main NOVA development target; connected to the GitHub repository and source of primary implementation changes |
| Staging | `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`, `eu-west-1`) | `nova-staging-api` | Independent integration and release-candidate validation before production |

Both databases have the same five-migration foundation, 42 public tables and RLS enabled on all 42 tables. Their data, credentials and rate-limit namespaces remain isolated. The legacy Cloudflare Worker `test-api` is separate and must not be used as the NOVA primary API. Production resources and live payment credentials require owner approval. The organization is at its two-project Free-plan allowance; do not create another Supabase project.

### API endpoints

Both NOVA Workers expose the same versioned read-only API contract:
- `/api/v1/health`
- `/api/v1/ready`
- `/api/v1/catalog/products`
- `/api/v1/catalog/products/{slug}`
- `/api/v1/catalog/brands`
- `/api/v1/catalog/categories`
- `/api/v1/catalog/devices`

The primary Test Worker uses only the Test project URL and its publishable/anon key. Staging uses only NOVA-Staging credentials. No service-role/secret key is used by these public catalog routes.

## Data model domains

Catalog: brands, categories, products, variants, attributes, specifications, product media and media provenance.  
Compatibility: exact device models, accessory compatibility and reviewable evidence.  
Customers: profiles, addresses and preferences.  
Commerce: carts, inventory, reservations, price lists, prices, discounts and redemptions.  
Fulfillment: shipping zones, methods, rates, shipments and shipment events.  
Orders/payments: immutable order item snapshots, order history, payment attempts/events and refunds.  
Operations: admin roles/permissions, audit logs, notification templates/events/delivery attempts.

## Database conventions

- UUID primary keys for domain entities.
- Foreign keys and unique constraints for natural identifiers and relationships.
- `created_at` / `updated_at` in UTC where mutable records require them.
- Explicit status CHECK constraints.
- Non-negative integer/bigint monetary and stock values.
- No floating-point money.
- SKU-level inventory.
- Product/device compatibility remains unknown until evidence is reviewed.
- Search normalization maps Arabic yeh/kaf to Persian equivalents, Persian/Arabic digits to ASCII, removes ZWNJ and collapses whitespace.
- Partial search uses normalized columns and trigram indexes; pagination is bounded.

## Migration and deployment policy

Migrations are append-only and version-controlled. The five-migration chain is applied to both Test and NOVA-Staging. Validate new migrations against disposable PostgreSQL 17 in CI, apply reviewed changes to primary Test, then promote the same migration to NOVA-Staging for integration validation. Production requires a separate reviewed release and owner approval. Never reset either live project to reconcile migration history.
