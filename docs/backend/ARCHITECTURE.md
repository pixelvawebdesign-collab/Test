# NOVA backend architecture

Status: target architecture for implementation; not a claim that all services are live.

## Principles

- NOVA is independent of Pixelva.
- The GitHub Pages frontend remains a static, independently deployable Next.js export under `/Test`.
- Cloudflare Worker is the only public API entry point.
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
  Worker[Cloudflare Worker - /api/v1]
  Services[Domain services and adapters]
  DB[(Supabase PostgreSQL)]
  Storage[Approved object storage adapter]
  Providers[Payment / SMS / Shipping providers]

  Browser --> Frontend
  Frontend -->|HTTPS JSON| Worker
  Worker --> Services
  Services --> DB
  Services --> Storage
  Services --> Providers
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

A storage adapter abstracts Supabase Storage or Cloudflare R2. Current audit found a public Supabase bucket named `product-media P`; Cloudflare R2 is not enabled. No bucket rename, deletion, duplicate creation or visibility change is part of this phase.

### Environments

Development, staging and production must have separate database/storage/Worker resources and secrets. Supabase project `Test` remains development/integration. Supabase project `NOVA-Staging` (`gdmhqcwbhgvakerbjfvi`, `eu-west-1`) is the isolated staging database; its 42-table foundation and five migrations have been applied. Staging Worker and object storage are not yet provisioned. Production resources and live payment credentials require owner approval. The Free-plan organization is at its two-project allowance.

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

Migrations are append-only and version-controlled. Restore the already-applied 0002/0003 migration bodies before adding new migrations. Test the complete migration chain against disposable PostgreSQL 17 in CI and apply reviewed releases to `NOVA-Staging` before production. Never reset the development project `Test` to make local history match. Staging currently has five applied migration records; production application requires a separate reviewed release and owner approval.
