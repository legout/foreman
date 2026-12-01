# Dispatch

## Host

Pick the first host whose check passes, then read only its adapter.

| Host | Detected by | Adapter |
|---|---|---|
| BB | `BB_THREAD_ID` is set | [hosts/bb.md](hosts/bb.md) |
| Paseo | `PASEO_AGENT_ID` is set, or the Paseo MCP tools are available | [hosts/paseo.md](hosts/paseo.md) |
| Herdr | `HC_TERMINAL_ID` is set | [hosts/herdr.md](hosts/herdr.md) |

- If the owner names a host, use that host even when detection would pick another.
- If no check passes, stop and tell the owner that no supported host was found.

## Placement and launch

- Use host-managed placement where available. One writer per isolated checkout; successive writers reuse it. Give reviewers and verifiers separate read-only checkouts at the PR head or integrated verification SHA.
- Before any write, check the worker's cwd, branch, and base against the brief.
- Launch fresh interactive workers, not one-shot or print sessions. Resolve model and thinking through the live host catalog; name any profile fallback in the issue comment. Don't guess aliases.

## Brief

Write each brief to `${XDG_STATE_HOME:-$HOME/.local/state}/factory/<repo>/<n>-<role>.md`, never inside the worktree. If the host's workers cannot read that file (for example, a remote machine), send the brief text inline instead. Fill in every field:

```text
ROLE: <role>   ISSUE: #<n> <url>   LANE: <lane>
WORKTREE: <path or host workspace>  BRANCH: issue/<n>-<slug>  BASE: <sha>
SKILLS: load <skills> before starting.
GOAL: <one line>
ACCEPTANCE CRITERIA: <checklist from the issue>
SCOPE: may edit <files/modules>; must not touch <...>.  NON-GOALS: <...>
VALIDATION: <changed behavior at risk → smallest check and exact command | no local check → why the diff or existing evidence suffices>.
DONE WHEN: <criteria met + evidence>; report per your role in AGENTS.md and end the turn. A fresh worker handles any next pass.
```

- Scope each command to the changed behavior and affected consumers. Keep the `AGENTS.md` red/green requirement for standard/deep behavior changes. For an uncovered criterion, extend an existing test if it fits; otherwise add one focused test.
- Reuse evidence across roles while the relevant code, tests, inputs, and environment are unchanged. Recheck only what a fix affects. Do not duplicate CI locally just for confirmation; run a full suite locally only if the project explicitly requires it.

## Reports

Workers post evidence on the PR (issue if no PR), or `BLOCKED:` with a question on the issue. They send any briefed wake-up and end their turn. Give a fresh worker the answer or accepted findings and scoped validation after closing the reporting worker. Use the adapter's follow-up verb only to steer a worker still in flight.

## Stuck workers

If a notification has no report, inspect host status or logs. For `BLOCKED:`, read the report and close the worker as usual. For host `blocked` or `error` without a report, read the reason once and answer or replace the worker. If the host or adapter heartbeat shows no progress, interrupt and give one steering follow-up. After two failures, escalate the lane.

## Owner gates

Set `needs:owner` and post the question on the issue. Ask the owner directly in the active conversation, with the impact and a recommendation; group questions when practical. Keep independent work moving without assuming an answer. On restart, re-ask unresolved questions. Record answers on GitHub before resuming blocked work.

## Reviewer brief

Paste the full **Reviewer Dispatch** block from `agent-guardrails` into the reviewer's brief, filled in with:

- the PR's base..head;
- the acceptance criteria;
- the written rules: `AGENTS.md` plus the specs and ADRs it cites;
- the real callers, inputs, and environment.

For a recheck, replace the block's first line with the skill's re-review line, naming the prior head and the fix head.
