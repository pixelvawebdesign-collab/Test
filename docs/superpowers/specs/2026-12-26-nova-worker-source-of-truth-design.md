# NOVA Worker source-of-truth design

## Intent

Make the already deployed NOVA catalog API reproducible, testable and maintainable from the NOVA repository without changing its public API behavior or coupling the primary and staging environments.

## Goals

- Preserve the exact deployed Worker modules as shared, version-controlled source.
- Keep primary and staging Wrangler configuration separate, including Supabase URL and rate-limit namespace.
- Keep `SUPABASE_ANON_KEY` as a Cloudflare secret, never in source or config.
- Add Node built-in contract tests to the existing `npm test` CI command.
- Document API routes, response envelopes, security boundaries and live smoke checks.

## Non-goals

- No frontend integration in this phase.
- No Auth, checkout, orders, writes, inventory or admin endpoints.
- No database schema changes, seed data, Storage bucket changes or secret rotation.
- No behavioral rewrite of the currently deployed Worker.

## Approaches considered

1. Keep source only in the Cloudflare dashboard: least immediate work, but not reproducible or reviewable from GitHub.
2. Duplicate source in two Worker folders: clear separation, but creates drift risk between environments.
3. Shared Worker source with two explicit Wrangler configs: chosen because both deployed scripts currently run identical modules while using independent project URLs, secrets and rate-limit namespaces.

## Design

The shared entrypoint and modules live in `infra/cloudflare/shared/`. Each environment has its own `wrangler.jsonc` pointing to the shared entrypoint. A repository-level Node test file imports the deployed handler and tests health, CORS, method restrictions, readiness, catalog routes, validation, rate limiting, media filtering and generic upstream failures. The existing CI command already runs `scripts/*.test.mjs`, so no dependency or workflow change is required.

## Constraints

- Keep GitHub Pages static export and `/Test` base path untouched.
- Do not use any Pixelva project assets, credentials, database or infrastructure.
- Do not change the legacy `test-api` Worker.
- Preserve the deployed API contract and current empty-catalog behavior.
- Keep each Supabase environment independent.
