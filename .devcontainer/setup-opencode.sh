#!/usr/bin/env bash
set -euo pipefail

printf '\nNOVA Codespaces — OpenCode setup\n'
printf 'Platform: %s / %s\n' "$(uname -s)" "$(uname -m)"

case "$(uname -s):$(uname -m)" in
  Linux:x86_64|Linux:aarch64|Linux:arm64) ;;
  *)
    printf 'Unsupported platform for the official OpenCode CLI installer: %s / %s\n' "$(uname -s)" "$(uname -m)" >&2
    exit 1
    ;;
esac

for command_name in curl tar; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    printf 'Required command not found: %s\n' "$command_name" >&2
    exit 1
  fi
done

INSTALL_DIR="$HOME/.opencode/bin"
mkdir -p "$INSTALL_DIR"
export PATH="$INSTALL_DIR:$PATH"

if [ -x "$INSTALL_DIR/opencode" ]; then
  printf 'OpenCode is already installed in the managed install directory.\n'
else
  printf 'Installing OpenCode using the official v2 installer...\n'
  curl -fsSL https://opencode.ai/v2/install | bash -s -- --no-modify-path
fi

if [ ! -x "$INSTALL_DIR/opencode" ] && ! command -v opencode >/dev/null 2>&1; then
  printf 'Installer completed, but the OpenCode executable was not found.\n' >&2
  exit 1
fi

if [ -x "$INSTALL_DIR/opencode" ]; then
  OPCODE_BIN="$INSTALL_DIR/opencode"
else
  OPCODE_BIN="$(command -v opencode)"
fi

if ! grep -Fq 'export PATH="$HOME/.opencode/bin:$PATH"' "$HOME/.bashrc" 2>/dev/null; then
  printf '\nexport PATH="$HOME/.opencode/bin:$PATH"\n' >> "$HOME/.bashrc"
fi

printf '\nInstalled executable: %s\n' "$OPCODE_BIN"
"$OPCODE_BIN" --version
printf '\nOpenCode setup complete. Run: opencode\n'
printf 'No model provider, API key, or paid service has been configured.\n'
