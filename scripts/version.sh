#!/usr/bin/env bash
# The version merging a pull request releases: a patch on every merge, 0.1.0 first (doc-6, Versions).
# Usage: version.sh [<latest tag>]
# Prints "version=<x.y.z>".
set -euo pipefail

latest=${1:-}

if [[ -z $latest ]]; then
  version=0.1.0
else
  [[ $latest =~ ^v([0-9]+)\.([0-9]+)\.([0-9]+)$ ]] || { echo "not a version tag: $latest" >&2; exit 1; }
  version=${BASH_REMATCH[1]}.${BASH_REMATCH[2]}.$((BASH_REMATCH[3] + 1))
fi

printf 'version=%s\n' "$version"
