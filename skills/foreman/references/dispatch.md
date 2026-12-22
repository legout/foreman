# Dispatch

## Host

Pick the first host whose check passes, then read only its adapter.

| Host | Detected by | Adapter |
|---|---|---|
| BB | `BB_THREAD_ID` is set | [hosts/bb.md](hosts/bb.md) |
| Orca | `ORCA_CLI_COMMAND`, `ORCA_AGENT_PANE` or `ORCA_WORKSPACE_ID` is set | [hosts/orca.md](hosts/orca.md) |
| Paseo | `PASEO_AGENT_ID` is set, or the Paseo MCP tools are available | [hosts/paseo.md](hosts/paseo.md) |
| Herdr | `HC_TERMINAL_ID` is set | [hosts/herdr.md](hosts/herdr.md) |

- If the owner names a host, use that host even when detection would pick another.
- If no check passes, stop and tell the owner that no supported host was found.

## Placement and launch

- Use host-managed placement where available. One writer per isolated checkout; successive writers reuse it. Give reviewers and verifiers separate read-only checkouts at the PR head or integrated verification SHA.
- Before any write, check the worker's cwd, branch, and base against the brief.
- Launch fresh interactive workers, not one-shot or print sessions. Resolve model and thinking through the live host catalog; it lists configured models, not remaining quota. Name any profile fallback in the issue comment. Don't guess aliases.

## Start attempts

GitHub is the durable record. Before calling the host's start operation, generate a fresh UUID (`node -p 'crypto.randomUUID()'`) and post `Foreman start <uuid>` on the issue with role, host/instance, branch, expected base SHA and non-secret workspace identifier if allocated. Put the UUID in the host metadata or title per the adapter. Do not publish host paths, connection secrets, or logs in the record. A GitHub comment is not a lock: run one Foreman per scope.

- When the host confirms start, post `Foreman active <uuid>` on the issue with the exact returned worker ID, and mark `status:active`. Use that ID, not a title, for subsequent control.
- Before dispatching on restart, or after a timeout even when no active label was set, read the issue's attempts. A start without an outcome blocks replacement in that issue (and writes overlapping its **Touches**), not unrelated work. Reconcile against a fresh inventory of the original host/instance. Match this UUID, role and issue in the verified checkout/workspace and parent scope; adopt only one proven match and record its ID. Revalidate it before acting.
- Retry with a new UUID only after recording `Foreman not started <uuid>` on definite refusal, or after the adapter can prove the original launch is absent and cannot still complete. An empty or failing listing alone is not enough. For ambiguous identity, duplicate matches or unresolved launches, preserve them, record the reason, and ask the owner. Never stop a guessed match. After handling a finished attempt, link its report and record `Foreman closed <uuid>` once the worker is closed; a recorded outcome does not prove issue acceptance.

## Brief

Write each brief to `${XDG_STATE_HOME:-$HOME/.local/state}/factory/<repo>/<n>-<role>-<uuid>.md`, never inside the worktree. If the host's workers cannot read that file (for example, a remote machine), send the brief text inline instead. Keep the routing header. Use only the five fields below for the assignment; link the approved source and criterion IDs instead of copying whole specs. Append the host instructions and, for review, the mandatory [reviewer brief](#reviewer-brief).

```text
ROLE: <role>   ISSUE: #<n> <url>   LANE: <lane>
ATTEMPT: <uuid>; include Foreman-Attempt and Foreman-SHA in your report.
WORKTREE: <path or host workspace>  BRANCH: issue/<n>-<slug>  BASE: <sha>
SKILLS: load <skills> before starting.
GOAL: <one observable outcome; for product work identify the first usable path>
ACCEPTANCE CRITERIA: <observable outcomes and source references>
SCOPE: <approved use and phase if known, write boundary, guarantees and exclusions>
VALIDATION: <how to try it, expected result or applicable evidence, immediate safeguards, assigned gates and time limits>
DONE WHEN: <criteria met + evidence>; report per your role in AGENTS.md and end the turn. A fresh worker handles any next pass.
```

- For a usable milestone, ask for one **Preview** via host progress as soon as the real path works on safe data. Relay the command or local steps, expected result and limits to the owner at the first opportunity. Keep the preview local. It neither ends the attempt nor adds an approval stop. Use the existing progress or comment timestamp for time to first demo. If the host lacks interim messages, include it in the report. Never post private paths or credentials on GitHub.
- Point to reusable fixtures and journeys. Set finite limits on tests, browser scripts and individual waits using project budgets or expected runtime. Track and clean up only worker-owned test servers. A command limit does not cover a stalled model turn.
- Before assigning a check, compare the delta with its code, tests, inputs, dependencies and environment. Name the affected behavior or specific failure hypothesis; run the smallest check that proves it. A new commit or worker alone is not a reason to rerun. Keep `AGENTS.md` red/green requirements; extend an existing test before adding one.
- Reuse still-applicable passing evidence across commits and roles, including for a gate that accepts it; report its actual SHA. After a failure, investigate the named failure without automatically repeating the full suite. Explicit exact-head gates still bind. Do not duplicate CI locally just for confirmation.

## Reports

Workers post evidence on the PR (issue if no PR), or `BLOCKED:` with a question on the issue. Include `Foreman-Attempt: <uuid>` and `Foreman-SHA: <full SHA>` on separate lines; use the actual commit the evidence covers, not a branch name or the brief's base. For a blocked preflight without a usable SHA, include the UUID and explain the mismatch; this is a question, not acceptance evidence. Send the briefed wake-up and end the turn.

Read the current target SHA from GitHub (PR head, pushed issue-branch head, or the pinned verification SHA). For a report on a new attempt, independently verify its association with the assigned worker, then check the raw comment body with `node <skill-dir>/scripts/check-report.mjs <expected-attempt> <target-sha>` via stdin. A mismatch or missing marker is not evidence; obtain a matching report or recheck. Legacy in-flight reports require independent verification of worker and SHA rather than retroactively assigning them an ID. The checker verifies correlation only, not the verdict or criteria.

Resolve technical questions within the approved contract with the verified in-flight worker where supported. After a final report, close it per adapter. For follow-up, give a fresh worker the preserved branch, prior evidence, bundled findings and affected checks, not a new full assignment. If findings recur around one interaction, propose a simpler supported flow before another round; changing scope requires approval.

## Stuck workers

After roughly 10–15 minutes without a checkable result, ask for the obstacle and next step if the worker hasn't reported them. A failing example or a verified intermediate change counts; activity alone doesn't. This is not a periodic report, timeout or reason to restart. Respect the adapter's wake and recovery rules.

If a notification has no report, inspect host status or logs. For `BLOCKED:`, read the report and close the worker as usual. For host `blocked` or `error` without a report, read the reason once and answer or replace the worker. A usage-limit, quota or billing error leaves the model spent for hours, and Pi fails fast on it instead of retrying: treat that chain entry as missing until the reset time the error names; if the error names none, use a 1-hour window. Record the block on the issue as `Quota block <model> until <UTC time> (source: error text | 1-hour default)`. Each new start re-reads these blocks and skips entries still inside their window, so a block never lasts for the whole run by default. An owner message that the model is available again (for example "Opus is back") clears the block at once: record it on the issue, then start with that entry. If a Pi worker continues on a fallback model by itself (its report or the session names the fallback), do not replace it; record the fallback from its report. If it stopped with the quota error, it could not switch (no package on that host, no `.foreman/profile` in its checkout, or chain exhausted): treat it like any other worker, close it and start a fresh one on the role's next entry in the same checkout, naming the fallback on the issue. Its brief names the current branch head and any uncommitted changes, and tells it to continue from them rather than report a preflight mismatch or discard them. That replacement is not a failed attempt. With no entry left, set `needs:owner`. For a confirmed stall, give one steering follow-up using the adapter. After two failures, escalate the lane.

## Owner gates

Use the explicit grant for small in-scope technical fixes and any preauthorized rounds; never infer permission from silence. For decisions outside it, set `needs:owner` and post the question on the issue. Group related choices, recommend the simplest safe option and give its impact in the conversation. Keep independent work moving. On restart, re-ask unresolved questions. Record answers on GitHub before resuming blocked work.

## Reviewer brief

Paste the full **Reviewer Dispatch** block from `agent-guardrails` into the reviewer's brief, filled in with:

- the PR's base..head;
- the acceptance criteria;
- the written rules: `AGENTS.md` plus the specs and ADRs it cites;
- the real callers, inputs, and environment.

For a recheck, replace the block's first line with the skill's re-review line, naming the prior head and the fix head.
