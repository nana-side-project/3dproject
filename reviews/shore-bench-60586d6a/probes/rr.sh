IFS=: read arm set i <<< "$1"; D=/tmp/claude-0/s/787016586119/scratchpad
if [ $set = A ]; then case $i in 1|2|3) h=08;; 4|7|10) h=14;; 5|8|12) h=20;; 6) h=11;; 9|11) h=17;; esac; d=2026-11-12
elif [ $set = C ]; then d=2026-10-08; h=08
else d=2026-12-25; case $((i%4)) in 0) h=08;; 1) h=11;; 2) h=14;; 3) h=19;; esac; fi
cd $D/$arm; O=$D/out/r2-$arm-$set-$i; [ -s $O.json ] || SEED=$i START=${d}T$h:00:00+09:00 HOURS=120 OUT=$O.json npx tsx --import ./scripts/node-assets.mjs scripts/zz-shore-real-run.ts > $O.log 2>&1
