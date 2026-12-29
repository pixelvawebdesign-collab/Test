# NOVA ORBIT — Phase 2 Experience

## Direction

NOVA ORBIT extends the existing homepage hero into a restrained architectural product universe. The composition combines a structural orbital gateway, a low circular platform, precision rings and a small ecosystem of abstract accessory silhouettes.

The scene is atmospheric brand art, not a product catalogue and not a source of product specifications. The generic geometry must never be described as an exact Apple, Samsung, Xiaomi or other branded product.

## Visual rules

- Keep the architectural frame legible and balanced around the central product ecosystem.
- Use Obsidian/Graphite depth, steel metallic structure and Electric cyan only for restrained structural signals.
- Avoid generic neon gradients, excessive bloom, dense particles and decorative glass.
- Preserve the existing homepage copy, shopping actions, category discovery and product cards.
- Do not let the 3D canvas obscure or intercept shopping interactions.

## Motion and accessibility

- The scene is progressive enhancement; the homepage remains complete without WebGL.
- Respect `prefers-reduced-motion`: accessory forms become static and the scene uses demand rendering.
- Keep the scene lazy-loaded through `HeroSceneSlot`.
- Keep particle count bounded and preserve the existing error boundary and 2D fallback.
- Do not add a second animation runtime. R3F owns scene animation; Motion owns DOM transitions.

## Performance and scope

- Reuse the existing Three.js, React Three Fiber, Drei and postprocessing dependencies.
- Keep geometry procedural and lightweight; no new model downloads, textures or third-party assets.
- Preserve GitHub Pages static export under `/Test`, routing, product data, image provenance and all storefront interactions.
- Do not change API contracts, Workers, Supabase, authentication, cart, checkout, payment or inventory behavior.

## Acceptance checks

- Lint and TypeScript checks pass.
- Static build and route smoke tests pass.
- Unit/component and Playwright/axe suites pass.
- Storybook build, CodeQL and secret scanning pass.
- Manual visual review covers desktop and narrow mobile widths, plus reduced-motion and WebGL fallback behavior.
