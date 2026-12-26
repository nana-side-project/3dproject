# アダン: a short grey trunk with leaf-scar rings on stilt roots, forking; each fork ends in a screw of keeled, arching blades in three winding rows,
# the old ones folded over and hanging, brown dead ones under them, and one fruit.
from helpers import *
def blade(bag,o,d,up,L,W,segs,rng,col,tint,droop=.5,fold=.30,snap=None,flat=False,rank=0.,ph=None,v0=0.,twist=0.,floor=.012,base=(1.15,1.12,.95),profile=None):
    """one long leaf from o: V in section (flat: a ribbon), arching under its weight; snap=(where, how much): the bend of an old leaf that has folded over"""
    d=unit(d); up=unit(up-d*np.dot(up,d)); C=[np.array(o,float)]; D=[d]; U=[up]; t=np.linspace(0,1,segs+1)
    if segs>=4: t=np.array([0,.20,.42,.64,.84,1] if segs==5 else [0,.25,.5,.75,1])
    fs=-1
    if snap: # two rows close together carry the fold, so it bends and does not break
        w_=.080; t=np.array([0,snap[0]*.55,snap[0]-w_,snap[0]+w_,snap[0]+(1-snap[0])*.5,1]) if segs==5 else np.array([0,snap[0]*.5,snap[0]-w_,snap[0]+w_,1]) if segs==4 else np.array([0,snap[0]-w_,snap[0]+w_,1]) if segs==3 else np.array([0,snap[0],1]); fs=segs-(3 if segs==5 else 2)
    for s in range(segs):
        dt=t[s+1]-t[s]; C.append(C[-1]+d*L*dt); tm=t[s+1]; k=droop*(t[min(s+2,segs)]-t[s])*.5*(.35+1.5*tm); a=k*max(math.hypot(d[0],d[1]),.15)
        if snap: a+=snap[1]*(.5 if s in(fs-1,fs) and segs>2 else 1. if segs==2 and s==0 else 0)
        ax=np.cross(d,[0,0,-1.]); ax=ax if np.linalg.norm(ax)>1e-3 else np.cross(d,up); R=np.array(Matrix.Rotation(a,3,Vector(ax))); d0=d; d=unit(R@d); m=unit(d0+d) if s<segs-1 else d0; up0=up; up=unit(R@up); D.append(m); U.append(unit(up0+up))
        if C[-1][2]<floor: C[-1][2]=floor; d=unit(d*[1,1,.05])
    C,D,U=map(np.array,(C,D,U)); S=np.cross(D,U)
    if twist: S,U=[S*np.cos(twist*t)[:,None]+U*np.sin(twist*t)[:,None],U*np.cos(twist*t)[:,None]-S*np.sin(twist*t)[:,None]]
    w=W*.5*(np.interp(t,[0,.12,.45,.8,1],[1.25,1.,.98,.62,.03]) if profile is None else profile(t)); f=fold*np.interp(t,[0,.15,.7,1],[1.3,1.,.8,.5]); ph=rng.random() if ph is None else ph
    sh=np.interp(t,[0,.10,.25,1],[.62,.85,1,1.04]); cc=np.outer(sh,tint)*(1+np.outer(np.interp(t,[0,.10,.2],[1,.4,0]),np.array(base)-1)); vv=v0+(1-v0)*t; sw=np.stack([t**1.4*.9,np.full(segs+1,ph),np.zeros(segs+1),np.full(segs+1,rank)],1); mu=(col+.5)/4; e=.47/4
    if flat:
        P=np.concatenate([C-S*w[:,None],C+S*w[:,None]]); N=np.concatenate([unit(U-S*.25),unit(U+S*.25)]); n=segs+1; i=np.arange(segs-1); F=[[a,a+n,a+n+1] for a in i]+[[a,a+n+1,a+1] for a in i]+[[segs-1,n+segs-1,segs]]
        uv=np.concatenate([np.stack([np.full(n,mu-e),vv],1),np.stack([np.full(n,mu+e),vv],1)]); bag.add(P,np.array(F),uv,np.tile(cc,(2,1)),N,np.tile(sw,(2,1))); return C
    h=(w*f)[:,None]*U; n=segs+1; P=np.concatenate([C-S*w[:,None]+h*1.6,C,C,C+S*w[:,None]+h*1.6]); g=.62; N=np.concatenate([unit(U+S*g*.7),unit(U+S*g),unit(U-S*g),unit(U-S*g*.7)]); F=[]
    for a in range(segs-1): F+=[[a,a+n,a+n+1],[a,a+n+1,a+1],[a+2*n,a+3*n,a+3*n+1],[a+2*n,a+3*n+1,a+2*n+1]]
    F+=[[segs-1,n+segs-1,n+segs],[2*n+segs-1,3*n+segs-1,2*n+segs]]
    uv=np.concatenate([np.stack([np.full(n,mu+q*e),vv],1) for q in(-1,0,0,1)]); bag.add(P,np.array(F),uv,np.concatenate([cc*.96,cc*1.05,cc*1.05,cc*.96]),N,np.tile(sw,(4,1))); return C
def spike(bag,o,d,up,L,W,drop,col,tint,rank):
    """a leaf far away: broad where it leaves the head, one triangle, or two where it hangs over"""
    d=unit(d); S=unit(np.cross(d,up)); u1=unit(np.cross(S,d)); q=(col+.5)/4; l,r=o-S*W/2,o+S*W/2; k=lambda t: [t,rank,0,rank]
    if drop<.45: bag.add([l,r,o+d*L+[0,0,-drop*L*.5]],[[0,1,2]],[[q-.06,.08],[q+.06,.08],[q,.97]],np.outer([.8,.8,1.05],tint),np.array([u1,u1,u1]),np.array([k(0),k(0),k(.9)])); return
    m=o+d*L*.52; b=o+d*L*.28; T=m+unit(d+[0,0,-drop])*L*.44; T[2]=max(T[2],.03); u2=unit(np.cross(S,T-b)); bag.add([l,r,m,b-S*W*.30,m+S*W*.22,T],[[0,1,2],[3,4,5]],[[q-.06,.08],[q+.06,.08],[q,.6],[q-.06,.4],[q+.06,.5],[q,.97]],np.outer([.8,.8,1.02,.95,1,1.05],tint),unit([u1,u1,u1+u2,u2,u2,u2]),np.array([k(0),k(0),k(.4),k(.3),k(.4),k(.9)]))
# ---- the tree's own lines, shared by every level and state
TOP=V(.05,0,.42)
# crown tips: branch (through these points) and the head's axis
HEADS=[([TOP,(.14,.03,.500),(.31,.07,.565)],(.62,.18,.80)),
       ([TOP,(.02,.10,.50),(-.04,.27,.560)],(-.14,.62,.80)),
       ([TOP,(.00,-.05,.50),(-.16,-.17,.580)],(-.42,-.48,.85)),
       ([TOP,(.055,.005,.53),(.075,.02,.655)],(.10,.02,1.)),
       ([(.002,-.055,.503),(.05,-.15,.535),(.11,-.28,.545)],(.25,-.66,.75))]
ROOTS=[(20,.155,.23),(68,.17,.17),(118,.135,.25),(163,.18,.20),(214,.15,.15),(262,.175,.24),(306,.14,.18),(342,.19,.12)]
def rings(L,rows,seed):
    """leaf scars: every other row of the tube is a groove, each step a little different"""
    r_=np.random.default_rng(seed).uniform(.5,1.4,rows)
    def f(th,s,R,p): i=int(round(s/L*(rows-1))); up=i%2; k=r_[min(i,rows-1)]; return R*((.055 if up else -.085)*k+.05*nz(p[0]*30+seed,p[1]*30,p[2]*18)),(1.04 if up else .60)+.20*nz(p[0]*22,p[1]*22,p[2]*40)
    return f
def length(P): return float(np.linalg.norm(np.diff(catmull(np.asarray(P,float),200),axis=0),axis=1).sum())
def wood(bag,lod):
    n_,s_=dict(near=(22,9),mid=(3,5),far=(2,3),shadow=(2,3))[lod]; near=lod=='near'; grey=np.array([.80,.74,.64])
    T0=[(0,0,-.004),(0,0,.05),(0,0,.12),TOP]; v,f,uv,c=tube(T0,[.016,.028,.035,.028],n_,s_,uvs=(.25,.30),disp=rings(length(T0),n_,1) if near else None); bag.add(v,f,uv*[.35,1.2],c*grey*(1 if near else .8))
    for i,(P,_) in enumerate(HEADS):
        if lod in('far','shadow') and i>2: continue
        P=[np.array(P[0])+(np.array([-.004,0,-.02]) if i<4 else 0)]+[np.array(q,float) for q in P[1:]]; v,f,uv,c=tube(P,[.026,.021,.020] if i<4 else [.018,.018,.019],dict(near=11,mid=3,far=2,shadow=2)[lod],dict(near=7,mid=4,far=3,shadow=3)[lod],uvs=(.25,.30),disp=rings(length(P),11,i+2) if near else None); bag.add(v,f,uv*[.35,1.2],c*grey*(1 if near else .8))
    for i,(a,r,h) in enumerate(ROOTS):
        if lod in('far','shadow') and i not in(0,3,6): continue
        a=math.radians(a); u=V(math.cos(a),math.sin(a),0); foot=u*r+[0,0,-.005]; q=V(*np.interp(h,[.12,.42],[0,.05])*V(1,0,0)); P=[q+u*.002+[0,0,h+.012],q+u*.055+[0,0,h-.035],u*(r*.80)+[0,0,h*.42],foot]; k=np.array([.86,.72,.56])*(.85+.3*((i*7)%5)/5)
        v,f,uv,c=tube(P,[.0155,.0112,.0098,.0125],dict(near=8,mid=3,far=2,shadow=2)[lod],dict(near=6,mid=3,far=3,shadow=3)[lod],uvs=(.12,.4)); g=np.clip(v[:,2]/.05,.45,1)[:,None]; bag.add(v,f,uv[:,::-1],c*k*g)
    if near:   # the fruit's stalk; two young ones that have not come down yet, pale at the tip
        v,f,uv,c=tube([(.25,-.02,.545),(.25,-.10,.55),(.235,-.135,.50)],[.007]*3,4,4,uvs=(.12,.4)); bag.add(v,f,uv[:,::-1],c*[.75,.8,.45])
        for a,h,l in((190,.33,.13),(40,.36,.10)):
            a=math.radians(a); u=V(math.cos(a),math.sin(a),0); q=V((h-.12)/.30*.05,0,h); P=[q+u*.002,q+u*.055-[0,0,l*.35],q+u*.075-[0,0,l]]; v,f,uv,c=tube(P,[.0085,.0085,.0088],5,6,uvs=(.12,.4)); bag.add(v,f,uv[:,::-1],c*np.interp(v[:,2],[q[2]-l,q[2]-l+.03],[1.35,.85])[:,None]*np.array([.95,.78,.58])); bag.add(np.vstack([v[-7:-1],P[-1]-V(0,0,.020)]),[[i,(i+1)%6,6] for i in range(6)],np.zeros((7,2))+.3,np.full((7,3),1.3)*[.95,.78,.58])
def head(bag,h,lod,cut,rng):
    P,ax=HEADS[h]; tip=np.array(P[-1],float); ax=unit(ax); t1=unit(np.cross(ax,[.3,.9,.1])); t2=np.cross(ax,t1); near=lod=='near'
    N=dict(near=30,mid=22,far=13,shadow=13)[lod]; low=lod in('far','shadow'); seg=dict(near=5,mid=3,far=2,shadow=2)[lod]; wk=dict(near=1,mid=1.25,far=2.5,shadow=2.3)[lod]; size=[1.0,.98,1.0,.93,.90][h]
    for j in range(N):
        f=(j+.5)/N; a=j*math.radians(120+7.5*30/N if not low else 137.5)+h*1.7+rng.normal(0,.07); el=-.16+1.52*f**1.25+rng.normal(0,.05); s=t1*math.cos(a)+t2*math.sin(a); d=s*math.cos(el)+ax*math.sin(el); up=ax*math.cos(el)-s*math.sin(el)
        L=size*np.interp(f,[0,.3,.65,1],np.array([.45,.56,.48,.27]))*rng.uniform(.92,1.07); W=np.interp(f,[0,.7,1],[.044,.040,.026])*wk; o=tip+ax*(-.045+.085*f)+s*.014*(1-f*.6); grown=f<.70
        if grown and (cut=='stripped' or cut=='thinned' and j%2==0):
            if near: blade(bag,o,d,up,.05*rng.uniform(.7,1.3),W*1.1,2,rng,3,np.array([.62,.72,.84])*rng.uniform(.7,1.15),.5,.45,profile=lambda t:np.interp(t,[0,.5,1],[1.1,.85,.40]),rank=.02)
            elif lod=='mid': blade(bag,o,d,up,.05,W,2,rng,3,np.array([.60,.70,.82]),.4,flat=True,profile=lambda t:np.interp(t,[0,1],[1.2,.8]))
            continue
        old=f<.13; c=3 if old and rng.random()<.35 else 1 if rng.random()<.42 else 0; c=2 if f>.80 else c; q=rng.uniform(.86,1.14)*(.88+.20*f); tint=np.array([1.02,1,.92])*q
        if c==2: tint=np.array([.86,.92,1.0])*q
        if c==3: tint=np.array([.95,1.15,1.15])*q
        if low: spike(bag,o-d*.02,d,up,L*1.02,W,np.interp(f,[0,.40,.45,1],[2.2,1.2,.4,.05]),c,tint,(j*.618+h*.21)%1); continue
        sn=(rng.uniform(.42,.72),rng.uniform(.5,1.1)) if f<.62 and rng.random()<.40 else None
        blade(bag,o,d,up,L*(.88 if sn else 1),W,seg if f<.7 or not near else 3,rng,c,tint,droop=np.interp(f,[0,.5,1],[.75,.85,.28])*rng.uniform(.8,1.25),snap=sn,flat=not near,rank=(j*.618+h*.21)%1,twist=rng.normal(0,.25))
    # the dead ones, folded down along the branch
    for j in range(dict(near=8,mid=5,far=2,shadow=1)[lod]):
        a=j*2.4+h; s=t1*math.cos(a)+t2*math.sin(a); d=unit(s*.75-ax*.35+[0,0,-.25]); L=rng.uniform(.24,.36)*size; q=rng.uniform(.62,1.05)
        if low: spike(bag,tip-ax*.05,unit(d+[0,0,-1.6]),ax+s,L*.95,.085,.1,3,np.array([.70,.92,1.30])*q*.8,.05); continue
        blade(bag,tip-ax*rng.uniform(.04,.075)+s*.014,d,ax+s*.5,L,.034*wk,dict(near=4,mid=2,far=2,shadow=2)[lod],rng,3,np.array([.70,.92,1.30])*q,droop=2.1,fold=.45,flat=not near,rank=.05,base=(.9,.9,.9),twist=rng.normal(0,.7))
def fruit(bag,at,r,lod):
    """a head of keys, green going orange, hanging on its stalk"""
    n,m=(8,12) if lod=='near' else (4,6); vs=[];cs=[];F=[]
    rng=np.random.default_rng(4); bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1 if lod=='near' else 1,radius=1); v=np.array([q.co[:] for q in bm.verts]); f=np.array([[q.index for q in p.verts] for p in bm.faces]); bm.free()
    if lod!='near': bag.add(v*r*[1,1,1.12]+at,f,np.tile([[.62,.4]],(len(v),1)),np.tile([[1.6,.74,.24]],(len(v),1)),v); return
    # each key: a low six-sided knob on an even spiral
    n=42; g=np.arange(n)+.5; z=1-2*g/n; p=g*2.39996; h=np.sqrt(1-z*z); D=np.stack([np.cos(p)*h,np.sin(p)*h,z],1)
    for d in D:
        G=np.array(frame(d,d))[:3,:3]; t=np.linspace(0,2*np.pi,5,endpoint=False)+rng.random(); rim=d*.79+(G[:,0]*np.cos(t)[:,None]+G[:,1]*np.sin(t)[:,None])*.42; q=rng.uniform(.8,1.15); w=np.clip(.5-d[2]*.5+rng.normal(0,.15),0,1); cl=np.array([1.15,1.0,.55])*(1-w)+np.array([2.1,.68,.13])*w
        V_=np.vstack([rim,d*1.10+rng.normal(0,.01,3)]); bag.add(V_*r*[1,1,1.12]+at,[[i,(i+1)%5,5] for i in range(5)],np.tile([[.62,.45]],(6,1)),np.vstack([np.tile(cl*.42,(5,1)),cl*1.12])*q,unit(np.vstack([rim-d*.45,d])))
def side(o,state,lod,K):
    """to the frozen box by the leaves alone: the trunk's line stays where the crabs know it"""
    bpy.context.view_layer.update()
    for q in o.meshes(state,lod):
        c=np.empty(len(q.data.vertices)*3,np.float32); q.data.vertices.foreach_get('co',c); c=c.reshape(-1,3)
        for a in range(3):
            lo,hi,p0,p1=K[a]; x=c[:,a]; c[:,a]=np.where(x>p1,p1+(x-p1)*hi,np.where(x<p0,p0+(x-p0)*lo,x))
        q.data.vertices.foreach_set('co',c.ravel()); q.data.update()
def build(o):
    mn,mx=o.frozen('full')['min'],o.frozen('full')['max']; want=[(mn[0],mx[0]),(-mx[2],-mn[2]),(None,mx[1])]
    for lod in('near','mid','far','shadow'):
        K=None
        for st in o.states:
            o.shape(st,lod); lb,wd=Bag(),Bag(); wood(wd,lod)
            for h in range(5): head(lb,h,lod,None if st=='full' else st,np.random.default_rng(100+h))
            if lod in('near','mid'): fruit(lb,V(.235,-.135,.455),.052,lod)
            wd.out('wood_'+lod,'drift',smooth=180); lb.out('leaves_'+lod,'pand',smooth=180)
            if K is None:
                p=np.concatenate([np.array([v.co[:] for v in q.data.vertices]) for q in o.meshes(st,lod)]); lo,hi=p.min(0),p.max(0); K=[]
                for a,(w0,w1) in enumerate(want): p0,p1=(-.20,.20) if a<2 else (0,.60); K.append((1 if w0 is None else (w0-p0)/(lo[a]-p0),(w1-p1)/(hi[a]-p1),p0,p1))
                0 and print(lod,'box',lo.round(3),hi.round(3),'stretch',np.round([k[:2] for k in K],2))
            side(o,st,lod,K)
