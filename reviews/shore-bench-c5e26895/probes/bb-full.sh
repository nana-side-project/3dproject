IFS=: read i br arm <<< "$1"; case $i in 1|2|3) h=08;; 4|7|10) h=14;; 5|8) h=20;; esac
cd /tmp/claude-0/s/787016586119/scratchpad/$arm
f=zz-shore-real-run.ts
SEED=$i PICK=$((i+90)) BRAIN=$br FULL=1 START=2026-11-12T$h:00:00+09:00 HOURS=120 OUT=/tmp/claude-0/s/787016586119/scratchpad/out/bbfull-$arm-$br-$i.json npx tsx --import ./scripts/node-assets.mjs scripts/$f > ../out/bbfull-$arm-$br-$i.log 2>&1
