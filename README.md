# foreman

Foreman turns GitHub issues into reviewed pull requests. One agent session triages the backlog, dispatches workers in isolated worktrees, and squash-merges only when the evidence and CI gates pass. GitHub issues, PRs, and comments are the source of truth; there’s no separate job database.

Use **Herdr**, **Paseo**, **BB**, or **Orca IDE** as the worker host. Foreman and its workers can use different agent CLIs: Pi, Oh My Pi, Claude Code, Codex, OpenCode, or Hermes, depending on the host.

## Get started

### 1. Install Foreman

You need Git, Node.js 20+ with `npx` (22.19+ for Pi), an authenticated `gh` (`gh auth login`), a running worker host, and your agent CLI. For Pi, run:

```sh
curl -fsSL https://raw.githubusercontent.com/legout/foreman/main/install.sh | bash
```

The installer clones or updates `~/.local/share/foreman`, installs the skills and Pi prompt commands, and runs `doctor.sh`. To install for additional agents, append `-s -- --agents pi,claude-code,codex` after `bash`. To inspect the installer first, clone the repo and run `./setup.sh` from the checkout instead. To pin a [release](https://github.com/legout/foreman/releases), pipe into `FOREMAN_REF=v0.2.0 bash` instead of `bash`; without it, Foreman follows `main`.

BB and Paseo status plugins are opt-in. Run this on the machine that runs the selected daemon:

```sh
curl -fsSL https://raw.githubusercontent.com/legout/foreman/main/install.sh | bash -s -- --plugins paseo
```

Use `--plugins bb`, or `--plugins bb,paseo` if both daemons run on that machine. With a local checkout, use `./setup.sh --plugins paseo` (or `bb`). Re-running with the same option updates dependencies and reloads a companion installed from that checkout. Setup does not replace a companion installed from another source or change daemon-wide plugin settings.

### 2. Initialise a GitHub project

```sh
~/.local/share/foreman/init.sh ~/code/myproject mixed
```

Use the [preset](#choose-or-customise-models) that matches your subscriptions as the last argument. `init.sh`:

- creates the GitHub labels;
- stores the preset in `.foreman/profile` (a re-run without a preset keeps the current one);
- writes `AGENTS.md`, linked as `CLAUDE.md`, with the setup, test, and CI commands it detects for npm, pnpm, bun, uv, pip, cargo, go, and Makefile. Anything it can’t detect stays `TODO`;
- leaves an existing `AGENTS.md` or `CLAUDE.md` untouched and writes the [factory template](factory/AGENTS.md) to `.foreman/AGENTS.template.md` instead.

Then run `/foreman-init` in Pi (or ask your agent to **foreman init**). It fills the `TODO`s or merges the template, and shows you the result before writing. Review the authority section before dispatch: it defines what Foreman may do without asking.

### 3. Start work

Open an agent in your project inside Herdr, Paseo, BB, or Orca IDE. A mid-tier model such as Sonnet or Terra at `high` is enough.

**Orca:** start Pi in the project's local Orca Git workspace and run `/foreman-run 42` for issue 42. The [Orca adapter](skills/foreman/references/hosts/orca.md) uses the session CLI (`ORCA_CLI_COMMAND`), supervised child worktrees and wake-ups. No companion plugin is needed. The Pi view matches the bound Run's tasks to local dispatches; GitHub still decides acceptance. On Linux, use `orca-ide` outside Orca, not the `orca` screen reader.

In Pi, `/foreman` activates the role in the current session and loads the `foreman` and `agent-guardrails` skills for subsequent turns. The role survives resume but does not start work or grant permissions. Use `/foreman off` to deactivate it without stopping workers. Factory workers cannot activate the role, and projects still need their own `AGENTS.md` authority grant.

Run one of the commands below to start work. They also work without activating the session role first. In another CLI, use the `foreman` skill directly.

| Starting point | What to run |
|---|---|
| A small, clear goal within the project’s authority | `/foreman-job "Document the existing config options and verify the examples"` starts one standalone issue for one deliverable. Only coordinated work needs an epic (up to five issues, including any required integration check). Work that needs a spec or architectural decision goes to `shape-design` instead. |
| An approved plan from `write-implementation-plan` | `/to-issues path/to/plan.md` previews the goals for approval, then creates one issue or, for multiple goals, an epic and sub-issues with native GitHub **blocked by** edges. Run `/foreman-run` afterward. |
| Issues already on GitHub | `/foreman-run 42 43` runs the selected issues; `/foreman-run` without arguments considers the open backlog. For manual issues, follow the [issue template](factory/AGENTS.md): goal, acceptance criteria, agreed evidence, expected files or modules, source, and dependencies. |
| Cleanup candidates | `/foreman-upkeep deslop` or `/foreman-upkeep test-diet` proposes issues for owner approval before filing. |

## What happens during a run

For a new product, start with one usable journey. For example: “Create a local event, enter one result and see the standings after reopening. No import or live sync yet.” Put that boundary in **Goal** and the steps, expected result and immediate safeguards in **Validation**. Foreman shares a preview as soon as the host permits. It does not wait for approval unless required, or treat a demo as permission to merge or deploy.

1. **Baseline:** Foreman checks default-branch CI before dispatch. The baseline goes on the standalone issue or epic; if red, Foreman starts with a baseline fix or asks the owner. Only the same pre-existing check and failure signature can qualify for an exemption, and branch protection still applies.
2. **Dispatch:** Foreman picks a `quick`, `standard`, `deep`, or read-only `spike` lane. It runs independent tasks in parallel, but won’t start a task with open prerequisites or overlapping write scope. Native dependency edges take precedence over legacy `Depends on #n` text.
3. **Accept:** One builder normally owns code and checks. Cheaply reproducible bugs start with a failing test. Risk, not the MVP label, decides the lane: a destructive migration still needs preservation proof and independent review. Deep work always gets independent review; a separate tester or verifier needs a specific reason or project requirement. Foreman checks the agreed evidence and mandatory gates before merging. When idle it yields to host notifications. On Paseo it subscribes to PRs and uses a heartbeat to catch stalled workers.
4. **Verify the goal:** Where the epic has a final verification issue, a verifier checks the integrated result. If it fails, Foreman can file the missing in-scope work and retry for up to two rounds, then marks `needs:owner`. Out-of-scope decisions go to the owner immediately.

**Watching a run in Pi:** the compact worker list above the editor shows role, issue, status, model and elapsed time where available. It keeps review, CI, owner gates and next issues visible; `/foreman-status` opens the full dependency view. Press `d` there or run `/foreman-status worker [issue]` to inspect a freshly matched worker, its associated report link when available, and recent output. Workers are matched by attempt-bearing host identity and checkout or parent scope. Legacy names remain visible during migration. The view cannot start, stop, or steer workers.

**Optional native app status:** BB and Paseo don't render Pi's TUI widget. Install the matching read-only companion on the host if you want live status next to the chat:

| Host | Surface | Install from this checkout |
|---|---|---|
| BB 0.51 | Collapsible card above the Foreman thread composer | `./setup.sh --plugins bb` |
| Paseo 0.18.2+ | Composer pill with a detail panel | `./setup.sh --plugins paseo` on the daemon host (enable plugins in Settings → Plugins) |

Use the updated Foreman Pi package in the parent session. In initialized projects the view starts automatically outside worker sessions; `/foreman-status on` and `off` control publication. Without a companion, `/foreman-status` still emits a text snapshot in RPC mode where the host displays notifications. BB receives an expiring read-only projection over its plugin RPC. Paseo reads a short-lived owner-only snapshot and requires Pi and the daemon plugin to share the same OS user and `$XDG_STATE_HOME` (or its default). GitHub and host observations remain the sources of truth; neither plugin controls the factory.

**Read-only Pi workers on Paseo:** Pi has no Paseo modes, so a reviewer's read-only rule lives only in its brief. To enforce it, add a derived provider to `~/.paseo/config.json` under `agents.providers`, then run `paseo reload`:

```json
"pi-readonly": { "extends": "pi", "label": "Pi (read-only)", "command": ["pi", "--exclude-tools", "edit,write,ast_grep_replace"] }
```

Foreman uses it for read-only roles when `list_providers` shows it enabled. It removes the edit, write and pi-lens `ast_grep_replace` tools; `bash` stays available, so it stops accidental edits but is not a sandbox.

Your part during a run: answer issues labelled `needs:owner`. You can message the Foreman session at any time; it picks up new instructions between worker reports.

Foreman does not implement changes itself or release or deploy them. For repeatable project-specific verification, use `project-verification` to write the `verify-*` recipe your verifier should follow.

## Choose or customise models

Browse [the preset JSON files](skills/foreman/profiles). Each worker role has an ordered fallback list of model IDs and thinking levels: Foreman takes the first entry the host lists and moves on when a model is missing or its quota runs out during a run. Choose the Foreman session’s own model when you launch it; the profile does not switch an already running session, except that a Pi worker, or a Foreman session with the role active via `/foreman`, whose model hits a usage limit moves itself to the next entry and continues.

| Preset | Use when you have |
|---|---|
| `mixed` | Claude, ChatGPT, GLM, and Kimi access (default) |
| `fast` | Claude Sonnet 5.6 for all builders and writers, GPT-6.3 Astra for coordination, investigation, tests, review and verification. No substitute models. |
| `chatgpt` | A ChatGPT subscription |
| `claude` | A Claude subscription |
| `open-weights` | Direct open-weight providers or CommandCode |
| `opencode-go` | An OpenCode Go subscription; set `OPENCODE_API_KEY` for Pi on the worker host |
| `commandcode-goat`, `commandcode-pro`, `commandcode-max` | The corresponding Command Code subscription and [Pi provider](https://github.com/CommandCodeAI/pi-commandcode-provider) on the worker host |

Command Code's $1 Go plan does not include Pi provider access; its CLI is not currently a Foreman worker adapter, so there is no `commandcode-go` preset. Command Code's shared allowances and optional paid credits can limit or charge multiple models together; switching models does not guarantee more included usage. OpenCode Go's DeepSeek models require Global regions enabled in workspace privacy settings. Confirm model availability and data policy on the worker host before dispatch.

To use a custom profile, initialise with the closest preset, then run this **from the project root**:

```sh
cp ~/.local/share/foreman/skills/foreman/profiles/mixed.json .foreman/my-team.json
printf '%s\n' my-team > .foreman/profile
```

Edit `.foreman/my-team.json` to match the models available on your host (`pi --list-models` for Pi). Keep reviewer models distinct from builders. A top-level `"cli"` field (`claude`, `codex`, `omp`, `opencode`, or `hermes`) runs the workers with another CLI; every shipped profile uses `pi`. `init.sh` accepts built-in preset names only; the running skill also loads project-local profiles. To check that Pi can reach every model of a preset, run `FOREMAN_PROFILE=<preset> ~/.local/share/foreman/doctor.sh`.

## Update

When upgrading from v0.7.0 or earlier, replace `/factory-` with `/foreman-` in runbooks and project instructions for `init`, `job`, `run`, `upkeep` and `status`. The old commands have no aliases. `/foreman` and `/to-issues` are unchanged.

1. Re-run the install command. It updates Foreman, the skills, and the Pi commands for every project.
2. In each project, re-run `init.sh` without a preset. It keeps `.foreman/profile`, refreshes the labels, and writes the new template to `.foreman/AGENTS.template.md`.
3. Run `/foreman-init` to merge the template into `AGENTS.md`, then commit it.

`init.sh` records the version in `.foreman/version`, and `doctor.sh` run from a project root warns when that project is behind the installed Foreman. The [changelog](CHANGELOG.md) says which releases need step 2.

## Migrating from pi-implementation-orchestrator

Per project:

1. Stop the old run's workers. Push or park anything only on local `main`.
2. Run `init.sh <repo> <preset>`, then `/foreman-init`. It flags the `pi-implementation-orchestrator` block, replaces it with the factory sections, keeps your own sections and `project/agents/*.md`, and asks you whether the Foreman may merge. The old block paused before integration.
3. A candidate branch still in progress: push it as `issue/<n>-<slug>`, file a landing issue that names the commit and its merge conflicts, then file the plan's remaining tasks with `/to-issues` or by hand. Note the switch in the plan's execution model, and close the old tracker record with links to the new issues.
4. Leave old backlog issues unlabelled; `/foreman-run` triages them with you.
5. Check that the default-branch CI is green before you dispatch. Deploy-only workflows such as Pages are not a PR gate.

Once the last project has moved, clean up the machine: `pi remove git:github.com/legout/pi-implementation-orchestrator`; delete its prompt copies from `~/.pi/agent/prompts/` (`implement`, `integrate`, `plan`, `release`, `research`, `shape`, `setup-implementation-orchestrator`), because `/implement` otherwise still routes into the old flow; delete the `~/.local/bin/pi-orchestrator-init` link; and remove the `orchestrate-implementation` skill. Your specs, ADRs, plans and `CONTEXT.md` stay as they are.

See the [Foreman skill](skills/foreman/SKILL.md) for lane gates, [host adapters](skills/foreman/references/hosts) for launch details, and the [factory template](factory/AGENTS.md) for permissions and worker rules.
