# Host: BB

Load the `bb-cli` skill for command syntax. `bb guide threads` and `bb <cmd> --help` are the authority on flags.

Use BB-managed worktrees for writers. Pass `--json` and parse stdout only.

## Place and start

Each worker is a child thread that `bb thread spawn` creates in a fresh worktree environment. Feed the brief through stdin with `--prompt-file -`:

```sh
bb thread spawn --json --parent-self --project <project-id> --title "<role>-<n>-<uuid>" \
  --new-environment worktree --base-branch origin/main \
  --provider <provider> --model <model> --reasoning-level <t> \
  --permission-mode full --prompt-file - < <brief-path>
```

- Resolve project with `bb project list --json`; create one only if `AGENTS.md` allows it.
- Discover provider and model with `bb provider list --json` and `bb provider models <provider> --json` for the worker machine. Pi uses `pi` and requires `full`; other providers may take `accept-edits`.
- Record the returned thread and environment IDs. Get the path with `bb thread show <id> --json`; verify the current branch in that worktree with `git branch --show-current`, since BB's `branchName` can remain stale after a switch.

On restart or timeout, inspect children of the original parent thread for the exact attempt title and verified project/environment. A missing child alone is not proof the spawn was refused.

**Branch.** BB names the new environment's branch. After preflight, switch it to the factory branch with `git switch -c issue/<n>-<slug>` before editing. For the next writer, spawn with `--environment <environment-id>` instead of `--new-environment`/`--base-branch`; keep the existing factory branch.

**Reviewer or verifier.** Spawn it without `--new-environment`, using `--environment <path>` for a detached checkout at the target SHA. Create that checkout yourself, outside any writer's environment:

```sh
git worktree add --detach "${XDG_STATE_HOME:-$HOME/.local/state}/worktrees/<repo>/<n>-<role>-<launch>" <head-sha>
```

Never point a reviewer or verifier at a writer's environment.

## Follow up, yield, stop

| Verb | Command |
|---|---|
| follow up | `bb thread tell <id> --mode auto --message-file -`; don't resend a `queued` send |
| yield | End your turn; child notifications wake you. |
| status | `bb thread show <id> --json`, `bb thread output <id>`, `bb thread log <id>` |
| close worker | `bb thread stop <id>` releases the runtime and preserves the environment. |
| release checkout | After merge or rejection, when the checkout is safe to remove, archive the thread with `bb thread archive <id>`. Delete any remaining managed environment with `bb environment delete <env-id>` only then. |

Do not archive at report time: BB archival can retire the worktree, including uncommitted changes.
