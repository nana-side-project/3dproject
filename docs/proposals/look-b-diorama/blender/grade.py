import sys,numpy as np
from PIL import Image,ImageFilter
a,b=sys.argv[1:3]; im=Image.open(a).convert('RGB'); w,h=im.size; x=np.asarray(im)/255.
l=x@[.2126,.7152,.0722]; hi=x*np.clip((l-.78)/.22,0,1)[...,None]
g=np.asarray(Image.fromarray((hi*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(w/90)))/255.
x=1-(1-x)*(1-.16*g); x=x+.10*(x*x*(3-2*x)-x)*2      # bloom, soft S curve
l=(x@[.2126,.7152,.0722])[...,None]; x=l+(x-l)*1.09; t=np.clip(l,0,1); x=x*(1+(t-.35)*np.array([.05,.012,-.055]))   # warm lights, cool shade
yy,xx=np.mgrid[0:h,0:w]; r=np.hypot((xx/w-.53)*1.0,(yy/h-.55)*.8); x*=(1-.38*np.clip(r-.28,0,1)**1.5)[...,None]
Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)).save(b)
