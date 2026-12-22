#!/bin/sh
payload=$(cat)

[ "${MAILBOX_REVIEW_ACTIVE:-0}" = "1" ] && exit 0

command -v jq >/dev/null || { echo "review-mailbox hook skipped: jq is not installed" >&2; exit 0; }

project_dir="${CLAUDE_PROJECT_DIR:-$(pwd)}"
cd "$project_dir" || exit 0

mailbox_dir="$project_dir/mailbox"
to_agy_dir="$mailbox_dir/to-agy"
to_claude_dir="$mailbox_dir/to-claude"
reviews_dir="$mailbox_dir/reviews"
archive_dir="$mailbox_dir/archive"
state_dir="$mailbox_dir/.state"
max_rounds="${MAX_REVIEW_ROUNDS:-2}"
review_timeout="${REVIEW_TIMEOUT:-6m}"

mkdir -p "$to_agy_dir" "$to_claude_dir" "$reviews_dir" "$archive_dir" "$state_dir"

resolve_agy_bin() {
  if [ -n "${AGY_BIN:-}" ] && [ -x "$AGY_BIN" ]; then
    printf '%s' "$AGY_BIN"
    return 0
  fi
  if found=$(command -v agy 2>/dev/null); then
    printf '%s' "$found"
    return 0
  fi
  if [ -x "/Applications/cmux.app/Contents/Resources/bin/agy" ]; then
    printf '%s' "/Applications/cmux.app/Contents/Resources/bin/agy"
    return 0
  fi
  return 1
}

find_oldest_pending_request() {
  for candidate in "$to_agy_dir"/*.md; do
    [ -f "$candidate" ] || continue
    printf '%s' "$candidate"
    return 0
  done
  return 1
}

next_message_number() {
  highest=0
  for dir in "$to_agy_dir" "$to_claude_dir" "$reviews_dir" "$archive_dir"; do
    for item in "$dir"/[0-9][0-9][0-9]-*; do
      [ -f "$item" ] || continue
      base=$(basename "$item")
      prefix=${base%%-*}
      num=$(printf '%s' "$prefix" | sed 's/^0*//')
      [ -n "$num" ] || num=0
      if [ "$num" -gt "$highest" ]; then
        highest=$num
      fi
    done
  done
  printf '%03d' $((highest + 1))
}

read_session_key() {
  raw_session=$(printf '%s' "$payload" | jq -r '.session_id // "default"')
  cleaned=$(printf '%s' "$raw_session" | tr -cd 'A-Za-z0-9_-')
  [ -n "$cleaned" ] && printf '%s' "$cleaned" || printf 'default'
}

read_current_round() {
  round_file="$1"
  stop_active=$(printf '%s' "$payload" | jq -r '.stop_hook_active // false')
  if [ "$stop_active" != "true" ]; then
    printf '0\n' > "$round_file"
    printf '0'
    return 0
  fi
  if [ -f "$round_file" ]; then
    val=$(tr -cd '0-9' < "$round_file")
    [ -n "$val" ] && printf '%s' "$val" || printf '0'
    return 0
  fi
  printf '0'
}

build_review_prompt() {
  request_path="$1"
  round_num="$2"
  rel_request=${request_path#"$project_dir/"}
  git_status=$(git status --short 2>/dev/null || true)
  git_diff=$(git diff 2>/dev/null | head -n 400 || true)
  cat <<EOF
You are the read-only code reviewer (Antigravity) for this repository.
Follow mailbox/PROTOCOL.md and AGENTS.md.
This is review round $round_num of $max_rounds.

Do not edit any files and do not write files into mailbox/. Use file-reading tools and the git context below (only run allowed git or test commands if requested).

Start your response with exactly one of these lines:
VERDICT: APPROVED
or
VERDICT: CHANGES_REQUESTED

Then provide a concise review listing specific findings (with file paths) or confirming why the changes look good.

## Pending Review Request ($rel_request)
$(cat "$request_path")

## Git Status
${git_status:-Clean working tree.}

## Git Diff (first 400 lines)
${git_diff:-No unstaged diff.}
EOF
}

is_approved() {
  review_file="$1"
  grep -Eiq '^[[:space:]*#>-]*VERDICT:[[:space:]]*APPROVED([^A-Za-z0-9_-]|$)' "$review_file"
}

emit_system_message() {
  jq -n --arg msg "$1" '{continue: true, suppressOutput: false, systemMessage: $msg}'
}

pending_request=$(find_oldest_pending_request) || exit 0

session_key=$(read_session_key)
round_file="$state_dir/claude-$session_key.round"
current_round=$(read_current_round "$round_file")

if [ "$current_round" -ge "$max_rounds" ]; then
  emit_system_message "Review cap ($max_rounds rounds) already reached for this turn. Left $(basename "$pending_request") in mailbox/to-agy/ for manual review."
  exit 0
fi

agy_bin=$(resolve_agy_bin) || {
  emit_system_message "Antigravity review skipped: agy CLI not found."
  exit 0
}

next_round=$((current_round + 1))
prompt=$(build_review_prompt "$pending_request" "$next_round")
temp_review="$state_dir/claude-$session_key.tmp.md"
err_file="$state_dir/claude-$session_key.err"
review_settings='{"permissions":{"allow":["command(git status)","command(git diff)","command(git log)","command(npm test)","command(npm run test:e2e)"]}}'

if ! MAILBOX_REVIEW_ACTIVE=1 "$agy_bin" --settings "$review_settings" --print-timeout "$review_timeout" --disable-slash-commands -p "$prompt" > "$temp_review" 2>"$err_file" || [ ! -s "$temp_review" ]; then
  rm -f "$temp_review"
  emit_system_message "Antigravity review failed to run; left $(basename "$pending_request") in mailbox/to-agy/. Check mailbox/.state/claude-$session_key.err."
  exit 0
fi

printf '%s\n' "$next_round" > "$round_file"
next_num=$(next_message_number)
request_name=$(basename "$pending_request")
review_file="$reviews_dir/${next_num}-agy-review-round-${next_round}.md"

{
  printf '# %s — Antigravity Review (Round %s of %s)\n\n' "$next_num" "$next_round" "$max_rounds"
  printf -- '- **From:** agy\n'
  printf -- '- **To:** claude\n'
  printf -- '- **Reviewed:** `mailbox/archive/%s`\n\n' "$request_name"
  cat "$temp_review"
} > "$review_file"

rm -f "$temp_review" "$err_file"
mv "$pending_request" "$archive_dir/$request_name"

rel_review=${review_file#"$project_dir/"}

if is_approved "$review_file"; then
  {
    printf 'Antigravity review (round %s of %s): APPROVED.\n' "$next_round" "$max_rounds"
    printf 'Full review saved at %s.\n' "$rel_review"
    printf 'Summarize the review for the user, including any optional suggestions, then stop. Do NOT edit any files, start new work or write another review request.\n\n'
    cat "$review_file"
  } >&2
  exit 2
fi

if [ "$next_round" -lt "$max_rounds" ]; then
  {
    printf 'Antigravity review (round %s of %s) requested changes.\n' "$next_round" "$max_rounds"
    printf 'Full review saved at %s.\n' "$rel_review"
    printf 'Fix the issues, drop a new numbered review request in mailbox/to-agy/, and finish your turn for round %s.\n\n' "$((next_round + 1))"
    cat "$review_file"
  } >&2
  exit 2
fi

{
  printf '\n---\n**Escalation:** Reached the %s-round review cap. Human review needed.\n' "$max_rounds"
} >> "$review_file"

{
  printf 'Antigravity review (round %s of %s) still requested changes. You have reached the %s-round review cap.\n' "$next_round" "$max_rounds" "$max_rounds"
  printf 'Do NOT edit any code and do NOT write another file to mailbox/to-agy/.\n'
  printf 'Summarize the remaining findings from %s for the user and ask how they want to proceed.\n\n' "$rel_review"
  cat "$review_file"
} >&2
exit 2
