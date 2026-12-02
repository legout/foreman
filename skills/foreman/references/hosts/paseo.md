# Host: Paseo

Load the `paseo` skill. It owns the exact tools and parameters. Use the agent-scoped MCP tools if you have them; otherwise use the matching `paseo` CLI commands (see `paseo <cmd> --help`). Paseo allocates worktrees itself, so never hand-place one.

## Place

Call `create_workspace` with:

- `isolation: "worktree"`, `mode: "branch-off"`;
- `branchName: "issue/<n>-<slug>"`, `worktreeSlug: "<n>-<slug>"`, `baseBranch: "origin/main"`;
- the project's `projectId` or `path`.

For PR review or verification, use `mode: "checkout-pr"` with `prNumber`. For epic verification without a PR, use `branch-off` with the integrated SHA as `baseBranch` and a temporary branch. Record `workspaceId` and `cwd`; reuse that `workspaceId` for a fresh writer on the existing issue branch. On remote daemons, send the brief inline.

## Start

1. Map the profile entry to a Paseo provider: `pi`, `codex`, `opencode`, or `hermes`. For `claude` and `omp`, check `list_providers` first; they are often disabled.
2. Find the model in `list_models` for that provider. Pi model IDs keep their `provider/model` form, so the value is `pi/<provider/model>`.
3. Choose `thinkingOptionId` from that model's listed options. Take the closest listed level at or above the profile level: Pi often lists only `low`, `high`, `max`, in which case `medium` becomes `high` and `xhigh` becomes `max`.
4. Call `create_agent` with:
   - `title: "<role>-<n>-<uuid>"`, `provider`, `workspaceId`;
   - `settings.thinkingOptionId`, plus `settings.modeId` for an edit-capable mode;
   - `labels: { factory: "<owner>/<repo>", issue: "<n>", role: "<role>", attempt: "<uuid>" }`;
   - `notifyOnFinish: true`;
   - `initialPrompt`: `Read and execute <brief-path>`, or the brief text itself.

Reconcile an unresolved start with `list_agents { cwd: <workspace cwd>, includeBackground: true }` on the original daemon. Without `cwd`, the list can miss the worker. Pipe the usable structured result to `node <skill-dir>/scripts/reconcile-paseo-start.mjs <owner/repo> <issue> <role> <attempt> <workspace-cwd>`. Record the exact returned `agentId` only after verifying the original host and parent scope. A nonzero result, an incomplete inventory, or a launch that might still complete leaves the attempt unresolved per [Start attempts](../dispatch.md#start-attempts); it does not authorize a retry.

If the user has configured `list_profiles`, those profiles do not replace the factory profile. Use their notes only to learn the right `modeId`.

For read-only roles, pick the provider's plan or read-only mode from `list_providers`/`inspect_provider` (for example opencode `Plan`, codex `Default Permissions`), and state "read-only" in the brief. Pi lists no modes: use the provider `pi-readonly` if `list_providers` shows it enabled (Pi launched with `--exclude-tools edit,write,ast_grep_replace`, see the README); its model value is `pi-readonly/<provider/model>`. Otherwise the brief alone enforces read-only; say so in the dispatch comment.

## Follow up, yield, stop

| Verb | Tool (CLI) |
|---|---|
| follow up | `send_agent_prompt { agentId, prompt }` (`paseo send <id> "<msg>"`) |
| yield | End your turn and resume on the `notifyOnFinish` callback or a PR update; never poll. Without agent scope, use `paseo wait <id>` per agent. |
| status | `paseo inspect <id>` (shows the effective provider, model, and thinking level), `paseo logs <id>` |
| interrupt | `paseo stop <id>` interrupts a running turn. |
| close worker | `archive_agent { agentId }` (`paseo archive <id>`); leave the workspace intact. |
| release checkout | `archive_workspace` (`paseo workspace archive <workspace-id>`) can remove the worktree. Use only after merge or rejection, when safe to remove. |

A permission request from an agent comes back as a notification. Answer it only when the authority section of `AGENTS.md` grants the action; otherwise, set `needs:owner`.

## Watch PRs

When a worker reports a PR, call `subscribe_change_request { url: <PR url> }`. Paseo then wakes you on failing or passing checks, new comments, reviews, and closure, so wait for CI by yielding, not with `gh run watch`. An update is a prompt to read GitHub, not evidence. After the merge or rejection, call `unsubscribe_change_request`. After a restart, subscribe again to every open PR of an active issue.

## Stuck-worker heartbeat

A worker that hangs never finishes, so `notifyOnFinish` never fires. While any worker runs, keep one heartbeat. Paseo skips a beat while you are mid-turn, so it only fires while you are idle and waiting, which is when it is needed:

`create_heartbeat { name: "foreman-<repo>", cron: "*/30 * * * *", expiresIn: "6h", prompt: "Foreman heartbeat: check stuck workers" }`

On each beat, call `get_agent_status` and `get_agent_activity { limit: 3 }` for every live worker. A worker counts as *no progress* if it is still running and its newest activity predates the previous beat, or if it is idle with no new report on GitHub; handle it per [the stuck-worker step](../dispatch.md#stuck-workers). A pending permission counts as blocked. When the last worker stops, call `delete_heartbeat`. Heartbeats cannot be listed, so record the returned id in the epic's run comment; after a restart, delete that id if you have it, then create a new heartbeat. `expiresIn` bounds any orphan.
