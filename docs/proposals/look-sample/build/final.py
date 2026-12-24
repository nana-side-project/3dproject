from PIL import Image,ImageDraw,ImageFont; import subprocess
S='/tmp/claude-0/s/752797339573/scratchpad/'; O=S+'sunB/out/'
fp=subprocess.run("fc-list :lang=ja file | head -1",shell=True,capture_output=True,text=True).stdout.strip().rstrip(':').strip()
F=lambda n: ImageFont.truetype(fp,n) if fp else ImageFont.load_default(n)
def lab(m,t):
    d=ImageDraw.Draw(m); f=F(26); w=d.textlength(t,font=f); d.rectangle((0,0,w+28,44),fill=(18,26,32)); d.text((14,6),t,font=f,fill='white'); return m
o=lambda f,s=(960,540): Image.open(f).convert('RGB').resize(s,Image.LANCZOS)
L=[('morning','朝 7:20'),('late-morning','昼前 9:40'),('evening','夕方 17:20'),('overcast','曇り 9:40'),('night','月夜 22:30'),('walk-evening','歩くドット 17:20'),('close-late-morning','寄り 昼前'),('close-evening','寄り 夕方'),('moonless','月のない夜 3:00'),('felled','木を切ったあと 9:40'),('hut-overcast','小屋を建てたあと 曇り'),('hut-evening','小屋を建てたあと 17:20')]
X=Image.new('RGB',(1920,540*6),(18,26,32))
for i,(f,t) in enumerate(L): X.paste(lab(o(O+f+'.png'),t),(i%2*960,i//2*540))
X.save(O+'contact-sheet.png')
X=Image.new('RGB',(1920,1080)); A,B=S+'style-B/live/out/wide.png',O+'late-morning.png'
for k,(f,t) in enumerate(((A,'前: 光を1時刻だけ計算して貼った版'),(B,'今回: 太陽が動いても使える版'))):
    X.paste(lab(o(f),t),(k*960,0)); X.paste(Image.open(f).convert('RGB').crop((500,420,1140,780)).resize((960,540),Image.LANCZOS),(k*960,540))
X.save(O+'side-by-side.png')

# before and after this round of repairs: grass, foot of the rock, seams on the rock, dents in the sand, sand under Dot when overcast, moonless night
B=S+'sunB/tmp/before/'; C=S+'check-moving-sun/out/'; X=Image.new('RGB',(1600,450*5),(18,26,32))
for i,(a,b,q,t) in enumerate(((B+'overcast.png',O+'overcast.png',(1080,620,1400,800),'草'),(B+'close-evening.png',O+'close-evening.png',(1280,700,1600,880),'岩の根もと'),(B+'night.png',O+'night.png',(940,730,1180,865),'砂のくぼみ'),(B+'overcast.png',O+'overcast.png',(780,650,1100,830),'足もと'),(C+'a3.png',O+'moonless.png',None,'月のない夜'))):
    for k,f in enumerate((a,b)):
        m=Image.open(f).convert('RGB').resize((1600,900)) if q is None else Image.open(f).convert('RGB').crop(q); X.paste(lab(m.resize((800,450),Image.LANCZOS),t+(' 前' if k==0 else ' 後')),(k*800,i*450))
X.save(O+'fixes-before-after.png')
