# NOVA Global Shell — Implementation Notes

**Scope:** shared storefront header, category navigation, mobile navigation, and footer.  
**Repository:** `pixelvawebdesign-collab/Test`  
**Design direction:** Obsidian Tech × Swiss Tech · Hybrid · Cinematic · Commerce-first · Persian RTL.

## Shared header

- Graphite/Obsidian header with a compact brand signature, direct search entry point, favorites, comparison, and cart quantity.
- Desktop primary navigation exposes catalog, device compatibility, and brands.
- Category trigger opens an accessible mega-menu with only the currently supported catalog categories: mobile accessories and audio.
- Mega-menu also exposes the existing device finder, product index, brand index, search, and comparison routes.
- Menu closes on Escape, outside pointer interaction, navigation, and repeated trigger activation.
- Cart/favorite/compare counts are sourced from the existing browser-local store provider; they are not represented as server-synchronized state.

## Mobile navigation

- Compact header keeps brand, search entry point, cart, and a menu trigger.
- Existing six-destination bottom navigation remains available for home, catalog, search, favorites, cart, and comparison.
- Device finder and category destinations remain reachable from the mobile menu.
- Safe-area insets are respected; the global mobile body spacing reserves room for the fixed navigation.

## Shared footer

- Footer is mounted by the root layout, so it appears consistently across storefront routes rather than only on the homepage.
- The homepage-specific duplicate footer was removed.
- Links reuse existing route paths. No unverified phone numbers, addresses, shipping promises, payment claims, or trust badges are introduced.
- Footer is organized into discovery, NOVA information, and account/shopping link groups.

## Accessibility and behavior

- Persian document direction remains RTL; brand marks and English microcopy retain intentional LTR presentation.
- Navigation landmarks have explicit accessible names.
- Menu trigger exposes `aria-expanded` and `aria-controls`; menu region is labelled.
- Keyboard Escape and outside-pointer dismissal are supported.
- Active route state uses `aria-current="page"`.
- Inline SVG icons are decorative and hidden from assistive technology; text labels remain available.
- Visible focus styling comes from the semantic focus token added in the preceding design-system phase.
- Reduced-motion preferences disable decorative menu and hover transitions.

## Responsive behavior

- Desktop: full primary navigation and three-column category mega-menu.
- Tablet: condensed header spacing and simplified utility copy.
- Mobile: compact header, two-column category/finder menu, and fixed bottom navigation with safe-area spacing.
- Narrow phones: compact wordmark and stacked menu heading; no horizontal overflow should be introduced.

## Explicit non-goals

This phase does not implement a search autocomplete engine, new product taxonomy, checkout, server cart, account authentication, sales analytics, or new product claims. Search remains linked to the existing search page. Product cards, homepage hero, and product detail pages remain for their dedicated roadmap phases.

## Validation checklist

- TypeScript and ESLint.
- Style Dictionary build and static export.
- Unit/component tests for header menu, footer links, mobile navigation, and cart count.
- Playwright end-to-end and axe accessibility smoke tests.
- Storybook build for header, footer, and mobile navigation.
- Review desktop, tablet, and narrow mobile breakpoints before merge.
