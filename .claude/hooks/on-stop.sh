#!/bin/sh
payload=$(cat)

[ "${MAILBOX_REVIEW_ACTIVE:-0}" = "1" ] && exit 0

project_dir="${CLAUDE_PROJECT_DIR:-$(pwd)}"
hooks_dir="$project_dir/.claude/hooks"
state_dir="$project_dir/mailbox/.state"

reset_round_counter_if_new_turn() {
  command -v jq >/dev/null || return 0
  stop_active=$(printf '%s' "$payload" | jq -r '.stop_hook_active // false')
  [ "$stop_active" = "true" ] && return 0
  raw_session=$(printf '%s' "$payload" | jq -r '.session_id // "default"')
  session_key=$(printf '%s' "$raw_session" | tr -cd 'A-Za-z0-9_-')
  [ -n "$session_key" ] || session_key="default"
  mkdir -p "$state_dir"
  printf '0\n' > "$state_dir/claude-$session_key.round"
}

reset_round_counter_if_new_turn

if [ -x "$hooks_dir/run-tests.sh" ]; then
  printf '%s' "$payload" | "$hooks_dir/run-tests.sh"
  test_status=$?
  [ "$test_status" -ne 0 ] && exit "$test_status"
fi

if [ -x "$hooks_dir/review-mailbox.sh" ]; then
  printf '%s' "$payload" | "$hooks_dir/review-mailbox.sh"
  exit $?
fi

exit 0
