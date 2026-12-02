# Default-branch baseline

Before first dispatch, record the remote default-branch HEAD and its required CI results on the epic (or the standalone issue). If the project has no CI gate, record that and follow its documented local gate; missing results are not proof that CI is absent. If required CI is pending or unknown, hold dispatch. If it is red, record each failed check, its log signature, and the run link. Dispatch only a prerequisite fix, or set `needs:owner` if the fix is outside the grant.

After recording the baseline, a known pending run on a merge you just made does not hold independent dispatch or merges that meet the gate below. A red default branch returns to the prerequisite-fix path, except where the project's authority allows an exact baseline exemption. Unknown results do not qualify for either exception.

## Merge gate

- Pass the project's documented local gate, if any, and require green required PR checks on the exact PR head, even if the default branch only changed unrelated files. Reuse earlier local gate evidence when the gate permits it and its relevant code, tests, inputs, dependencies and environment still match; a new SHA alone is not a reason to rerun. Honor any explicit exact-head requirement and report the evidence's actual SHA. Pending or missing required PR checks block this merge, not independent work.
- If the checked PR head does not contain the current remote default-branch HEAD, inspect the intervening changes. Update the PR and recheck only if the changes can affect it (same code, a used dependency or interface, or build/test inputs), independence is unclear, or GitHub requires an update.
- Exempt a baseline failure only if that exact check and failure signature are unchanged, still present on the current default branch, and covered by the project's CI authority. Record the exemption with the merge evidence. Never bypass required GitHub checks or branch protection.
