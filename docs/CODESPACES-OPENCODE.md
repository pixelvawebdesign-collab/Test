# Run OpenCode in NOVA GitHub Codespaces

This adds the official OpenCode CLI as a development tool. It does not add runtime dependencies to the storefront or change the deployed GitHub Pages site.

## What is prepared

- The Codespaces post-create hook installs both Oh My Pi and OpenCode, keeping OMP available for comparison.
- OpenCode is installed using the official v2 installer into `~/.opencode/bin`.
- The project-level `opencode.json` asks before shell commands and file edits, permits routine Git inspection, blocks `git push`, denies reading/editing `.env*` files, and asks before accessing paths outside the project.
- No provider, API key, model, or paid subscription is configured.
- The existing NOVA skills and `AGENTS.md` remain in place; OpenCode can use the project instructions while working in this repository.

Official docs:
- Installation and CLI: https://opencode.ai/docs/
- Providers and custom OpenAI-compatible endpoints: https://opencode.ai/docs/providers
- Agents: https://opencode.ai/docs/agents
- Permissions: https://opencode.ai/docs/permissions

## Apply to an existing Codespace

From the repository terminal:

```bash
git status --short --branch
git fetch origin
git switch feat/codespaces-opencode
bash .devcontainer/setup-opencode.sh
opencode --version
```

If the branch is not available locally:

```bash
git fetch origin feat/codespaces-opencode:feat/codespaces-opencode
git switch feat/codespaces-opencode
bash .devcontainer/setup-opencode.sh
```

Do not switch branches if `git status` shows local changes you have not committed or otherwise safely preserved. The setup script can be run on the current branch if you only want to install the CLI without switching.

The devcontainer post-create hook installs both agents for newly created/rebuilt Codespaces. Existing Codespaces do not need a rebuild; run the setup script manually.

## Control it from Android Termux

Install GitHub CLI and authenticate if not already done:

```bash
pkg install gh
gh auth login -h github.com -p https -w
gh codespace list
```

Connect to the exact Codespace name returned by the list:

```bash
gh codespace ssh -c YOUR_CODESPACE_NAME
```

Then, in the remote shell:

```bash
cd /workspaces/Test
opencode
```

The current Codespace workspace path may differ; use `pwd` if `/workspaces/Test` is not correct. The TUI runs remotely and is controlled from the Termux SSH session. Use `exit` to disconnect.

## Connect a model later

OpenCode and its model provider are separate. On first run, use `/connect` to inspect providers actually available to your account, then `/models` to select a model. Do not assume a listed model is free or has unlimited usage.

The previously tested OVHcloud anonymous endpoint can be evaluated later as a custom OpenAI-compatible provider. The official provider format is documented at https://opencode.ai/docs/providers. Do not put credentials in `opencode.json`, repository files, chat, shell history, or commits. The setup intentionally leaves provider configuration untouched until endpoint compatibility and current free access are verified.

## NOVA guardrails

- Work only in this repository and on a feature branch.
- Never switch to or push directly to `main`.
- Preserve all existing and uncommitted changes; never reset, clean, discard, or overwrite user work.
- Do not mix in Pixelva code, assets, data, backend, or infrastructure.
- Keep NOVA frontend-only and compatible with GitHub Pages static export under `/Test`.
- Do not invent product data, pricing, availability, image rights, or manufacturer claims.
- Review every diff and run relevant checks before proposing a PR.
- Never grant an agent unattended write access to `main`.

Useful checks: `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test`.
