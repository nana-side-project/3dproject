# Draws the pumice pictures (own work): pumice_d.png, pumice_n.png, 512 px, repeating. Run once with the kit's python: python art/objects/hyochaku/pictures.py
import numpy as np, os
from PIL import Image
N=512; rng=np.random.default_rng(3); D=os.path.dirname(os.path.abspath(__file__))+'/'
def noise(beta,fmin,seed):
    r=np.random.default_rng(seed); f=np.hypot(np.fft.fftfreq(N)[:,None],np.fft.rfftfreq(N)[None])*N; a=np.where(f>=fmin,np.maximum(f,1)**(-beta/2),0); x=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(a.shape)),(N,N)); return x/x.std()
y,x=np.mgrid[0:N,0:N].astype(float); h=.030*noise(2.2,3,1)+.010*noise(2.4,16,2); ao=np.zeros((N,N)); rim=np.zeros((N,N))
for n,lo,hi in((4,15,22),(60,8,14),(1000,3.0,8)):   # bubbles cut open: a few wide, many like pin pricks, drawn out one way as the lava ran
    for _ in range(n):
        cx,cy=rng.random(2)*N; r=lo+(hi-lo)*rng.random()**2; a=rng.normal(.5,.35); e=rng.uniform(1.,1.9); R=int(r*2.4)+2; iy=(np.arange(-R,R+1)+int(cy)); ix=(np.arange(-R,R+1)+int(cx)); X,Y=np.meshgrid(ix-cx,iy-cy); u=(X*np.cos(a)+Y*np.sin(a))/e; v=-X*np.sin(a)+Y*np.cos(a)
        d=np.hypot(u,v)/r*(1+.10*np.sin(3*np.arctan2(v,u)+cx)); k=np.sqrt(np.clip(1-d*d,0,1)); g=np.ix_(iy%N,ix%N); dep=k*r/30*1.5; h[g]=h[g]-dep; ao[g]=np.maximum(ao[g],k**1.2*(.62+.38*min(1,r/8))); rim[g]=np.maximum(rim[g],np.exp(-((d-1.12)/.16)**2)*(r<14))
t=1+.05*noise(2.2,2,5)+.03*noise(2.,24,6); c=np.array([.86,.85,.82])*t[...,None]*(1-.42*ao[...,None]*np.array([.96,1.,1.03]))+(.03*rim*(1-ao))[...,None]; 
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*38; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*38; n=np.stack([-gx,-gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
for f,a in(('pumice_d',c),('pumice_n',n*.5+.5)): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+f+'.png')
