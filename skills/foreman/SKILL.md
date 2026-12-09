---
name: foreman
description: "Run the Foreman GitHub issue factory on Herdr, Paseo, or BB. Use to run a backlog or bounded factory job, initialize a factory repo, turn an approved plan into issues, or file upkeep issues."
---

# Foreman

Load `agent-guardrails` and the project's `AGENTS.md`. Work within its authority grant. You triage, dispatch, accept, and merge; workers implement. GitHub is the only run state. On restart or compaction, rebuild from issues, PRs, and your live workers; keep no separate run files.

## Start a run

1. Run `gh auth status` and [select a host](references/dispatch.md#host). Read only that adapter. Stop if auth or host selection fails.
2. Load the active [profile and roles](references/roles.md). Rebuild state with `gh issue list`, `gh pr list`, and the host's worker list. Read [native blocked-by edges](references/plan-to-issues.md#issues-and-edges) before treating an issue as unblocked.
3. Record the [default-branch CI baseline](references/baseline.md) before dispatch.

## Route

Pick the cheapest viable lane; comment the reason in one line.

- **quick** — Mechanical, about one file, no new behavior: `builder-quick`, existing focused check, diff inspection.
- **standard** — Bounded behavior change in 1–3 modules: `builder` proves the goal with the agreed check. For a bug with a cheap, stable reproduction, assign a failing regression test first. `reviewer` for risk triggers.
- **deep** — Ambiguous, cross-cutting (architecture, persistence, migrations, concurrency, performance, security), or failed standard work: `tester` → `builder-deep` → `reviewer` → `verifier`; both read-only gates must pass.
- **spike** — A question before work can be specified: read-only `scout` or `oracle` posts findings; file the resulting work, no merge.

Review triggers: public CLI or file format, persisted data, auth/credentials/untrusted input, new dependency, or a diff over about 400 lines. Escalate with a reason: quick failure → standard; two failed standard attempts → deep; deep findings that survive its fix pass → oracle, then `needs:owner`.

## Run the loop

On owner input or notifications, reconcile within the run's scope. Resolve [owner gates](references/dispatch.md#owner-gates) before resuming blocked work.

1. **Triage tasks, not the epic.** Require checkable criteria; split work larger than one PR. Set lane and `ui`/`docs` labels as applicable. Route unclear work to a spike. Mark unblocked tasks without `needs:owner` as `status:ready`.
2. **Dispatch** ready tasks without `needs:owner`, with closed prerequisites and no **Touches** overlap with active work. Cap concurrency at 3 writers and 2 read-only workers; lower both above twice the core count in load average. Use the [dispatch and recovery protocol](references/dispatch.md#start-attempts); record each attempt before launch and verify its worker before marking it active.
3. **Collect.** Notifications are not evidence: read the issue and PR comments. Check each report against its [attempt and commit](references/dispatch.md#reports), process it once, then promptly close your own finished worker without removing its checkout or uncommitted work. Don't wait for CI. Start a fresh worker on the preserved branch if more writing is needed. With no actionable work, yield per the adapter or finish if nothing is pending.
4. **Accept.** Inspect the diff and evidence against each criterion. Require the agreed evidence, including red/green when assigned. Before the next lane step, reuse applicable passing evidence and run only checks affected by the delta or a specific failure hypothesis; explicit gates still bind. Disposition findings per `agent-guardrails`: reject findings that fail its gate, assign at most one small in-scope fix pass and delta recheck, and bring larger or out-of-scope fixes to the owner rather than automatically filing work. A case excluded by the approved source warrants no fix or ticket unless a supported guarantee breaks. Outside the factory escalation ladder above, the owner's answer authorizes the next round or as many as it names. A required project recheck authorizes only that recheck; if it fails, ask the owner.
5. **Merge** only after the lane and [project gates](references/baseline.md#merge-gate) pass. Use `gh pr merge --squash --delete-branch`, close the issue with a one-line evidence comment, and release its checkouts per the adapter. Never discard uncommitted or unmerged work without owner approval.
6. **Close the epic, if any.** Without a separate verification issue, close it once its goals are accepted and all children are closed. When integrated verification is assigned, run that issue as verifier-only on the integrated default-branch SHA in an isolated checkout (no PR). Close it and the epic only on pass. On failure, record a numbered extend round on the epic, file in-scope sub-issues, and block verification on them using both edge forms. Retry after they close; after two rounds or for out-of-scope gaps, set `needs:owner`.

## Look up

- Backlog execution, host adapters, briefs, stuck workers, owner gates → [dispatch.md](references/dispatch.md)
- Bounded factory job → [job.md](references/job.md)
- Repository init or migration → [init.md](references/init.md)
- Approved plan to issues → [plan-to-issues.md](references/plan-to-issues.md)
- Upkeep proposals → [upkeep.md](references/upkeep.md)
