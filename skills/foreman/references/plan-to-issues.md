# Plan to issues

The input is an approved plan from `write-implementation-plan`. Map each independently acceptable goal or gated step to an issue; do not ticket implementation instructions. Stop for missing approval, an unclear goal or missing acceptance evidence, not for lack of exact file paths.

## Mapping

| Plan field | Issue |
|---|---|
| Task title | Title |
| Observable outcome and boundary | **Goal**, supported use, phase if known, first usable path, guarantees and exclusions; keep later goals separate |
| Completion criterion and the behavior it proves | **Acceptance criteria** (checkboxes) |
| Write scope for coordination | **Touches** (expected modules or files; resolve before parallel dispatch) |
| Prerequisites | **Depends on #n** (the issue numbers of those tasks) |
| Approved plan and goal or step | **Source** |
| Agreed check, independent expectation or applicable existing evidence | **Validation**; include how to try the result, protections needed now and any required independent checks. Carry these into the brief |

Use the plan's risk class if given; otherwise route by the Foreman lane criteria:

- **low risk** → `lane:quick` only for mechanical changes without new behavior; otherwise `lane:standard`;
- **normal risk** → `lane:standard`;
- **high risk** → `lane:deep`; name the failure and why any extra tester or verifier is needed;
- **final verification**, when required → `lane:deep`, blocked by the implementation issues. Assign only a verifier, not a builder.

Add `ui` or `docs` wherever they fit. Keep an expand → migrate → contract sequence as a chain of dependencies, and never merge its steps into one issue.

## Steps

1. Show title, lane, agreed checks and dependencies; wait for the owner's approval.
2. For one issue, link the plan directly. For several issues, link the plan from an epic and add its children below. Do not invent a verifier ticket for evidence already assigned to a goal.

## Issues and edges

1. Use `gh issue create` for each task, in dependency order, with its `Depends on #n` text. If there is an epic, add it: `gh api repos/<o>/<r>/issues/<epic>/sub_issues -F sub_issue_id=<id>` (numeric REST ID, not issue number).
2. For every edge, write the native relationship on the blocked issue:
   ```sh
   id=$(gh api "repos/$repo/issues/$prerequisite" --jq .id)
   gh api --method POST "repos/$repo/issues/$blocked/dependencies/blocked_by" -F "issue_id=$id"
   ```
3. Leave `status:ready` unset for triage. If an edge write fails, flag the affected issue `needs:owner` and report the missing edge instead of dispatching it.

For triage, read `gh api --paginate "repos/$repo/issues/$issue/dependencies/blocked_by" --jq '.[] | {number, state}'`. Native edges are authoritative when present; if empty or unsupported, read the issue body's `Depends on #n` entries. Other API errors are not evidence that the issue is unblocked.
