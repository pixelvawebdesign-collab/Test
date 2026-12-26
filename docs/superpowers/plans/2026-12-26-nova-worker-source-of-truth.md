# NOVA Worker source-of-truth implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Version-control the deployed NOVA API, document both environments and enforce its API contract in CI.

**Architecture:** One shared Worker implementation serves two independently configured Workers. Node's built-in test runner exercises the handler without adding dependencies or changing frontend build behavior.

**Tech Stack:** Cloudflare Workers, Wrangler JSONC, JavaScript modules, Node.js test runner, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-26-nova-worker-source-of-truth-design.md`

## Global Constraints

- Keep GitHub Pages static export and `/Test` base path unchanged.
- Keep Test and NOVA-Staging isolated.
- Never commit Supabase keys or database passwords.
- Do not modify the legacy `test-api` Worker.
- Preserve deployed API behavior and the empty catalog.

## Review Focus

- Disallowed CORS origin must fail closed.
- Missing Supabase configuration and upstream failure must not leak provider details.
- Empty product catalogs must return valid empty collections.
- Unverified media must never be exposed.
- Rate-limit rejection and invalid pagination must return stable error envelopes.

---

### Task 1: Preserve deployed Worker source

**Files:**
- Create: `infra/cloudflare/shared/index.js`
- Create: `infra/cloudflare/shared/v1.js`
- Create: `infra/cloudflare/shared/storage.js`

- [ ] Extract the three modules from the deployed primary Worker and commit them unchanged.
- [ ] Compare the staging Worker modules and confirm they match the primary source.

### Task 2: Make environment configuration reproducible

**Files:**
- Create: `infra/cloudflare/nova-test-api/wrangler.jsonc`
- Create: `infra/cloudflare/nova-staging-api/wrangler.jsonc`

- [ ] Record the deployed Worker names, compatibility date, URLs, allowed origin, observability settings and rate-limit namespace.
- [ ] Keep `SUPABASE_ANON_KEY` out of both files.

### Task 3: Add API contract tests

**Files:**
- Create: `scripts/nova-worker.test.mjs`

- [ ] Test health, CORS, methods, 404, missing config, rate limiting, pagination, readiness, catalog collections, Persian search, product detail, verified media and generic upstream errors.
- [ ] Run `npm test`; expected: all existing and new tests pass.

### Task 4: Document operations

**Files:**
- Create: `docs/backend/README.md`

- [ ] Document route contract, environment separation, security model, deployment and live smoke commands.
- [ ] Confirm no frontend or database schema files are changed.

### Task 5: CI and integration gate

- [ ] Open a pull request from `chore/nova-worker-source-of-truth` to `main`.
- [ ] Wait for all required GitHub Actions checks.
- [ ] Fix only failures introduced by this work.
- [ ] Merge only when checks are green and review shows no secrets or environment crossover.

