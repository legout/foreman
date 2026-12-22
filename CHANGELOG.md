# Changelog

All notable changes to Foreman. Versions follow [SemVer](https://semver.org/); each release is also a [GitHub release](https://github.com/legout/foreman/releases).

## Unreleased

## 0.9.1 - 2026-12-22

No re-init needed: the project template and labels are unchanged.

### Fixed

- Factory status no longer stays on `workers loading` forever when a host fails its first poll, and no longer reduces multi-line CLI errors to a trailing `}`.
- Factory status polls the current session's host, finds Orca under Pi without `ORCA_CLI_COMMAND` and falls back to the repository's newest Orca run when none is bound to the current shell. Host detection in the skill also recognizes `ORCA_AGENT_PANE` / `ORCA_WORKSPACE_ID` and documents setting `ORCA_CLI_COMMAND` (`references/hosts/orca.md`).
- `doctor.sh` checks Paseo daemon reachability with `paseo ls` instead of `paseo status` (which exits 0 while stopped) and accepts a Pi-package `foreman` skill install.

## 0.9.0 - 2026-12-22

### Changed

- Show the first usable path before acceptance. Deep changes require independent review, with a separate tester or verifier for specific risks or mandatory checks. Existing assignments keep their gates. To adopt between runs, update Foreman, rerun `init.sh <repo>` and merge the template with `/foreman-init` while retaining project-specific requirements.

## 0.8.1 - 2026-12-22

### Changed
- `claude`, `commandcode-*`, `fast` and `mixed` profiles: Claude Sonnet 5.6 and Opus 5.6 replace 5.5. The `claude-code` models require Claude Code CLI 2.1.354 or later and a current pi model catalog. Availability through Command Code has not been verified.

## 0.8.0 - 2026-12-15

### Added
- Local Orca IDE orchestration and Pi worker status. The optional `fast` profile pairs Sonnet 5.5 builders with Astra 6.3 checks. The default remains `mixed`.

### Changed
- Keep briefs short, scope work to the approved operating model, report stalled progress, reuse verification setups and bundle fixes for one delta review. To adopt the worker rules in existing projects, rerun `init.sh <repo>` and merge the template with `/foreman-init`. Lane and CI gates are unchanged.
- Breaking: replace `/factory-` with `/foreman-` in the `init`, `job`, `run`, `upkeep` and `status` commands. There are no aliases. `/foreman` and `/to-issues` are unchanged.
- The BB status plugin accepts bb 0.51.x and builds against plugin SDK 0.6.216 (`threads.list` now takes `limit`).
- `mixed` chains: foreman is Astra 6.3 alone at medium; builder starts with Astra 6.3 at low, then GLM 5.4, Sonnet 5.5 and Terra 6.1 at high; reviewer falls back from Astra 6.3 to Sol 6.1 and oracle from Astra 6.3 to Fable 5.2 (both xhigh).

## 0.7.0 - 2026-12-09

### Changed
- A bounded goal defaults to one issue with its own acceptance evidence. Multi-issue plans keep dependency edges; a separate verifier issue is for integrated claims or a project requirement. Standard workers follow the agreed check instead of blanket test-first; deep and project gates still apply. To adopt the worker template and label in existing projects, rerun `init.sh <repo>` and merge the template with `/factory-init`, retaining project-specific gates.
- Quota blocks expire: a usage-limit error blocks its chain entry until the error's reset time (or 1 hour), recorded as an issue comment; an owner message that a model is back clears it. Profiles are not edited.

## 0.6.0 - 2026-12-03

No re-init needed: the project template and labels are unchanged.

### New
- Add Command Code GOAT, Pro and Max Pi-provider model profiles.

### Changed
- Prefer Kimi for the open-weights UI builder; document provider access and shared-allowance limits.

## 0.5.1 - 2026-12-03

No re-init needed: the project template and labels are unchanged.

### Changed
- Update the `mixed` UI-builder and reviewer fallback chains and the `opencode-go` role model chains. The `mixed` deep builder continues to prefer Opus.

## 0.5.0 - 2026-12-03

No re-init needed: the `AGENTS.md` template and labels are unchanged. Re-run the install command so Pi workers load the new extension.

### New
- Pi workers and the Foreman session (when `/foreman` is active) switch themselves to the next profile entry when their model hits a usage-limit, quota or billing error, and continue the same turn. Transient rate limits still use Pi's own retry.

### Changed
- When a worker's model hits a usage limit, quota or billing error, Foreman starts a fresh worker on the role's next profile entry for the rest of the run. Pi does not retry these errors, and the host catalog does not show remaining budget.
- Foreman compares each delta with a check's inputs before rerunning it, and BB workers verify their branch inside their own checkout.

## 0.4.0 - 2026-12-02

**Existing projects:** After updating Foreman, re-run `init.sh <repo>` without a preset and use `/factory-init` to merge the updated factory template. Update between runs so dispatch and report instructions stay in sync.

### New
- `/foreman` activates the Foreman role in the current Pi session without dispatching work or granting permissions. `/foreman off` deactivates it. The setting survives session resume.
- Foreman records each worker launch on GitHub before dispatch and only adopts an exact host match after an ambiguous start. Reports must name the launch attempt and full commit SHA. Foreman closes its finished workers after collecting reports, without waiting for CI or removing their checkouts.
- Pi shows live worker rows alongside CI, owner gates and next issues. Inspect a worker with `d` in `/factory-status` or `/factory-status worker <issue>`. BB adds a composer card; Paseo adds a composer pill and detail panel. The views are read-only.
- `install.sh` and `setup.sh` accept `--plugins bb`, `--plugins paseo` or `--plugins bb,paseo`. Re-running reloads a companion installed from the same directory without replacing a different or disabled installation.

### Changed
- Foreman scopes local checks to affected behavior, reuses still-valid evidence, and avoids refreshing PRs for unrelated default-branch changes. Required checks still apply. It asks the owner about blocked decisions, records answers on GitHub, and only starts further review rounds when authorized.
- Paseo subscribes to worker PR updates and uses an idle heartbeat to detect hung workers. Reviewers can use an optional `pi-readonly` provider. The status view matches labelled workers and can emit a text snapshot on RPC hosts without a companion.

### Fixed
- Herdr status includes workers named with a short legacy suffix such as `reviewer-119-345f25b1` when their worktree belongs to the project. The suffix is not used as launch or report evidence.
- Paseo checks for an ambiguous launch in the worker's own workspace instead of starting a replacement after a timeout.

## 0.3.0 - 2026-11-24

No re-init needed: the `AGENTS.md` template and labels are unchanged.

### New
- Migration path from `pi-implementation-orchestrator`, first used on a real monorepo: `init.sh` flags the old managed block; `/factory-init` replaces it, asks about merge authority and publishing tags, and lands or files a run in progress as issues; the README lists the per-project steps and the machine cleanup.
- Pi status view: a widget above the editor shows running workers and the plan's next tasks; `/factory-status` opens the epic as dependency layers. Read-only, GitHub plus host CLIs, off in worker sessions. Remote Paseo daemons and MCP-only Paseo are not covered.

### Changed
- `/factory-init` reads `CONTRIBUTING.md` and per-package test commands, names a multi-suite CI workflow as the gate instead of a local command, and marks deploy-only workflows as not a PR gate.

## 0.2.0 - 2026-11-24

First tagged release. Pin it with `FOREMAN_REF=v0.2.0` in the install command.

**Existing projects: re-run init.** The `AGENTS.md` template and labels changed. Re-run the install command, then `init.sh <repo>` without a preset, then `/factory-init` to merge `.foreman/AGENTS.template.md`.

### New
- `/factory-job "<goal>"`: bounded goals become an epic with up to five issues and dispatch immediately; bigger work goes to `shape-design`.
- Default-branch CI baseline before dispatch; only exact pre-existing failures can be exempted.
- Final epic verification can file missing in-scope work for up to two extend rounds, then asks the owner.
- `/to-issues` writes native GitHub *blocked by* edges; dispatch reads them first, falling back to `Depends on #n`.
- `opencode-go` model preset.
- Versioning: `init.sh` stamps `.foreman/version`, `doctor.sh` warns when a project is behind, `FOREMAN_REF` pins an install.

### Changed
- The Foreman no longer blocks in `hc wait` on Herdr: workers wake it with `hc send`, so it accepts instructions while workers run.
- Presets: Foreman runs on Terra/Sonnet at `high`; GLM 5.3 → 5.4; Haiku preferred over Luna; Kimi K3.1 Pro added to UI builders.
- `init.sh` and `doctor.sh` use Node instead of Python.
- README rewritten as a getting-started guide.

### Fixed
- `init.sh` no longer replaces an existing `CLAUDE.md`, no longer skips projects with an existing `AGENTS.md` (it renders a merge template), and keeps the chosen profile on re-run.
- `doctor.sh` checks every skill `setup.sh` installs.


## 0.1.0 - 2026-11-23

Initial version: the `foreman` skill with quick, standard, deep and spike lanes; host adapters for Herdr, Paseo and BB; model profiles; `install.sh`, `setup.sh`, `init.sh` and `doctor.sh`; `/to-issues`, `/factory-init`, `/factory-run` and `/factory-upkeep`. Not tagged.
