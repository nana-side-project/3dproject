# s.sh shots...   build and shoot, quiet
cd /tmp/claude-0/s/752797339573/scratchpad/sunB; [ -z "$NB" ] && bash build/build.sh; NODE_PATH=/opt/node-tools/node_modules timeout ${TO:-110} node build/shot.cjs "$@" 2>&1 | grep -v "ReadPixels" | cut -c1-1800
