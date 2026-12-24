# The mast: one culm of bamboo, 2.5 m, a little crooked, thinner at the top; twigs cut off at the nodes, hollow at both ends. Broken: the wall torn into long slivers.
from helpers import *
L=2.5; NODES=[-1.13,-.905,-.655,-.385,-.10,.19,.485,.775,1.05]; BREAK=.25
def rad(x): return np.interp(x,[-1.25,1.25],[.0298,.0238])
def line(x): x=np.asarray(x,float); return np.stack([x,.0042*np.sin(x*2.1+.6)-.0030*np.sin(x*5.3),.0300-.0022*(x+1.25)/2.5+.0012*np.sin(x*3.3)],-1)
STRAW,GREEN,BLOOM=np.array([.88,.80,.62]),np.array([.52,.70,.36]),np.array([1.12,1.16,1.20])
def pole(bag,x0,x1,lod,A=None,b0=False,b1=False,seed=0):
    """the culm from x0 to x1; b0,b1: that end is a break"""
    rng=np.random.default_rng(seed+3); near=lod=='near'; seg=dict(near=10,mid=6,far=5,shadow=3)[lod]; X,K,C=[],[],[]
    def row(x,k,c): X.append(x);K.append(k);C.append(np.asarray(c,float))
    cut=[x0+(.0 if not b0 else .012),x1-(0 if not b1 else .012)]
    def tone(i): r_=np.random.default_rng(40+i); g=r_.uniform(.05,.75); return (STRAW*(1-g)+GREEN*g)*r_.uniform(.90,1.08)
    inside=[(i,n) for i,n in enumerate(NODES) if x0+.03<n<x1-.03]; first=np.searchsorted(NODES,x0)
    row(cut[0],1,tone(first)*.92)
    for i,n in inside:
        a,b=tone(i),tone(i+1)
        if near: # just below: white bloom; then the sheath's scar, a sharp dark groove, the swollen ring
            for dx,k,c in((-.030,.995,a*(BLOOM*.6+.4)),(-.0045,1.045,a*.92),(-.0010,1.085,a*[.78,.66,.48]),(.0016,1.035,np.array([.34,.28,.22])),(.0062,1.075,b*1.10),(.020,.998,b)): row(n+dx,k,c)
        elif lod=='mid':
            for dx,k,c in((-.010,1.02,a),(.003,1.07,(a+b)*.30),(.016,1.0,b)) if not(b0 or b1) or i%4 else ((.003,1.05,(a+b)*.30),): row(n+dx,k,c)
    row(cut[1],1,tone(first+len(inside))*.92)
    if lod in('far','shadow') and not(b0 or b1): X.insert(1,.0);K.insert(1,1);C.insert(1,(C[0]+C[-1])/2*.97)
    X,K,C=np.array(X),np.array(K),np.array(C); t=np.linspace(0,2*np.pi,seg+1); r=rad(X)*K; cen=line(X); ov=1+.012*np.cos(2*t+seed)
    P=cen[:,None]+np.stack([0*t+0*r[:,None],np.cos(t)*r[:,None]*ov,np.sin(t)*r[:,None]*ov],-1); n=len(X); N=np.tile(np.stack([0*t,np.cos(t),np.sin(t)],1),(n,1))
    if near: # the ring's own round
        sl=np.gradient(r)/np.maximum(np.gradient(X),1e-4); N=unit(N-np.repeat(np.clip(sl,-1.2,1.2),seg+1)[:,None]*[1,0,0])
    v=P.reshape(-1,3); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); F=np.stack([g,g+1,g+seg+2,g+seg+1],1)
    under=1-.22*np.clip(-np.sin(t),0,1); mot=np.array([[nz(x*3.1+seed,math.cos(q)*1.3,math.sin(q)*1.3)+.6*nz(x*11,math.cos(q)*2.5,math.sin(q)*2.5+7) for q in t] for x in X]); cc=(C[:,None]*under[None,:,None]*(1+.24*mot[...,None]*np.array([.8,1.,1.35]))).reshape(-1,3); uv=np.stack([np.tile(t/(2*np.pi),n),np.repeat(X/.8+seed*.3,seg+1)],1); add=lambda v,f,uv,c,nr: bag.add(v,f,uv,c,nr)
    f0=np.cross(v[F[0,1]]-v[F[0,0]],v[F[0,3]]-v[F[0,0]]); F=F if np.dot(f0,N[0])>0 else F[:,::-1]; add(v,F,uv,cc,N)
    for s,xe,br in((-1,cut[0],b0),(1,cut[1],b1)):
        c0=line(xe); R=rad(xe); ring=lambda x,k,: line(x)+np.stack([0*t,np.cos(t)*R*k*ov,np.sin(t)*R*k*ov],-1); ax=np.array([s,0,0.])
        def band(A_,B_,ca,cb,nr):
            q=np.concatenate([A_,B_]); j=np.arange(seg); f=np.stack([j,j+1,j+seg+2,j+seg+1],1); m=np.concatenate([nr,nr]); w=np.cross(q[f[0,1]]-q[f[0,0]],q[f[0,3]]-q[f[0,0]]); f=f if np.dot(w,m[0])>0 else f[:,::-1]; add(q,f,np.column_stack([np.tile(t/6.283*.5,2),np.repeat([.1,.16],seg+1)]),np.concatenate([np.tile(ca,(seg+1,1)),np.tile(cb,(seg+1,1))]),m)
        out=np.stack([0*t,np.cos(t),np.sin(t)],-1); ends=np.tile(ax,(seg+1,1))
        if not near:
            q=np.vstack([ring(xe,1)[:seg],c0+ax*(-.02 if br else 0)]); f=np.array([[j,(j+1)%seg,seg] for j in range(seg)]); w=np.cross(q[f[0,1]]-q[f[0,0]],q[f[0,2]]-q[f[0,0]]); add(q,f if np.dot(w,ax)>0 else f[:,::-1],np.full((seg+1,2),.12),np.vstack([np.tile([1.05,1.0,.86],(seg,1)),[.35,.3,.24]]),np.tile(ax,(seg+1,1)))
        elif not br: # sawn: pale rim, dark hollow, the skin inside a little way in
            band(ring(xe,1),ring(xe,.76),[1.22,1.20,1.06],[1.12,1.06,.9],ends); band(ring(xe,.76),ring(xe-s*.05,.74),[.55,.48,.38],[.16,.13,.10],-out); q=np.vstack([ring(xe-s*.05,.74)[:seg],line(xe-s*.05)]); f=np.array([[j,(j+1)%seg,seg] for j in range(seg)]); w=np.cross(q[1]-q[0],q[seg]-q[0]); add(q,f if np.dot(w,ax)>0 else f[:,::-1],np.full((seg+1,2),.12),np.tile([.17,.14,.10],(seg+1,1)),np.tile(ax,(seg+1,1)))
        if br and lod in('near','mid'): # the wall in slivers, long and short, sprung a little apart; pale, stringy inside
            m=13 if near else 4; e=np.sort(np.concatenate([[0],(np.arange(1,m)+rng.uniform(-.3,.3,m-1))/m,[1]]))*2*np.pi
            if near: band(ring(xe,.77),ring(xe-s*.10,.74),[.80,.70,.52],[.12,.10,.08],-out)
            for q in range(m):
                a0,a1=e[q],e[q+1]; am=(a0+a1)/2; l=(.018+.085*rng.random()**1.6)*(1 if q%3 else 1.5); sp=rng.uniform(-.03,.20)*l*1.4; tip=am+rng.uniform(-.35,.35)*(a1-a0)
                D=lambda a,k: np.array([0,math.cos(a)*R*k,math.sin(a)*R*k]); c_=line(xe-s*.002); w0,w1=c_+D(a0,1.004),c_+D(a1,1.004); i0,i1=c_+D(a0,.77),c_+D(a1,.77); h=.58; mid=D(am,1)/R
                T0=c_+ax*l*h+D(a0+(tip-a0)*.45,1)+mid*sp*.35; T1=c_+ax*l*h+D(a1+(tip-a1)*.45,1)+mid*sp*.35; TT=c_+ax*l+D(tip,.93)+mid*sp; o=mid
                sk=tone(first+(len(inside) if s>0 else 0))
                def tri(V_,F_,cl,nn,vv): V_=np.array(V_); F_=np.array(F_); w=np.cross(V_[F_[0,1]]-V_[F_[0,0]],V_[F_[0,2]]-V_[F_[0,0]]); add(V_,F_ if np.dot(w,nn)>0 else F_[:,::-1],np.column_stack([np.full(len(V_),am/6.283),vv]),np.outer(cl,[1,1,1])*sk if nn is o or np.dot(nn,o)>0 else np.outer(cl,[1.06,.98,.80]),np.tile(unit(nn),(len(V_),1)))
                vv=xe/.8+np.array([0,0,l*h,l*h,l])*s/.8; tri([w0,w1,T0,T1,TT],[[0,1,3],[0,3,2],[2,3,4]],[.9,.9,1.0,1.0,1.25],o,vv); tri([i0,i1,T0-mid*.0035,T1-mid*.0035,TT],[[0,1,3],[0,3,2],[2,3,4]],[.75,.75,1.05,1.05,1.3],-o,vv)
                if near:
                    for u0,u1,T_ in((w0,i0,T0),(w1,i1,T1)): sd=np.cross(ax,o)*(-1 if u0 is w0 else 1); sd=sd if np.dot(sd,(w0-w1) if u0 is w0 else (w1-w0))>0 else -sd; tri([u0,u1,T_],[[0,1,2]],[.95,.8,1.15],sd,vv[[0,1,2]])
            if near: # cracks running back along the culm
                for q in range(5):
                    a=rng.uniform(.1,3.0) if q<4 else 4; l=rng.uniform(.07,.24); xs=np.linspace(0,l,4); w=np.array([.0022,.0017,.0011,.0001]); aa=a+rng.normal(0,.02,4); pts=[]
                    for sd in(-1,1): pts+= [line(xe-s*x_)+np.array([0,math.cos(b_+sd*w_/R),math.sin(b_+sd*w_/R)])*(rad(xe-s*x_)*1.006*(1+.012*math.cos(2*b_+seed))+.0007) for x_,b_,w_ in zip(xs,aa,w)]
                    pts=np.array(pts); f=np.array([[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6]]); nn=np.tile([0,math.cos(a),math.sin(a)],(8,1)); wv=np.cross(pts[1]-pts[0],pts[5]-pts[0]); add(pts,f if np.dot(wv,nn[0])>0 else f[:,::-1],np.full((8,2),.1),np.tile([.16,.12,.09],(8,1)),nn)
    if near: # where the twigs were: two cut stubs side by side at every other node, on alternate sides
        for i,n_ in inside:
            for a,rr,l in(((.80 if i%2 else 2.05),.0060,.010),((.80 if i%2 else 2.05)+.42,.0045,.007)):
                o=np.array([.38,math.cos(a),math.sin(a)]); o=unit(o); b=line(n_+.007)+np.array([0,math.cos(a),math.sin(a)])*(rad(n_)*.96); v,f,uv,c=tube([b,b+o*l],[rr*1.15,rr*.95],2,5); nn=unit(v-np.repeat([b,b+o*l],6,0)); add(v,f,uv*[.4,.5],c*tone(i+1)*.88,nn); q=np.vstack([v[-6:-1],b+o*l*1.02]); f=np.array([[j,(j+1)%5,5] for j in range(5)]); w=np.cross(q[1]-q[0],q[5]-q[0]); add(q,f if np.dot(w,o)>0 else f[:,::-1],np.full((6,2),.1),np.vstack([np.tile([1.25,1.18,1.0],(5,1)),[.7,.6,.45]]),np.tile(o,(6,1)))
def build(o):
    for lod in('near','mid','far','shadow'):
        o.shape('cut',lod); b=Bag(); pole(b,-L/2,L/2,lod); b.out('mast_'+lod,'bamboo',smooth=180)
        o.shape('broken',lod); b=Bag(); pole(b,-L/2,BREAK,lod,b1=True); b2=Bag(); pole(b2,BREAK,L/2,lod,b0=True,seed=1)
        # the top piece fallen a little apart and turned, as today
        c,s=math.cos(.45),math.sin(.45); R=np.array([[c,s,0],[-s,c,0],[0,0,1.]])
        k=0
        for v,f,uv,cc,nr in zip(b2.v,b2.f,b2.uv,b2.c,b2.nr): b.add((v-[BREAK,0,0])@R.T+[.33,-.12,0],f-k,uv,cc,nr@R.T); k+=len(v)
        b.out('mast_'+lod,'bamboo',smooth=180)
