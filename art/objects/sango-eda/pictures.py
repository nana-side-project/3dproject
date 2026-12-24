"""The reef's own pictures, drawn by formula (own work, CC0). art/.venv/bin/python art/objects/sango-eda/pictures.py [names]
polyp : Acropora skin. Tubular radial corallites, each a pale rim round a dark cup that opens towards the tip (up v), on a finely ribbed skeleton. sango-eda, umi-kakera
nubs : a table coral from above. sango-taku"""
import sys,os,math; import numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/'
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(n,f0,beta,seed,fmax=1e9):
    r=np.random.default_rng(seed); fy=np.fft.fftfreq(n,1/n)[:,None]; fx=np.fft.rfftfreq(n,1/n)[None]; f=np.hypot(fx,fy); a=np.where((f>=f0)&(f<=fmax),1/np.maximum(f,1)**beta,0); q=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(f.shape)),s=(n,n)); return q/q.std()
def save(fn,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+fn)
def normal(fn,h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; v=np.stack([-dx,dy,np.ones_like(h)],-1); v/=np.linalg.norm(v,axis=-1,keepdims=True); save(fn,v*.5+.5)
def scatter(rows,cols,jit,seed):
    """points on a tile in staggered rows (rows even), a little out of place"""
    r=np.random.default_rng(seed); P=[((c+.5*(k%2)+.25)/cols,(k+.5)/rows) for k in range(rows) for c in range(cols)]; return (np.array(P)+r.normal(0,jit,(rows*cols,2))/[cols,rows])%1
def near(n,P):
    """for each texel: vector from its nearest point, distance to the first and the second, which one"""
    y,x=np.mgrid[0:n,0:n]; x=(x+.5)/n; y=1-(y+.5)/n; a=np.full((n,n),9.); b=a.copy(); k=np.zeros((n,n),int); vx=a.copy(); vy=a.copy()
    for i,(px,py) in enumerate(P):
        dx=(x-px+.5)%1-.5; dy=(y-py+.5)%1-.5; d=np.hypot(dx,dy); c=d<a; b=np.where(c,a,np.minimum(b,d)); a=np.where(c,d,a); k=np.where(c,i,k); vx=np.where(c,dx,vx); vy=np.where(c,dy,vy)
    return vx,vy,a,b,k
def polyp(n=512):
    P=scatter(12,10,.12,4); vx,vy,d,d2,k=near(n,P); r=np.random.default_rng(8); R=(.041*r.uniform(.80,1.15,len(P)))[k]   # tubes of unlike size
    body=1-ss(.55,1.12,d/R); hx,hy=vx,vy-.16*R; h=np.hypot(hx,hy)/R; cup=1-ss(.30,.52,h); rim=ss(.30,.52,h)*(1-ss(.62,.95,d/R)); lip=np.clip(.75-.45*vy/R,.3,1.3)   # the lower lip stands out furthest, as a nose
    th=np.arctan2(vy,vx); rib=.5+.5*np.cos(th*11); gr=noise(n,12,.9,3,90); lo=noise(n,2,1.4,5)
    H=body*lip*1.0-cup*.95+.10*rib*(1-body)*ss(1.9,1.0,d/R)+.02*gr
    c=.76+.018*gr+.03*lo+.16*rim*lip+.05*body-.36*cup-.13*(1-body)*ss(1.9,1.05,d/R)-.04*rib*(1-body)
    q=np.clip(c,.12,1.05)[...,None]*np.array([1,1,1.]); q=q*(1-cup[...,None]*np.array([.0,.16,.34]))   # the cup: the polyp's own brown
    save('polyp_d.png',q); normal('polyp_n.png',H,n/512*4.6)
def cones(n,Q):
    """heights of many small cones on a tile: Q rows of x, y, radius, height, lean x, lean y. Returns the height, how near its own point each texel is (1 at the point), and which cone"""
    y,x=np.mgrid[0:n,0:n]; x=(x+.5)/n; y=1-(y+.5)/n; H=np.zeros((n,n)); T=H.copy(); K=np.zeros((n,n),int)
    for i,(px,py,R,h,lx,ly) in enumerate(Q):
        dx=(x-px+.5)%1-.5; dy=(y-py+.5)%1-.5; u=np.hypot(dx,dy)/R; m=u<1.4; q=np.hypot(dx-lx*R*.5,dy-ly*R*.5)/R; a=np.arctan2(dy,dx); f=np.where(m,h*(1-np.clip(q*(1+.07*np.cos(a*5+i)),0,1.4)**1.5),-9); c=f>H; H=np.where(c,f,H); T=np.where(c,np.clip(1-q,0,1),T); K=np.where(c,i,K)
    return H,T,K
def blur(a,s):
    n=a.shape[0]; f=np.exp(-2*(np.pi*s*np.hypot(np.fft.fftfreq(n)[:,None],np.fft.rfftfreq(n)[None]))**2); return np.fft.irfft2(np.fft.rfft2(a)*f,s=a.shape)
def nubs(n=512):
    """the turf of a table coral from above: tufts of short branchlets, the middle one tallest, side ones leaning out, each with a pale end; black depth between"""
    r=np.random.default_rng(3); Q=[]
    for x,y in scatter(10,8,.16,21):
        k=r.uniform(.8,1.15); Q.append((x,y,.034*k,1.*k,0,0)); m=r.integers(5,8); p=r.uniform(0,6.28)
        for j in range(m): a=p+j*6.283/m+r.normal(0,.2); q=r.uniform(.034,.052)*k; Q.append(((x+q*math.cos(a))%1,(y+q*math.sin(a))%1,.024*r.uniform(.7,1.2),r.uniform(.45,.85),math.cos(a),math.sin(a)))
    H,T,K=cones(n,Q); gr=noise(n,20,.8,3,120); ao=np.clip(.62+(H-blur(H,11))*1.1,0,1.15); w=r.uniform(.88,1.12,len(Q))[K]; tip=ss(.52,.86,T); eye=ss(.90,.97,T)
    c=(.44+.28*ao*ss(.0,.5,H+.05))*w+.17*ss(.60,.90,T)*(.6+.4*w)-.10*eye+.03*gr
    t=np.clip(c,.1,1.0)[...,None]*(1-(1-ss(.1,.5,H))[...,None]*np.array([.0,.08,.22])); save('nubs_d.png',t); normal('nubs_n.png',H+.03*gr,n/512*7.)
ALL=dict(polyp=polyp,nubs=nubs)
if __name__=='__main__':
    for k in sys.argv[1:] or ALL: ALL[k](); print(k)
