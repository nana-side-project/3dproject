#!/usr/bin/env bash
# the whole of art/make <id>, its five pictures drawn side by side instead of one after another
A="$(cd "$(dirname "$0")/../.." && pwd)"; id=$1; "$A/make" $id --no-stills || exit 1; node "$A/kit/old.mjs" $id 2>&1 | grep -v Multiple; P=(); R=0
for k in times,close compare levels turn; do nice -n 5 node "$A/kit/stills.mjs" $id --only=$k & P+=($!); done; for p in "${P[@]}"; do wait $p || R=1; done; exit $R
