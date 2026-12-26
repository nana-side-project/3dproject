from helpers import *
import sys; from PIL import Image
import mats, kinds, fishlib as fl
from kinds import K,P,ORDER,atlas
PX=2048
def put(o,st,lod,r,mat='sakana'):
    P_,N,UV,F,a,b=r; o.shape(st,lod); add(f'{st}_{lod}',P_[:,[0,2,1]]*[1,-1,1],F,mat,uv=UV,smooth=180,normals=N[:,[0,2,1]]*[1,-1,1],data={'_AFIN':a,'_AB':b})
def build(o):
    ids=[i for i in o.states if i in K]; A,FI,(C,M),d=atlas(ids,K,P,PX); print(f'       {d:.0f} texels a fish length')
    Image.fromarray((np.clip(C,0,1)*255+.5).astype('u1')).save(o.dir+'sakana_d.png'); Image.fromarray(((M*.5+.5).clip(0,1)*255+.5).astype('u1')).save(o.dir+'sakana_n.png')
    mats.extra('sakana',d='sakana/sakana_d.png',n='sakana/sakana_n.png',rough=.34,nstr=1.,spec=.8,px=PX)
    for i in ids:
        for l in ('near','mid','far'): put(o,i,l,fl.grow(FI[i],A.kind(i),l))
    if 'cocoon' in o.states:
        for l,u,v in (('near',44,30),('mid',16,11),('far',10,6)): o.shape('cocoon',l); film(l,u,v)
        o.fit('cocoon')
def film(l,U_,V_):
    """the parrotfish's night cocoon: a thin skin of slime, sagging in long soft folds, puckered where the fish drew it shut at both ends"""
    A=np.linspace(0,2*np.pi,U_,endpoint=False); T=np.linspace(0,np.pi,V_+1)[1:-1]; a,t=np.meshgrid(A,T); q=np.cos(t); st=np.sin(t)
    fold=.020*np.sin(3*a+2.2*q+.6)+.013*np.sin(7*a-3.1*q+1.9*np.sin(2*a))+.010*np.sin(4.6*q*np.pi+2*a); puck=.05*np.sin(9*a+1.3)*np.abs(q)**5; n=np.array([nz(np.cos(x)*1.6,np.sin(x)*1.6,z*2.1) for x,z in zip(a.ravel(),q.ravel())]).reshape(a.shape); r=st**.86*(1+fold+puck+.045*n)
    P_=np.stack([.21*r*np.cos(a),-.664*(q+.014*np.sin(2*a)*st),.31*r*np.sin(a)-.012*st*(np.sin(a)<0)],-1).reshape(-1,3); m=len(T); F=[]
    P_=np.vstack([P_,[[0,-.655,0],[0,.655,0]]])/[.42,1.33,.62]; k=m*U_
    for i in range(m-1):
        for j in range(U_): p,q_=i*U_+j,i*U_+(j+1)%U_; F+=[(p,p+U_,q_),(q_,p+U_,q_+U_)]
    F+=[(k,j,(j+1)%U_) for j in range(U_)]+[(k+1,(m-1)*U_+(j+1)%U_,(m-1)*U_+j) for j in range(U_)]; add(f'cocoon_{l}',P_,np.array(F),'glass',smooth=180)
