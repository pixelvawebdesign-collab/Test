# Bunny AI provider integration — design

Date: 2026-12-27
Status: owner requested implementation to begin using the supplied public API documentation.

## Intent
Add Bunny AI as a server-side supplier adapter for NOVA digital products, reusing the existing Cloudflare Worker shared source and keeping Test and NOVA-Staging isolated. Never expose supplier credentials or wholesale pricing to the public storefront.

## Goals
- Implement a small provider adapter for the documented profile, product catalogue, stock and order-create endpoints.
- Validate upstream status and JSON shape, apply bounded timeouts, and return sanitized errors.
- Normalize supplier product data without inventing fields or prices.
- Keep order creation disabled by default until payment confirmation, fulfillment policy, idempotency and delivery protections are implemented.
- Add contract-style unit tests and operational setup documentation.

## Non-goals
- No live supplier purchase or fulfillment in this change.
- No payment gateway integration.
- No public endpoint that exposes Bunny wholesale prices, account credentials or delivered items.
- No import of shared accounts, email accounts, social-media manipulation services, or products whose resale authorization/terms have not been verified.
- No frontend catalog switch or database migration until the supplier product mapping, admin authorization and commercial terms are established.

## Approaches
1. Direct browser-to-Bunny calls: rejected because it exposes the API key and wholesale data.
2. A new standalone backend: rejected because NOVA already has two Cloudflare Workers sharing one source module.
3. A server-side provider adapter in the shared Worker code: selected because it reuses existing infrastructure, preserves environment isolation, and keeps supplier credentials server-side.

## Design
- Add `infra/cloudflare/shared/bunny.js` exporting a factory that reads only `BUNNY_API_KEY` from Worker bindings and uses the fixed origin `https://bunnytoolsbot.tech`.
- Expose typed-by-validation methods for profile, products, stock and guarded order creation.
- Require HTTPS, no redirects, bounded response size and request timeout; never log API keys or raw supplier responses.
- Keep the order method disabled unless a separate explicit Worker binding enables it. Even when enabled, it is not wired to a customer route in this phase.
- Test and Staging each receive their own secret binding; neither secret is committed to GitHub.
- Document secret setup and the next integration gates.

## Security and commercial constraints
The API key previously pasted into chat is treated as compromised and must be rotated before any real request. A new key is installed only as a Cloudflare Worker secret, never in source control or the browser. Supplier balance is low and no paid request/order should be attempted during this phase. Product eligibility is not inferred from catalogue labels; account credentials, shared accounts, email accounts and SMM manipulation products remain excluded pending policy and authorization review.

## Acceptance
- Unit tests cover configuration absence, authentication header, fixed origin, response validation, non-2xx sanitization, timeouts, and disabled order creation.
- Existing Worker routes and both Wrangler environments remain unchanged except documentation/secret setup notes.
- No deployment or real provider request occurs without the rotated key and explicit owner approval.
