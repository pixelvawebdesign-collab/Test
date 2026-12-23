# NOVA Cart & Wishlist Experience — Stage 6

## Goals
- Make browser-local cart quantities, line totals and unknown pricing states easier to understand.
- Prevent accidental removal when decrementing an item at quantity one; removal remains an explicit action.
- Add a deliberate, reversible confirmation step before clearing saved favorites.
- Keep cart and favorites synchronized through the existing shared local store.

## Implementation
- Cart quantity controls now expose localized live values and enforce the existing 1–99 bounds in the UI.
- Cart rows show a line total only when the catalog contains a valid price; otherwise the row clearly reports that its total cannot be determined.
- Favorites now show the saved item count and offer a confirmation flow before clearing the list.
- Preserve the existing product cards, shared storage provider, cart drawer, compare and product-detail behavior.

## Boundaries
- Cart and favorites remain browser-local demonstrations.
- No checkout, order submission, payment, stock validation, account sync, API or backend is enabled.
- No product facts, prices, inventory, images, dependencies or Pixelva assets are introduced.

## Validation
- Add Playwright coverage for quantity boundaries, unknown line totals, favorite-list confirmation and cancellation.
- Run lint, TypeScript, unit/component tests, static build, route smoke tests, Playwright + axe, Storybook, CodeQL and secret scanning.
