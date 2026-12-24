# geometry helpers: star-shaped surfaces grown onto smooth unions of ellipsoids, fur locks, tubes. y up, z ahead, metres.
import numpy as np, math
rng=np.random.default_rng(7); Q=dict(g=1,c=1,w=1)
q_=lambda k,d: Q.get(k,d)                      # g fineness of the skins, c share of the locks, w their width, t fineness of tubes, kite: a lock of two triangles, puff and lift: what a bare skin takes over from the locks it lost (metres, brightness)
A=lambda *a: np.array(a,float)
def unit(v): v=np.asarray(v,float); return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def lin(h): c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return np.array([((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c])
def sm(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def hsh(i): i=np.asarray(i,float); x=np.sin(i@np.array([127.1,311.7,74.7]))*43758.5453; return x-np.floor(x)
def vnoise(p):
    p=np.asarray(p,float); i=np.floor(p); f=p-i; f=f*f*(3-2*f); o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+hsh(i+[a,b,c])*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return o*2-1
def fbm(p,n=3): return sum(vnoise(np.asarray(p)*2**k+k*17.3)*.5**k for k in range(n))/1.6
def rot(ax,a):
    c,s=math.cos(a),math.sin(a); return {'x':A([1,0,0],[0,c,-s],[0,s,c]),'y':A([c,0,s],[0,1,0],[-s,0,c]),'z':A([c,-s,0],[s,c,0],[0,0,1])}[ax]
class Union:
    """smooth union of ellipsoids (centre, radii, blend, rotation)"""
    def __init__(s,parts,k=.02): s.p=[(np.array(c,float),np.array(r,float),(R if R is not None else np.eye(3))) for c,r,*q in parts for R in [q[0] if q else None]]; s.k=k; s.extra=None
    def __call__(s,p):
        d=[]
        for c,r,R in s.p: q=(p-c)@R; k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/(r*r),axis=1); d.append(k0*(k0-1)/np.maximum(k1,1e-9))
        d=np.stack(d,1); m=d.min(1,keepdims=True); o=m[:,0]-s.k*np.log(np.exp(-(d-m)/s.k).sum(1)); return o if s.extra is None else o+s.extra(p)
    def grad(s,p,e=8e-4): return unit(np.stack([s(p+e*np.eye(3)[i])-s(p-e*np.eye(3)[i]) for i in range(3)],1))
class Mesh:
    def __init__(s): s.p=[];s.n=[];s.c=[];s.uv=[];s.i=[];s.o=[];s.a=[];s.k=0
    def add(s,p,n,c,uv,i,o=None,al=None):
        """o: the point and normal its openness is read at"""
        c=np.broadcast_to(c,(len(p),3)); s.p.append(p); s.n.append(n); s.c.append(c); s.uv.append(uv if uv is not None else np.zeros((len(p),2))); s.i.append(np.asarray(i).reshape(-1)+s.k); s.k+=len(p); s.a.append(np.ones(len(p)) if al is None else al); s.o.append(o if o is not None else np.hstack([p,n])); return s
    def get(s): return dict(p=np.concatenate(s.p),n=np.concatenate(s.n),c=np.concatenate(s.c),uv=np.concatenate(s.uv),i=np.concatenate(s.i),o=np.concatenate(s.o),al=np.concatenate(s.a))
def grid(n,m): i,j=np.meshgrid(np.arange(n-1),np.arange(m-1),indexing='ij'); a=(i*m+j).ravel(); return np.stack([a,a+1,a+m+1,a,a+m+1,a+m],1).reshape(-1,3)
def star(f,c,pole,up,nphi,nth,phi0=0,phi1=math.pi,rmax=.6,tile=.12,ru=None,dens=None,disp=None,rad=None,fine=None):
    """surface of f seen from c; rows run from the pole to the opposite end. Returns dict with grid, positions, normals, flow, uv"""
    G=Q['g'] if fine is None else max(Q['g'],fine if Q['fine'] else Q['g']); nphi=max(3,round(nphi*G)) if nphi>4 or G<.4 else nphi; nth=max(6,round((nth-1)*G)+1)
    c=np.array(c,float); pole=unit(pole); up=unit(np.array(up)-pole*np.dot(up,pole)); sd=np.cross(up,pole)
    t=np.linspace(0,1,nphi); t=t if dens is None else np.interp(t,*dens); ph=phi0+(phi1-phi0)*t; th=np.linspace(0,2*np.pi,nth)
    P,T=np.meshgrid(ph,th,indexing='ij'); d=(np.cos(P)[...,None]*pole+np.sin(P)[...,None]*(np.cos(T)[...,None]*up+np.sin(T)[...,None]*sd)).reshape(-1,3)
    lo=np.zeros(len(d)); hi=np.full(len(d),rmax)
    for _ in range(34): m=(lo+hi)/2; s=f(c+d*m[:,None])<0; lo=np.where(s,m,lo); hi=np.where(s,hi,m)
    p=c+d*lo[:,None]; n=f.grad(p)
    if disp is not None:
        p=p+n*disp(p,T.ravel(),P.ravel())[:,None]
    g=p.reshape(nphi,nth,3); 
    if disp is not None:   # normals from the displaced grid, mixed with the smooth ones
        dv=np.gradient(g,axis=0); w=g.copy(); du=np.roll(np.roll(w[:,:-1],-1,1)-np.roll(w[:,:-1],1,1),0,1); du=np.concatenate([du,du[:,:1]],1); q=np.cross(du,dv); l=np.linalg.norm(q,axis=2,keepdims=True); q=(q/np.maximum(l,1e-12)).reshape(-1,3); q=q*np.sign((q*n).sum(1,keepdims=True)); ok=(l.reshape(-1)>1e-9)&(P.ravel()>.12)&(P.ravel()<math.pi-.12); n=np.where(ok[:,None],unit(q*.8+n*.2),n)
    s=np.concatenate([np.zeros((1,nth)),np.cumsum(np.linalg.norm(np.diff(g,axis=0),axis=2),0)]); s=s.mean(1,keepdims=True)*.6+s*.4
    e=1e-3; fl=np.gradient(g,axis=0).reshape(-1,3); fl=fl-n*(fl*n).sum(1,keepdims=True); fl=unit(fl)
    circ=np.linalg.norm(np.diff(g,axis=1),axis=2).sum(1).max(); ru=ru or max(1,round(circ/tile)); uv=np.stack([T/(2*np.pi)*ru,s/tile],-1).reshape(-1,2)
    i=grid(nphi,nth); a,b,q=p[i[:,0]],p[i[:,1]],p[i[:,2]]; cr=np.cross(b-a,q-a); 
    if (cr*n[i[:,0]]).sum()<0: i=i[:,::-1]
    ar=np.linalg.norm(np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]),axis=1); i=i[ar>1e-12]
    return dict(p=p,n=n,f=fl,uv=uv,i=i,th=T.ravel(),ph=P.ravel(),s=s.ravel())
def put(M,S,col):
    fur=getattr(M,'mat','')=='fur'; M.add(S['p']+(S['n']*q_('puff',0)*(1 if fur else 1.15 if getattr(M,'mat','') in('nose','wet') else 0)),S['n'],np.clip(np.asarray(col)*(q_('lift',1) if fur else 1),0,1),S['uv'],S['i']); return M
def locks(M,S,count,col,L,W,lift,flow=None,gap=.5,wild=.30,keep=None,uvw=.16,tile=.12,bend=0.,shade=(.66,.94,1.20),rows=1):
    """fur locks laid over a surface: L,W,lift are functions of (p,n) or numbers; darts thrown so that no two stand too close"""
    count=int(count*Q['c'])
    if not count: return 0
    p,n,f,i=S['p'],S['n'],S['f'],S['i']; a,b,c=p[i[:,0]],p[i[:,1]],p[i[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1); m=count*5; t=rng.choice(len(i),m,p=ar/ar.sum()); u=rng.random((m,2)); u=np.where(u.sum(1,keepdims=True)>1,1-u,u); w=np.stack([1-u.sum(1),u[:,0],u[:,1]],1)[...,None]
    q=(p[i[t]]*w).sum(1); nn=unit((n[i[t]]*w).sum(1)); ff=(f[i[t]]*w).sum(1)
    if keep is not None: k=rng.random(m)<keep(q,nn); q,nn,ff=q[k],nn[k],ff[k]
    get=lambda x: np.full(len(q),float(x)) if np.isscalar(x) else x(q,nn)
    l=get(L); wd=get(W)*Q['w']; md=wd*gap; cell=max(md.max(),1e-4); H={}; ok=[]
    for j in range(len(q)):
        if len(ok)>=count: break
        key=tuple((q[j]//cell).astype(int)); near=False
        for dx in(-1,0,1):
            for dy in(-1,0,1):
                for dz in(-1,0,1):
                    for h in H.get((key[0]+dx,key[1]+dy,key[2]+dz),()):
                        if np.dot(q[h]-q[j],q[h]-q[j])<md[j]**2: near=True; break
                    if near: break
                if near: break
            if near: break
        if near: continue
        H.setdefault(key,[]).append(j); ok.append(j)
    ok=np.array(ok); q,nn,ff,l,wd=q[ok],nn[ok],ff[ok],l[ok],wd[ok]; N=len(q); lf=get(lift) if not np.isscalar(lift) else np.full(N,float(lift))
    if len(lf)!=N: lf=lf[ok]
    if flow is not None: ff=flow(q,nn,ff)
    ff=ff-nn*(ff*nn).sum(1,keepdims=True); ff=unit(ff); s=np.cross(nn,ff); an=(vnoise(q*38)*1.5+rng.normal(0,.35,N))*wild; ff,s=ff*np.cos(an)[:,None]+s*np.sin(an)[:,None],s*np.cos(an)[:,None]-ff*np.sin(an)[:,None]
    l=l*rng.uniform(.68,1.34,N); tw=rng.uniform(-.18,.18,N)[:,None]
    B=q-nn*.0015-ff*l[:,None]*.12; mid=q+ff*l[:,None]*.45+nn*(l*lf*.75)[:,None]; tip=q+ff*l[:,None]+nn*(l*lf*(.8+bend))[:,None]+s*l[:,None]*tw*.6
    W2=(wd/2)[:,None]; V=np.stack([B-s*W2*.75,B+s*W2*.75,mid-s*W2*.9,mid+s*W2*.9,tip],1)
    side=.27; Nn=np.stack([unit(nn-s*side),unit(nn+s*side),unit(nn-s*side+ff*.08),unit(nn+s*side+ff*.08),unit(nn+ff*.35)],1)
    c0=np.broadcast_to(col(q,nn),(N,3)); jit=rng.uniform(.88,1.14,N)[:,None,None]; sh=np.array([shade[0],shade[0],shade[1],shade[1],shade[2]])[None,:,None]; C=c0[:,None]*sh*jit
    u0=rng.random((N,2))*4; uu=np.array([-.5,.5,-.5,.5,0])*uvw; vv=A(0,0,.5,.5,1)[None]*(l/tile)[:,None]; uv=np.stack([u0[:,:1]+uu[None],u0[:,1:]+vv],-1)
    if q_('kite',0):                              # its foot, hidden under the next ones, drawn together to a point
        up=nn*.0012; V=np.stack([B,mid+up-s*W2*1.04,mid+up+s*W2*1.04,tip+up],1); Nn=np.stack([nn,Nn[:,2],Nn[:,3],Nn[:,4]],1); C=C[:,[0,2,3,4]]; uv=np.concatenate([uv[:,:2].mean(1,keepdims=True),uv[:,2:]],1); F=np.array([[0,2,1],[1,2,3]]); fc=np.cross(V[:,2]-V[:,0],V[:,1]-V[:,0]); fl=(fc*nn).sum(1)<0; I=np.arange(N)[:,None,None]*4+F[None]; I[fl]=I[fl][:,:,::-1]
        M.add(V.reshape(-1,3),Nn.reshape(-1,3),np.clip(C.reshape(-1,3),0,1),uv.reshape(-1,2),I,np.hstack([np.repeat(q+nn*.003,4,0),np.repeat(nn,4,0)]),np.tile(A(1,.93,.93,.5),N)); return N
    F=np.array([[0,1,3],[0,3,2],[2,3,4]]); fc=np.cross(V[:,1]-V[:,0],V[:,3]-V[:,0]); fl=(fc*nn).sum(1)<0; I=np.arange(N)[:,None,None]*5+F[None]; I[fl]=I[fl][:,:,::-1]
    o=np.hstack([np.repeat(q+nn*.003,5,0),np.repeat(nn,5,0)]); M.add(V.reshape(-1,3),Nn.reshape(-1,3),np.clip(C.reshape(-1,3),0,1),uv.reshape(-1,2),I,o,np.tile(A(1,1,.93,.93,.5),N)); return N   # (the last: the lock thins out strand by strand to its tip)
def tuft(M,root,dir,L,W,col,side=None,curl=(0,0,0),n=5,seg=4,uvw=.3):
    """one thick lock: a tapering, curling cone"""
    d=unit(dir); s=unit(np.cross(d,[0.01,1,.02] if side is None else side)); b=np.cross(d,s); t=np.linspace(0,1,n); C=np.array(root)+d*(t*L)[:,None]+np.array(curl)*(t**2)[:,None]; r=W*np.clip((1-t)**.75*(.8+.9*t),0,1)
    tube(M,C,r,col,seg=seg*2,shade=np.interp(t,[0,.5,1],[.55,.95,1.3]))
def tube(M,C,r,col,seg=8,shade=None,flat=1.,up=None,cap=True,uvs=8.):
    seg=max(3,round(seg*q_('t',1))) if seg>3 else seg; C=np.asarray(C,float); n=len(C); T=unit(np.gradient(C,axis=0)); u=np.cross(T[0],[0,0,1.] if up is None else up); u=u if np.linalg.norm(u)>.05 else np.cross(T[0],[0,1.,0]); u=unit(u); X=[]
    for i in range(n): u=unit(u-T[i]*np.dot(u,T[i])); X.append(u)
    X=np.array(X); Y=np.cross(T,X); a=np.linspace(0,2*np.pi,seg+1); r=np.broadcast_to(r,n); D=np.cos(a)[None,:,None]*X[:,None]+np.sin(a)[None,:,None]*Y[:,None]*flat; p=(C[:,None]+D*r[:,None,None]).reshape(-1,3)
    nr=unit((np.cos(a)[None,:,None]*X[:,None]*flat+np.sin(a)[None,:,None]*Y[:,None])-T[:,None]*np.gradient(r,np.maximum(1e-9,np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])))[:,None,None]).reshape(-1,3)
    c=np.broadcast_to(col,(len(p),3)) if np.ndim(col)<2 else np.repeat(col,seg+1,0); c=c*(1 if shade is None else np.repeat(shade,seg+1)[:,None]); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]); uv=np.stack([np.tile(a/6.283*.3,n),np.repeat(L*uvs,seg+1)],1)
    i=grid(n,seg+1); q=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); 
    if (q*nr[i[:,0]]).sum()<0: i=i[:,::-1]
    M.add(p,nr,c,uv,i)
    if cap:
        for e,sg in((0,-1),(n-1,1)):
            if r[e]<1e-4: continue
            st=e*(seg+1); q=np.vstack([C[e]+T[e]*sg*r[e]*.35*flat,p[st:st+seg+1]]); nn=np.tile(T[e]*sg,(seg+2,1)); nn[1:]=unit(nn[1:]*.6+nr[st:st+seg+1]); I=[(0,k+1,k+2) for k in range(seg)]; I=np.array(I); z=np.cross(q[I[:,1]]-q[I[:,0]],q[I[:,2]]-q[I[:,0]]); I=I if (z@T[e]*sg).sum()>0 else I[:,::-1]; cc=c[st]; M.add(q,nn,cc,None,I)
def catmull(P,n):
    P=np.asarray(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); u=np.linspace(0,len(P)-1-1e-9,n); i=u.astype(int); t=(u-i)[:,None]; a,b,c,d=Q[i],Q[i+1],Q[i+2],Q[i+3]; return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3)
