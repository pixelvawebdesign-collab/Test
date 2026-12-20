#!/usr/bin/env bash
set -euo pipefail

# Install Frontman only in the local NOVA development checkout.
# This intentionally does not run in GitHub Actions or production builds.

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT"

if [[ ! -f package.json ]] || ! grep -q '"next"[[:space:]]*:[[:space:]]*"16\.' package.json; then
  echo "Error: run this from the NOVA repository root (Next.js 16 project)." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required." >&2
  exit 1
fi

node -e 'const [a,b]=process.versions.node.split(".").map(Number); if(a<22 || (a===22 && b<19)){console.error("Frontman requires Node.js 22.19+ according to its current quickstart.");process.exit(1)}'

echo "This will run Frontman's official Next.js installer in the local checkout."
echo "It may update package.json, package-lock.json, proxy.ts and instrumentation.ts."
echo "No API key will be written into the repository by this script."
read -r -p "Continue? [y/N] " answer
case "$answer" in y|Y|yes|YES) ;; *) echo "Cancelled."; exit 0 ;; esac

npx --yes @frontman-ai/nextjs install

echo
echo "Frontman installer finished. Review all changes before committing:"
git status --short
git diff -- package.json package-lock.json next.config.mjs proxy.ts src/proxy.ts instrumentation.ts src/instrumentation.ts
echo
echo "Next: run 'npm run dev' and open http://localhost:3000/frontman"
echo "Complete Frontman sign-in and connect an AI provider in its UI."
