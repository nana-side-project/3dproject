# try.sh name W H query shots...   several trial pictures into tmp/name.png
cd "$(dirname "$0")/.."; o=$1; W=$2; H=$3; q=$4; shift 4; bash build/m.sh $W $H "$q" "$@"; ../../bl/bin/python - $o $W $H "$@" <<'P'
import sys,os; from PIL import Image
o,W,H,*L=sys.argv[1:]; W,H=int(W),int(H); n=len(L); X=Image.new('RGB',(2*W,(n+1)//2*H))
for i,l in enumerate(L): f='out/'+l.split('~')[0]+'.png'; X.paste(Image.open(f).convert('RGB'),(i%2*W,i//2*H)); os.remove(f)
X.save(f'tmp/{o}.png')
P
