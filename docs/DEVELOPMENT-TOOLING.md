# NOVA development and quality tooling

This document describes the tools selected for the existing NOVA repository. The aim is to add missing test coverage without replacing the Next.js application, CSS Modules, state provider, 3D stack, or Storybook setup.

## Already installed — do not install a second copy

- Next.js 16.5.1, React 19.2.4, and TypeScript 5.9.3
- Three.js 0.182.0, React Three Fiber 9.8.2, Drei 10.7.9, and Postprocessing 3.2.2
- Style Dictionary 4.4.0
- Storybook 9.1.21, the Next.js/Vite framework, Docs, and Accessibility addons
- ESLint 9, eslint-config-next, eslint-plugin-jsx-a11y, and axe-core
- Node type definitions and Three.js type definitions

These already cover the framework, application rendering, 3D scenes, design tokens, component documentation, linting, and the static storefront. No separate styling framework, state library, animation engine, database SDK, or payment/authentication package is required for the frontend-only scope.

## Added development dependencies

| Package | Version | Purpose |
|---|---:|---|
| `vitest` | 5.1.2 | Fast unit/component test runner |
| `vite` | 6.4.6 | Vitest transform/runtime; pinned to the Vite 6 line to avoid a major Storybook toolchain change |
| `jsdom` | 27.3.0 | DOM environment for component tests; compatible with the repository's Node 22.12 minimum |
| `@testing-library/react` | 16.3.3 | React component rendering and accessible queries |
| `@testing-library/user-event` | 14.6.15 | Realistic keyboard and pointer interactions in component tests |
| `@testing-library/jest-dom` | 8.0.0 | DOM-specific assertions for Vitest |
| `@playwright/test` | 1.66.1 | Real-browser end-to-end tests |
| `@axe-core/playwright` | 4.14.1 | Automated accessibility smoke scans in Playwright |
| `axe-core` | 4.14.1 | Keep the direct axe engine aligned with the Playwright integration |

All versions are pinned exactly in `package.json`. These are development-only tools and are not shipped in the storefront runtime bundle.

## Commands

Install project packages:

```bash
npm install
```

Install Chromium for browser tests (once per development machine):

```bash
npx playwright install chromium
```

Run the checks:

```bash
npm run lint
npm run typecheck
npm run tokens:build
npm run build
npm test
npm run test:unit
npm run test:e2e
npm run build-storybook
```

The existing `npm test` command remains the static-export route smoke suite. Run it after `npm run build`. Playwright also runs against the generated `out/` folder through `scripts/serve-static.mjs`; this mirrors the static-hosting model and uses the `/Test` base path when running in GitHub Actions.

For focused development, use `npm run test:unit:watch` or `npm run test:e2e:ui`.

## CI

The main-branch workflow now runs unit/component tests and Playwright Chromium checks after the static export has been built. It installs the Chromium runtime on the GitHub-hosted runner and builds Storybook before deploying the Pages artifact. The existing lint, type-check, token build, static build, and route smoke tests remain in place.

## Deliberately not added

- Redux/Zustand or another state manager: the app already has a store provider and local persistence.
- TanStack Query or API client libraries: this phase has no real backend or production API.
- Tailwind or another styling system: the project uses CSS Modules and generated design tokens.
- Framer Motion/GSAP: existing CSS and React Three Fiber motion should be reused unless a measured feature gap justifies another runtime dependency.
- Zod or form-service packages: there is no validated API boundary or server-side form submission in this frontend-only phase.
- Authentication, payment, database, analytics, and newsletter SDKs: they would imply integrations explicitly excluded by the current scope.

## Lockfile status

A committed npm lockfile (lockfileVersion 3) is present and the root package manifest is pinned to exact versions. CI uses `npm ci` so dependency installation is reproducible. Keep `package.json` and `package-lock.json` in sync in the same pull request; do not hand-edit transitive lockfile entries.


## Additional language and repository security foundation

The repository uses only languages that have a concrete job today:

- **JavaScript / TypeScript:** storefront, UI, data models, unit tests, browser tests, and Storybook.
- **Python 3.11:** the isolated product-image download, segmentation, and PNG validation pipeline.
- **Shell and YAML:** local setup scripts and GitHub Actions automation.

No Rust, Go, Ruby, PHP, Java, or .NET runtime is installed because no current NOVA source or deployment task needs them. Adding unused language runtimes would increase setup time and maintenance without improving the storefront.

The security/tooling layer adds:

- CodeQL analysis for JavaScript/TypeScript and Python.
- Gitleaks scanning for accidental credentials in repository history and changes.
- Dependabot updates for npm, pip, and GitHub Actions.
- Ruff 0.17.7 for focused Python linting of the image pipeline.

These checks are development/CI tools. They do not add JavaScript to the deployed storefront. The image pipeline remains a controlled GitHub Actions task and is not executed by the public website.
