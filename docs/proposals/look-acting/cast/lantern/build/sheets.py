from PIL import Image,ImageDraw,ImageFont; import subprocess,os
R=os.path.dirname(os.path.abspath(__file__))+'/../'
fp=subprocess.run("fc-list :lang=ja file | head -1",shell=True,capture_output=True,text=True).stdout.strip().rstrip(':').strip(); F=lambda n: ImageFont.truetype(fp,n) if fp else ImageFont.load_default(n)
def lab(d,x,y,t,n=26):
    f=F(n); w=d.textlength(t,font=f); d.rectangle((x,y,x+w+24,y+n+16),fill=(18,26,32)); d.text((x+12,y+5),t,font=f,fill='white')
m=Image.open(R+'tmp/pair.png').convert('RGB'); d=ImageDraw.Draw(m)
for y,t in((203,'屋根の上 0.79 m'),(345,'目 0.59 m')):
    for x in range(0,1600,18): d.line((x,y,x+9,y),fill=(255,96,40),width=2)
    lab(d,700,y-21,t,20)
lab(d,20,20,'今のランタン  15,550 三角形'); lab(d,1130,20,'新しいランタン  50,892 三角形'); m.save(R+'out/side-by-side.png')
N=['待つ idle','歩く walk','石を運ぶ carry','見る look','考える think','星図を描く work / study-draw','足場を探る probe','座る sit','眠る sleep','話しはじめ beat','夜の作業 work']
X=Image.new('RGB',(2400,1800),(18,26,32))
for i,t in enumerate(N):
    a=Image.open(R+f'tmp/act{i+1}.png').convert('RGB'); lab(ImageDraw.Draw(a),0,0,t,22); X.paste(a,(i%3*800,i//3*450))
d=ImageDraw.Draw(X); d.text((1640,1380),'どのコマも 左が今 右が新しい形\n同じ指示を同じ時刻に渡したもの\n（石は新しい方だけに持たせた）',font=F(34),fill='white',spacing=14); X.save(R+'out/acts-old-and-new.png')
