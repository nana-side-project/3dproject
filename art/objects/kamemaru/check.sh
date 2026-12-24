#!/bin/sh
# (he plants his fore-flippers himself, so the tests of the ground are asked to look at him by another number)
# scripts/acting-check.ts for Kamemaru on the joints of his own file (the check itself still uses the figure of sticks). art/objects/kamemaru/check.sh [part of a scene's name] [-v]
cd "$(dirname "$0")/../../.."; T=scripts/.kame-check-$$.ts; trap 'rm -f $T' EXIT
sed -e "s#const f = actor.planter.feet\[i\], on = #const f = actor.planter.feet[i], on = id === 'kame' ? actor.shown[21] > 0.995 \&\& planted[i] :  #" -e "s#rigOf(stickBody(id), id)#rigOf(id === 'kame' ? skeleton() : stickBody(id), id)#" -e "s#^import { dot }#import { skeleton } from '../art/objects/kamemaru/skeleton'; import { planted } from '../src/robots/acting/kamemaru';\nimport { dot }#" scripts/acting-check.ts > $T
npx tsx --import ./scripts/node-assets.mjs $T kame "$@"
