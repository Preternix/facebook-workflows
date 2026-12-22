#!/bin/sh
# Run a Preternix Facebook Actor on Apify with curl and print its results as JSON.
#
#   sh examples/facebook-quickstart.sh facebook-comments-scraper          # show the request only
#   sh examples/facebook-quickstart.sh facebook-comments-scraper --run    # start a billable run
#
# The input comes from examples/inputs/<actor>.json. --run needs APIFY_TOKEN in the environment.
set -eu

actor=${1:-}
dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
input="$dir/inputs/$actor.json"
case $actor in
  ''|*[!a-z0-9-]*) actor='' ;;
esac
if [ -z "$actor" ] || [ ! -f "$input" ]; then
  echo "Usage: sh examples/facebook-quickstart.sh <actor> [--run]" >&2
  echo "Actors: $(cd "$dir/inputs" && ls *.json | sed 's/\.json$//' | tr '\n' ' ')" >&2
  exit 2
fi

url="https://api.apify.com/v2/acts/deepmine~$actor/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10&limit=100&clean=true"

if [ "${2:-}" != "--run" ]; then
  echo "POST $url"
  cat "$input"
  exit 0
fi

: "${APIFY_TOKEN:?Set APIFY_TOKEN first.}"
curl --fail-with-body -sS -X POST "$url" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @"$input"
