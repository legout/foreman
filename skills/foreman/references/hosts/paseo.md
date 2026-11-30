# Host: Paseo

Load the `paseo` skill. It owns the exact tools and parameters. Use the agent-scoped MCP tools if you have them; otherwise use the matching `paseo` CLI commands (see `paseo <cmd> --help`). Paseo allocates worktrees itself, so never hand-place one.

## Place

Call `create_workspace` with:

- `isolation: "worktree"`, `mode: "branch-off"`;
- `branchName: "issue/<n>-<slug>"`, `worktreeSlug: "<n>-<slug>"`, `baseBranch: "origin/main"`;
- the project's `projectId` or `path`.

For a reviewer or verifier, use `mode: "checkout-pr"` with `prNumber`. Record the returned `workspaceId` and `cwd`. Paseo places the worktree under its `worktrees.root` and names the branch exactly as you gave it.

On a remote daemon, paths are the daemon's own. Send the brief inline, because the agent cannot read local files.

## Start

1. Map the profile entry to a Paseo provider: `pi`, `codex`, `opencode`, or `hermes`. For `claude` and `omp`, check `list_providers` first; they are often disabled.
2. Find the model in `list_models` for that provider. Pi model IDs keep their `provider/model` form, so the value is `pi/<provider/model>`.
3. Choose `thinkingOptionId` from that model's listed options. Take the closest listed level at or above the profile level: Pi often lists only `low`, `high`, `max`, in which case `medium` becomes `high` and `xhigh` becomes `max`.
4. Call `create_agent` with:
   - `title: "<role>-<n>"`, `provider`, `workspaceId`;
   - `settings.thinkingOptionId`, plus `settings.modeId` for an edit-capable mode;
   - `labels: { factory: "<repo>", issue: "<n>", role: "<role>" }`;
   - `notifyOnFinish: true`;
   - `initialPrompt`: `Read and execute <brief-path>`, or the brief text itself.

If `create_agent` times out or errors, the agent may still have started (it happens under load). Before retrying, call `list_agents { cwd: <the workspace cwd>, includeBackground: true }` and look for an agent with the same `factory`/`issue`/`role` labels (without `cwd`, `list_agents` shows only your own directory, so it misses workers); reuse it if it exists instead of creating a second one. If you still end up with a duplicate, archive the newer one.

If the user has configured `list_profiles`, those profiles do not replace the factory profile. Use their notes only to learn the right `modeId`.

For read-only roles, pick the provider's plan or read-only mode from `list_providers`/`inspect_provider` (for example opencode `Plan`, codex `Default Permissions`), and state "read-only" in the brief. Pi lists no modes: use the provider `pi-readonly` if `list_providers` shows it enabled (Pi launched with `--exclude-tools edit,write,ast_grep_replace`, see the README); its model value is `pi-readonly/<provider/model>`. Otherwise the brief alone enforces read-only; say so in the dispatch comment.

## Follow up, yield, stop

| Verb | Tool (CLI) |
|---|---|
| follow up | `send_agent_prompt { agentId, prompt }` (`paseo send <id> "<msg>"`) |
| yield | End your turn and resume on the `notifyOnFinish` callback or a PR update; never poll. Without agent scope, use `paseo wait <id>` per agent. |
| status | `paseo inspect <id>` (shows the effective provider, model, and thinking level), `paseo logs <id>` |
| stop | `paseo stop <id>`; after a merge or rejection, `archive_workspace` removes the agent and its worktree, but the branch stays |

A permission request from an agent comes back as a notification. Answer it only when the authority section of `AGENTS.md` grants the action; otherwise, set `needs:owner`.

## Watch PRs

When a worker reports a PR, call `subscribe_change_request { url: <PR url> }`. Paseo then wakes you on failing or passing checks, new comments, reviews, and closure, so wait for CI by yielding, not with `gh run watch`. An update is a prompt to read GitHub, not evidence. After the merge or rejection, call `unsubscribe_change_request`. After a restart, subscribe again to every open PR of an active issue.

## Stuck-worker heartbeat

A worker that hangs never finishes, so `notifyOnFinish` never fires. While any worker runs, keep one heartbeat. Paseo skips a beat while you are mid-turn, so it only fires while you are idle and waiting, which is when it is needed:

`create_heartbeat { name: "foreman-<repo>", cron: "*/30 * * * *", expiresIn: "6h", prompt: "Foreman heartbeat: check stuck workers" }`

On each beat, call `get_agent_status` and `get_agent_activity { limit: 3 }` for every live worker. A worker counts as *no progress* if it is still running and its newest activity predates the previous beat, or if it is idle with no new report on GitHub; handle it per the skill's stuck-worker step. A pending permission counts as blocked. When the last worker stops, call `delete_heartbeat`. Heartbeats cannot be listed, so record the returned id in the epic's run comment; after a restart, delete that id if you have it, then create a new heartbeat. `expiresIn` bounds any orphan.

## Status view

`/factory-status` works inside Paseo too. Pi runs there in RPC mode, which drops the widget and overlay, so the command posts one plan snapshot as a notification in the chat. Workers are matched by their `factory`/`issue`/`role` labels, so free-form titles still count.
