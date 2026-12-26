# The mat's own picture: アダン strips 14 mm wide in plain weave, laid on the slant as ござ and sail mats are. One tile is 16 strips on the diagonal: .3168 m.
# python tex.py  (writes sail_d.png and sail_n.png beside this file)
import numpy as np, os
from PIL import Image
N=768; K=16; H=os.path.dirname(os.path.abspath(__file__))+'/'; rng=np.random.default_rng(11)
y,x=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N,indexing='ij'); a=(x+y)*K; b=(x-y)*K   # strips of family A run where a is constant, of B where b is
# a tile over is (K,K) or (K,-K) strips on: everything per strip repeats after K, and so does everything along one
def fam(c,s,seed):
    """c: across (one unit = one strip), s: along. Colour and height of one family everywhere"""
    r=np.random.default_rng(seed); i=np.floor(c).astype(int)%K; f=c-np.floor(c); tone=r.normal(0,.022,K)[i]+r.normal(0,.048,(K,K))[i,np.floor(s).astype(int)%K]; hue=r.normal(0,.6,K)[i]+r.normal(0,.9,(K,K))[i,np.floor(s).astype(int)%K]; ph=r.random((K,6))[i]
    M=256; g=r.normal(0,1,(K,48)); xs=f*47; k=xs.astype(int); t=xs-k; line=g[i,k]*(1-t)+g[i,np.minimum(k+1,47)]*t     # the leaf's own veins
    al=(s%K)/K; slow=sum(np.sin(2*np.pi*(q+1)*al+ph[...,q]*6.283)/(1+q*.5) for q in range(6))/2.2
    m=r.random((K,96))<.03; j=(al*96).astype(int)%96; spot=m[i,j]*np.exp(-((al*96-j-.5)/.28)**2)*np.exp(-((f-r.random((K,96))[i,j])/.12)**2)
    keel=np.exp(-((f-.5)/.05)**2)*(r.random(K)<0)[i]
    L=1+tone+.045*line+.05*slow-.35*spot-.08*keel; col=np.array([.72,.625,.445])*L[...,None]*(1+hue[...,None]*np.array([.010,0,-.030])+slow[...,None]*np.array([.012,0,-.03]))
    grn=(r.random((K,K))<.05)[i,np.floor(s).astype(int)%K][...,None]; col=np.where(grn,col*[.93,.995,.90],col)
    return col,f,line,i
cA,fa,la,ia=fam(a,b,1); cB,fb,lb,ib=fam(b,a,2); top=(np.floor(a).astype(int)+np.floor(b).astype(int))%2==0
def shape(f,s):   # across: a flat strip with rounded edges; along: it dives under its neighbours at either end of the cell
    e=np.minimum(f,1-f); return np.clip(e/.10,0,1)**.5*(.62+.38*np.sin(np.pi*np.clip(s,0,1))**.8)
hA=shape(fa,fb); hB=shape(fb,fa); h=np.where(top,hA,hB)+.035*np.where(top,la,lb)*.5; col=np.where(top[...,None],cA,cB)
edge=np.where(top,np.minimum(fa,1-fa),np.minimum(fb,1-fb)); end=np.where(top,np.minimum(fb,1-fb),np.minimum(fa,1-fa))
sh=(.46+.54*np.clip(edge/.075,0,1)**.7)*(.66+.34*np.clip(end/.20,0,1)**.8); col=col*sh[...,None]*(1-.10*(1-np.clip(h,0,1)))[...,None]
Image.fromarray((np.clip(col,0,1)*255+.5).astype(np.uint8)).save(H+'sail_d.png')
gx=(np.roll(h,-1,1)-np.roll(h,1,1)); gy=(np.roll(h,-1,0)-np.roll(h,1,0)); s=2.2; n=np.stack([-gx*s,gy*s,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
Image.fromarray(((n*.5+.5)*255+.5).astype(np.uint8)).save(H+'sail_n.png')
