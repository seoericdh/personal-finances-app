#!/bin/sh
payload=$(cat)

emit_stop() {
  printf '{"decision":"stop"}\n'
  exit 0
}

[ "${MAILBOX_REVIEW_ACTIVE:-0}" = "1" ] && emit_stop

command -v jq >/dev/null || emit_stop

termination_reason=$(printf '%s' "$payload" | jq -r '.terminationReason // "NO_TOOL_CALL"')
if [ -n "$termination_reason" ] && [ "$termination_reason" != "NO_TOOL_CALL" ]; then
  emit_stop
fi

project_dir=$(cd "$(dirname "$0")/../.." && pwd)
cd "$project_dir" || emit_stop

mailbox_dir="$project_dir/mailbox"
to_agy_dir="$mailbox_dir/to-agy"
to_claude_dir="$mailbox_dir/to-claude"
reviews_dir="$mailbox_dir/reviews"
archive_dir="$mailbox_dir/archive"
state_dir="$mailbox_dir/.state"
max_rounds="${MAX_REVIEW_ROUNDS:-2}"

mkdir -p "$to_agy_dir" "$to_claude_dir" "$reviews_dir" "$archive_dir" "$state_dir"

resolve_claude_bin() {
  if [ -n "${CLAUDE_BIN:-}" ] && [ -x "$CLAUDE_BIN" ]; then
    printf '%s' "$CLAUDE_BIN"
    return 0
  fi
  if found=$(command -v claude 2>/dev/null); then
    printf '%s' "$found"
    return 0
  fi
  for candidate in "$HOME/.local/bin/claude" "/opt/homebrew/bin/claude" "/usr/local/bin/claude"; do
    if [ -x "$candidate" ]; then
      printf '%s' "$candidate"
      return 0
    fi
  done
  return 1
}

find_oldest_pending_request() {
  for candidate in "$to_claude_dir"/*.md; do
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

read_conversation_key() {
  raw_id=$(printf '%s' "$payload" | jq -r '.conversationId // "default"')
  cleaned=$(printf '%s' "$raw_id" | tr -cd 'A-Za-z0-9_-')
  [ -n "$cleaned" ] && printf '%s' "$cleaned" || printf 'default'
}

read_current_round() {
  round_file="$1"
  continuation_active=$(printf '%s' "$payload" | jq -r '.continuationActive // false')
  if [ "$continuation_active" != "true" ]; then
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
You are the read-only code reviewer (Claude) for this repository.
Follow mailbox/PROTOCOL.md and AGENTS.md.
This is review round $round_num of $max_rounds.

Do not edit any files and do not write files into mailbox/. Use read-only tools and the git context below (only run allowed git or test commands if requested).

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

emit_continue() {
  jq -n --arg reason "$1" '{decision: "continue", reason: $reason}'
  exit 0
}

pending_request=$(find_oldest_pending_request) || emit_stop

conversation_key=$(read_conversation_key)
round_file="$state_dir/agy-$conversation_key.round"
current_round=$(read_current_round "$round_file")

if [ "$current_round" -ge "$max_rounds" ]; then
  emit_stop
fi

claude_bin=$(resolve_claude_bin) || emit_stop

next_round=$((current_round + 1))
prompt=$(build_review_prompt "$pending_request" "$next_round")
temp_review="$state_dir/agy-$conversation_key.tmp.md"
err_file="$state_dir/agy-$conversation_key.err"
allowed_tools="Read,Grep,Glob,Bash(git status:*),Bash(git diff:*),Bash(git log:*),Bash(npm test),Bash(npm run test:e2e)"

if ! MAILBOX_REVIEW_ACTIVE=1 "$claude_bin" -p "$prompt" --permission-mode dontAsk --allowedTools "$allowed_tools" > "$temp_review" 2>"$err_file" || [ ! -s "$temp_review" ]; then
  rm -f "$temp_review"
  emit_stop
fi

printf '%s\n' "$next_round" > "$round_file"
next_num=$(next_message_number)
request_name=$(basename "$pending_request")
review_file="$reviews_dir/${next_num}-claude-review-round-${next_round}.md"

{
  printf '# %s — Claude Review (Round %s of %s)\n\n' "$next_num" "$next_round" "$max_rounds"
  printf -- '- **From:** claude\n'
  printf -- '- **To:** agy\n'
  printf -- '- **Reviewed:** `mailbox/archive/%s`\n\n' "$request_name"
  cat "$temp_review"
} > "$review_file"

rm -f "$temp_review" "$err_file"
mv "$pending_request" "$archive_dir/$request_name"

rel_review=${review_file#"$project_dir/"}

if is_approved "$review_file"; then
  review_body=$(cat "$review_file")
  reason=$(printf 'Claude review (round %s of %s): APPROVED.\nFull review saved at %s.\nSummarize the review for the user, including any optional suggestions, then stop. Do NOT edit any files, start new work or write another review request.\n\n%s' "$next_round" "$max_rounds" "$rel_review" "$review_body")
  emit_continue "$reason"
fi

review_body=$(cat "$review_file")

if [ "$next_round" -lt "$max_rounds" ]; then
  reason=$(printf 'Claude review (round %s of %s) requested changes.\nFull review saved at %s.\nFix the issues, drop a new numbered review request in mailbox/to-claude/, and finish your turn for round %s.\n\n%s' "$next_round" "$max_rounds" "$rel_review" "$((next_round + 1))" "$review_body")
  emit_continue "$reason"
fi

{
  printf '\n---\n**Escalation:** Reached the %s-round review cap. Human review needed.\n' "$max_rounds"
} >> "$review_file"

review_body=$(cat "$review_file")
reason=$(printf 'Claude review (round %s of %s) still requested changes. You have reached the %s-round review cap.\nDo NOT edit any code and do NOT write another file to mailbox/to-claude/.\nSummarize the remaining findings from %s for the user and ask how they want to proceed.\n\n%s' "$next_round" "$max_rounds" "$max_rounds" "$rel_review" "$review_body")
emit_continue "$reason"
