# Draws the crab's shell pictures (own work): crab_d.png, crab_n.png, 512 px, repeating: grains, freckles and pits, nearly white, coloured by vertex. Run once: art/.venv/bin/python art/objects/kani-esa/pictures.py
import numpy as np, os
from PIL import Image
N=512; D=os.path.dirname(os.path.abspath(__file__))+'/'; rng=np.random.default_rng(5)
def noise(beta,lo,hi,seed):
    r=np.random.default_rng(seed); f=np.hypot(np.fft.fftfreq(N)[:,None],np.fft.rfftfreq(N)[None])*N; a=np.where((f>=lo)&(f<=hi),np.maximum(f,1)**(-beta/2),0); x=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(a.shape)),(N,N)); return x/x.std()
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
h=np.zeros((N,N)); size=.55+.45*ss(-.6,.8,noise(2.4,2,8,1))
for _ in range(5200):   # grains like fine leather
    cx,cy=rng.random(2)*N; r=rng.uniform(2.4,6.2)*size[int(cy),int(cx)]; R=int(r)+2; iy=np.arange(-R,R+1)+int(cy); ix=np.arange(-R,R+1)+int(cx); X,Y=np.meshgrid(ix-cx,iy-cy); d=np.hypot(X,Y)/r; g=np.ix_(iy%N,ix%N); h[g]=np.maximum(h[g],np.sqrt(np.clip(1-d*d,0,1))*r/6)
fre=ss(.55,1.5,noise(1.3,10,60,3)); pale=ss(.8,1.8,noise(1.2,14,70,4)); t=.80+.16*h/h.max()+.045*noise(2.2,2,20,2)
c=t[...,None]*np.array([1.,.99,.97]); c=c*(1-.45*fre[...,None]*np.array([.8,1.,1.])); c=c+(1.05-c)*.38*pale[...,None]*np.array([.6,1.,1.])
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*1.5; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*1.5; n=np.stack([-gx,-gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
for f,a in(('crab_d',c),('crab_n',n*.5+.5)): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+f+'.png')
