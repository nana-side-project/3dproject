# Own picture of tilled sandy soil: crumbs of three sizes over fine earth, bits of white coral sand, a few root hairs. Repeats on both sides. -> soil_d.png, soil_n.png (run once: python3 paint.py)
import numpy as np, os
from PIL import Image
N=768; r=np.random.default_rng(23); here=os.path.dirname(os.path.abspath(__file__))+'/'
fx,fy=np.meshgrid(np.fft.fftfreq(N)*N,np.fft.fftfreq(N)*N); X,Y=np.meshgrid(np.arange(N)/N,np.arange(N)/N); S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def field(lo,hi,p=1.):
    k=np.hypot(fx,fy); w=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0); f=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*w).real; return (f-f.mean())/f.std()
def crumbs(n,share,wob):
    """rounded lumps on a jittered grid, only a share of the cells filled -> height 0..1, tone"""
    P=np.stack(np.meshgrid(np.arange(n),np.arange(n),indexing='ij'),-1)+.5+(r.random((n,n,2))-.5)*.9; R=r.uniform(.30,.62,(n,n))*(r.random((n,n))<share); T=r.random((n,n)); g=np.stack([Y,X],-1)*n+np.stack([field(n*.8,n*4),field(n*.8,n*4)],-1)*wob; b=np.floor(g).astype(int); H=np.zeros((N,N)); A=np.full((N,N),.5)
    for i in(-1,0,1):
        for j in(-1,0,1):
            q=b+[i,j]; w=q%n; d=np.linalg.norm(g-(P[w[...,0],w[...,1]]+(q-w)),axis=-1); R_=R[w[...,0],w[...,1]]; h=np.sqrt(np.clip(1-(d/np.maximum(R_,1e-3))**2,0,1))*R_/.62; m=h>H; H=np.where(m,h,H); A=np.where(m,T[w[...,0],w[...,1]],A)
    return H,A
big=field(1,7); mid=field(6,40); fine=field(40,280,.5); h=.10*mid+.05*fine; tone=np.full((N,N),.5)
for n,sh,am in((26,.40,1.),(58,.75,.55),(120,.9,.30)): H,A=crumbs(n,sh,.05); q=H*am+.06*fine*am; tone=np.where((q>h)&(H>0),A,tone); h=np.maximum(h,q)
gap=S(h,.16,-.06); grit=S(field(110,330,0),2.9,3.3)
v=.86+.30*np.clip(h,0,.36)**.7+.15*(tone-.5)+.04*big+.05*fine-.10*gap
c=np.array([118,88,64])/255.*v[...,None]*(1+field(2,12)[...,None]*np.array([.012,0,-.015])); c=c*(1-grit[...,None]*.8)+np.array([.86,.80,.70])*grit[...,None]*.8
Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(here+'soil_d.png')
q=h*11+.5*grit; gx=np.roll(q,-1,1)-np.roll(q,1,1); gy=np.roll(q,-1,0)-np.roll(q,1,0); n=np.stack([-gx*.8,gy*.8,np.ones_like(q)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(here+'soil_n.png')
