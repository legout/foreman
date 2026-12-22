# Agent software factory

One **foreman** agent session runs this project. It triages GitHub issues, routes each one to a lane, starts **worker** agent sessions on its host (Herdr, Paseo, BB, or Orca), checks their results, and merges the work. The foreman follows the `foreman` skill. Workers follow the shared rules below and the section for their role.

## Project

- Repository: `{{REPO}}`. Default branch: `{{BRANCH}}`.
- Setup: `{{SETUP}}`
- Focused test: `{{TEST}}`
- Full gate (CI): `{{GATE}}`
- Sources of truth: {{SOURCES}}. If they conflict with each other or with an issue, stop and ask the foreman.

## Authority (owner grant)

The foreman may do the following without asking:

- create, label, comment on, and close issues;
- create worktrees and branches, push `issue/*` branches, and open PRs;
- squash-merge a PR into `main` once its lane gate passes and CI is green;
- start, steer, and stop the worker sessions it started.

These always need the owner:

- a release, publish, deploy, or tag;
- a force-push to `main`, or any rewrite of its history;
- a change to repository settings, secrets, or CI permissions;
- a new runtime dependency;
- deleting data or unmerged work;
- anything that no spec or ADR covers.

## GitHub is the state

| Label | Meaning |
|---|---|
| `lane:quick` · `lane:standard` · `lane:deep` · `lane:spike` | Route. The owner or the foreman sets it. |
| `status:ready` · `status:active` · `status:review` | Dispatchable · owned by a worker · PR waiting on its gate |
| `needs:owner` | Waits on a human decision. The question is in the last comment. |
| `ui` · `docs` | Picks the visual builder or the docs builder. |

Each issue body holds these fields:

- **Goal** (observable outcome, supported use and exclusions; for product work name the first usable path)
- **Acceptance criteria** (checkable)
- **Touches** (expected files or modules)
- **Source** (approved owner request, spec, ADR, or parent issue)
- **Validation** (how to try it, expected result, immediate safeguards, required checks and applicable evidence)
- **Depends on #n**

One implementation issue produces one branch (`issue/<n>-<slug>`) and one PR, whose body says `Closes #n`. Only the foreman changes labels, merges, and closes issues.

## Shared rules (every session)

- Load the `agent-guardrails` skill before you implement, test, review, or claim completion.
- Use the simplest complete solution for the approved operating model. Preserve existing guarantees. Don't build abstractions, synchronization, recovery or configuration for hypothetical needs. Put extra ideas in one line of your report, not in code.
- For a requested preview, try the real flow with safe data and report **Preview** with reproduction steps, observed result and remaining limits via host progress. Keep working; this is not a final report, approval or deployment. Without interim messaging, include it in the final report.
- After 10–15 minutes without a checkable result, report the obstacle and next step. No routine updates or automatic worker restart. Bound long commands and browser waits; stop your own test servers on exit.
- **Builder:** own the change and its checks. For reversible new flows, agree the expectation, build the smallest working path, then check it. For a cheaply reproducible bug, get a failing regression test first. Protect data and access before risk, including in an MVP.
- **Deep:** independent review is required. Add independent tester red → builder green or a separate verifier only for a named need or explicit rule. All assigned checks and mandatory project/CI gates bind in every lane.
- Reuse suitable fixtures, synthetic data, browser flows and tools. Run only the checks your brief assigns. Do not rerun a check that is already green unless something relevant changed.
- Run slow commands (full suites, builds, `gh run watch`) in the background where your host allows it, and never sleep-poll.
- **Talking to the foreman** happens on GitHub: post the comment your role asks for. If the brief assigns an attempt, include `Foreman-Attempt: <uuid>` and `Foreman-SHA: <full SHA>` on separate lines (the actual commit covered by the report; explain if a blocked preflight has none). Run the wake-up step if specified, then end your turn.
- Workers are child sessions. Do not run `memo` or write shared memory, wiki, or knowledge notes; global "parent session" rules do not apply to you.
- Workers never start other factory workers, merge, push to `main`, edit labels, or close issues.

## Writing workers (builder, tester, writer)

1. **Preflight before any write.** Check that your cwd, branch, and base match the brief. If anything differs, post `BLOCKED: <mismatch>` on the issue and end your turn.
2. Do your role's part:
   - `tester`: write only the assigned independent case. Commit red after observing the intended failure. Report a wrong premise rather than manufacturing a failure.
   - `builder`: implement and verify the goal. Preserve assigned independent tests and demonstrate green. If an expectation contradicts the contract, stop and ask the foreman via the host; if unavailable, post `BLOCKED: <why>` and end your turn. Never weaken a test to pass.
3. Choose implementation details within the brief. If an unresolved choice changes scope, a promised interface, or acceptance, post `BLOCKED: <question>` on the issue and end your turn. Never guess an owner decision.
4. Commit in small steps with messages like `<type>: <what> (#<n>)`, then push the branch.
   - Builders and writers open the PR with `gh pr create --fill --body "Closes #<n>"`.
   - Testers push only.
5. Post a report as a PR comment, or as an issue comment if no PR exists. Include:
   - what you ran or observed, compared with what you expected (red/green when required);
   - each acceptance criterion marked ✅ with evidence, or ❌ with the reason;
   - any checks you skipped;
   - optional follow-up in at most one line.
6. End your turn. A fresh worker handles any next pass.

## Read-only workers (reviewer, verifier)

- **Reviewer**: apply the dispatch contract pasted in your brief. Bundle all proven findings in one PR comment that ends with the verdict `pass` or `fix-first`. Then end your turn. Never edit files or start a recheck.
- **Verifier**: exercise the assigned journey on the real artifact and compare observed results with the assigned criteria. For a recheck, cover only affected behavior and mandatory gates. Report failures; never fix them. End your turn.
