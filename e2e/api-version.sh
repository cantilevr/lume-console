#!/bin/sh
set -eu

: "${PACKAGES_READ_TOKEN:?set PACKAGES_READ_TOKEN, in .env.local or exported, to a token with read:packages}"

fail() {
  echo "$1" >&2
  exit 1
}

bearer=$(curl -sf -u "token:$PACKAGES_READ_TOKEN" \
  "https://ghcr.io/token?scope=repository:cantilevr/lume-api:pull" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[ -n "$bearer" ] || fail "GHCR refused PACKAGES_READ_TOKEN: it needs read:packages"

version=$(curl -sf -H "Authorization: Bearer $bearer" "https://ghcr.io/v2/cantilevr/lume-api/tags/list?n=10000" |
  tr ',' '\n' | sed -n 's/.*"\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)".*/\1/p' |
  sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1)
[ -n "$version" ] || fail "no x.y.z tag in ghcr.io/cantilevr/lume-api"

echo "$version"
