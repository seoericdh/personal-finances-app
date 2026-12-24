#!/bin/sh
command -v jq >/dev/null || { echo "run-tests hook skipped: jq is not installed" >&2; exit 0; }
[ "$(jq -r '.stop_hook_active // false')" = "true" ] && exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || { echo "run-tests hook skipped: run npm install first" >&2; exit 0; }

fingerprint_code() {
  git ls-files -z --cached --others --exclude-standard -- . ':!*.md' ':!docs' ':!openspec' ':!mailbox' ':!mockups' |
    xargs -0 shasum 2>/dev/null |
    shasum
}

passed_file="$(git rev-parse --git-dir)/last-tested-code"
current_code=$(fingerprint_code)
[ -f "$passed_file" ] && [ "$(cat "$passed_file")" = "$current_code" ] && exit 0

run_check() {
  label="$1"
  shift
  if ! output=$("$@" 2>&1); then
    echo "$label failed. Fix them before finishing. If the failures are deliberate (you just wrote the tests first), say so and stop." >&2
    echo "$output" | tail -n 60 >&2
    exit 2
  fi
}

run_check "Unit tests" npm test
run_check "Browser tests" npm run test:e2e
printf '%s\n' "$current_code" > "$passed_file"
