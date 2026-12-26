from PIL import Image,ImageDraw,ImageFont; import subprocess,os
O=os.path.dirname(os.path.abspath(__file__))+'/../out/'
fp=subprocess.run("fc-list :lang=ja file | head -1",shell=True,capture_output=True,text=True).stdout.strip().rstrip(':').strip()
def lab(m,x,y,t,n=26):
    d=ImageDraw.Draw(m); f=ImageFont.truetype(fp,n) if fp else ImageFont.load_default(n); w=d.textlength(t,font=f); d.rectangle((x,y,x+w+24,y+n+16),fill=(18,26,32)); d.text((x+12,y+5),t,font=f,fill='white')
X=Image.new('RGB',(1600,900),(18,26,32)); T=['焚き火のそば sit','浜で眠る sleep','甲羅干し bask','浜を這う walk','海草を食べる graze','泳ぐ・打ちおろし swim','泳ぐ・打ちあげ swim','息つぎ breathe','海の底で眠る sleep']
for i,t in enumerate(T): m=Image.open(O+f'k{i}.png' if os.path.exists(O+f'k{i}.png') else O+f'../tmp/k{i}.png').convert('RGB').resize((533,300),Image.LANCZOS); lab(m,0,0,t,18); X.paste(m,(i%3*533,i//3*300))
X.save(O+'8-acts.png')
m=Image.open(O+'../tmp/h6.png').convert('RGB'); lab(m,24,24,'いまのモデル'); lab(m,824,24,'新しいモデル'); m.save(O+'6-current-and-new.png')
