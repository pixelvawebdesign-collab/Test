# NOVA visual identity system

## Brand direction

NOVA uses a restrained, editorial technology-retail identity: obsidian and graphite provide the product-stage depth; snow and mist preserve readable catalogue surfaces; electric cyan is the primary interaction signal; signal green is reserved for small moments of emphasis.

The identity should communicate precision, compatibility confidence and considered product discovery. Avoid generic neon gradients, decorative glass everywhere, arbitrary blue accents, fake trust claims and motion that competes with product information.

## Core palette

| Role | Token | Value |
| --- | --- | --- |
| Deep canvas | `color.brand.obsidian` | `#090D12` |
| Raised dark surface | `color.brand.graphite` | `#111923` |
| Structural steel | `color.brand.steel` | `#202C38` |
| Light surface | `color.brand.snow` | `#F7F9FA` |
| Soft neutral | `color.brand.mist` | `#E9EEF2` |
| Primary accent | `color.brand.electric` | `#43D9E8` |
| Secondary highlight | `color.brand.signal` | `#A7F06B` |

Use semantic tokens for text, surfaces, focus and status. Components should not introduce one-off brand colours when an existing token expresses the role.

## Motion language

- Interaction feedback is quick and subtle; motion should clarify state, not decorate empty space.
- The cinematic intro and scroll progress now use the same electric/signal palette as the header, footer and 3D scene.
- Honour `prefers-reduced-motion`; nonessential motion must be removable without hiding content or functionality.
- Keep high-cost 3D and scroll effects out of critical navigation and checkout-like interactions.

## Layout and surfaces

- Use generous whitespace and stable product framing.
- Reserve dark, high-contrast surfaces for brand/navigation and intentional product stages.
- Keep catalogue and detail content calm, bright and legible.
- Use borders, shadows and blur sparingly; preserve clear boundaries and visible focus.

## Implementation governance

- Edit source tokens in `src/design-tokens/tokens.json`; generated CSS is build output and must not be edited directly.
- New component accents must reference semantic or brand tokens.
- `scripts/design-tokens.test.mjs` guards palette values, contrast pairs and motion-component palette cohesion.
- This stage changes frontend presentation only. It does not introduce APIs, backend services, authentication, payment or order processing.
