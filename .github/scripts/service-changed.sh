#!/usr/bin/env bash
# Report whether any of the given paths differ from what production runs: changed=true|false.
# Production is the last successful Deploy run on master, so a failed or replaced run is caught up.
# Env: GH_TOKEN and the default variables of GitHub Actions
set -euo pipefail

workflow=deploy.yml

deployed_commit() {
  gh api "repos/${GITHUB_REPOSITORY}/actions/workflows/${workflow}/runs?branch=master&status=success&per_page=1" \
    --jq '.workflow_runs[0].head_sha // empty'
}

unchanged_since() {
  git fetch --quiet --depth=1 origin "$1" && git diff --quiet "$1" HEAD -- "${@:2}"
}

changed=true
# Anything that goes wrong here means "build it", never "skip it".
if [ "$GITHUB_EVENT_NAME" = push ] && base=$(deployed_commit) && [ -n "$base" ]; then
  if unchanged_since "$base" "$@" ".github/workflows/${workflow}"; then
    changed=false
  fi
  echo "Compared with ${base}: changed=${changed}"
fi
echo "changed=${changed}" >> "$GITHUB_OUTPUT"
