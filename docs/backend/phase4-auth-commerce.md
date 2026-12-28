# NOVA Phase 4 — Authentication and customer commerce

## Scope

This phase adds email/password authentication, tab-scoped session persistence, profile management, delivery addresses, account cart APIs, order history, and server-authoritative checkout. It preserves Next.js static export and GitHub Pages base path `/Test`.

## Request flow

- Browser -> Cloudflare Worker only. The browser never calls Supabase directly.
- Worker -> Supabase Auth REST API for signup, password login, refresh, logout, current-user verification, recovery, and password change.
- Worker -> Supabase PostgREST using the user's access token. Row Level Security remains the ownership boundary.
- Checkout calls `public.checkout_cart`, a SECURITY INVOKER wrapper over a narrowly scoped `app_private.checkout_cart_impl` SECURITY DEFINER function. The private implementation validates `auth.uid()`, owns all order inputs, loads server-side prices, checks inventory and shipping configuration, snapshots customer/address/product data, creates the pending-payment order and order items, and converts the cart in one database transaction.
- `public.set_default_address` is SECURITY INVOKER and updates only the caller's own address rows.

## API routes

### Auth
- `POST /api/v1/auth/signup`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/recover`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/user`
- `PATCH /api/v1/auth/password`

### Account
- `GET|PATCH /api/v1/account/profile`
- `GET|POST /api/v1/account/addresses`
- `PATCH|DELETE /api/v1/account/addresses/:id`
- `POST /api/v1/account/addresses/:id/default`
- `GET /api/v1/account/cart`
- `POST /api/v1/account/cart/items` (atomic database upsert)
- `POST /api/v1/account/cart/merge` (idempotent guest-cart migration)
- `PATCH|DELETE /api/v1/account/cart/items/:id`
- `GET /api/v1/account/orders`
- `GET /api/v1/account/orders/:id`
- `POST /api/v1/account/checkout`

## Security controls

- Dedicated Cloudflare auth rate limiter: 10 requests/minute/IP; general API limiter remains separate at 120 requests/minute/IP.
- Bearer tokens are validated through Supabase Auth before every account operation.
- User JWT is forwarded to PostgREST; ownership is enforced by existing RLS policies.
- Passwords and tokens are never logged. Session tokens are held in `sessionStorage`, scoped to the current tab, not persistent `localStorage`.
- CORS remains restricted to the NOVA GitHub Pages origin; only required methods and headers are allowed.
- Checkout accepts only an address ID and idempotency key. It never trusts client-supplied prices, shipping totals, order status, customer IDs, or snapshots.
- No service-role key is used. Only the existing Worker-side publishable/anon key is required.
- The private checkout implementation is outside the exposed `public` API schema; the public RPC wrapper is SECURITY INVOKER.

## Verified account bootstrap (primary Test project)

The registered primary admin account is email-confirmed and has been assigned only the `catalog_manager` role. The server-side `public.is_digital_admin()` authorization check was verified for this user. No super-administrator privilege was granted. The Staging project currently has no Auth test users; create a separate staging account before end-to-end staging tests.

## Supabase setup still required in the dashboard

For BOTH projects (Test and NOVA-Staging), add this exact URL to **Authentication → URL Configuration → Redirect URLs**:

`https://pixelvawebdesign-collab.github.io/Test/auth/callback`

Keep email confirmation enabled. Configure a production SMTP provider and review the confirmation and password-recovery email templates so links return to the callback route above. The Worker redirect target and deployed static callback route have been checked, but the Supabase Auth Redirect URLs allow-list and SMTP delivery have not yet been verified through the connected project tools. Do not treat email delivery as operational until a real confirmation and recovery email has been received and the resulting callback/session has been tested. The default hosted email sender has low test limits and is not a production mail service.

## Operational constraints

- The account and checkout pages are statically exported; no Next.js server routes, cookies, SSR, or server actions are introduced.
- Signed-in sessions automatically attempt to migrate browser-cart entries using exact product slug plus exact variant SKU/title matching. The database returns a per-item result; only confirmed imports are removed from local storage. Unmatched items remain visible in the account cart and are never silently discarded.
- Guest-cart merge uses a per-user idempotency key and a database transaction; repeated requests do not add quantities twice. Cart add operations use a transaction-scoped per-user lock and a unique (cart, variant) upsert to avoid duplicate rows and lost concurrent increments.
- The migration deliberately rejects ambiguous variant labels and products/variants that are not published/active. It does not infer a product match from display names, prices, colors, or approximate text.
- Checkout fails closed unless each cart item has an active server-side price, sufficient inventory, and an active shipping zone/rate/method. It locks the selected price/shipping rows, creates a 15-minute stock reservation, and releases expired reservations lazily on the next checkout. No sample prices, stock, shipping fees, or fake order data are seeded.
- Orders are created with `pending_payment`. Payment gateway setup, payment intents, provider callbacks/webhooks, refunds, and fulfillment automation are outside Phase 4 and remain for later production-readiness work.
- Staging database migrations are applied first. Production migration and Worker deployment are performed only after the PR checks pass and the change is merged.
