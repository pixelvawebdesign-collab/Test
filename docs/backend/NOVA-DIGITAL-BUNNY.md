 # NOVA Digital Products — Bunny Provider

## Implemented

- Public `/digital` storefront backed by the NOVA Cloudflare Worker.
- Authenticated `/admin/digital` panel for provider profile, catalog sync, product review, price entry, and publication.
- Bunny calls are server-side only. The API key is read from the Worker secret `BUNNY_API_KEY` and never sent to the browser.
- Provider IDs, wholesale USD prices, stock details, and warranty information are stored separately from public product fields.
- New SKUs are imported as unpublished drafts. They are never automatically approved or priced.
- Public products are returned only when active, published, explicitly resale-approved, and priced.
- Digital checkout fails closed until a payment provider is integrated. It creates no order and never calls Bunny's order endpoint.

## Environment setup

1. Rotate the key pasted into chat. Do not reuse an exposed key for production.
2. Add the replacement as a Cloudflare Worker secret named `BUNNY_API_KEY` to `nova-staging-api`.
3. Verify staging read-only profile and catalog synchronization.
4. Add the secret to `nova-test-api` only after staging validation.
5. Never add the key to GitHub, repository files, browser variables, or frontend code.

Supplier order creation remains disabled. Do not enable it until payment verification, idempotent fulfillment, encrypted delivery storage, and refund/retry handling have been implemented and tested.

## Admin role bootstrap

The migration seeds catalog_manager, administrator, and super_administrator roles and digital permissions. It does not grant a role to an arbitrary user.

After the intended operator has registered and verified their NOVA account, retrieve that account UUID from Supabase Auth and assign the least-privilege catalog role in the SQL editor:

    insert into public.user_admin_roles (user_id, role_id)
    select '<OPERATOR_AUTH_USER_UUID>', r.id
    from public.admin_roles r
    where r.code = 'catalog_manager'
    on conflict do nothing;

Never use user-editable profile fields or user_metadata to grant administrator access.

## Product review

For each imported product, independently verify reseller authorization and terms. Exclude shared or third-party accounts, personal email accounts, account credentials, SMM manipulation, and products whose resale rights are unclear. Confirm product name, category, duration, delivery method, and customer-facing description. Enter a real retail price in toman; no exchange rate or margin is invented. Check the resale authorization box only after review. Publish only after a valid price and authorization are saved.

## Payment and fulfillment gate

A payment gateway has not yet been selected or configured. The `/api/v1/digital/checkout` route intentionally returns `PAYMENT_NOT_CONFIGURED` and creates no order. To complete production fulfillment, choose a supported Iranian payment provider and supply its merchant credentials and webhook/signature documentation. The next implementation must create an idempotent pending order, create a payment session server-side, verify callbacks with the provider (never trust browser redirects), mark payment successful exactly once, check supplier stock/price, submit one Bunny order only after verified payment, encrypt delivery data at rest using a Cloudflare secret-managed key, expose delivery only to the authenticated order owner, and handle supplier failure/refunds/retries/duplicate webhooks safely.

Until those steps are complete, do not enable supplier order creation or advertise checkout as live.
