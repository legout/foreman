# Roles and profiles

## Profiles

Read the profile name from `.foreman/profile` (default `mixed`). Load `.foreman/<name>.json` if present, otherwise the skill's `profiles/<name>.json`. Each role has an ordered chain of `{model, thinking}` entries.

`opencode-go` requires `OPENCODE_API_KEY` on the worker host.

`"cli"` defaults to `pi`; an entry can override the top-level value. `pi` and `omp` use `provider/model`; other CLIs drop the provider prefix. Resolve each entry through the host adapter.

## Roles

| Role | Lane or label | Writes | Skills |
|---|---|---|---|
| `builder-quick` | quick | code | guardrails |
| `builder` | standard | code and tests | guardrails; tdd for assigned red/green, systematic-debugging for bugs |
| `builder-deep` | deep | code and tests | guardrails; tdd for assigned red/green, systematic-debugging for bugs |
| `builder-ui` | `ui` | code and tests | guardrails, impeccable; tdd for assigned red/green |
| `writer` | `docs` | docs | guardrails, documentation-writer |
| `tester` | independent red case | tests | guardrails, tdd |
| `reviewer` | risk trigger, deep | — | guardrails |
| `verifier` | assigned journey | — | guardrails, the project's `verify-*` recipe |
| `scout` | spike | — | research |
| `oracle` | spike, stuck | — | guardrails |

Labels select expertise, not gates. Keep the lane's independent checks for UI and docs too. Assign the builder a focused failing test first for a cheaply reproducible bug; this alone needs no tester.

Launch resolution: take the first entry of the role's chain that has no active quota block (see [dispatch.md](dispatch.md), stuck-worker rule). Before starting, read the issue's `Quota block` comments and skip entries inside their window. The profile itself is never edited to reflect a block.

Each shipped profile keeps the reviewer on a model that no builder uses, and keeps the tester on a different model from `builder-deep`. When you edit a profile, keep both properties, and prefer a different model family.

Launch roles marked `—` read-only per the adapter.

Gather context inside a worker with that CLI's own subagents. Never start an extra factory worker just to gather context.
