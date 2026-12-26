# A hank of coir: a dozen locks, each a flattened tapering twist of fibre, and loose fibres over and out of them. Wet: dark, drawn close, the ends clumped to points. Dry: pale, springy, the ends standing apart.
from helpers import *
WET,DRY=np.array([.29,.34,.50]),np.array([1.04,1.32,1.78])
LH=.440   # how long a hung hank is, end to end over the pole
def runs(st,s0,s1,n):
    """n places along the hank, close together where it bends over the pole"""
    s=np.linspace(s0,s1,n)
    if 'hung' in st and s0<-.03 and s1>.03: q=5 if n>=9 else 3; b=np.array([-.034,-.018,0,.018,.034]) if q==5 else np.array([-.03,0,.03]); l=(n-q)//2; s=np.concatenate([np.linspace(s0,b[0],l+1)[:-1],b,np.linspace(b[-1],s1,n-q-l+1)[1:]])
    return s
def place(st,s,a,h,ph,wv,e):
    """a point of the hank: s along it (m, from the middle), a across, h out from what it lies on; e: 0 in the middle, 1 at an end"""
    dry='dry' in st
    if 'hung' not in st:
        w=(.0055+.004*wv) if dry else .0012; sp=1+(1.35*e**2.2 if dry else .22*e*e); y=a*sp+np.cos(s*19+ph)*w*(.4+e); z=np.maximum(.0035,h*(1+.30*e*e if dry else 1-.62*e*e)+np.sin(s*24+ph)*w*(.5+.8*e)); return np.stack([s,y,z],-1)
    w=(.004+.004*wv) if dry else .0010; rp=.0215+h; arc=math.pi*.0215/2; down=np.maximum(np.abs(s)-arc,0); th=np.clip(s/arc,-1,1)*math.pi/2; H=down/.185; splay=(.010+.052*wv)*H**1.8 if dry else .0035*H*H-.004*H
    x=a*(1+(.75 if dry else .15)*H**1.6)+np.sin(H*8+ph)*w; r_=rp*np.where(down>0,1+0*H,1)+np.where(down>0,splay+np.cos(H*6+ph)*w,0); return np.stack([x,np.sin(th)*r_*-1,np.cos(th)*rp*(down<=0)-down],-1)
def out_(st,P,s):
    """which way is outward there"""
    if 'hung' not in st: return np.tile([0,0,1.],(len(P),1))
    arc=math.pi*.0215/2; th=np.clip(s/arc,-1,1)*math.pi/2; return np.stack([0*th,-np.sin(th),np.cos(th)],-1)
def lock(bag,st,a,h,s0,s1,w,t_,rows,seg,rng,col,twist):
    """one lock: a flattened twist, thinning to a wisp at both ends"""
    s=runs(st,s0,s1,rows); u=(s-s0)/(s1-s0); e=np.abs(s)/(.205 if 'hung' not in st else LH/2); ph=rng.random()*6.28; wv=rng.random(); C=place(st,s,a,h,ph,wv,np.clip(e,0,1)); D=unit(np.gradient(C,axis=0)); N=out_(st,C,s); S=unit(np.cross(D,N)); N=np.cross(S,D)
    k=np.interp(u,[0,.10,.30,.70,.90,1],[.05,.55,1,1,.55,.05]); th=np.linspace(0,2*np.pi,seg+1); tw=twist*(u-.5)[:,None]; ca,sa=np.cos(th)[None],np.sin(th)[None]; lump=1+.16*np.array([[nz(q*31+ph,math.cos(b)*1.5+ph,math.sin(b)*1.5) for b in th] for q in s]); X=ca*w*k[:,None]*lump; Y=sa*t_*k[:,None]*lump; roll=np.sin(tw*3+ph)*.35; X,Y=X*np.cos(roll)-Y*np.sin(roll),X*np.sin(roll)+Y*np.cos(roll)
    v=C[:,None]+S[:,None]*X[...,None]+N[:,None]*Y[...,None]; 
    if 'hung' not in st: v[...,2]=np.maximum(v[...,2],.0012)
    nn=S[:,None]*(ca*t_)[...,None]+N[:,None]*(sa*w)[...,None]; nn=unit(nn); under=np.clip(.62+.42*sa,.3,1.05)
    tn=np.array([[nz(q*18,b*2.1+ph,3) for b in th] for q in s]); c=(under*(1+.32*tn)*np.interp(u,[0,.2,.8,1],[1.15,1,1,1.15])[:,None])[...,None]*col
    uv=np.stack([np.tile(th/6.283*w*4.2/.13+ph,(rows,1))+tw*.12,np.repeat((s/.17+ph)[:,None],seg+1,1)],-1); i,j=np.meshgrid(np.arange(rows-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); f=np.stack([g,g+1,g+seg+2,g+seg+1],1); V_=v.reshape(-1,3); q=rows//2-1; o=q*seg+seg//4; wv_=np.cross(V_[f[o,1]]-V_[f[o,0]],V_[f[o,3]]-V_[f[o,0]]); bag.add(V_,f if np.dot(wv_,nn.reshape(-1,3)[f[o,0]])>0 else f[:,::-1],uv.reshape(-1,2),c.reshape(-1,3),nn.reshape(-1,3))
def fibre(bag,st,a,h,s0,s1,w,m,rng,col,free=0.):
    """one loose fibre on the hank, seen as a sliver of ribbon; free: how far its ends spring away"""
    s=runs(st,s0,s1,m); u=(s-s0)/(s1-s0); e=np.clip(np.abs(s)/(.205 if 'hung' not in st else LH/2),0,1); ph=rng.random()*6.28; C=place(st,s,a,h,ph,rng.random(),e); D=unit(np.gradient(C,axis=0)); N=out_(st,C,s); S=unit(np.cross(D,N)); f_=free*np.abs(u-.5)**2*4; C=C+S*(f_*rng.normal(0,1))[:,None]+N*(np.abs(f_)*rng.uniform(-.1,.8))[:,None]
    if 'hung' not in st: C[:,2]=np.maximum(C[:,2],.0015)
    k=np.interp(u,[0,.15,.8,1],[.35,1,1,.1])*w; al=rng.uniform(-.9,.9); S2=S*math.cos(al)+N*math.sin(al); i=np.arange(m-1); v=np.concatenate([C-S2*k[:,None],C+S2*k[:,None]]); nn=unit(np.concatenate([N,N])+.35*np.concatenate([-S,S])); f=np.stack([i,i+m,i+m+1,i+1],1); wv=np.cross(v[f[0,1]]-v[f[0,0]],v[f[0,3]]-v[f[0,0]]); q=rng.uniform(.70,1.35); r0=rng.random(2); bag.add(v,f if np.dot(wv,nn[0])>0 else f[:,::-1],np.concatenate([np.column_stack([u*0+r0[0],s/.17+r0[1]]),np.column_stack([u*0+r0[0]+.02,s/.17+r0[1]])]),np.outer(np.tile(np.interp(u,[0,.5,1],[1.1,1,1.2]),2)*q,col),nn)
def slab(bag,st,lod):
    """the hank from far away: one sheet with ragged ends; hung, its two edges closed"""
    dry='dry' in st; hung='hung' in st; col=(DRY if dry else WET)*(.80 if dry else .92); HL=LH/2 if hung else .207; half=(.037 if dry else .032) if hung else (.042 if dry else .043); hi=(.012 if hung else .040) if dry else (.009 if hung else .022); far=lod=='far'; nc=5 if far else 4; a=np.linspace(-half,half,nc)
    sm=np.array([-1,-.62,-.17,0,.17,.62,1.]) if hung else np.array([-1,-.62,0,.62,1.]); P=[]; Nn=[]
    if not far: sm=np.array([-1,-.17,.17,1.]) if hung else np.array([-1,-.4,.4,1.])
    for j,x in enumerate(a):
        k=np.where(np.abs(sm)==1,(1.0 if j%2==0 else .80) if j not in(0,nc-1) or True else .9,1); s=sm*k*HL; h=hi*(1-.75*(x/half)**2); C=place(st,s,np.full(len(s),x),np.full(len(s),h),0.,.6,np.abs(sm)); P.append(C); Nn.append(unit(out_(st,C,s)+np.array([.9*x/half,0,0] if hung else [0,.9*x/half,0]))+0)
    P=np.array(P); Nn=np.array(Nn); r_=len(sm); i,j=np.meshgrid(np.arange(nc-1),np.arange(r_-1),indexing='ij'); g=(i*r_+j).ravel(); f=np.stack([g,g+r_,g+r_+1,g+1],1); v=P.reshape(-1,3); n=Nn.reshape(-1,3); q=len(f)//2; w=np.cross(v[f[q,1]]-v[f[q,0]],v[f[q,3]]-v[f[q,0]]); f=f if np.dot(w,n[f[q,0]])>0 else f[:,::-1]; sh=(.86+.26*(np.arange(nc)%2))[:,None]*np.interp(sm,[-1,0,1],[1.1,1,1.1]); bag.add(v,f,np.column_stack([np.repeat(a/.13,r_),np.tile(sm*HL/.17,nc)]),sh.reshape(-1)[:,None]*col,n)
    if hung:
        for x,sg in((0,-1),(nc-1,1)):
            E=P[x]; m=r_//2; pairs=[(q,r_-1-q) for q in range(m)]; V_=np.array([E[q] for p_ in pairs for q in p_]); F=[]
            for q in range(len(pairs)-1): F+=[[2*q,2*q+1,2*q+3],[2*q,2*q+3,2*q+2]]
            F=np.array(F); w=np.cross(V_[F[0,1]]-V_[F[0,0]],V_[F[0,2]]-V_[F[0,0]]); bag.add(V_,F if w[0]*sg>0 else F[:,::-1],V_[:,1:]/.17,np.tile(col*.62,(len(V_),1)),np.tile([float(sg),0,0],(len(V_),1)))
def hank(bag,st,lod):
    if lod in('far','shadow'): return slab(bag,st,lod)
    dry='dry' in st; hung='hung' in st; rng=np.random.default_rng(dict(zip(('wet','dry','wet-hung','dry-hung'),(3,4,5,6)))[st]); near=lod=='near'; col=DRY if dry else WET
    n=dict(near=12 if hung else 19 if dry else 15,mid=7,far=3 if not hung else 2,shadow=2 if not hung else 1)[lod]; rows=dict(near=11 if hung else 9,mid=5,far=5 if hung else 4,shadow=5 if hung else 4)[lod]; seg=dict(near=4 if dry and not hung else 5,mid=4,far=3,shadow=3)[lod]; big=dict(near=1,mid=1.45,far=2.3,shadow=2.6)[lod]
    HL=LH/2 if hung else .207; half=(.033 if dry else .028) if hung else (.040 if dry else .038); hi=(.012 if hung else .040) if dry else (.009 if hung else .021)
    for k in range(n): # a lens: low ones wide apart, the rest heaped over the middle
        f=(k+.5)/n; lay=0 if f<.5 else 1 if f<.82 else 2; m0=sum(1 for q in range(n) if (0 if (q+.5)/n<.5 else 1 if (q+.5)/n<.82 else 2)==lay); i0=k-sum(1 for q in range(k) if (0 if (q+.5)/n<.5 else 1 if (q+.5)/n<.82 else 2)!=lay); a=((i0+.5)/m0*2-1)*half*[1,.66,.30][lay]+rng.normal(0,.002); h=hi*[.16,.50,.80][lay] if not hung else hi*[.05,.45,.85][lay]
        s0=-HL*rng.uniform(.80,1.0) if k else -HL; s1=HL*rng.uniform(.80,1.0) if k!=1%n else HL; lock(bag,st,a,h,s0,s1,((.0052 if near and not hung else .0088) if dry else .0098)*rng.uniform(.8,1.2)*big,((.0034 if near and not hung else .0055) if dry else .0038)*rng.uniform(.8,1.2)*(1 if near else 1.25),rows,seg,rng,col*rng.uniform(.80,1.16)*(1+(rng.random()-.5)*np.array([.10,0,-.16])),rng.uniform(-3,3))
    if lod in('far','shadow'): return
    if near:
        cap=2470; k=0
        while bag.tris()<cap:
            r_=rng.random(); a=rng.uniform(-1.05,1.05)*half; top=1-(a/half)**2*.7; h=hi*(top*1.02+.10)+(.004*rng.random() if dry else .0012); c=col*(1.20 if dry else 1.30)
            if k%3==0 or dry and k%3==1: L=rng.uniform(.5,.95)*HL*2 if not dry else rng.uniform(.35,.95)*HL*2; s0=rng.uniform(-HL,HL-L); fibre(bag,st,a,h,s0,s0+L,.0010 if dry else .0010,9 if hung else 5 if dry else 7,rng,c,free=.007 if dry else .002)
            else: # ends: short ones out of the wisps
                sg=1 if rng.random()<.5 else -1; L=rng.uniform(.05,.12); e1=HL*rng.uniform(.86,1.0); fibre(bag,st,a*1.05,h*(.3+.7*rng.random()),sg*(e1-L),sg*e1,.0007 if dry else .0009,4,rng,c,free=.013 if dry else .003)
            k+=1
    else:
        for k in range(12):
            sg=1 if k%2 else -1; a=((k+.5)/12*2-1)*half; fibre(bag,st,a,hi*.45,sg*HL*.40,sg*HL,.0021,4 if dry else 3,rng,col*1.1,free=.016 if dry else .002)
def build(o):
    for st in o.states:
        for lod in('near','mid','far','shadow'): o.shape(st,lod); b=Bag(); hank(b,st,lod); b.out(st+'_'+lod,'husk',smooth=180)
    # the spread of the lying ones to today's box; the hung ones stay where the pole is, only their width is set
    for st in o.states:
        F=o.frozen(st)
        for lod in('near','mid','far','shadow'):
            a,c=o.bounds(st,lod); A=np.eye(4)
            for i,j,s in((0,0,1),(2,1,-1)):
                if 'hung' in st and i==2: continue
                lo,hi=F['min'][i],F['max'][i]; k=(hi-lo)/(c[i]-a[i]); k=np.clip(k,.8,1.25); A[j,j]=k; A[j,3]=s*((lo+hi)/2-(a[i]+c[i])/2*k)
            o.move(st,lod,Matrix(A.tolist()))
