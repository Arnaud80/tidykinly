#!/bin/sh
# Start the development server from shells that do not initialize NVM.
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$project_dir"

if ! command -v npm >/dev/null 2>&1; then
  nvm_script="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
  if [ -s "$nvm_script" ]; then
    # NVM expects unset variables while loading in some shell versions.
    set +u
    . "$nvm_script"
    nvm use
    set -u
  fi
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm was not found. Install Node.js 24 with npm, or initialize your Node version manager in this terminal." >&2
  exit 127
fi

exec npm run dev -- "$@"
