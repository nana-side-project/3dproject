# a contact sheet of pictures for the eye: look.py out.jpg width file[:label] ...
import sys; from PIL import Image
out,w=sys.argv[1],int(sys.argv[2]); I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; I=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in I]; S=Image.new('RGB',(w,sum(i.height for i in I))); y=0
for i in I: S.paste(i,(0,y)); y+=i.height
S.save(out,quality=88)
