# Bunny AI provider setup

Status: adapter implemented; not yet connected to customer-facing routes or deployed.

## Architecture

NOVA calls Bunny only from its shared Cloudflare Worker module. The browser never calls Bunny and never receives the reseller key or wholesale prices. The provider origin is pinned in code to `https://bunnytoolsbot.tech`.

Implemented read operations:
- `GET /api/v1/profile`
- `GET /api/v1/products`
- `GET /api/v1/stock/{product_id}`

An order-create method is implemented behind the explicit `BUNNY_ORDER_CREATION_ENABLED=true` Worker binding, but is not exposed through an HTTP route. Keep it unset. No customer order may trigger supplier fulfillment until NOVA has a verified payment event, idempotent fulfillment workflow, supplier terms review, and protected delivery storage.

## Secrets

The API key previously pasted into ChatGPT is considered compromised. Revoke it in Bunny and create a replacement.

Set the replacement independently on both Cloudflare Workers as a secret named `BUNNY_API_KEY`:
- `nova-test-api`: staging/development supplier key (prefer a separate Bunny key if the vendor supports it).
- `nova-staging-api`: staging supplier key.

Use Cloudflare Dashboard → Workers & Pages → selected Worker → Settings → Variables and Secrets → Add → Secret. Do not put the value in Wrangler JSONC, GitHub Actions variables, repository files, frontend environment variables, issue comments, logs, or chat messages.

Do not deploy or make a real Bunny API call until the new key is installed. No supplier order or wallet charge is part of the adapter test suite.

## Product eligibility

The supplier catalogue may contain account credentials, email accounts, SMM engagement, or other products whose resale authorization and underlying service terms are unclear. Catalogue presence is not proof of permission to resell. These product classes must remain excluded until reviewed. Do not offer shared/third-party ChatGPT accounts or ask customers for their passwords or 2FA codes.

## Remaining integration gates

1. Rotate and install the key.
2. Run read-only profile/catalog/stock smoke tests in Staging and confirm actual response shapes.
3. Establish an allowlist and reseller authorization for each eligible product.
4. Define currency conversion and price markup using integer Toman amounts; never trust a browser-supplied selling price.
5. Add a private admin sync operation and persistence model with RBAC before exposing wholesale data.
6. Connect customer digital orders only after payment-provider webhook verification and fulfillment idempotency are in place.
7. Test delivery privacy, retries, cancellation/refund handling, audit events and support workflows before enabling order creation.
