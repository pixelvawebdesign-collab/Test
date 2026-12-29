# NOVA Design System — Phase 1 Foundation

**Direction:** OBSIDIAN ARCHITECTURE × ORBITAL FUTURE  
**Interface:** Persian-first, RTL, Toman  
**Status:** Phase 1 code implementation — automated validation passed; visual design-tool review is deferred and is not a merge prerequisite.

## Principles

- Dark architectural surfaces establish the NOVA signature; light neutrals remain available for intentional product-readability areas rather than being applied globally.
- Interface chrome is precise and quiet. Electric is reserved for primary interaction and focus; Signal is reserved for positive status across the 2D interface. The existing `scene.highlight` token remains a frozen legacy 3D exception until the separately scoped 3D phase.
- Verified product media and data remain authoritative. No synthetic product photography, fabricated price, stock, rating, review, contact or trust claim.
- Shopping, account, search, filters, navigation and checkout behavior must not be delayed or redesigned as part of decorative motion.
- Keep the existing Next.js App Router, CSS Modules, Motion, Style Dictionary and static GitHub Pages deployment. No new runtime or styling dependency is introduced.

## Brand primitives

| Token | Value | Role |
|---|---|---|
| Obsidian | `#090D12` | Main canvas / deepest surface |
| Graphite | `#111923` | Section and primary surface |
| Steel | `#202C38` | Secondary / elevated surfaces |
| Electric | `#43D9E8` | Primary accent, interaction, focus |
| Signal | `#A7F06B` | Positive status in the 2D interface; frozen legacy 3D highlight is deferred |
| Mist | `#E9EEF2` | Intentional soft neutral |
| Snow | `#F7F9FA` | High-contrast light surface / inverse text |
| Muted | `#8494A4` | Secondary content on dark |

## Semantic color API

The token source of truth is `src/design-tokens/tokens.json`. Generated CSS is `src/styles/generated/tokens.css`, built with `npm run tokens:build`.

| Role | CSS custom property | Intended use |
|---|---|---|
| Canvas | `--color-bg-canvas` | Main dark page canvas |
| Section | `--color-bg-section` | Section / alternate dark composition |
| Surface primary | `--color-surface-primary` | Standard panel and card |
| Surface secondary | `--color-surface-secondary` | Image stage / nested surface |
| Surface elevated | `--color-surface-elevated` | Hovered / raised UI |
| Surface overlay | `--color-surface-overlay` | Fixed overlays and mobile navigation |
| Text primary / secondary / muted / inverse | `--color-text-*` | Hierarchical content |
| Border subtle / strong / divider | `--color-border-*`, `--color-divider` | Separation and component outlines |
| Accent primary / hover | `--color-accent-primary`, `--color-accent-hover` | Primary interactions |
| Focus | `--color-focus-ring` | Visible keyboard focus |
| Success / warning / error / info | `--color-status-*` | State communication with text/icon cues |

Legacy token names are retained for compatibility. New and refactored components should consume semantic tokens first. Do not remove legacy variables without a repository-wide usage audit.

## Typography

- Persian-first family order: Vazirmatn, Tahoma, Arial, sans-serif.
- Shared roles are exposed as `.type-display`, `.type-title`, `.type-body`, `.type-metadata`, `.type-label`, `.type-button`, `.type-price` and `.type-caption`.
- Latin model names and numeric prices use direction isolation and tabular numerals where applicable.
- The local variable font is bundled at `src/assets/fonts/Vazirmatn-Variable.woff2`; `src/app/globals.css` registers it with `@font-face` and `font-display: swap`. The Playwright browser font-load assertion passed in the latest CI run.

## Surfaces and components

- Header and navigation: Obsidian/Graphite, clear hierarchy, restrained Electric states.
- Product image stages: secondary surface, square ratio, verified product image remains undistorted.
- Product metadata: readable hierarchy for brand, title, summary, verified specifications and Toman price.
- Footer: dark base, grouped routes, responsive columns, text-first links.
- Light Mist/Snow surfaces are reserved for intentional contrast/readability decisions; this phase does not make every page light or add a global theme toggle.

## Motion and interaction

- Existing motion duration/easing tokens remain; Phase 1 adds short hover/menu distances and a compact stagger interval.
- CSS transitions remain the default for simple controls. No GSAP or other animation dependency is added.
- Keyboard focus is visible; touch targets remain at least 44px for mobile navigation.
- `prefers-reduced-motion` disables decorative transitions and transforms without hiding content or interactions.

## Contrast baseline

Contrast is calculated using the WCAG sRGB relative-luminance formula. Measured values:

| Foreground on background | Contrast |
|---|---:|
| Text primary on Obsidian | 18.45:1 |
| Text secondary on Obsidian | 12.08:1 |
| Muted text on Obsidian | 6.26:1 |
| Electric on Obsidian | 11.44:1 |
| Signal on Obsidian | 14.21:1 |
| Text primary on elevated Steel | 11.37:1 |
| Text secondary on Graphite | 10.97:1 |
| Electric on Graphite | 10.39:1 |

These are measured palette pairings, not a blanket WCAG certification of every UI state. Border and icon contrast, overlays, focus against non-dark surfaces, imagery and rendered components still require page-level validation. Never communicate state by color alone.

## Figma source of truth

The canonical Phase 1 design-system draft is [NOVA — Phase 1 Design System](https://www.figma.com/design/g4F7Lb2IpnAccMPjMNbmoR/NOVA---Phase-1-Design-System).

- Collections: NOVA Primitives (19), NOVA Color (30 semantic aliases, Dark mode), NOVA Typography (17), NOVA Spacing (8), NOVA Radius (5).
- All 30 semantic color variables alias primitives; alias validation found zero broken targets. Web code syntax is set for every NOVA variable; primitive scopes are intentionally empty and semantic scopes are role-specific.
- Text styles: Display/Large, Heading/1, Heading/2, Body/Regular, Body/Metadata, Label/Medium, Button/Medium, Price/Bold — all using available Vazirmatn weights.
- Effect styles: Shadow/Subtle, Shadow/Card, Shadow/Overlay.
- Component sets: Button (18 variants), Catalog Card (4), Navigation Item (3), Badge (3), Header (2), Footer (2), Store Menu (2).
- The Figma Starter plan permits only one mode per collection and three pages. The color collection therefore has a single Dark mode; a Light mode and additional pages require a plan change. Existing shared libraries were searched before creating NOVA-specific assets.
- The Figma MCP Starter call limit prevented screenshot export/visual screenshot QA after authoring. Structural/token validation succeeded; final visual QA remains open.

## Local Persian font asset

- Bundled upstream Vazirmatn v33.003 variable WOFF2 (weight axis 100–900) at `src/assets/fonts/Vazirmatn-Variable.woff2` (113,006 bytes).
- Retained the upstream SIL Open Font License 1.1 at `src/assets/fonts/OFL-Vazirmatn.txt`.
- `src/app/globals.css` declares a local `@font-face` with `font-display: swap`; the relative CSS import lets Next.js emit the font as a hashed static asset and automatically respects GitHub Pages `basePath`/ `assetPrefix`.
- The Playwright check loads the local Vazirmatn face and asserts its browser `FontFace` state; it passed in CI run #602.

## Validation

- `scripts/design-tokens.test.mjs` validates required token roles, generated CSS values, stable brand colors and core contrast pairings.
- CI run #602 passed lint, typecheck, token generation, static build, route smoke tests, unit/component tests, Playwright/axe (including local font and responsive touch-target assertions), and Storybook. CodeQL and secret scanning also passed.
- Test static export with `/Test` base path; do not add server-only Next.js features or modify API contracts in this phase.
