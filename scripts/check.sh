#!/usr/bin/env bash
set -euo pipefail

step() { printf '\n\033[0;34m[%s] %s\033[0m\n' "$1" "$2"; }

step "1/7" "Format"
npm run -s format:check
step "2/7" "Lint"
npm run -s lint
step "3/7" "Comments"
npm run -s comments:check
step "4/7" "Types"
npm run -s typecheck
step "5/7" "Tests"
npm run -s test
step "6/7" "Unused files, exports and packages"
npm run -s knip

if [ "${1:-}" = "--full" ]; then
  step "7/7" "Static export build"
  npm run -s build
  git checkout -- out && git clean -fdq out
else
  step "7/7" "Build skipped; run npm run check:full"
fi

printf '\n\033[0;32mAll checks passed.\033[0m\n'
