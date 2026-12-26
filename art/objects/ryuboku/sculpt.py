# Shaping with distance fields: limbs melt into one another, a net is laid over the surface, thinned, and only then given its picture along each limb's own grain.
# (The same file lies in every object folder of this lane that needs it: art/kit is not ours to change.)
from helpers import *
def net(f,lo,hi,h):
    """closed surface where f(p)=0 (f<0 inside), one point a cell (surface nets), pulled onto the surface"""
    lo,hi=np.asarray(lo,float)-2*h,np.asarray(hi,float)+2*h; n=np.ceil((hi-lo)/h).astype(int)+1; ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    c=[np.arange(0,k+3,4) for k in n]; Cg=np.stack(np.meshgrid(*[lo[i]+h*c[i] for i in range(3)],indexing='ij'),-1).reshape(-1,3); many=lambda q: np.concatenate([f(q[i:i+60000]) for i in range(0,len(q),60000)])
    F=many(Cg).reshape([len(k) for k in c])[np.ix_(*[np.minimum((np.arange(k)+2)//4,len(q)-1) for k,q in zip(n,c)])].ravel(); near_=np.abs(F)<h*5.5; F[near_]=many(G[near_]); F=F.reshape(n); S=F<0   # fine only where the skin is
    c=n-1; acc=np.zeros((*c,3)); cnt=np.zeros(c)
    I=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1)
    for a in range(3):
        s0=[slice(None)]*3; s1=[slice(None)]*3; s0[a]=slice(0,-1); s1[a]=slice(1,None); A,B=F[tuple(s0)],F[tuple(s1)]; x=(A<0)!=(B<0); t=np.where(x,A/np.where(x,A-B,1),0); P=I[tuple(s0)].astype(float).copy(); P[...,a]+=t; P*=x[...,None]; o=[b for b in range(3) if b!=a]
        for d in((0,0),(0,1),(1,0),(1,1)):   # the four cells round this edge
            q=[slice(None)]*3; w=[slice(None)]*3
            for b,e in zip(o,d): q[b]=slice(0,-1) if e==0 else slice(1,None); w[b]=slice(None)
            acc[tuple(w)]+=P[tuple(q)]; cnt[tuple(w)]+=x[tuple(q)]
    on=cnt>0; idx=-np.ones(c,int); idx[on]=np.arange(on.sum()); V_=lo+h*acc[on]/cnt[on][:,None]; Q=[]
    for a in range(3):
        o=[(a+1)%3,(a+2)%3]; s0=[slice(1,-1)]*3; s1=[slice(1,-1)]*3; s0[a]=slice(0,-1); s1[a]=slice(1,None); A,B=S[tuple(s0)],S[tuple(s1)]; e=np.argwhere(A!=B); off=np.ones(3,int); off[a]=0; e=e+off; neg=S[tuple(e.T)]
        def cell(i,j): k=e.copy(); k[:,o[0]]-=i; k[:,o[1]]-=j; return idx[tuple(k.T)]
        q=np.stack([cell(1,1),cell(0,1),cell(0,0),cell(1,0)],1); Q.append(np.where(neg[:,None],q,q[:,::-1]))
    for _ in range(3): g=grad(f,V_,h*.3); d=f(V_); V_=V_-g*np.clip(d,-h*.5,h*.5)[:,None]*.8
    return V_,np.concatenate(Q)
def grad(f,P,e):
    g=np.stack([f(P+np.eye(3)[k]*e)-f(P-np.eye(3)[k]*e) for k in range(3)],1); return unit(g)
def smin(D,k):
    """melt (n,m) distances together; k: how wide the fillet"""
    m=D.min(1,keepdims=True); return m[:,0]-k*np.log(np.exp(-(D-m)/k).sum(1))
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def noise(P,f=1.,o=0.,oct=1,g=.5):
    """soft noise at many points, -1..1"""
    P=np.asarray(P,float)*f+o; r=np.zeros(len(P)); w=1.
    for k in range(oct): r+=w*np.array([mn.noise(Vector(p)) for p in (P*2**k+k*3.7).tolist()]); w*=g
    return r
class Limb:
    """a bent, tapering limb with a skin of its own: s along, th round (turned by the spiral of the grain), r radius"""
    def __init__(s,P,r,n=None,twist=0.,round_=1.,flat=(1,1)):
        s.C=catmull(P,n or max(9,len(P)*4)); s.R=np.interp(np.linspace(0,len(P)-1,len(s.C)),np.arange(len(P)),r); s.T,s.X,s.Y=frames(s.C); s.L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(s.C,axis=0),axis=1))]); s.twist=twist; s.len=s.L[-1]
    def at(s,p):
        """distance to the skin, length along, angle, radius there"""
        A,B=s.C[:-1],s.C[1:]; ba=B-A; best=np.full(len(p),1e9); ii=np.zeros(len(p),int); hh=np.zeros(len(p))
        for i in range(len(A)):
            pa=p-A[i]; t=np.clip(pa@ba[i]/max(ba[i]@ba[i],1e-12),0,1); d=np.linalg.norm(pa-ba[i]*t[:,None],axis=1)-(s.R[i]+(s.R[i+1]-s.R[i])*t); k=d<best; best=np.where(k,d,best); ii=np.where(k,i,ii); hh=np.where(k,t,hh)
        q=p-(A[ii]+ba[ii]*hh[:,None]); X=s.X[ii]*(1-hh)[:,None]+s.X[ii+1]*hh[:,None]; Y=s.Y[ii]*(1-hh)[:,None]+s.Y[ii+1]*hh[:,None]; l=s.L[ii]+hh*(s.L[ii+1]-s.L[ii]); th=np.arctan2((q*Y).sum(1),(q*X).sum(1))-s.twist*l; return best,l,th,s.R[ii]+(s.R[ii+1]-s.R[ii])*hh
def grainuv(ob,limbs,along=.9,around=.5,scale=(1,1,1),seed=0,lead=0.):
    """picture laid along each limb: u along the grain, v round it. A face belongs to one limb; the seam round the back is closed by whole turns. scale: the shape as the island stretches it; lead: how far the first limb's grain runs on into the others"""
    me=ob.data; co=np.array([v.co[:] for v in me.vertices])*np.asarray(scale); A=[l.at(co) for l in limbs]; D=np.stack([a[0] for a in A],1); D[:,0]-=lead; rng=np.random.default_rng(seed); off=rng.random((len(limbs),2)); uv=[]; me.update()
    wide=float(np.mean([l.R.max() for l in limbs])); FV=[list(f.vertices) for f in me.polygons]; cen=np.array([co[v].mean(0) for v in FV]); nf=unit(np.array([f.normal[:] for f in me.polygons])/np.asarray(scale)); E=np.zeros((len(FV),len(limbs)))
    for q,l in enumerate(limbs): j=np.linalg.norm(cen[:,None]-l.C[None],axis=2).argmin(1); E[:,q]=D[:,q][np.array(FV)].mean(1)+wide*.5*np.abs((nf*l.T[j]).sum(1))**3   # a face looking along a limb does not wear that limb's grain
    ed={}; [ed.setdefault((min(a,b),max(a,b)),[]).append(i) for i,v in enumerate(FV) for a,b in zip(v,v[1:]+v[:1])]; pr=np.array([e for e in ed.values() if len(e)==2])
    for _ in range(4): Z=E.copy(); c=np.ones(len(E)); np.add.at(Z,pr[:,0],E[pr[:,1]]); np.add.at(Z,pr[:,1],E[pr[:,0]]); np.add.at(c,pr[:,0],1); np.add.at(c,pr[:,1],1); E=Z/c[:,None]
    for fi,v in enumerate(FV):
        k=int(E[fi].argmin()); a=A[k]; l=limbs[k]; j=np.linalg.norm(cen[fi]-l.C,axis=1).argmin()
        if abs(nf[fi]@l.T[j])>.72: q=co[v]-l.C[j]; uv+=[(x/along,y/around) for x,y in zip(q@l.X[j],q@l.Y[j])]; continue   # broken ends and the fork's armpit: laid on flat
        th=a[2][v]/(2*np.pi); th=th-np.round(th-th[0]); n=max(1,round(2*np.pi*float(np.mean(l.R))/around)); uv+=[(x/along+off[k,0],t*n+off[k,1]) for x,t in zip(a[1][v],th)]
    l=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); l.data.foreach_set('uv',np.asarray(uv,np.float32).ravel()); return ob
def cutends(ob,limb,m='end',col=(.98,1.32,2.15),zoom=1.,name=None):
    """the broken or sawn ends of the first limb as pieces of their own, with the picture of the rings"""
    me=ob.data; me.update(); F=[list(f.vertices) for f in me.polygons]; co=np.array([v.co[:] for v in me.vertices]); c0=np.array([q.color[:] for q in me.attributes['Col'].data]); nf=np.array([f.normal[:] for f in me.polygons]); cen=np.array([co[f].mean(0) for f in F]); out=[]; gone=set()
    for e,sg in((0,-1),(-1,1)):
        T=limb.T[e]*sg; r=limb.R[e]; h=((cen-limb.C[e])@T>-r*1.1)&(np.linalg.norm(np.cross(cen-limb.C[e],T),axis=1)<r*1.8); pk=h&(nf@T>.62); nb={}
        [nb.setdefault((min(a,b),max(a,b)),[]).append(i) for i,f in enumerate(F) for a,b in zip(f,f[1:]+f[:1])]
        for _ in range(5): cnt=np.zeros(len(F)); [cnt.__setitem__(i,cnt[i]+pk[j]) for g in nb.values() if len(g)==2 for i,j in(g,g[::-1])]; pk=pk&(cnt>0)|(cnt>1.5)&h&(nf@T>-.2)   # no crumbs, no gaps
        pick=list(np.flatnonzero(pk))
        if not pick: continue
        gone|=set(pick); ix=sorted({v for i in pick for v in F[i]}); at={v:i for i,v in enumerate(ix)}; q=co[ix]-limb.C[e]; uv=np.stack([q@limb.X[e],q@limb.Y[e]],1)/(r*2.25*zoom)+.5
        out.append(add((name or ob.name)+f'_end{e}',co[ix],np.array([[at[v] for v in F[i]] for i in pick]),m,uv=uv,col=c0[ix,:3]*np.asarray(col),smooth=55))
    b=bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b,geom=[b.faces[i] for i in gone],context='FACES'); b.to_mesh(me); b.free(); return out
def crude(limbs,seg,rings,col=(1,1,1),m='drift',name='crude',seed=0,flare=1.):
    """the same limbs as a few flat-sided tubes, for far away and for the shadow. seg, rings: one number a limb, 0 = leave it out; rings 1 = a spike"""
    b=Bag()
    for q,l in enumerate(limbs):
        if not seg[q]: continue
        g,n=seg[q],rings[q]; i=np.round(np.linspace(0,len(l.C)-1,n+1)).astype(int); th=np.arange(g)/g*2*np.pi; R=l.C[i][:,None]+(np.cos(th)[None,:,None]*l.X[i][:,None]+np.sin(th)[None,:,None]*l.Y[i][:,None])*l.R[i][:,None,None]*1.06; R[0]=l.C[i[0]]+(R[0]-l.C[i[0]])*(flare if q==0 else 1); R[0,:,2]=np.maximum(R[0,:,2],l.C[i[0],2]-l.R[i[0]]*1.06); F=[]
        if n==1: v=np.vstack([R[0],l.C[-1]]); F=[[j,(j+1)%g,g] for j in range(g)]
        else:
            v=R.reshape(-1,3); F=[t for k in range(n) for j in range(g) for t in([k*g+j,k*g+(j+1)%g,k*g+g+(j+1)%g],[k*g+j,k*g+g+(j+1)%g,k*g+g+j])]; e=n*g; F+=[[0,j+1,j] for j in range(1,g-1)]+[[e,e+j,e+j+1] for j in range(1,g-1)]
        b.add(v,np.array(F),np.zeros((len(v),2)),np.tile(np.asarray(col,float),(len(v),1)))
    return b.out(name,m,smooth=180)
def crack(s,th,r,s0,s1,a,wide,deep,seed=0,wander=.25):
    """one long drying crack: from s0 to s1 along the grain at angle a, widest in the middle; gives depth and how much it is inside"""
    t=np.clip((s-s0)/(s1-s0),0,1); on=(s>s0)&(s<s1); c=a+wander*np.sin(t*5+seed)*.3+.08*np.sin(t*17+seed*2); d=np.abs((th-c+np.pi)%(2*np.pi)-np.pi)*r; w=wide*np.sin(np.pi*t)**.6*(1+.25*np.sin(t*23+seed)); k=np.where(on,1-S01(d,w*.15,np.maximum(w,1e-6)),0); return k*deep*np.sin(np.pi*t)**.5,k
def cleanup(ob):
    """no slivers, no loose crumbs left by the thinning; one smooth skin"""
    b=bmesh.new(); b.from_mesh(ob.data); bmesh.ops.dissolve_degenerate(b,dist=1e-6,edges=b.edges); left=set(b.verts); parts=[]
    while left:
        s=[left.pop()]; g=set(s)
        while s:
            for e in s.pop().link_edges:
                for w in e.verts:
                    if w not in g: g.add(w); s.append(w)
        left-=g; parts.append(g)
    big=max(len(p) for p in parts); bmesh.ops.delete(b,geom=[v for p in parts if len(p)<big*.02 for v in p],context='VERTS'); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>3]); b.to_mesh(ob.data); b.free(); return ob
