import sys; from PIL import Image
o=sys.argv[1]; c=int(sys.argv[2]); I=[Image.open(f'out/{n}.png').convert('RGB') for n in sys.argv[3:]]; w,h=I[0].size
S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for i,m in enumerate(I): S.paste(m,(i%c*w,i//c*h))
S.save(f'out/{o}.png')
