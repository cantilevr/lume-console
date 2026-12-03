#!/bin/sh
set -eu

: "${PACKAGES_READ_TOKEN:?set PACKAGES_READ_TOKEN to a token with read:packages}"

bearer=$(curl -sf -u "token:$PACKAGES_READ_TOKEN" \
  "https://ghcr.io/token?scope=repository:cantilevr/lume-api:pull" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')

curl -sf -H "Authorization: Bearer $bearer" "https://ghcr.io/v2/cantilevr/lume-api/tags/list?n=10000" |
  tr ',' '\n' | sed -n 's/.*"\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)".*/\1/p' |
  sort -t. -k1,1n -k2,2n -k3,3n | tail -n 1
