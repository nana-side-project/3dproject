# Own picture of a ハマササゲ leaflet: four columns (full grown, a darker one, young, yellowing), foot below; one midrib, the lowest pair of side veins
# from the foot itself as beans have them, three or four pairs above it that bend forward along the edge. -> leaf_d.png, leaf_n.png (run once: python3 paint.py)
import numpy as np, os
from PIL import Image
H,W=512,128; here=os.path.dirname(os.path.abspath(__file__))+'/'; r=np.random.default_rng(41); S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
def cloud(lo,hi,p):
    fy=np.fft.fftfreq(H)*H; fx=np.fft.fftfreq(W)*W*2; k=np.hypot(fy[:,None],fx[None]); a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0); q=np.fft.ifft2(np.fft.fft2(r.normal(size=(H,W)))*a).real; return (q-q.mean())/q.std()
y,x=np.mgrid[0:H,0:W]; v=1-(y+.5)/H; u=(x+.5)/W*2-1; a=np.abs(u)
def veins():
    side=np.zeros((H,W)); up=np.zeros((H,W))
    for k,(v0,rise,w) in enumerate([(.03,.40,.013),(.19,.34,.010),(.35,.31,.009),(.50,.28,.008),(.64,.24,.007),(.77,.19,.006)]):
        for s in(-1,1):
            c=v0+(.022 if s>0 else 0)+rise*(a**.80)*.8+.10*a**3; d=np.abs(v-c); on=(np.sign(u)==s)*S(1.0-a,.02,.22); side=np.maximum(side,np.exp(-(d/w)**2)*on*(1-.35*a)); up=np.maximum(up,np.exp(-(d/(w*4))**2)*on)
    mid=np.exp(-(u/(.050*(1.2-v)))**2)*S(1-v,-.02,.10); return side,up,mid
side,up,mid=veins(); D=[];Hh=[]
for k,(c0,c1,edge,vein,sp) in enumerate([('3b8a45','4f9f56','57a354','8fc584',0),('31793a','428f49','4a9349','7db874',0),('5fae57','7ac46d','8bcb78','b6dd9c',0),('a99f3f','c6bd58','b09445','dcd487',1)]):
    n=cloud(2,14,1.3); f=cloud(24,120,.4); c=hx(c0)+(hx(c1)-hx(c0))*np.clip(.5+.22*n+.18*(v-.4),0,1)[...,None]
    c=c*(1+.05*(1-up)*(1-side)-.02)[...,None]   # the blade a little puffed between its veins
    c=c+(hx(vein)-c)*np.clip(side*.42+mid*.78,0,1)[...,None]; c=c+(hx(edge)-c)*(S(a+.05*n,.80,1.02)*.5)[...,None]
    if sp: g=S(cloud(2,9,1.2),.2,1.4)*(1-.6*side); c=c+(hx('7f9a45')-c)*(g*.55)[...,None]; c=c+(hx('8a5f30')-c)*(S(cloud(16,60,.6),2.1,2.9)*.7)[...,None]
    D.append(c*(1+.022*f)[...,None]); Hh.append(-side*1.3-mid*2.4+up*.0+.10*f+.35*n*0+1.1*(1-up))
D=np.concatenate(D,1); h=np.concatenate(Hh,1); gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.9; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.9; n=np.stack([-gx,gy,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray((np.clip(D,0,1)*255+.5).astype(np.uint8)).save(here+'leaf_d.png'); Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(here+'leaf_n.png')
