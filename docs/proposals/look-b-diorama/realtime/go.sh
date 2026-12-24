# export (cached bake), bundle, shots, side-by-side
cd /tmp/claude-0/s/752797339573/scratchpad/style-B/live
[ "$2" = e ] && /tmp/claude-0/s/752797339573/scratchpad/bl/bin/python build/export.py 96 2>&1 | tail -1
bash build/build.sh; NODE_PATH=/opt/node-tools/node_modules timeout 560 node build/shot.cjs "w$1.png,view=wide&t=1" "c$1.png,view=close&t=1,1200,900" | grep -v warning
python3 - $1 <<'P'
import sys; from PIL import Image; import numpy as np; n=sys.argv[1]
O=lambda p:Image.open('/tmp/claude-0/s/752797339573/scratchpad/style-B/'+p).convert('RGB')
W,w,C,c=O('out/wide.png'),O(f'live/out/w{n}.png'),O('out/close.png'),O(f'live/out/c{n}.png')
o=Image.new('RGB',(1640,1500))
for i,(A,B,bx) in enumerate(((C,c,(440,300,940,600)),(C,c,(550,560,1050,860)),(W,w,(0,560,500,860)))):
    for j,m in enumerate((A,B)): o.paste(m.crop(bx).resize((820,492),Image.LANCZOS),(820*j,500*i))
o.save('out/cmp.png')
A,B=[np.asarray(x).astype(float) for x in(W,w)]
print('wide mean abs diff',np.abs(A-B).mean().round(2),'mean rgb',A.mean((0,1)).round(),B.mean((0,1)).round()); A,B=[np.asarray(x).astype(float) for x in(C,c)]; print('close mean abs diff',np.abs(A-B).mean().round(2),'mean rgb',A.mean((0,1)).round(),B.mean((0,1)).round())
P
