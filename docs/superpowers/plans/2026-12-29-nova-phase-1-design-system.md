# NOVA PHASE 1 — Design System & Brand Signature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish a coherent, production-ready NOVA design system that expresses OBSIDIAN ARCHITECTURE × ORBITAL FUTURE while preserving the existing storefront, Persian RTL behavior, commerce state and static deployment.

**Architecture:** Evolve the current token-driven CSS Modules system rather than replacing it. Keep `src/design-tokens/tokens.json` as the token source and `src/styles/generated/tokens.css` as generated output. Apply semantic tokens to shared shell and component styles, document the system in Storybook, and verify changes through existing unit, browser, accessibility and static-export workflows.

**Tech Stack:** Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, CSS Modules, Style Dictionary 4.4.0, Motion 15.0.3, Storybook 9.1.21, Vitest 5.1.2, Playwright 1.66.1, axe-core 4.14.1.

**Spec:** `docs/NOVA-PHASE-0-AUDIT-2026-12-29.md` and the owner-approved NOVA Master Development & Experience Blueprint.

## Global Constraints

- Preserve GitHub Pages static export and the `/Test` base path.
- Preserve Persian-first RTL behavior, semantic HTML, keyboard access, visible focus and reduced-motion support.
- Keep the existing Next.js/React/TypeScript/Three.js/Motion stack unless a measured need justifies a change.
- Do not add GSAP, Tailwind, a second state manager or duplicate component/animation systems without an evidence-backed requirement.
- Use only the approved palette: Obsidian `#090D12`, Graphite `#111923`, Steel `#202C38`, Electric `#43D9E8`, Signal `#A7F06B`, Mist `#E9EEF2`, Snow `#F7F9FA`, Muted `#8494A4`.
- Reserve Signal for meaningful success and availability states; do not use it as a decorative accent.
- Never fabricate product data, imagery, prices, reviews, ratings, discounts, stock or technical specifications.
- Do not begin broad visual changes until the Phase 0 entry gates are satisfied.

## Review Focus

- **Production/local data mismatch:** production UI must not accidentally display local fixture products; verify the data-source boundary before styling archive components.
- **RTL and mixed-script content:** Persian, Arabic variants, Latin product names, numbers and punctuation must retain correct reading order and alignment.
- **Reduced motion and no-WebGL devices:** all essential content and actions must remain usable with reduced motion enabled or WebGL unavailable.
- **Small and constrained screens:** layouts must remain usable at 320px width and on lower-powered Android devices without horizontal overflow or hidden actions.
- **Static-export asset paths:** local fonts, images, icons and models must resolve under `/Test`, not only at the domain root.

---

## Phase 0 entry gate (must be checked before implementation)

- [ ] Production homepage, catalog, category, brand, search, product detail and compatibility routes use one documented production catalog source.
- [ ] The primary catalog data-population and media-review workflow is ready for genuine, reviewed records.
- [ ] PR #83 is reviewed and mergeable; its migration and permission model are operationally verified before being called complete.
- [ ] Supabase advisor warnings and primary/staging migration differences are triaged.
- [ ] The broken editorial image path and any other local-asset base-path defects are fixed.
- [ ] `AGENTS.md`, `README.md` and visual direction docs reflect the current owner-approved scope.
- [ ] Responsive, accessibility and performance baselines are recorded.

## Planned file responsibilities

- `src/design-tokens/tokens.json`: canonical semantic token source.
- `src/styles/generated/tokens.css`: generated CSS variables; never edit manually.
- `style-dictionary.config.mjs`: token transformation/build rules; modify only if a concrete token-format requirement exists.
- `src/app/globals.css`: global typography, document surfaces, focus, selection and shared foundations.
- Existing `src/components/layout/**`, `src/components/store/**`, `src/components/ui/**` and their CSS Modules: shared shell and reusable interaction surfaces.
- `.storybook/**` and existing component stories: documentation and review of variants/states.
- `docs/NOVA-DESIGN-SYSTEM.md` and `docs/NOVA-VISUAL-IDENTITY.md`: human/agent-facing design decisions and token usage.
- Existing unit and Playwright test locations: regression coverage for token generation, RTL, responsive behavior and interaction states.

## Task 1: Audit and formalize semantic design tokens

**Files:**
- Inspect: `src/design-tokens/tokens.json`
- Inspect: `style-dictionary.config.mjs`
- Inspect: `src/styles/generated/tokens.css`
- Modify only where needed: `src/design-tokens/tokens.json`
- Test: `scripts/design-tokens.test.mjs`

**Interfaces:**
- Consumes: the approved NOVA palette and existing token hierarchy.
- Produces: stable semantic CSS variables for background, surface, text, border, action, status, focus, typography, spacing, radius, shadow, motion and layering.

- [ ] Inventory every existing token and identify duplicate, ambiguous or unused roles.
- [ ] Map the approved palette to semantic roles; distinguish brand colors from status colors.
- [ ] Resolve the success token mismatch so Signal is used only for meaningful success/availability states.
- [ ] Add/adjust tokens only where a current component requires the semantic role; do not create speculative token families.
- [ ] Run `npm run tokens:build`.
- [ ] Run `npm test` and verify generated CSS is deterministic and the token contract passes.
- [ ] Review the generated diff; do not hand-edit generated output.

## Task 2: Typography, RTL and global foundations

**Files:**
- Inspect/modify: `src/app/globals.css`
- Inspect: `src/app/layout.tsx`
- Inspect existing font assets and font declarations under `public/` and `src/`.
- Add tests only in existing test locations where behavior is not covered.

**Interfaces:**
- Consumes: semantic typography, color, focus and spacing tokens from Task 1.
- Produces: consistent Persian-first document typography, robust mixed-script handling and stable global focus/selection/surface rules.

- [ ] Verify the actual Vazirmatn font asset and loading path; do not assume a declared family means the font is loaded.
- [ ] Verify `lang="fa"` and `dir="rtl"` remain on the root document.
- [ ] Define consistent heading/body/caption roles and line-height without reducing Persian legibility.
- [ ] Verify Latin model names, SKUs, numbers, email addresses and URLs inside RTL content.
- [ ] Verify keyboard focus and disabled/error/success states against the semantic tokens.
- [ ] Test at 320px, 360px, 390px and desktop widths.
- [ ] Run lint, typecheck, unit tests and the relevant Playwright checks.

## Task 3: Shared surfaces and storefront shell

**Files:**
- Inspect/modify existing files under `src/components/layout/`.
- Inspect/modify existing files under `src/components/store/`.
- Inspect/modify their CSS Modules.
- Inspect: `src/app/layout.tsx` and `src/app/globals.css`.

**Interfaces:**
- Consumes: global tokens and typography from Tasks 1–2.
- Produces: consistent header, mobile navigation, footer, search, cart drawer, compare tray, overlays and shared page surfaces.

- [ ] Inventory the existing shared shell and avoid adding duplicate headers, footers or navigation.
- [ ] Define page, raised, card, inverse, editorial, overlay and modal surface roles.
- [ ] Align header, mega/mobile navigation, footer, cart drawer and compare tray with the new system.
- [ ] Preserve current cart, comparison, auth and search behavior.
- [ ] Check overlay stacking, scroll locking, focus restoration and escape-key behavior.
- [ ] Check that no unintended white surface or low-contrast text appears in dark contexts.
- [ ] Run existing component, E2E and axe smoke tests; add regression tests for any corrected behavior.

## Task 4: Core component variants and Storybook coverage

**Files:**
- Inspect/modify existing components under `src/components/ui/`, `src/components/product/`, `src/components/catalog/` and `src/components/store/`.
- Inspect/modify existing stories under `.storybook/` and component story files.
- Create `docs/NOVA-DESIGN-SYSTEM.md` and `docs/NOVA-VISUAL-IDENTITY.md`.

**Interfaces:**
- Consumes: token and surface system from Tasks 1–3.
- Produces: documented, reusable component variants with loading, empty, error, disabled, focus, hover, pressed and selected states.

- [ ] Inventory the existing Button, ProductCard, ProductVisual, form fields, status labels, dialogs and empty states.
- [ ] Reuse existing components; split a component only when its responsibility or state model is demonstrably overloaded.
- [ ] Ensure product cards communicate source/verification and unknown price/stock states without fabricated social proof.
- [ ] Document component intent, token roles, RTL behavior and responsive variants.
- [ ] Add Storybook stories for missing high-value states before expanding the story count indiscriminately.
- [ ] Run `npm run build-storybook` and fix all build errors.

## Task 5: Motion and interaction language

**Files:**
- Inspect/modify existing files under `src/components/motion/`.
- Inspect: `src/hooks/use-prefers-reduced-motion.ts`.
- Inspect relevant component CSS Modules and motion tokens.

**Interfaces:**
- Consumes: motion duration/easing tokens and shared component states.
- Produces: a consistent interaction language using the existing Motion and CSS implementation.

- [ ] Inventory existing transitions, reveal, parallax, magnetic and page-transition behavior.
- [ ] Remove or consolidate duplicate motion patterns rather than adding a second animation engine.
- [ ] Define motion tiers: immediate feedback, standard interaction, editorial transition and rare cinematic moment.
- [ ] Verify `prefers-reduced-motion` removes nonessential motion without hiding content or actions.
- [ ] Verify touch behavior does not depend on hover or pointer precision.
- [ ] Profile motion on a mid-range Android device before enabling additional continuous effects.
- [ ] Run reduced-motion, keyboard, mobile and Playwright regression checks.

## Task 6: Design-system verification and release review

**Files:**
- Update the design documentation and existing tests only where evidence requires.
- No new runtime dependency is expected.

- [ ] Run `npm run lint`.
- [ ] Run `npm run typecheck`.
- [ ] Run `npm run tokens:build`.
- [ ] Run `npm run build` with `GITHUB_ACTIONS=true`.
- [ ] Run `npm test`.
- [ ] Run `npm run test:unit`.
- [ ] Run `npm run test:e2e` with Chromium installed.
- [ ] Run accessibility checks and manual keyboard/screen-reader review for key journeys.
- [ ] Run `npm run build-storybook`.
- [ ] Verify exported local assets resolve with the `/Test` base path.
- [ ] Record before/after screenshots and measurable performance results; do not claim Core Web Vitals targets without measurements.
- [ ] Open a small reviewable PR; merge only after required CI checks succeed and the repository owner approves.

## Acceptance criteria

PHASE 1 is complete only when:

- The approved palette is represented by consistent semantic tokens and has no unexplained color exceptions.
- Persian RTL typography and mixed-script product information are legible and stable.
- Shared shell and core components use consistent surfaces, spacing, focus and interaction states.
- Storybook documents the important reusable components and their meaningful states.
- Motion is coherent, touch-appropriate and reduced-motion safe.
- Existing catalog, cart, compare, search, auth and checkout paths remain functional.
- Static export and `/Test` asset paths remain correct.
- Lint, TypeScript, token build, production build, tests, E2E, accessibility checks and Storybook build have recorded results.
- No success claim is made without test/deployment evidence.
