# NOVA repository agent instructions

These instructions apply to every AI coding agent working in this repository.

## Project boundaries
- This is the independent `pixelvawebdesign-collab/Test` project, named NOVA. Never import code, assets, credentials, APIs, databases, or infrastructure from the separate Pixelva project.
- This is a Persian-first RTL, frontend-only static catalog. Do not add checkout, payments, accounts, order submission, inventory, server-side forms, or backend integrations unless the owner explicitly changes scope.
- Do not claim prices, stock, product specifications, product-image rights, or manufacturer endorsements without verified evidence.
- Never assign generic 3D renders to named manufacturer product records. Preserve the existing product-media provenance and licensing workflow.

## Existing stack — preserve it
- Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3
- CSS Modules and centralized design tokens / Style Dictionary
- Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, Motion 15.0.3
- Storybook 9.1, Vitest 5.1, Playwright 1.66, axe-core 4.14
- GitHub Pages static export under the `/Test` base path

Do not blindly upgrade framework majors or add Tailwind, another state manager, animation engine, API client, database SDK, auth, or payment dependencies. Check the actual code and measure a concrete need first. The React skill pack currently targeting TypeScript 7 must not be applied as-is to this TypeScript 5.9 project.

## Engineering rules
- Inspect existing components, design tokens, state providers, and tests before editing.
- Prefer small, composable changes and existing patterns. Avoid parallel implementations and unnecessary dependencies.
- Keep RTL, Persian copy, keyboard access, visible focus, semantic HTML, reduced-motion support, and mobile layouts intact.
- Treat Three.js scenes as performance-sensitive: lazy-load, dispose resources, avoid unnecessary renders, provide fallbacks, and respect reduced motion.
- Use local static assets and root-relative URLs compatible with GitHub Pages. Validate image provenance and exact model/colour matching.
- Do not expose secrets or add tokens to source control. Optional third-party services must remain disabled unless configured by the owner.
- Never auto-merge or push unreviewed autonomous changes to `main`.

## Required validation
Run the relevant checks when an execution environment is available:
`npm run lint`, `npm run typecheck`, `npm run tokens:build`, `npm run build`, `npm test`, `npm run test:unit`, `npm run test:e2e`, and `npm run build-storybook`.
For browser tests install Chromium with `npx playwright install chromium`.
Do not claim a check passed unless it was actually run. Explain skipped checks and any remaining risk.

## Agent workflow
1. State the intended change and inspect relevant files.
2. Make changes on a feature branch.
3. Add or update tests and documentation.
4. Run checks and report exact outcomes.
5. Open a pull request with a concise summary and test evidence. Leave merging to the repository owner.
