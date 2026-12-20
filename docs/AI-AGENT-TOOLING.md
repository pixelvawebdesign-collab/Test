# NOVA AI agent tooling

This repository now includes project-scoped agent instructions and reusable role profiles. These are development-time tools; they do not ship to the public storefront and do not add runtime JavaScript to the site.

## Added to this repository

- `AGENTS.md`: universal project rules and safe workflow for coding agents.
- `.agents/skills/nova-ui-ux`: design, RTL, responsive UX, and interaction guidance.
- `.agents/skills/nova-performance`: Next.js, React, 3D, image, and loading performance guidance.
- `.agents/skills/nova-quality`: tests, accessibility, browser behavior, and static export checks.
- `.agents/skills/nova-3d`: Three.js / React Three Fiber scene and model integrity guidance.
- `.github/agents/*.agent.md`: role profiles for Frontend Architect, UX Designer, Performance Engineer, and QA Engineer (for GitHub Copilot-compatible custom agents).

## Recommended external tools (not installed into the deployed website)

### Frontman
Open-source browser-assisted frontend coding agent for Next.js. It can select live UI elements and edit their source files during local development. It is not a production-site plugin and requires a supported LLM provider key (BYOK); its free trial is limited. Evaluate locally before enabling it in a shared workflow:
`npx @frontman-ai/nextjs install`

Upstream: https://github.com/frontman-ai/frontman

### Vercel Agent Skills
Useful upstream skill collection for React performance and web interface review. Its current React guidance targets newer framework/compiler lines in places; compare each rule with this repository's pinned versions before importing. Do not apply instructions requiring TypeScript 7 or newer APIs to this TypeScript 5.9 project.

Upstream: https://github.com/vercel-labs/agent-skills

### React Frontend Skills
A broad 18-skill pack covering React, Next.js, UI, testing, data, and architecture. The current published baseline includes TypeScript 7 and React 19.3 / Next.js 16.5 guidance; this repository uses TypeScript 5.9 and React 19.2, so it is intentionally not copied wholesale. Re-audit compatibility before adoption.

Upstream: https://github.com/PyModel/react-frontend-skills

### GitHub Agentic Workflows
Potential later addition for scheduled or issue-triggered agent automation. Not enabled here: it can run model-powered workflows against repository content and requires careful permissions, provider credentials, and explicit review gates. Do not give autonomous workflows write access to `main`.

Upstream: https://github.com/github/gh-aw

## Installation boundary

A coding agent must run in a developer environment or supported GitHub workflow to edit source files. A static GitHub Pages website cannot host or execute a coding agent. No agent runtime, API key, paid service, or new site dependency was added by this tooling pack.

## Validation

These are Markdown instruction files only. No application source, package manifest, lockfile, deployment workflow, or production asset was changed. Review the PR, then merge it to make the profiles available to collaborators.


## Frontman local setup for NOVA

The repository includes `scripts/setup-frontman.sh` as a guarded local installer. From a local clone, run:

```bash
bash scripts/setup-frontman.sh
```

The script checks that it is in the NOVA Next.js 16 repository and that Node.js is at least 22.19, asks for confirmation, then invokes Frontman's official installer. Review the resulting diff before committing. Start the development server with `npm run dev` and open `http://localhost:3000/frontman`.

Frontman requires a Frontman account (GitHub or Google sign-in) and a connected AI provider. The hosted free allowance is limited; provider/API usage may have separate charges. Do not paste API keys into source files or commit them. The integration is development-only; never expose a dev server publicly.

Official quickstart: https://frontman.sh/blog/getting-started/
