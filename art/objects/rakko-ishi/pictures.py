# Draws the stone's own pictures (own work): stone_d.png, stone_n.png: the skin of the stone laid out round the axis of its band (u round, v from pole to pole). Noise is taken in space, so there is no seam. Run once: art/.venv/bin/python art/objects/rakko-ishi/pictures.py
import numpy as np, os
from PIL import Image
W,H=1024,512; D=os.path.dirname(os.path.abspath(__file__))+'/'
G=np.random.default_rng(11).random((64,64,64))
def vn(p,f,o=0.):   # smooth value noise in space, -1..1
    q=p*f+o+100; i=np.floor(q).astype(int); t=q-i; t=t*t*t*(t*(t*6-15)+10); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+G[(i[...,0]+a)%64,(i[...,1]+b)%64,(i[...,2]+c)%64]*(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2])
    return r*2-1
fb=lambda p,f,n,o=0.,k=.55: sum(vn(p,f*2.03**i,o+i*17.3)*k**i for i in range(n))
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
u=(np.arange(W)+.5)/W*2*np.pi; la=(.5-(np.arange(H)+.5)/H)*np.pi; U,L=np.meshgrid(u,la); p=np.stack([np.cos(L)*np.cos(U),np.cos(L)*np.sin(U),np.sin(L)],-1)
way=L+.16*vn(p,1.6,3.)+.035*fb(p,6.,3,9.)
wide=.125+.055*vn(p,1.9,21.)+.018*fb(p,9.,3,31.); d=np.abs(way)-wide
band=1-ss(-.012,.016,d+.012*fb(p,30.,2,41.))
w2=np.abs(way-.44+.10*vn(p,2.1,55.)); thin=(1-ss(.006,.022,w2+.010*fb(p,25.,2,61.)))*ss(-.45,.05,vn(p,2.3,71.))   # a hair of quartz beside it that comes and goes
q=np.maximum(band,.85*thin)
g=1+.16*fb(p,2.2,3,81.)+.10*fb(p,22.,3,91.); fleck=ss(.42,.70,fb(p,38.,2,101.)); mica=ss(.62,.85,fb(p,55.,1,111.))
stone=np.array([.300,.318,.335])*g[...,None]*(1-.42*fleck[...,None])+.16*mica[...,None]
rust=ss(.15,.75,fb(p,5.,3,121.)); milk=np.array([.86,.845,.80])*(1+.05*fb(p,14.,3,131.))[...,None]; milk=milk*(1-rust[...,None]*np.array([.10,.20,.34])); crack=1-ss(.0,.035,np.abs(fb(p,8.,2,141.))); milk=milk*(1-.16*crack[...,None])
halo=np.exp(-(np.maximum(d,0)/.05)**2)*(1-band); stone=stone*(1-.16*halo[...,None])
c=stone*(1-q[...,None])+milk*q[...,None]; srgb=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-6,None)**(1/2.4)-.055)
h=.30*fb(p,20.,3,91.)-.55*fleck*(1-q)+.35*band-.25*crack*q; dv=np.gradient(h,axis=0); du=(np.roll(h,-1,1)-np.roll(h,1,1))/2/np.maximum(np.cos(L),.15)
n=np.stack([-du*1.5,dv*1.5,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
for f,a in(('stone_d',srgb),('stone_n',n*.5+.5)): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+f+'.png')
