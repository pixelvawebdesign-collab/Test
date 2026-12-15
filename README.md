# Pixelva Frontend Lab

A component-driven frontend workspace for building and validating the Pixelva interface.

## Stack
- Next.js 16 + React 19 + TypeScript
- Storybook with the recommended Next.js + Vite framework
- Design tokens managed with Style Dictionary
- Accessibility checks with Storybook a11y and axe-core
- ESLint with Next.js rules and jsx-a11y
- Chromatic integration for visual review (requires a Chromatic project/token)

## Requirements
- Node.js 22.12+
- npm 10+

## Local development
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## Storybook
```bash
npm run storybook
```
Open http://localhost:6006.

## Quality checks
```bash
npm run lint
npm run typecheck
npm run build
```

## Design tokens
Edit `src/design-tokens/tokens.json`, then run `npm run tokens:build`. Generated CSS is written to `src/styles/generated/tokens.css`.

## External setup
- **Chromatic:** create a project at https://www.chromatic.com/ and add its token as the `CHROMATIC_PROJECT_TOKEN` GitHub Actions secret before automated publishing is enabled.
- **Tokens Studio:** install the Figma plugin at https://www.figma.com/community/plugin/843461159747178978/tokens-studio. It is a Figma plugin, not an npm package.

Never commit API keys, access tokens, or private credentials.
