# NOVA Mobile Navigation & Responsive UX — Stage 7

## Scope
Refine the existing NOVA navigation rather than introducing a duplicate navigation system.

## Changes
- The shared category menu moves keyboard focus to its first destination when opened.
- Escape closes the menu and restores focus to the exact trigger that opened it.
- Client-side route changes dismiss an open menu so stale navigation does not remain over the destination page.
- Mobile navigation active-route detection handles the GitHub Pages base path without matching similarly prefixed paths.
- Bottom navigation links retain a minimum 44px touch target, visible keyboard focus, and a distinct active state.
- Very narrow viewports receive tighter label sizing while retaining all six destinations.
- Existing body bottom safe-area spacing remains aligned with the fixed mobile navigation height.

## Validation
- Header component tests cover focus entry and focus restoration on Escape.
- Playwright covers mobile menu open/close, Escape behavior, route dismissal, no horizontal overflow at 320/360/390px, 44px minimum touch targets, and content clearance beneath the fixed navigation.
- Full repository CI remains required: lint, TypeScript, token build, static build, route smoke tests, unit/component tests, Playwright + axe, Storybook, CodeQL, and secret scanning.

## Boundaries
- No new dependencies, product data, imagery, pricing, inventory, API, backend, authentication, checkout, or payment behavior.
- Desktop navigation structure and existing storefront routes remain unchanged.
