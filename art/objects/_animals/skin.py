# Shared by the animals of lane I and J: a body is a few smooth surfaces surf(u,v), each with its own rectangle of one picture.
# The picture is painted from the surface itself (place, direction, u, v), colour and fine relief together, so every level wears the same skin,
# and each level is the same surface looked at in more or fewer points. ISLAND axes here (x right, y up, z to the front); turned to Blender's at the end.
import os, sys, hashlib, inspect, numpy as np
from PIL import Image
import mats
from paths import TEX
from lib import add
FAST='--fast' in sys.argv
def V(*a): return np.array(a,float)
def ss(x,a,b): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def mix(a,b,t): t=np.asarray(t,float); return np.asarray(a)*(1-t)+np.asarray(b)*t
def mixc(a,b,t): t=np.asarray(t,float); return np.asarray(a,float)*(1-t[...,None])+np.asarray(b,float)*t[...,None]
def hexc(h): return np.array([int(h[i:i+2],16)/255 for i in(0,2,4)])
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def bump(x,c,w): return np.exp(-((np.asarray(x,float)-c)/w)**2)
def keys(v,K):
    """smooth curve through [(v, value or tuple), ...], monotone between its keys (no overshoot)"""
    x=np.array([k[0] for k in K],float); y=np.array([k[1] for k in K],float); y=y if y.ndim>1 else y[:,None]; h=np.diff(x)[:,None]; d=np.diff(y,axis=0)/h; m=np.zeros_like(y)
    with np.errstate(divide='ignore',invalid='ignore'):
        a,b=d[:-1],d[1:]; w1=2*h[1:]+h[:-1]; w2=h[1:]+2*h[:-1]; m[1:-1]=np.where(a*b>0,(w1+w2)/(w1/a+w2/b),0)
    m[0],m[-1]=d[0],d[-1]; v=np.asarray(v,float); i=np.clip(np.searchsorted(x,v,side='right')-1,0,len(x)-2); t=np.clip((v-x[i])/(x[i+1]-x[i]),0,1)[...,None]; H=(x[i+1]-x[i])[...,None]; t2=t*t; t3=t2*t
    r=(2*t3-3*t2+1)*y[i]+(t3-2*t2+t)*H*m[i]+(-2*t3+3*t2)*y[i+1]+(t3-t2)*H*m[i+1]; return r[...,0] if r.shape[-1]==1 else r
# ---- noise, all at once
def _h(i,s):
    i=i.astype(np.int64); n=(i[...,0]*374761393+i[...,1]*668265263+i[...,2]*2147483647+s*1274126177)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; n=(n^(n>>16)); n=(n*2246822519)&0xffffffff; return ((n^(n>>15))&0xffffff)/16777215.
def noise(p,f=1.,s=0):
    """smooth, -1..1"""
    q=np.asarray(p,float)*f+7.13*s; i=np.floor(q); t=q-i; t=t*t*t*(t*(t*6-15)+10); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_h(i+[a,b,c],s)*(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2])
    return r*2-1
def fbm(p,f=1.,n=4,s=0,g=.5):
    r=0;a=1;t=0
    for k in range(n): r=r+a*noise(p,f*2.03**k,s+k); t+=a; a*=g
    return r/t
def cells(p,f=1.,s=0,flat=False,jit=.9):
    """nearest and second nearest point, and a number of the nearest one's own"""
    q=np.asarray(p,float)*f; i=np.floor(q); F1=np.full(q.shape[:-1],9.);F2=F1.copy();I=F1*0
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in((0,) if flat else (-1,0,1)):
                j=i+[a,b,c]; o=np.stack([_h(j,s+k) for k in(1,2,3)],-1)*jit+(1-jit)/2; o=o if not flat else o*[1,1,0]; d=np.linalg.norm(j+o-(q if not flat else q*[1,1,0]+[0,0,0]),axis=-1) if not flat else np.linalg.norm((j+o-q)[...,:2],axis=-1); n=_h(j,s+4); w=d<F1; F2=np.where(w,F1,np.minimum(F2,d)); I=np.where(w,n,I); F1=np.where(w,d,F1)
    return F1,F2,I
def uvp(u,v,a=1.,b=1.): return np.stack([u*a,v*b,np.zeros_like(u)],-1)
def scales(u,v,nu,nv,s=0,arc=.35,thin=.10,part=1.):
    """staggered rows of short raised scales across a limb or a back (closed round u): height 0..1 rising to a lip, the lip itself 0..1, a number of each scale's own"""
    y=v*nv; j=np.floor(y); x=u*nu+.5*(j%2)+.35*(_h(np.stack([j,j*0,j*0],-1),s)-.5); i=np.floor(x); k=np.stack([i%nu,j,j*0],-1); r=_h(k,s+1); q=2*(x-i)-1; t=y-j; lip=.80-arc*q*q+.12*(r-.5); side=ss(np.abs(q),1.,.72)
    return ss(t,0,1)*np.where(t<lip,(t/np.maximum(lip,.05))**1.5,np.clip(1-(t-lip)/.16,0,1))*side,np.exp(-((t-lip+.04)/thin)**2)*side*(r<part),r
class Patch:
    def __init__(s,skin,name,rect,surf,paint,wrap=False,flip=None,e=1e-3): s.k=skin; s.name=name; s.r=rect; s.f=surf; s.paint=paint; s.wrap=wrap; s.e=e; s.sg=1; s.sg=flip if flip is not None else s._side()
    def _side(s):
        u,v=np.meshgrid(np.linspace(.02,.98,24),np.linspace(.05,.95,24),indexing='ij'); p=s.f(u,v); n=s.n(u,v); c=p.mean(axis=0,keepdims=True) if s.wrap else p.mean((0,1)); return 1 if ((p-c)*n).sum()>=0 else -1
    def d(s,u,v):
        e=s.e; U=lambda x:x if s.wrap else np.clip(x,0,1); W=lambda x:np.clip(x,0,1); u,v=np.asarray(u,float),np.asarray(v,float)
        a,b=U(u-e),U(u+e); Pu=(s.f(b,v)-s.f(a,v))/(b-a)[...,None]; a,b=W(v-e),W(v+e); Pv=(s.f(u,b)-s.f(u,a))/(b-a)[...,None]; return Pu,Pv
    def n(s,u,v):
        Pu,Pv=s.d(u,v); c=np.cross(Pu,Pv); bad=np.linalg.norm(c,axis=-1)<1e-11
        if bad.any(): v2=np.where(v<.5,v+4e-3,v-4e-3); Pu2,Pv2=s.d(u,v2); c=np.where(bad[...,None],np.cross(Pu2,Pv2),c)
        return unit(c)*s.sg
    def px(s): P=s.k.px; x,y,w,h=s.r; a,b,c,d=[int(round(q*P)) for q in(x,y,x+w,y+h)]; return a,b,c-a,d-b
    def uv(s,u,v): x,y,w,h=s.px(); P=s.k.px; g=s.k.pad; return np.stack([(x+g+u*(w-2*g))/P,(y+g+v*(h-2*g))/P],-1)
    def mesh(s,us,vs,name=None,mirror=False,data=None,col=None,move=None,poles=(False,False),fold=None,mat=None):
        """the surface in the points us x vs. data: {'_AT': f(u,v)} or numbers; poles: the first / last row is one point; mirror: x -> -x; move(P,N)->(P,N): put it in its place"""
        us=np.asarray(us,float); vs=np.asarray(vs,float); nu=len(us)-1; nv=len(vs)-1; W=nu if s.wrap else nu+1
        U,Vv=np.meshgrid(us[:W],vs,indexing='ij'); P=s.f(U,Vv); N=s.n(U,Vv)
        for e,q in((0,1),(-1,-2)):   # (a point's normal: the ring's middle one, or where that is nothing, straight out)
            if poles[e]: m=N[:,e].mean(0); N[:,e]=unit(m if np.linalg.norm(m)>.2 else m+unit(P[0,e]-P[:,q].mean(0)))
        idx=np.arange(W*(nv+1)).reshape(W,nv+1)
        if poles[0] and W>4: idx[:,0]=idx[0,0]   # (a needle of four sides or fewer keeps a point for each face: Blender finds no direction in the middle of an even one)
        if poles[1] and W>4: idx[:,-1]=idx[0,-1]
        F=[];T=[]
        for i in range(nu):
            for j in range(nv):
                a,b,c,d=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]; q=[(a,b,c),(a,c,d)] if (i+j)%2 else [(a,b,d),(b,c,d)]
                for t in q:
                    k=[idx[x%W if s.wrap else x,y] for x,y in t]; one=[(0 if (y==0 and poles[0]) or (y==nv and poles[1]) else x%W if s.wrap else x,y) for x,y in t]
                    if len(set(one))<3: continue
                    F.append(k); T.append(t)
        F=np.array(F); T=np.array(T); L=s.uv(us[T[...,0]],vs[T[...,1]])
        flip=(s.sg<0)!=bool(mirror)
        P=P.reshape(-1,3).copy(); N=N.reshape(-1,3).copy(); uu=U.ravel(); vv=Vv.ravel()
        if mirror: P[:,0]*=-1; N[:,0]*=-1
        if move: P,N=move(P,N)
        if flip: F=F[:,::-1]; L=L[:,::-1]
        used=np.unique(F); re=np.full(len(P),-1); re[used]=np.arange(len(used)); F=re[F]
        D={}
        for k,q in(data or {}).items():
            q=q(uu,vv) if callable(q) else np.asarray(q,float); q=np.asarray(q,float); q=np.tile(q,(len(P),1)) if q.ndim==0 or (q.ndim==1 and len(q)!=len(P)) else q.reshape(len(P),-1); q=q.reshape(len(P),-1).copy(); D[k]=q[used]
        C=np.ones((len(P),3)) if col is None else np.broadcast_to(np.asarray(col(uu,vv) if callable(col) else col,float),(len(P),3)) if not callable(col) else np.asarray(col(uu,vv),float)
        B=lambda a: np.stack([a[:,0],-a[:,2],a[:,1]],1)
        return add(name or s.name,B(P[used]),F.astype(np.int32),mat or s.k.name,uv=L.reshape(-1,2),col=C[used],smooth=180,normals=B(N[used]),data=D)
    def bake(s,A,Nm,H):
        P=s.k.px; g=s.k.pad; x,y,w,h=s.px(); u=(np.arange(w)+.5-g)/(w-2*g); v=(np.arange(h)+.5-g)/(h-2*g); uc=u%1 if s.wrap else np.clip(u,0,1); vc=np.clip(v,0,1)
        U,Vv=np.meshgrid(uc,vc,indexing='ij'); p=s.f(U,Vv); n=s.n(U,Vv); c,hh=s.paint(U,Vv,p,n); Pu,Pv=s.d(U,Vv); hh=np.broadcast_to(np.asarray(hh,float),U.shape)
        # the fine relief's own slope, in metres over metres along the picture's two ways
        gu=np.gradient(hh,axis=0)*(w-2*g); gv=np.gradient(hh,axis=1)*(h-2*g); lu=np.maximum(np.linalg.norm(Pu,axis=-1),1e-6); lv=np.maximum(np.linalg.norm(Pv,axis=-1),1e-6)
        T=Pu/lu[...,None]; B=unit(np.cross(n*s.sg,T)); B=B*np.sign((B*Pv).sum(-1,keepdims=True)+1e-12); cs=(Pv*T).sum(-1); sn=np.maximum((Pv*B).sum(-1),.15*lv); a=gu/lu; b=(gv-a*cs)/sn; t=np.stack([-a,-b,np.ones_like(a)],-1); t[...,:2]*=np.minimum(1,1.6/np.maximum(np.linalg.norm(t[...,:2],axis=-1,keepdims=True),1e-9)); t=unit(t)
        A[x:x+w,y:y+h]=np.clip(c,0,1); Nm[x:x+w,y:y+h]=t; H[x:x+w,y:y+h]=True
class Skin:
    """one material of the object's own: name, size in pixels, roughness; patches are given their place by hand"""
    def __init__(s,name,px=1024,**look): s.name=name; s.px=px; s.pad=3; s.P={}; mats.extra(name,**dict(dict(d=name+'_d.png',n=name+'_n.png',rough=.5,nstr=1.,px=px),**look))
    def patch(s,name,rect,surf,paint,**k): s.P[name]=Patch(s,name,rect,surf,paint,**k); return s.P[name]
    def paint(s,src):
        """paints the two pictures into the workshop's cache (they travel inside the .glb); the same source is not painted twice"""
        key=hashlib.sha1((open(src).read()+open(__file__).read()+(open(os.path.dirname(os.path.abspath(__file__))+'/bird.py').read() if 'bird' in sys.modules else '')+str(s.px)+s.name).encode()).hexdigest(); kf=TEX+s.name+'.key'
        if os.path.exists(kf) and open(kf).read()==key: return
        P=s.px; A=np.zeros((P,P,3)); N=np.zeros((P,P,3)); N[...,2]=1; H=np.zeros((P,P),bool)
        for p in s.P.values():
            x,y,w,h=p.px()
            if H[x:x+w,y:y+h].any() or x+w>P or y+h>P: raise SystemExit(f'{p.name}: its place in the picture is taken or outside')
            p.bake(A,N,H)
        A[~H]=A[H].mean(0); im=lambda a:Image.fromarray((np.clip(a,0,1).transpose(1,0,2)[::-1]*255+.5).astype('u1')); im(A).save(TEX+s.name+'_d.png'); im(N*.5+.5).save(TEX+s.name+'_n.png'); open(kf,'w').write(key)
        print(f'painted {s.name}: {H.mean()*100:.0f}% of the picture used')
def limb(P,side,w,h,fil=.12,sec=None,lead=None):
    """a jointed limb through the points P (joints rounded over `fil` of each piece), v along it with every piece the same share, u once round.
    side: the way across it; w,h (v)->half width across, half height; sec(a,v)->(x,y) factors for a section that is not an oval"""
    P=np.asarray(P,float); n=len(P)-1; side=unit(np.asarray(side,float))
    def C(v):
        s=np.clip(np.asarray(v,float),0,1)*n; r=np.zeros(s.shape+(3,))
        i=np.clip(np.floor(s).astype(int),0,n-1); t=s-i; r=P[i]+(P[i+1]-P[i])*t[...,None]
        for j in range(1,n):
            d=s-j; q=np.abs(d)<fil; k=(d+fil)/(2*fil); a=P[j]+(P[j-1]-P[j])*fil; b=P[j]+(P[j+1]-P[j])*fil; z=k[...,None]; bz=(1-z)**2*a+2*z*(1-z)*P[j]+z*z*b; r=np.where(q[...,None],bz,r)
        return r
    def f(u,v):
        c=C(v); e=2e-3; t=unit(C(np.clip(v+e,0,1))-C(np.clip(v-e,0,1))); s1=unit(side-t*(t*side).sum(-1,keepdims=True)); up=np.cross(t,s1)*sg; a=np.asarray(u,float)*2*np.pi; x=np.cos(a)*w(v); y=np.sin(a)*h(v)
        if sec: kx,ky=sec(a,v); x=x*kx; y=y*ky
        return c+s1*x[...,None]+up*y[...,None]
    sg=1.; vv=np.linspace(0,1,41); d=C(np.clip(vv+2e-3,0,1))-C(np.clip(vv-2e-3,0,1)); my=np.cross(unit(d),side)[:,1].mean(); sg=-1. if my<-.2 else 1.   # (settled once: which way is up must not hang on which points are asked for)
    f.C=C; return f
def sat(c,k): l=(c*[.3,.59,.11]).sum(-1,keepdims=True); return l+(c-l)*k
