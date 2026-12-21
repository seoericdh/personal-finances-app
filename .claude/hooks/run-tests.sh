#!/bin/sh
command -v jq >/dev/null || { echo "run-tests hook skipped: jq is not installed" >&2; exit 0; }
[ "$(jq -r '.stop_hook_active // false')" = "true" ] && exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || { echo "run-tests hook skipped: run npm install first" >&2; exit 0; }

if ! output=$(npm test 2>&1); then
  echo "Tests failed. Fix them before finishing. If the failures are deliberate (you just wrote the tests first), say so and stop." >&2
  echo "$output" | tail -n 60 >&2
  exit 2
fi
