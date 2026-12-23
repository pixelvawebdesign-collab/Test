# NOVA Design System — Semantic Foundation

**Status:** Implemented on a review branch; awaiting CI and review.  
**Repository:** `pixelvawebdesign-collab/Test`  
**Approved direction:** Obsidian Tech × Swiss Tech · Hybrid · Cinematic · Commerce-first · Persian RTL.

## Design principles

- NOVA must feel like an independent technology brand, not a reskinned marketplace template.
- Dark surfaces establish brand character; light surfaces keep product discovery and comparison readable.
- The page composition determines whether a section is dark or light. This phase does not introduce a user-facing global theme toggle.
- Product imagery, verified information, shopping clarity, accessibility, and performance take priority over decorative effects.
- Preserve the current Next.js, CSS Modules, Motion, Style Dictionary, Storybook, Vitest, Playwright, and static GitHub Pages architecture.

## Approved brand palette

| Name | Hex | Role |
|---|---|---|
| Obsidian | `#090D12` | Hero and deepest backgrounds |
| Graphite | `#111923` | Header and dark shell |
| Steel | `#202C38` | Elevated dark surfaces |
| Mist | `#E9EEF2` | Soft neutral surface |
| Snow | `#F7F9FA` | Main canvas |
| Electric | `#43D9E8` | Brand accent and scene light |
| Signal | `#A7F06B` | Positive state / restrained highlight |
| Muted | `#8494A4` | Secondary content on suitable dark surfaces |

## Semantic token map

The source of truth is `src/design-tokens/tokens.json`; generated CSS is `src/styles/generated/tokens.css`. Always change the JSON source and regenerate with `npm run tokens:build`. Never hand-edit generated CSS as the lasting source of truth.

| Semantic role | Token | Intended use |
|---|---|---|
| Light canvas | `color.background.canvas` | Catalog and editorial surfaces |
| Cinematic hero | `color.background.hero` | Dark hero and branded feature sections |
| Default surface | `color.surface.default` | Cards and standard panels |
| Inverse surface | `color.surface.inverse` | Dark panels and overlays |
| Text on dark | `color.text.onDark` | Primary text on dark branded surfaces |
| Focus ring | `color.focus.ring` | Keyboard-visible focus indicator |
| Informational state | `color.status.info` | Neutral informational feedback |
| Primary action | `color.action.primary` | Main interactive action |
| Primary hover | `color.action.primaryHover` | Hover/active emphasis |

Existing token names remain available for compatibility. New semantic roles are additive and should be preferred in newly written components. Do not rename or remove legacy variables without a repository-wide usage audit.

## Section composition

- Global shell and navigation: Graphite / Obsidian, high-contrast text, restrained Electric details.
- Hero: Obsidian with Electric scene lighting; Signal only as a limited highlight.
- Catalog and product grids: Snow or Mist surfaces, clear typography, subtle borders and shadows.
- Product detail: deliberate dark editorial stage paired with light specification and purchase surfaces.
- Drawers and dialogs: readable elevated surfaces with clear focus and dismissal behavior.

## Typography and RTL

- Keep Vazirmatn as the Persian-first typeface.
- Use logical CSS properties rather than left/right-specific layout assumptions.
- Preserve intentional LTR treatment for brand marks, model codes, serials, and technical strings.
- Test long Persian labels, mixed Persian/Latin product names, and price formatting at mobile widths.

## Motion and performance

- Use the existing Motion and CSS infrastructure; do not add another animation runtime.
- Cinematic motion belongs to the hero and selected editorial transitions.
- Shopping feedback (filter, favorite, compare, cart, drawer) must be short and predictable.
- Respect `prefers-reduced-motion`; static fallbacks must retain all content and actions.
- 3D must be optional, lazy-loaded, and never block catalog browsing or purchase journeys.

## Accessibility guardrails

- Maintain visible keyboard focus using `color.focus.ring`.
- Check foreground/background contrast for each semantic pairing; do not assume a brand color is suitable for small text.
- Never communicate stock, success, warnings, or errors by color alone.
- Keep focus order, labels, keyboard behavior, and Persian RTL reading order intact.

## Validation

The token test suite checks required semantic roles, palette stability, generated CSS parity, scene colors, and core contrast pairings. CI remains authoritative for lint, typecheck, token generation, static build, route tests, unit/component tests, Playwright/axe, Storybook, and Pages deployment.

## Scope of this first implementation slice

This change establishes semantic tokens and connects the global focus indicator to the semantic focus role. It intentionally does not redesign the homepage, catalog, product cards, or global navigation; those are separate, reviewable follow-up workstreams.
