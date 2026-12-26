# Own picture of freshly dug clay, no straw in it: smeared faces, torn grain, small pits, a few grains of sand. Repeats on both sides. -> clay_d.png, clay_n.png (run once: python3 paint.py)
import numpy as np, os
from PIL import Image
N=768; r=np.random.default_rng(11); here=os.path.dirname(os.path.abspath(__file__))+'/'
fx,fy=np.meshgrid(np.fft.fftfreq(N)*N,np.fft.fftfreq(N)*N)
def field(lo,hi,p=1.,ax=1.,ay=1.):
    """filtered noise between wave numbers lo and hi (a picture's width), stretched by ax, ay; mean 0, spread 1"""
    k=np.hypot(fx*ax,fy*ay); w=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0); f=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*w).real; return (f-f.mean())/f.std()
S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
big=field(1,8,1.); mid=field(6,40,1.); fine=field(40,260,.6); smear=field(4,120,.8,.22,1.); torn=np.abs(field(8,60,1.1)); pit=S(field(30,110,.3),2.0,2.7); grain=S(field(90,300,0),2.6,3.2); where=S(field(2,7,1.),-.3,.7)
h=.55*mid+.30*fine*(1-where*.6)+.22*smear*where-1.2*(1-S(torn,0,.35))*(1-where)-1.6*pit+.9*grain
v=1+.09*big+.07*mid+.045*fine+.02*smear*where-.20*(1-S(torn,0,.30))*(1-where)-.30*pit
c=np.array([148,117,90])/255.; warm=field(2,14,1.); img=c*v[...,None]*(1+warm[...,None]*np.array([.030,.0,-.045])); img=img*(1-grain[...,None])+np.array([.80,.74,.64])*grain[...,None]
Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).save(here+'clay_d.png')
gx=(np.roll(h,-1,1)-np.roll(h,1,1)); gy=(np.roll(h,-1,0)-np.roll(h,1,0)); n=np.stack([-gx*.55,gy*.55,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(here+'clay_n.png')
