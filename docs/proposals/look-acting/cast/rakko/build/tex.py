# the pile: a tile of fur strands (albedo factor + normal), and a fine pebbled skin. Generated here, nothing downloaded.
import numpy as np
from PIL import Image
N=512; r=np.random.default_rng(3); OUT=__file__.rsplit('/',1)[0]+'/../tmp/'
def pn(fx,fy,seed):
    """tileable value noise, fx cells across, fy along"""
    g=np.random.default_rng(seed).random((fy,fx)); y,x=np.meshgrid(np.arange(N)/N*fy,np.arange(N)/N*fx,indexing='ij'); return g,x,y
def ev(g,x,y):
    fy,fx=g.shape; i,j=np.floor(y).astype(int),np.floor(x).astype(int); a,b=y-i,x-j; a=a*a*(3-2*a); b=b*b*(3-2*b); q=lambda k,l:g[k%fy,l%fx]; return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b
def noise(fx,fy,s,wx=0,wy=0): g,x,y=pn(fx,fy,s); return ev(g,x+wx*fx,y+wy*fy)
w=(noise(5,3,1)-.5)*.10+(noise(11,6,2)-.5)*.045+(noise(26,14,9)-.5)*.014
cl=noise(18,3,4,w)*.6+noise(36,5,5,w)*.4                      # clumps
st=1-abs(noise(64,5,6,w)*2-1); st2=1-abs(noise(120,8,7,w)*2-1)   # strands
h=.45*cl+.35*st+.20*st2; h=(h-h.min())/(h.max()-h.min())
k=2.6; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).save(OUT+'fur_n.png')
a=np.clip(.58+.62*(h-.35),.35,1); a=a/a.max(); al=.55*st+.45*st2; al=.5+.5*(al.ravel().argsort().argsort().reshape(N,N)/(N*N-1)); al=np.maximum(np.round(al*48)/48,.505)   # which strands end first: rank, .5 to 1 (cut at .5 after the lock's own thinning)
Image.fromarray((np.dstack([(np.round((np.dstack([a**.95,a,a**1.06])**(1/2.2)).clip(0,1)*96)/96),al])*255).clip(0,255).astype('u1'),'RGBA').save(OUT+'fur_d.png',optimize=True); print('mean',a.mean())
# skin of paws and feet: small pads, creased
rng=np.random.default_rng(5); P=rng.random((900,2)); y,x=np.meshgrid((np.arange(256)+.5)/256,(np.arange(256)+.5)/256,indexing='ij'); d1=np.full((256,256),9.); d2=d1.copy()
for p in P:
    a=np.abs(x-p[0]); a=np.minimum(a,1-a); b=np.abs(y-p[1]); b=np.minimum(b,1-b); d=np.hypot(a,b); m=d<d1; d2=np.where(m,d1,np.minimum(d2,d)); d1=np.where(m,d,d1)
h=np.clip((d2-d1)*60,0,1)**.6; k=1.1; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).save(OUT+'skin_n.png')
# kelp blade: puckered along its length, with darker mottling
def field(M,cells):
    f=0
    for fx,fy,s,a in cells:
        g=np.random.default_rng(s).random((fy,fx)); y,x=np.meshgrid(np.arange(M)/M*fy,np.arange(M)/M*fx,indexing='ij'); f=f+a*ev(g,x,y)
    return f
K=256; w=field(K,[(6,4,21,.6),(13,9,22,.4)]); h=1-np.abs(field(K,[(10,5,23,1.)])*2-1); h=.6*h+.4*(1-np.abs(field(K,[(24,11,24,1.)])*2-1)); k=5.5; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).save(OUT+'kelp_n.png')
sp=(field(K,[(40,40,25,1.)])>.80)*.22; a=np.clip(.62+.5*(w-.3)+.18*h-sp,.25,1); Image.fromarray((np.dstack([a,a*.98,a*.86])**(1/2.2)*255).clip(0,255).astype('u1')).save(OUT+'kelp_d.png')
