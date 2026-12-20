# NOVA GitHub Copilot instructions

Apply these instructions to every change in this repository. Also read the root `AGENTS.md` before making changes and follow the relevant skill in `.agents/skills/`.

## Project scope
- This is NOVA, an independent Persian-first, RTL, frontend-only static mobile-accessories storefront.
- Never reuse code, assets, credentials, data, or infrastructure from the separate Pixelva project.
- Do not introduce backend, authentication, checkout, payment, order processing, or server-side integrations.
- Do not invent product specifications, prices, stock, endorsements, image provenance, or licensing claims.

## Engineering constraints
- Preserve the pinned stack and existing architecture: Next.js 16.5.1, React 19.2.4, TypeScript 5.9.3, CSS Modules, Style Dictionary, Three.js / React Three Fiber, and Motion.
- Do not add or upgrade dependencies unless a concrete requirement is demonstrated and compatibility is checked.
- Preserve GitHub Pages static export and the `/Test` base path.
- Keep Persian content, RTL layout, responsive behavior, semantic HTML, keyboard support, visible focus, and reduced-motion support.
- Lazy-load and optimize 3D scenes; dispose GPU resources; provide non-WebGL fallbacks.
- Reuse existing components, tokens, utilities, and state patterns instead of creating parallel systems.

## Workflow
1. Inspect the relevant implementation and tests before editing.
2. Make focused changes on a feature branch; never push autonomous changes directly to `main`.
3. Add or update tests for behavior changes.
4. Run relevant lint, typecheck, unit, E2E, accessibility, static build, and Storybook checks when an execution environment is available.
5. Report exact checks run and outcomes. Never claim tests/builds passed unless actually executed.
6. Open a pull request with a concise summary and evidence; leave merging to the repository owner.

## Available NOVA custom agents
Use the repository's custom agent profiles when supported by the coding environment:
- `nova-frontend-architect`: architecture and implementation planning.
- `nova-ux-designer`: interface, RTL, responsive UX, and interaction design.
- `nova-performance`: rendering, assets, loading, and 3D performance.
- `nova-qa`: tests, accessibility, and regression review.

Use the matching NOVA skill under `.agents/skills/` for UI/UX, performance, quality, or 3D tasks. These profiles and skills guide compatible coding agents; they do not themselves start an agent or grant repository permissions.
