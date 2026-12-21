# Run Oh My Pi in NOVA GitHub Codespaces

This setup is development-only. It does not add agent code or dependencies to the deployed storefront.

## What this config does

- Uses the official GitHub-maintained JavaScript/Node devcontainer image (Node 22 line).
- Installs the official prebuilt Oh My Pi CLI with its upstream installer.
- The upstream installer verifies the downloaded binary's SHA-256.
- Forwards the NOVA dev server (3000) and Storybook (6006) as private Codespaces ports by default.
- Does not configure a model provider, API key, or paid service.
- Does not install npm dependencies automatically; use `npm ci` when you want to run the NOVA app.

Official Oh My Pi installation instructions: https://github.com/can1357/oh-my-pi#install

## Apply this setup to an existing Codespace

Open the NOVA repository Codespace terminal and run:

```bash
git fetch origin
git switch feat/codespaces-oh-my-pi
bash .devcontainer/setup-omp.sh
omp --version
```

If `git switch` says the branch is not available locally, run:

```bash
git fetch origin feat/codespaces-oh-my-pi:feat/codespaces-oh-my-pi
git switch feat/codespaces-oh-my-pi
```

The `.devcontainer/devcontainer.json` configuration is automatically used for newly created Codespaces. For an existing Codespace, running the setup script above is sufficient to install OMP; a container rebuild is not required.

## Control the same Codespace from Android Termux

Install GitHub CLI if needed:

```bash
pkg install gh
gh auth login -h github.com -p https -w
gh codespace list
```

Complete the browser authentication prompt. Then connect using the exact Codespace name shown by `gh codespace list`:

```bash
gh codespace ssh -c YOUR_CODESPACE_NAME
```

Inside the remote shell, check the workspace and start the agent:

```bash
pwd
uname -m
omp
```

Run `exit` to disconnect. The agent and repository files run in the Codespace, not on the phone. The Codespace must be running; stopping it ends the remote session.

## Connect OMP to a model provider

OMP installation and model access are separate. On first launch, inspect the provider/model choices available in OMP. Do not paste credentials into repository files, chat messages, shell history, or commits. Do not assume a model is free merely because it appears in a provider list.

The previously tested OVHcloud anonymous endpoint may be evaluated as an OpenAI-compatible provider only after confirming that the current OMP release supports custom OpenAI-compatible endpoints and that the selected model is still available at no cost. This setup intentionally does not write provider credentials or model settings.

## NOVA safety rules

- Work only in this repository and on a feature branch.
- Do not switch to or push directly to `main`.
- Preserve all existing and uncommitted changes; never reset, clean, discard, or overwrite user work.
- Do not mix in Pixelva code, assets, credentials, backends, or infrastructure.
- Keep NOVA frontend-only and compatible with GitHub Pages static export under `/Test`.
- Do not invent product data, pricing, availability, image rights, or manufacturer claims.
- Review every diff and run relevant checks before opening a PR.
- Never grant an agent unattended write access to `main`.

## Useful NOVA commands

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm run tokens:build
npm run build
npm test
npm run test:unit
npm run build-storybook
```

Playwright browser tests additionally require Chromium to be installed in the Codespace.
