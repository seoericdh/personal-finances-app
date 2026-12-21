#!/bin/sh
file=$(jq -r '.tool_input.file_path // empty')
[ -n "$file" ] && [ -f "$file" ] || exit 0

case "$file" in
  */node_modules/*|*/openspec/*|*/docs/*) exit 0 ;;
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs|*.json|*.css|*.html) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || exit 0

npx prettier --write "$file" >/dev/null 2>&1

case "$file" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs)
    if ! output=$(npx eslint "$file" 2>&1); then
      echo "$output" >&2
      exit 2
    fi
    ;;
esac
