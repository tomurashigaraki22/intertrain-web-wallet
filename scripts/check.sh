#!/usr/bin/env bash
set -euo pipefail

step() { printf '\n\033[0;34m[%s] %s\033[0m\n' "$1" "$2"; }

step "1/6" "Format"
npm run -s format:check
step "2/6" "Lint"
npm run -s lint
step "3/6" "Comments"
npm run -s comments:check
step "4/6" "Tests"
npm run -s test
step "5/6" "Unused files, exports and packages"
npm run -s knip

if [ "${1:-}" = "--full" ]; then
  step "6/6" "Static export build"
  npm run -s build
  git checkout -- out && git clean -fdq out
else
  step "6/6" "Build skipped; run npm run check:full"
fi

printf '\n\033[0;32mAll checks passed.\033[0m\n'
