# NOVA API contracts and backend-readiness boundary

Status: **design contract only — no backend is connected**.

This document defines the seam between the existing Persian RTL frontend and a future service. It is not a claim that the endpoints exist. The current GitHub Pages application remains a static frontend using local catalog fixtures and browser-local shopping state.

## Non-negotiable boundaries

- Keep NOVA isolated from the separate Pixelva project and its infrastructure.
- Do not add a server, database, API SDK, authentication provider, payment provider, order submission, inventory synchronization, or server-side form handling in this phase.
- Local fixtures remain the only catalog source at runtime. The mock catalog repository is read-only and has no network side effects.
- Browser-local cart, compare, favorites and demo profile/address data are not customer accounts or confirmed orders.
- The browser is never authoritative for price, discount, shipping, stock, compatibility, order status or payment status.
- Compatibility recommendations must include an explicit verified relationship and manufacturer evidence. Missing data means unknown, not compatible.
- Keep secrets out of the browser bundle. Future credentials and payment-provider secrets belong only on the server.

## Architecture boundary

The intended dependency direction is:

`UI / feature components → domain service interfaces → repository or gateway adapter → future API transport`

Current implementation:

`UI / existing features → existing local data and browser stores`

The new `CatalogRepository` interface and `mockCatalogRepository` adapter demonstrate the future seam for catalog reads. The mock adapter reads existing typed fixtures, uses the shared Persian search normalizer, and returns verified compatibility records only. It is not wired as a replacement for existing UI data access yet; migration can happen incrementally in a later integration phase.

## Proposed API conventions (v1)

- Base path: `/api/v1` (same-origin in production; never hard-code a development host).
- JSON UTF-8 request and response bodies.
- Success envelope: `{ "data": ..., "meta": { "version": "v1", "requestId": "..." } }`.
- Error envelope: `{ "error": { "code": "...", "message": "...", "requestId": "...", "fieldErrors": [] } }`.
- Stable machine-readable error codes; localized Persian copy is rendered by the client, not returned as the only machine-readable error.
- Pagination uses zero-based `page`, bounded `pageSize`, and `totalItems` / `totalPages`.
- All timestamps are ISO 8601 UTC strings.
- Monetary values are integer Toman amounts and explicitly tagged `IRR_TOMAN`; no floating-point money.
- Mutating checkout/payment operations require an idempotency key and server-side validation.
- Abort/cancellation should be supported for read requests; clients must handle timeout, offline, 401, 403, 404, 409, 422 and 429 responses.
- Unknown fields should be safely ignored where forward compatibility permits; breaking contract changes require a new version.

## Endpoint proposal — not active

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/api/v1/products` | Search, filter and paginate published products | Public |
| GET | `/api/v1/products/{slug}` | Read a product and its evidence-backed media/specs | Public |
| GET | `/api/v1/devices` | List exact registered device models | Public |
| GET | `/api/v1/devices/{deviceId}/compatible-accessories` | Return only manufacturer-evidenced verified matches | Public |
| POST | `/api/v1/auth/session` | Create a customer session | Public, rate-limited |
| DELETE | `/api/v1/auth/session` | End the current session | Authenticated |
| GET/PATCH | `/api/v1/me` | Read/update the signed-in customer profile | Authenticated |
| GET/POST | `/api/v1/me/addresses` | List/create saved addresses | Authenticated |
| PATCH/DELETE | `/api/v1/me/addresses/{addressId}` | Update/remove an owned address | Authenticated |
| GET | `/api/v1/me/orders` | List the signed-in customer's orders | Authenticated |
| GET | `/api/v1/me/orders/{orderId}` | Read an owned order | Authenticated |
| POST | `/api/v1/checkout/quotes` | Revalidate cart, price, shipping and availability | Authenticated |
| POST | `/api/v1/payments/sessions` | Create a provider payment session from a valid quote | Authenticated; idempotent |
| POST | `/api/v1/payments/webhooks/{provider}` | Verify provider events and update payment state | Provider signature only |

The endpoint list is a planning contract. No route handlers, network client, secrets, credentials or provider integrations are included.

## Data ownership and mapping

| Data | Current owner | Future source of truth |
|---|---|---|
| Product identity, SKU, specs, source evidence | Typed local catalog fixtures | Catalog service / editorial ingestion |
| Device registry and compatibility evidence | Typed local fixture records | Catalog service with evidence review |
| Product images and verification state | Local assets + provenance manifest | Media registry / reviewed asset pipeline |
| Cart, compare, favorites | Browser localStorage | Optional customer sync after auth is approved |
| Profile and addresses | Demo/local UI only | Authenticated customer service |
| Orders | Empty/demo UI only | Order service |
| Prices, shipping, stock | Unknown/unpriced unless explicitly researched | Server-side pricing/inventory service |
| Payment state | Does not exist | Verified provider webhook + order service |

Never silently migrate local demo data into a real customer account. Any future migration needs explicit user consent, conflict rules and schema versioning.

## Security and operational requirements before activation

1. Server-side input validation and authorization on every customer-owned resource; never trust a customer-supplied user ID.
2. Secure, HttpOnly, SameSite cookies for browser sessions where applicable; CSRF protection for cookie-authenticated mutations. Do not store long-lived access or refresh tokens in localStorage.
3. Password hashing and account recovery handled by a vetted identity service or server implementation; rate-limit login and recovery endpoints.
4. Payment secrets stay server-side. Verify webhook signatures, event timestamps and replay/idempotency; never accept a browser redirect as proof of payment.
5. Recalculate prices, discounts, shipping, stock and compatibility-sensitive fulfillment on the server at quote/order time.
6. Enforce ownership checks for addresses and orders; return 404 or 403 without leaking other customers' data.
7. Apply request size limits, schema validation, output encoding, secure headers, dependency scanning, audit logs and retention policies.
8. Define backup/restore, monitoring, alerting, incident response and data deletion/export before production launch.

## Activation gate

A backend integration may begin only after the owner approves a separate implementation phase and selects hosting, database, identity and payment providers. Then add a real adapter behind these interfaces, contract/integration tests, environment validation and secret management. Do not switch from mock to live through an unreviewed public environment variable.

## Implemented code in this phase

- `src/contracts/api.ts`: transport envelopes, error codes, pagination and request options.
- `src/contracts/services.ts`: catalog, auth, profile, address, order, checkout and payment ports.
- `src/lib/data/mock-catalog-repository.ts`: read-only local catalog adapter.
- `src/lib/data/mock-catalog-repository.test.ts`: repository behavior and compatibility safety tests.
