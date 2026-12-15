# Sourced by setup and doctor. Never run the GNOME screen reader on Linux.
orca_cli=${ORCA_CLI_COMMAND:-}
if [[ -z "$orca_cli" ]]; then
  if [[ -n "${ORCA_DEV_REPO_ROOT:-}" ]]; then orca_cli=orca-dev
  elif [[ "$OSTYPE" == linux* ]]; then orca_cli=orca-ide
  else orca_cli=orca; fi
fi
