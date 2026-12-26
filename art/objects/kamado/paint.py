# Own picture of wood ash: soft grey powder in drifts, pale flakes, grains of charcoal. Repeats on both sides. -> ash_d.png, ash_n.png (run once: python3 paint.py)
import numpy as np, os
from PIL import Image
N=768; r=np.random.default_rng(31); here=os.path.dirname(os.path.abspath(__file__))+'/'
fx,fy=np.meshgrid(np.fft.fftfreq(N)*N,np.fft.fftfreq(N)*N); Y,X=np.mgrid[0:N,0:N]/N; S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def field(lo,hi,p=1.):
    k=np.hypot(fx,fy); w=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0); f=np.fft.ifft2(np.fft.fft2(r.normal(size=(N,N)))*w).real; return (f-f.mean())/f.std()
def bits(n,share,lo,hi):
    """broken flakes on a jittered grid -> cover 0..1, tone"""
    P=np.stack(np.meshgrid(np.arange(n),np.arange(n),indexing='ij'),-1)+.5+(r.random((n,n,2))-.5)*.9; R=r.uniform(lo,hi,(n,n))*(r.random((n,n))<share); T=r.random((n,n)); A=r.random((n,n))*3.14; g=np.stack([Y,X],-1)*n+np.stack([field(n*.8,n*6),field(n*.8,n*6)],-1)*.06; b=np.floor(g).astype(int); C=np.zeros((N,N)); t=np.zeros((N,N))
    for i in(-1,0,1):
        for j in(-1,0,1):
            q=b+[i,j]; w=q%n; d=g-(P[w[...,0],w[...,1]]+(q-w)); a=A[w[...,0],w[...,1]]; u=d[...,0]*np.cos(a)+d[...,1]*np.sin(a); v=-d[...,0]*np.sin(a)+d[...,1]*np.cos(a); e=np.maximum(np.abs(u)*.75,np.abs(v)*1.3)+.35*np.hypot(u,v); R_=R[w[...,0],w[...,1]]; c=S(e,R_,R_*.75)*(R_>0); m=c>C; C=np.where(m,c,C); t=np.where(m,T[w[...,0],w[...,1]],t)
    return C,t
big,mid,fine,dust=field(1,6),field(5,30),field(30,160,.7),field(120,384,.2)
pale,pt=bits(34,.40,.12,.42); small,st=bits(80,.45,.14,.42); coal,ct=bits(30,.13,.06,.24); grit,gt=bits(90,.10,.12,.36)
v=.56+.045*big+.045*mid+.035*fine+.03*dust; v=v*(1-.55*pale)+(.68+.12*pt)*.55*pale; v=v*(1-.5*small)+(.55+.22*st)*.5*small; k=np.maximum(coal*.9,grit*.8); v=v*(1-k)+(.10+.10*np.where(coal>grit,ct,gt))*k
warm=field(1,9); c=v[...,None]*(np.array([1.0,.985,.955])+warm[...,None]*np.array([.012,0,-.016])); Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(here+'ash_d.png')
h=1.1*mid+.55*fine+.18*dust+1.0*pale+.6*small+1.6*coal+.9*grit; gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); n=np.stack([-gx*.7,gy*.7,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(here+'ash_n.png')
