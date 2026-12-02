# Host: Herdr (herdr-core `hc`)

For exact syntax, read `hc --skill` and `hc <cmd> --help`. Herdr has no worktree allocator, so you create the worktrees.

## Place

```sh
WT=${XDG_STATE_HOME:-$HOME/.local/state}/worktrees/<repo>/<n>-<slug>
git fetch origin && git worktree add -b issue/<n>-<slug> "$WT" origin/main
git worktree add --detach "$WT-<role>-<launch>" <head-sha>   # reviewer or verifier
```

Reuse `$WT` when starting the next writer on the existing branch.

## Start

Use the absolute login shell with `-lic` so Node-based CLIs such as Pi get the right `PATH`. Use the profile's model `<m>` and thinking level `<t>`.

Add to every worker brief: **After posting your GitHub report (including `BLOCKED:`), run `hc send <foreman-terminal> "Factory #<n> <role> <uuid>: report posted"` before ending your turn.** Fill in the foreman's `$HC_TERMINAL_ID`, the issue, role, and attempt UUID. Send only the wake-up, not the evidence.

```sh
hc run --bg --json --name <role>-<n>-<uuid> --cwd "$WT" --label herdr.space=<space> "$SHELL" -lic 'exec <cli> <cli-args>'
hc wait <terminal-id>
hc send <terminal-id> "Read and execute <brief-path>"
```

| CLI | Args | Skills for the role | Read-only roles add |
|---|---|---|---|
| `pi` | `--name <role>-<n>-<uuid> --model <m> --thinking <t>` | `--no-skills --skill ~/.agents/skills/<s>` per skill | `--exclude-tools edit,write` |
| `omp` | `--model <m> --thinking <t>` | `--skills <s1>,<s2>` | `--tools read,grep,find,bash` |
| `claude` | `--model <m> --effort <t> --name <role>-<n> --permission-mode acceptEdits` | none; the brief names them | `--disallowed-tools Edit,Write` |
| `codex` | `-m <m> -c model_reasoning_effort=<t> -a never -s workspace-write` | none; the brief names them | `-s read-only` |
| `opencode` | `-m <m>` | none; the brief names them | `--agent plan` |
| `hermes` | `chat -m <m> --reasoning <t> -s <s1> -s <s2> --yolo` | `-s` per skill | none; the brief says read-only |

- **Thinking for `claude` and `codex`:** use `xhigh` for both `max` and `xhigh`.
- **First launch of a CLI:** start it once in a scratch tab and check that it comes up, then kill that tab.
- **Sending the brief:** send it only after `hc wait` returns, because a prompt sent during launch can be dropped. If `first_message.sent` is false, run `hc read` before you resend anything. After a successful send, run `hc read` once.

Reconcile a timeout using the original Herdr instance's inventory and the attempt-bearing terminal name, parent and checkout. Before sending a brief again, check the exact terminal's output for earlier delivery.

## Follow up, yield, stop

| Verb | Command |
|---|---|
| follow up | `hc send <terminal-id> "<message>"` |
| yield | End your turn. The worker's `hc send` wakes you. Leave Herdr notes enabled and don't use `--no-notify`, so the host can also surface blocked, errored, or exited children that cannot report. |
| status | `hc get <terminal-id>`, `hc read --lines 100 <terminal-id>` |
| interrupt | `hc interrupt <terminal>` stops the current turn. |
| close worker | `hc kill <terminal>` then `hc rm <terminal>`; keep the worktree. |
| release checkout | `git worktree remove <path>` only when safe after merge or rejection. |
