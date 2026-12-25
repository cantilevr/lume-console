#!/usr/bin/env bash
# Shows a push to main as a GitHub deployment of its release, in the state of Cloudflare Pages' build.
# Usage: record-deployment.sh <sha> <when it was pushed, in epoch seconds>, with GITHUB_REPOSITORY set.
set -euo pipefail

sha=$1
pushed_at=$2
repo=repos/$GITHUB_REPOSITORY

# A pull request merged into main is released by release.yml while this runs.
tag=
for _ in {1..30}; do
  tag=$(git ls-remote --tags origin 'refs/tags/v*' |
    awk -v sha="$sha" '$1 == sha && !found++ { sub(/^refs\/tags\//, "", $2); print $2 }')
  [[ -z $tag ]] || break
  sleep 10
done
[[ -n $tag ]] || { echo "$sha reached main with no release" >&2; exit 1; }

# Not marked as a production environment: GitHub makes an earlier deployment inactive only when it isn't.
id=$(jq -n --arg ref "$tag" \
  '{ref: $ref, environment: "production", production_environment: false, auto_merge: false, required_contexts: []}' |
  gh api "$repo/deployments" --input - -q .id)

set_state() {
  gh api "$repo/deployments/$id/statuses" -f state="$1" \
    -f environment_url="https://github.com/$GITHUB_REPOSITORY/releases/tag/$tag" "${@:2}" > /dev/null
}

set_state in_progress
trap 'set_state error' ERR

# The commit also has the checks of its branches' previews: a success that names its branch is one, and
# so is a failure, which names none, with a check from before the push. A success comes before a failure,
# so that running this again after a build is retried in Cloudflare corrects the state.
for _ in {1..180}; do
  build=$(gh api "$repo/commits/$sha/check-runs?check_name=Cloudflare%20Pages&filter=all&per_page=100" |
    jq -r --argjson pushed_at "$pushed_at" '
      [.check_runs | group_by(.external_id)[]
        | select(any(.conclusion == "success") or all(.started_at | fromdateiso8601 >= $pushed_at))
        | .[]
        | select(.status == "completed" and (.output.summary // "" | contains("Branch Preview URL") | not))]
      | sort_by(.conclusion == "success", .started_at)[-1] // empty
      | "\(.conclusion) \(.details_url)"') || build=
  if [[ -n $build ]]; then
    state=failure
    [[ ${build%% *} != success ]] || state=success
    set_state "$state" -f log_url="${build#* }"
    echo "$tag: $state"
    exit
  fi
  sleep 10
done

echo "Cloudflare Pages did not finish building $tag in 30 minutes" >&2
false
