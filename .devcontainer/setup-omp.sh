#!/usr/bin/env bash
set -euo pipefail

printf '\nNOVA Codespaces — Oh My Pi setup\n'
printf 'Platform: %s / %s\n' "$(uname -s)" "$(uname -m)"

case "$(uname -m)" in
  x86_64|amd64|aarch64|arm64) ;;
  *)
    printf 'Unsupported architecture for the official Oh My Pi binary: %s\n' "$(uname -m)" >&2
    exit 1
    ;;
esac

if ! command -v curl >/dev/null 2>&1; then
  printf 'curl is required but was not found.\n' >&2
  exit 1
fi

mkdir -p "$HOME/.local/bin"
export PI_INSTALL_DIR="$HOME/.local/bin"
export PATH="$PI_INSTALL_DIR:$PATH"

if command -v omp >/dev/null 2>&1 || [ -x "$PI_INSTALL_DIR/omp" ]; then
  printf 'Oh My Pi is already installed.\n'
else
  printf 'Installing the official prebuilt Oh My Pi binary (installer verifies SHA-256)...\n'
  curl -fsSL https://omp.sh/install | sh
fi

if [ -x "$PI_INSTALL_DIR/omp" ]; then
  OMP_BIN="$PI_INSTALL_DIR/omp"
elif command -v omp >/dev/null 2>&1; then
  OMP_BIN="$(command -v omp)"
else
  printf 'Installation finished, but omp was not found on PATH.\n' >&2
  exit 1
fi

printf '\nInstalled executable: %s\n' "$OMP_BIN"
"$OMP_BIN" --version

if ! grep -Fq 'export PATH="$HOME/.local/bin:$PATH"' "$HOME/.bashrc" 2>/dev/null; then
  printf '\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$HOME/.bashrc"
fi

printf '\nSetup complete. Start the agent with: omp\n'
printf 'No model provider, API key, or paid service has been configured.\n'
