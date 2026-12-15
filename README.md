# NOVA — Premium Digital Store

An independent, frontend-only storefront for discovering premium digital products. This repository is separate from all other projects and is developed in isolation.

## Current stack

- Next.js 16, React 19 and TypeScript
- CSS Modules and centralized CSS design tokens
- Style Dictionary for token generation
- Storybook with the Next.js + Vite framework
- Storybook a11y, axe-core and eslint-plugin-jsx-a11y foundations
- Chromatic integration (optional; requires a user-provided project token)

## Requirements

- Node.js 22.12+
- npm 10+

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Design tokens

Edit `src/design-tokens/tokens.json`, then run:

```bash
npm run tokens:build
```

Style Dictionary uses `style-dictionary.config.mjs` and writes generated CSS variables to `src/styles/generated/tokens.css`. Do not edit the generated file by hand.

## Storybook

```bash
npm run storybook
npm run build-storybook
```

## Quality checks

```bash
npm run lint
npm run typecheck
npm run tokens:build
npm run build
```

## Optional visual regression

Chromatic is not required for local development or the normal CI build. To enable publishing, create a Chromatic project and add its token as the GitHub Actions secret `CHROMATIC_PROJECT_TOKEN`. No token is stored in this repository.

## Frontend-only boundary

This phase uses local frontend data and client-side state only. It does not create APIs, databases, authentication, payment processing, or real orders. Future integration points should remain replaceable without coupling the UI to a backend.

## Implementation status

The repository is at the foundation stage. The storefront visual direction and initial landing page are being established; catalog data, listing/detail routes, search, cart, comparison, valid device-specific 3D assets, accessibility automation and performance measurements are not yet claimed as complete.

## Product media integrity

No device-specific 3D model or product image is bundled at this stage. Product imagery and models will only be presented as exact device assets after their model, generation, color and usage rights have been verified.
