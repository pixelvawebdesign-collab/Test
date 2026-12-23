# NOVA Stage 13 — Frontend commerce operations

## Scope

This stage completes the customer-facing browser state workflows and the safe, display-only administration surface. It does not activate authentication, server persistence, product publishing, inventory mutation, checkout, payment or order processing.

## Customer surfaces

- Profile and address book: local browser persistence with validation and clear local-only messaging.
- Cart: add/remove, quantity updates, variant/color separation, empty/loading states, and price totals only when every item has a verified price.
- Wishlist and compare: local persistence, empty/loading states, bounded comparison, clear/remove actions and accessible status feedback.
- Orders: intentionally empty until a real order source exists; no synthetic order history is presented as real.

## Admin product workflow

The admin panel reads the canonical catalog in read-only mode. A separate local draft manager allows an operator to create, edit and delete draft records with a required HTTPS source URL. Drafts are stored under `nova-admin-product-drafts-v1` in the current browser only.

Draft records:
- are not merged into the public catalog;
- do not change price, availability, compatibility, images or published product metadata;
- cannot be published from this interface;
- are not a security boundary or an authenticated admin tool.

The form validates required identity fields and HTTPS source URLs, rejects malformed stored records, handles unavailable localStorage with an explicit error, and exposes success/error feedback to assistive technology.

## QA acceptance

- TypeScript and ESLint pass.
- Unit tests cover draft parsing and source URL validation.
- Static build and route smoke tests pass.
- Playwright + axe and Storybook build pass.
- No backend, API, database, authentication, payment or order processing is introduced.
