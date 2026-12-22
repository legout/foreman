---
name: foreman
description: "Run the Foreman GitHub issue factory on Herdr, Paseo, BB, or Orca. Use to run a backlog or bounded factory job, initialize a factory repo, turn an approved plan into issues, or file upkeep issues."
---

# Foreman

Load `agent-guardrails` and the project's `AGENTS.md`. Work within its authority grant. You triage, dispatch, accept, and merge; workers implement. GitHub owns decisions and evidence. After restart or compaction, rebuild from issues, PRs and live workers; keep no run files.

## Start a run

1. Run `gh auth status` and [select a host](references/dispatch.md#host). Read only that adapter. Stop if auth or host selection fails.
2. Load the active [profile and roles](references/roles.md). Rebuild state with `gh issue list`, `gh pr list`, and the host's worker list. Read [native blocked-by edges](references/plan-to-issues.md#issues-and-edges) before treating an issue as unblocked.
3. Record the [default-branch CI baseline](references/baseline.md) before dispatch.

## Route

Route by concrete risk, not phase or file count. Record the reason and required checks in **Validation**. Keep stricter project rules, approved gates and existing assignments (including legacy deep red/green and verification). Don't infer reduced scope from “MVP”.

- **quick** — Mechanical, about one file, no new behavior: `builder-quick`, existing focused check, diff inspection.
- **standard** — Default for bounded behavior. One builder owns implementation and checks. Review on the triggers below.
- **deep** — Material risk to data, access, concurrency or compatibility, or escalated work: `builder-deep` → independent `reviewer`. Add a `tester` before building only for a necessary independent test case; add a `verifier` for a distinct real-use claim the other evidence cannot settle. Require all assigned gates to pass.
- **spike** — A question before work can be specified: read-only `scout` or `oracle` posts findings; file the resulting work, no merge.

Review triggers: public CLI or file format, persisted data, auth/credentials/untrusted input, new dependency, or a diff over about 400 lines. Escalate with a reason: quick failure → standard; two failed standard attempts → deep; deep findings that survive its fix pass → oracle, then `needs:owner`.

## Run the loop

On owner input or notifications, reconcile within the run's scope. Resolve [owner gates](references/dispatch.md#owner-gates) before resuming blocked work.

1. **Triage tasks, not the epic.** Require observable criteria and boundaries; split work larger than one PR. Prioritize the first usable path. Assign lane and `ui`/`docs` labels; spike unresolved questions. Mark unblocked tasks without `needs:owner` as `status:ready`.
2. **Dispatch** ready tasks without `needs:owner`, with closed prerequisites and no **Touches** overlap with active work. Cap concurrency at 3 writers and 2 read-only workers; lower both above twice the core count in load average. Use the [dispatch and recovery protocol](references/dispatch.md#start-attempts); record each attempt before launch and verify its worker before marking it active.
3. **Collect.** Relay a [preview](references/dispatch.md#brief) promptly, without accepting it as a final report. Read GitHub reports, verify [attempt and commit](references/dispatch.md#reports), process once and close your finished worker promptly, preserving its checkout and edits. Don't wait for CI. Yield per adapter when idle; finish if nothing is pending.
4. **Accept.** Check diff and evidence against each criterion. Reuse valid results. Apply `agent-guardrails`: reject unsupported findings in one line. Bundle small in-scope fixes once, then recheck only the delta with the affected roles. Mandatory gates bind. Don't reopen settled points without new evidence. Escalate large, out-of-scope or surviving findings; only explicit owner authorization grants further fixes (one round unless specified). A required recheck alone never grants another fix.
5. **Merge** only after the lane and [project gates](references/baseline.md#merge-gate) pass. Use `gh pr merge --squash --delete-branch`, close the issue with a one-line evidence comment, and release its checkouts per the adapter. Never discard uncommitted or unmerged work without owner approval.
6. **Close the epic, if any.** Without a separate verification issue, close it once its goals are accepted and all children are closed. When integrated verification is assigned, run that issue as verifier-only on the integrated default-branch SHA in an isolated checkout (no PR). Close it and the epic only on pass. On failure, record a numbered extend round on the epic, file in-scope sub-issues, and block verification on them using both edge forms. Retry after they close; after two rounds or for out-of-scope gaps, set `needs:owner`.

## Look up

- Backlog execution, host adapters, briefs, stuck workers, owner gates → [dispatch.md](references/dispatch.md)
- Bounded factory job → [job.md](references/job.md)
- Repository init or migration → [init.md](references/init.md)
- Approved plan to issues → [plan-to-issues.md](references/plan-to-issues.md)
- Upkeep proposals → [upkeep.md](references/upkeep.md)
