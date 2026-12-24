#!/usr/bin/env bash
# several views of one object at once, enlarged so that the stage's shadow is fine enough: view.sh <id> <scale> <state> <out.jpg> yaw,tilt,fill[,time[,weather[,level[,state]]]] ...
A="$(cd "$(dirname "$0")/../.." && pwd)"; id=$1; k=$2; st=$3; out=$4; shift 4; T=$(mktemp -d); i=0
for v in "$@"; do IFS=, read y t f h w l u <<<"$v"; q=${UP:+,\"up\":$UP}; f=${f/#./0.}; ( "$A/make" --shot "{\"items\":[{\"what\":\"${u:-$st}/${l:-near}\",\"scale\":$k$q}],\"cam\":{\"yaw\":$y,\"tilt\":$t,\"fill\":$f},\"time\":${h:-9.67},\"weather\":\"${w:-hare}\",\"w\":900,\"h\":600}" $id $T/$i.jpg 2>&1 | grep -E "^FAIL|^PAGE" | head -2 ) & i=$((i+1)); [ $((i%4)) = 0 ] && wait; done; wait; [ -f $T/0.jpg ] || { echo "no picture"; exit 1; }
"$A/.venv/bin/python" - $T $i "$out" <<'P'
import sys; from PIL import Image
T,n,o=sys.argv[1],int(sys.argv[2]),sys.argv[3]; c=2 if n>1 else 1; r=(n+c-1)//c; S=Image.new('RGB',(900*c,600*r)); [S.paste(Image.open(f'{T}/{i}.jpg'),(i%c*900,i//c*600)) for i in range(n)]; S.save(o,quality=80)
P
rm -r $T
