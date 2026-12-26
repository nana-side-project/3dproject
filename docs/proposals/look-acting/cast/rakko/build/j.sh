cd "$(dirname "$0")/.."; [ -z "$NB" ] && bash build/b.sh; NODE_PATH=$(npm root -g) timeout ${T:-280} node build/jobs.cjs "$@"
