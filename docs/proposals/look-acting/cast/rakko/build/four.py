import sys; from PIL import Image
D=__file__.rsplit('/',1)[0]+'/../'; f=sys.argv[2:]; X=Image.new('RGB',(1600,450*((len(f)+1)//2)))
for i,n in enumerate(f): X.paste(Image.open(D+'tmp/'+n+'.png').convert('RGB').resize((800,450)),(i%2*800,i//2*450))
X.save(D+'tmp/'+sys.argv[1]+'.png')
