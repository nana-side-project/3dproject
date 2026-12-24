import sys; from PIL import Image
S='/tmp/claude-0/s/752797339573/scratchpad/sunB/out/'; o=sys.argv[1]; c=int(sys.argv[2]); I=[Image.open(S+f if '/' not in f else f).convert('RGB') for f in sys.argv[3:]]; w,h=I[0].size
r=-(-len(I)//c); X=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(I): X.paste(m.resize((w,h)),(i%c*w,i//c*h))
X.save(o if '/' in o else S+o)
