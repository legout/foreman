#!/usr/bin/env bash
# One-time machine setup for the foreman factory. Idempotent; re-run to update.
#   ./setup.sh                        Pi only (default)
#   ./setup.sh --agents pi,claude-code,codex,opencode,hermes-agent
#   ./setup.sh --plugins bb,paseo     Optional status plugins, on their host(s)
# Agent ids are those of `npx skills` (omp reads ~/.agents/skills, so `pi` covers it).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd -P)
agents=pi
plugins=
usage() { echo "Usage: setup.sh [--agents pi,claude-code,...] [--plugins bb,paseo]"; }
while [[ $# -gt 0 ]]; do
  case "$1" in
    --agents) agents=${2:?missing --agents list}; shift 2 ;;
    --plugins)
      plugins=${2:?missing --plugins list}
      [[ "$plugins" =~ ^(bb|paseo)(,(bb|paseo))*$ ]] || { usage >&2; exit 2; }
      shift 2 ;;
    --help|-h) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

need() { command -v "$1" >/dev/null || { echo "missing: $1 ($2)" >&2; missing=1; }; }
missing=0
need gh  "https://cli.github.com, then: gh auth login"
need npx "Node.js 22.19+ for Pi"
need git "git"
if [[ -n "$plugins" ]]; then
  need npm "companion plugin dependencies"
  need node "companion plugin inventory"
  [[ ",$plugins," != *,bb,* ]] || need bb "BB server CLI"
  [[ ",$plugins," != *,paseo,* ]] || need paseo "Paseo daemon CLI"
fi
[ "$missing" = 0 ] || exit 1
source "$here/orca-cli.sh"
command -v hc >/dev/null || command -v paseo >/dev/null || command -v bb >/dev/null \
  || command -v "$orca_cli" >/dev/null \
  || { echo "missing: a worker host (hc/Herdr, paseo, bb, or Orca IDE)" >&2; exit 1; }

# Check all selected daemon registrations before making any changes.
plugin_action() {
  local host=$1 list_cmd='list'
  [[ "$host" != paseo ]] || list_cmd='ls'
  "$host" plugin "$list_cmd" --json | node -e '
    const [host, path] = process.argv.slice(1);
    let list;
    try {
      const result = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
      list = host === "bb" ? result.plugins : result;
    } catch { /* handled below */ }
    if (!Array.isArray(list)) {
      console.error(host + ": could not read plugin inventory; check the daemon and CLI connection.");
      process.exit(1);
    }
    const installed = list.find((plugin) => plugin?.id === "foreman-status");
    if (!installed) console.log("install");
    else if ((host === "bb" ? installed.rootDir : installed.path) !== path) {
      console.error(host + ": foreman-status is already installed from a different source. Leaving it unchanged.");
      process.exit(1);
    } else console.log(installed.enabled === false ? "disabled" : "reload");
  ' "$host" "$here/plugins/$host"
}

bb_action=''
paseo_action=''
if [[ ",$plugins," == *,bb,* ]]; then bb_action=$(plugin_action bb); fi
if [[ ",$plugins," == *,paseo,* ]]; then paseo_action=$(plugin_action paseo); fi

agent_args=(); IFS=, read -ra list <<<"$agents"; for a in "${list[@]}"; do agent_args+=(--agent "$a"); done
skills() { npx -y skills add "$1" --global "${agent_args[@]}" --yes --copy "${@:2}"; }

# Skills for every selected agent (one upstream owner each; `npx skills update -g` refreshes).
skills "$here" --skill foreman
# workers: evidence rules, TDD, debugging, UI, docs, research
skills legout/skills --skill agent-guardrails --skill systematic-debugging \
  --skill documentation-writer --skill research
skills mattpocock/skills --skill tdd
skills pbakaus/impeccable --skill impeccable
# owner: idea -> spec -> plan; upkeep; per-project verify recipes; releases
skills legout/skills --skill shape-design --skill planning-contract \
  --skill write-implementation-plan --skill domain-modeling --skill grilling \
  --skill deslop --skill test-diet --skill project-verification --skill make-release

# Pi extras: /to-issues, /foreman-* prompt commands (the package) and in-session subagents.
if [[ ",$agents," == *,pi,* ]] && command -v pi >/dev/null; then
  pi install "${FOREMAN_SOURCE:-git:github.com/legout/foreman}"
  pi install npm:pi-subagents
fi

install_companion() {
  local host=$1 action=$2 path="$here/plugins/$1"
  case "$action" in
    disabled) echo "$host: foreman-status is installed but disabled; leaving it disabled."; return ;;
    install|reload) ;;
    *) return ;;
  esac
  npm --prefix "$path" install --include=dev --ignore-scripts --no-audit --no-fund --no-package-lock
  if [[ "$action" = reload ]]; then
    "$host" plugin reload foreman-status
  elif [[ "$host" = bb ]]; then
    bb plugin install --yes "path:$path"
  else
    paseo plugin install "$path"
  fi
  if [[ "$host" = paseo ]]; then
    echo "Paseo: if status is disabled, enable plugins in Settings → Plugins."
  fi
}

install_companion bb "$bb_action"
install_companion paseo "$paseo_action"
"$here/doctor.sh" "$agents"
