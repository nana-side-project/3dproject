cd "$(dirname "$0")/.."; [ -z "$NB" ] && bash build/b.sh; NODE_PATH=$(npm root -g) timeout 200 node build/shot.cjs "$@"
