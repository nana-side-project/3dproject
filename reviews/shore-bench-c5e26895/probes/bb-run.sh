i=$1; case $i in 1|2|3) h=08;; 4|7|10) h=14;; 5|8|12) h=20;; 6) h=11;; 9|11) h=17;; esac
cd /tmp/claude-0/s/787016586119/scratchpad/bb
SEED=$i START=2026-11-12T$h:00:00+09:00 HOURS=120 OUT=../out/bb-$i.json npx tsx --import ./scripts/node-assets.mjs scripts/zz-shore-real-run.ts > ../out/bb-$i.log 2>&1
