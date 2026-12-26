# Draws the urchin's skin (own work): test_d.png, test_n.png, 256 px, repeating: round knobs where the spines sit, a ring about each, grains between. Run once: art/.venv/bin/python art/objects/uni/pictures.py
import numpy as np, os
from PIL import Image
N=256; D=os.path.dirname(os.path.abspath(__file__))+'/'; rng=np.random.default_rng(3); P=[]
for r,n in((13,26),(7,70),(3.2,420)):   # big knobs first, smaller ones where there is room
    for _ in range(n*40):
        c=rng.random(2)*N
        if all(np.hypot(*((c-q[:2]+N/2)%N-N/2))>(r+q[2])*1.08 for q in P): P.append((*c,r*rng.uniform(.85,1.1))); n-=1
        if n<=0: break
y,x=np.mgrid[0:N,0:N].astype(float); h=np.zeros((N,N)); t=np.full((N,N),.62)
for cx,cy,r in P:
    d=np.hypot((x-cx+N/2)%N-N/2,(y-cy+N/2)%N-N/2)/r; dome=np.sqrt(np.clip(1-(d/.62)**2,0,1)); ring=np.exp(-((d-.88)/.13)**2); h=np.maximum(h,dome*r*.75)+ring*r*.10*(r>5); t=t+dome*.36-.22*np.exp(-((d-.68)/.10)**2)*(d<1.1)
c=np.clip(t,.2,1.)[...,None]*np.array([1.,.97,1.]); gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); n=np.stack([-gx*.6,-gy*.6,np.ones_like(h)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)
for f,a in(('test_d',c),('test_n',n*.5+.5)): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+f+'.png')
