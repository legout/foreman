# Host: Orca IDE (local)

Start Foreman inside the project's Orca Git workspace. Use the session's `ORCA_CLI_COMMAND` executable, quoted, for every call. If `ORCA_CLI_COMMAND` is unset (for example Pi in an Orca terminal), export it first: `$ORCA_CLI_BIN_DIR/orca` on macOS, `orca-dev` when `ORCA_DEV_REPO_ROOT` is set, `orca-ide` on Linux. Don't probe bare `orca` on Linux (screen reader). Read `skills get orchestration` from that executable first; its guide and receipts govern supervision. Use `--environment local` throughout. Stop if the workspace, coordinator identity or runtime can't be verified. No paired-server dispatch or terminal automation.

## Run and placement

- Check `worktree current --json`, `agent installed --json` and `agent models --agent <cli> --json`. Use the owner's selected profile and a supported agent/model/effort combination; Pi takes `provider/model` and maps `--effort` to thinking. Don't silently drop settings.
- Inspect `orchestration run-current --json`. For a new factory scope use `orchestration run-create --environment local --objective "<owner/repo> <scope>" --json` once. Record the Run ID in the [start comment](../dispatch.md#start-attempts); reuse that Run after compaction. Don't take over another coordinator or rebind unrelated runs.
- Fetch the base ref. Pin its full SHA in the brief, along with the expected new child name and repository. For a first writer, specify Orca's generated branch as the initial placement: verify it against the named child with `worktree current`, check cwd, clean tree and HEAD, then `git switch -c issue/<n>-<slug>` and verify the branch before editing. Never reset an existing branch.
- Give every read-only role a fresh child at the fetched PR head or integrated verification SHA. Verify HEAD before reading. Forbid edits, commits and pushes in the brief; disclose when read-only is by instruction, not enforced.

## Start

Use the [brief](../dispatch.md#brief) as the spec file, including its ROLE and ATTEMPT lines. Add these worker instructions:

> Follow Orca's Task/Dispatch preamble. For interim progress use `orchestration task-update --note`; if you need an answer mid-task, use `orchestration ask --question` and end the turn. For a final report (including BLOCKED), post on GitHub first, then send exactly one `worker_done` per the preamble with the report URL and outcome. A completed review can report fix-first; an unfinished assignment is failed.

After recording the attempt, substitute the verified values:

```sh
"$ORCA_CLI_COMMAND" orchestration worker-start --environment local --run "$run" \
  --task-title "$role-$issue-$uuid" --spec-file "$brief" \
  --worktree new-child --name "$child" --base-branch "$ref" --setup skip \
  --agent "$cli" --model "$model" --effort "$thinking" --json
```

For a subsequent writer replace **all** creation flags (`--worktree new-child` through `--setup skip`) with `--worktree "id:$workspace"` using the previous workspace ID after the writer settles. Verify the issue branch, current SHA and any preserved changes. Use a fresh agent, never `--terminal`. Run only project-approved setup in the child.

Check the receipt, not just exit code. Follow `next`; confirm readiness and placement before recording Task ID and **Dispatch ID** as active. Keep workspace paths private. Never schedule successors on Orca Task completion: GitHub dependencies, report checks and lane gates decide.

## Wake, recovery and release

- Yield after dispatch. Act on delivered messages or run the exact `check` command in a wake. Never poll or drain mail in a status script. Answer authorized questions with `orchestration reply --id <message> --body-file <file>`; otherwise ask the owner. Steer only a verified in-flight worker with `orchestration send --to dispatch:<id> --subject "<topic>" --body-file <file>`.
- On resume, join `orchestration task-list --run <run> --json` (exact attempt title) and `orchestration worker-list --run <run> --json` (all pages) by Task and current Dispatch ID. Check workspace, parent and SHA; use `worker-show --dispatch <id>` and `worker-read --dispatch <id>` under `orchestration`, not terminal reads. A wake is not [acceptance evidence](../dispatch.md#reports).
- On a failed or uncertain start, send or reply, preserve the file and follow the receipt and `skills get orchestration --reference references/recovery-and-cleanup.md`. No blind retry, new task to bypass a failed start, or replacement on silence, timeout or unverifiable liveness. Escalate unresolved attempts. For authorized cancellation use guarded `worker-stop --dispatch <id>`; confirm the result.
- Let settled workers auto-release or follow the receipt's `worker-release --dispatch <id>` for owned resources. Retention isn't closure; respect user-kept workers. Preserve checkouts until integration. Only when permitted and safe after merge or rejection, use `worktree rm --worktree "id:<workspace>"` without force. Never reset the Run.
