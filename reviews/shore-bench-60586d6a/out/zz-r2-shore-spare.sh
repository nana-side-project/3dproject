cd /tmp/claude-0/s/787016586119/scratchpad/sb; O=../out/zz-r2-shore-spare.jsonl; : > $O
R=(x "75,-81" "71,-80" "22,-102" "-35,-144" "59,-84")
for ps in "0 7" "0 10" "3 7" "0 3"; do set -- $ps; for s in 1 2 3 4 5; do for m in on off; do
LOAD=../out/shore-timing-snap-none-$s.json SEED=$((900+s)) RAFT=${R[$s]} PARTS=$1 SPARE=$2 MODE=$m timeout 118 npx tsx --import ./scripts/node-assets.mjs scripts/zz-r2-shore-spare.ts >> $O 2>>../out/zz-r2-shore-spare.err || echo "{\"fail\":\"$s $ps $m\"}" >> $O; done; done; done; echo done >> $O
