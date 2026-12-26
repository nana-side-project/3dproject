# go.sh [bake rays|-] shots...   bake (or not), bundle, shoot
cd "$(dirname "$0")/.."; [ "$1" != - ] && (cd build && ../../../bl/bin/python bake.py $1 | tail -1); shift; cp kamemaru.glb page/assets/kamemaru.glb
node_modules/.bin/esbuild src/main.js --bundle --minify --format=esm --target=es2022 --outfile=page/main.js --log-level=warning
[ -n "$1" ] && NODE_PATH=/opt/node-tools/node_modules timeout 110 node build/shot.cjs "$@" 2>&1 | grep -v ReadPixels | cut -c1-900
