cd WORK/sunB && NODE_PATH=$PWD/build/node_modules node_modules/.bin/esbuild src/main.js --bundle --minify --format=esm --target=es2022 --outfile=page/main.js --log-level=warning
