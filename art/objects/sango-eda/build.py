import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from reef import *
from mathutils.geometry import delaunay_2d_cdt as delaunay
mats.extra('polyp',d='sango-eda/polyp_d.png',n='sango-eda/polyp_n.png',rough=.82,nstr=1.0,spec=.5,px=512,mul=(1.42,1.42,1.45))
# ---- growth: a list of branches, each P (points), r, t (aTip), w (how much it matters to the outline)
def limits(F,R):
    """how far a branch may reach at a height, inside today's box and outline (Blender axes)"""
    lo,hi=F['min'],F['max']; h=hi[1]-lo[1]; zc=lo[1]+h*(np.arange(6)+.5)/6; Rm=np.array([min(R[max(i-1,0)] if i else R[0],R[i],R[min(i+1,5)]) for i in range(6)])
    def ok(p,r=.014):
        q=math.hypot(p[0],p[1])+r
        return all(q<min(np.interp(p[2]+dz,zc,R),R[int(np.clip((p[2]+dz-lo[1])/h*6,0,5))])*.99 for dz in(-r,0,r)) and lo[0]+r<p[0]<hi[0]-r and -hi[2]+r<p[1]<-lo[2]-r and p[2]<hi[1]-r*1.3
    return ok
def grower(B,rng,ok,gap=(.135,.17),deep=3,up_=.16,ang_=(.75,1.1),far=.36,low=.16,side_up=0.):
    """grow(foot, direction, length, radius, aTip at the foot, depth, weight, parent, path): one branch and all that springs from it"""
    def grow(p,d,L,r,t0,depth,w,up=None,path=None,at=0):
        n=max(3,int(round(L/.055))+1); s=np.linspace(0,1,n); wob=rng.normal(0,1,3); P=[np.array(p,float)]; q=unit(d)
        if path is not None: P=[*path]; L=np.linalg.norm(np.diff(path,axis=0),axis=1).sum()
        else:
            step=L/(n-1)
            for i in range(1,n):
                q=unit(q+np.array([0,0,up_-.05*depth+(side_up if depth else 0)])*step/.10+wob*.035*math.sin(2.2*s[i]+depth)+rng.normal(0,.03,3)); x=P[-1]+q*step
                if not ok(x,r*.75+.006):   # at the edge of its room it bends up and in; where that is no way on, it ends
                    inn=-unit(np.array([x[0],x[1],0])); c=[unit(q*(1-g)+(inn*w1+np.array([0,0,1.-w1]))*g) for g in(.25,.45,.65) for w1 in(0,.35,.7)]; c=[g for g in c if ok(P[-1]+g*step,r*.75+.006)]
                    if not c: break
                    q=c[0]; x=P[-1]+q*step
                P.append(x)
        if len(P)<3: return
        L=L*(len(P)-1)/(n-1); n=len(P); s=np.linspace(0,1,n)
        P=np.array(P)
        if path is None:   # no elbows: a coral branch turns over its whole length
            for _ in range(5): P[1:-1]=(P[:-2]+P[1:-1]+P[2:])/3
        t=t0+(1-t0)*s; rr=r*(1-.34*s**1.15)*(1-.36*S(.66,1.,s)); B.append(dict(P=P,r=rr,t=t,w=w,depth=depth,up=up,at=at)); me=len(B)-1
        if depth>=deep or L<.12: return
        k=int(round(L/gap[0])) if depth==0 else int(round(L/gap[1])); a0=rng.uniform(0,6.28)
        for j in range(k):
            u=(j+1.0+rng.uniform(-.2,.2))/(k+.9); u=low+(.88-low)*u
            i=min(n-2,int(u*(n-1))); g=u*(n-1)-i; b=P[i]*(1-g)+P[i+1]*g; T_=unit(P[i+1]-P[i]); a=a0+j*2.4+rng.normal(0,.35); x=unit(np.cross(T_,[.3,.2,1.])); y=np.cross(T_,x); side=x*math.cos(a)+y*math.sin(a)
            if side[2]<-.35: side[2]*=-.6
            ang=rng.uniform(*ang_); l=L*(1-u)*rng.uniform(.75,1.05)+.055+.03*rng.random()
            grow(b,T_*math.cos(ang)+unit(side)*math.sin(ang),min(l,far),np.interp(u,s,rr)*.86,np.interp(u,s,t),depth+1,w*.62*l/L,me,None,u)
    return grow
def staghorn(seed,ok):
    """Acropora muricata: leaders that lean out from one foot, bend up to the light and throw off side branches at wide angles, each ending in one pale cup"""
    rng=np.random.default_rng(seed); B=[]; grow=grower(B,rng,ok,gap=(.105,.095),deep=2,up_=.16,ang_=(.70,1.05),far=.30,low=.16,side_up=.20)
    # where each leader ends: direction, height; as far out as today's outline lets it
    for a,z in((184,.50),(150,.72),(118,.47),(95,.80),(62,.56),(20,.66),(-12,.50),(-48,.75),(-80,.47),(-104,.79),(-140,.56),(172,.87),(30,.94),(-75,.88),(-20,.86),(70,.88)):
        a=math.radians(a+rng.uniform(-6,6)); u=np.array([math.cos(a),math.sin(a),0]); q=.80 if z<.85 else .25
        while not ok(u*q+[0,0,z],.012) and q>.05: q-=.01
        if z>.85: q*=rng.uniform(.45,.85)
        f=u*(.05+.07*rng.random())+[0,0,-.02]; e=u*q+np.array([0,0,z]); m=f*.35+e*.65-np.array([0,0,z*(.16 if z<.85 else .02)])+rng.normal(0,.035,3); L=np.linalg.norm(e-f)*1.05; n=max(5,int(round(L/.055))+1); g=np.linspace(0,1,n)[:,None]
        C=catmull([f,f*.72+m*.28+rng.normal(0,.012,3),m,e],n)
        for k in range(4):
            if k: C[1:-1]=(C[:-2]+2*C[1:-1]+C[2:])/4
            for i in range(1,n):
                while not ok(C[i],.030-.018*i/(n-1)) and np.hypot(*C[i][:2])>.03: C[i][:2]*=.985
        grow(f,e-f,L,.0275 if z<.85 else .029,0,0,1.,None,C)
    return B
def thicket(seed,ok):
    """a patch of a staghorn carpet: slender leaders side by side that fork low, cross and tangle, none taller than its neighbours by much"""
    rng=np.random.default_rng(seed); B=[]; grow=grower(B,rng,ok,gap=(.088,.085),deep=2,up_=.16,ang_=(.60,1.0),far=.27,low=.10,side_up=.22); n=34
    for i in range(n):
        r=.62*math.sqrt((i+.4)/n); a=i*2.39996+rng.uniform(-.2,.2); f=np.array([math.cos(a)*r,math.sin(a)*r,-.02]); o_=(.15+.75*(r/.62)**2)+rng.uniform(-.1,.2); d=unit(np.array([math.cos(a)*o_,math.sin(a)*o_,1])+rng.normal(0,.22,3)*[1,1,0]); grow(f,d,rng.uniform(.46,.66)*(1.1-.12*r),rng.uniform(.0170,.0215),0,0,1.)
    return B
def lattice(b,P,rim,low,foot_,cols,deep,tilt=.055,peak=.90,hollow=.40):
    """a cushion of fingers as the lighter levels draw it: one closed skin with a point where fingers end and a hollow between. P: inner ends (n,3); rim: ends round the edge by turns with the notches between them (2k,3); low: how many hollows; foot_: ring it stands on"""
    base,tip,dead=cols; n,k=len(P),len(rim); G=np.stack(np.meshgrid(np.linspace(-1,1,90),np.linspace(-1,1,90)),-1).reshape(-1,2); R_=np.hypot(rim[:,0],rim[:,1]).max(); A=np.arctan2(rim[:,1],rim[:,0]); o_=np.argsort(A); G=G[np.hypot(G[:,0],G[:,1])<np.interp(np.arctan2(G[:,1],G[:,0]),A[o_],np.hypot(rim[:,0],rim[:,1])[o_],period=2*np.pi)*.93]
    X=np.concatenate([P[:,:2],rim[:,:2]]); Q=[]
    for _ in range(low): d=np.min(np.linalg.norm(G[:,None]-X[None],axis=2),axis=1); q=G[d.argmax()]; Q.append(q); X=np.concatenate([X,[q]])   # each hollow as far as it can be from all there is
    Q=np.array(Q); Z=np.concatenate([P,rim]); w=1/(np.linalg.norm(Q[:,None]-Z[None,:,:2],axis=2)**3+1e-6); Q=np.c_[Q,(w*Z[:,2]).sum(1)/w.sum(1)*deep]
    v=np.concatenate([rim,P,Q]); vs,_,f,ov,_,_=delaunay([Vector(q[:2]) for q in v],[(i,(i+1)%k) for i in range(k)],[],1,1e-6); assert len(vs)==len(v); f=[tuple(ov[i][0] for i in t) for t in f]; f=[t if np.cross(v[t[1]]-v[t[0]],v[t[2]]-v[t[0]])[2]>0 else t[::-1] for t in f]
    m=len(foot_); F_=[(len(v)+i,math.atan2(q[1],q[0])) for i,q in enumerate(foot_)]; I=[(i,math.atan2(q[1],q[0])) for i,q in enumerate(rim)]; un=lambda L:[(i,a+(2*np.pi if a<L[0][1]-1e-6 else 0)) for i,a in L]; f+=[t[::-1] for t in zip_(un(F_),un(I))]
    r=np.random.default_rng(3); hi=np.r_[np.arange(k)%2==0,np.ones(n,bool),np.zeros(len(Q),bool)]; c=np.where(hi[:,None],mix(base,tip,peak)*r.uniform(.90,1.12,(len(v),1)),base*hollow); v=np.concatenate([v,foot_])
    b.add(v,f,np.stack([v[:,0]+v[:,2]*.5,v[:,1]-v[:,2]],1)/tilt,np.concatenate([c,np.tile(dead*.7,(m,1))]),np.r_[np.where(hi,1.,.60),np.full(m,.3)]); return b
def ends(seed,N,lod):
    """where the fingers of the cushion are and end: foot, end, radius, own dice"""
    o=[]
    for i in range(N):
        q=np.random.default_rng(seed*1000+i); u=(i+.5)/N; r=.468*u**.49; a=i*2.39996+q.normal(0,.011)/(r+.05); r*=1+q.normal(0,.02); x,y=r*math.cos(a),r*math.sin(a); o_=min(1,r/.468)**2.4; out=np.array([math.cos(a),math.sin(a),0])
        w=1+.05*math.sin(a*3+1)+.035*math.sin(a*5); z1=.318*(1-.60*o_)*(1-.10*(.5+.5*math.sin(x*13+1)*math.sin(y*12)))*q.uniform(.86,1.); lean=out*o_*1.25+q.normal(0,.13,3)*[1,1,0]; e=np.array([x*w,y*w,z1])+out*.012; h=math.hypot(*e[:2]); e[:2]*=min(1,.488/max(h,1e-6)); o.append((e,unit(lean+[0,0,1.]),o_,q))
    return o
def corymbose(b,seed,n,lod,cols):
    """Acropora digitifera: a low cushion on a short foot, its fingers rising side by side to one even dome, shorter and leaning out at the rim; each tapers to a blue growing end"""
    rng=np.random.default_rng(seed); base,tip,dead=cols
    if lod=='far':
        N,k,low,ft=7,6,9,6; P=np.array([e for e,_,_,_ in ends(seed,N,lod)]); P[:,:2]*=.78; a=np.arange(2*k)/(2*k)*2*np.pi+.1; hi=np.arange(2*k)%2==0; r=np.where(hi,.497,.40)*rng.uniform(.90,1.,2*k); rim=np.stack([np.cos(a)*r,np.sin(a)*r,np.where(hi,.150,.075)*rng.uniform(.85,1.15,2*k)],1)
        P[:,2]=.318*(1-.42*(np.hypot(P[:,0],P[:,1])/.47)**2.4)*rng.uniform(.88,1.,N); a=np.arange(ft)/ft*2*np.pi; return lattice(b,P,rim,low,np.stack([.36*np.cos(a),.36*np.sin(a),0*a],1),cols,.50,peak=.42,hollow=.55)
    seg={'near':20,'mid':9,'shadow':8}[lod]; rows={'near':3,'mid':2,'shadow':2}[lod]; top={'near':.155,'mid':.19,'shadow':.26}[lod]; v=[];c=[];t=[]
    for k in range(rows):   # the plate the fingers spring from
        q=k/rows; e=q*math.pi/2
        for j in range(seg): a=(j+.5*(k%2))/seg*2*np.pi; w=1+.05*math.sin(a*3+1)+.03*math.sin(a*7); r=.5*(.74 if lod=='near' else .80 if lod=='mid' else .94)*w*math.cos(e); v.append([r*math.cos(a),r*math.sin(a),top*math.sin(e)]); c.append(mix(dead*.7,base*.42,q)*(1 if lod=='near' else .5)); t.append(.3+.25*q)
    v.append([0,0,top*1.03]); c.append(base*(.42 if lod=='near' else .2)); t.append(.6); v=np.array(v); f=[q for k in range(rows-1) for j in range(seg) for q in(((k*seg+j,k*seg+(j+1)%seg,(k+1)*seg+(j if k%2==0 else (j+1)%seg)),(k*seg+(j+1)%seg if k%2==0 else k*seg+j,(k+1)*seg+(j+1)%seg,(k+1)*seg+j)) )]+[((rows-1)*seg+j,(rows-1)*seg+(j+1)%seg,rows*seg) for j in range(seg)]
    b.add(v,f,(v[:,:2]*(1+1.2*(1-v[:,2:]/top)))/.055,np.array(c),t)
    if lod=='shadow': return b
    if lod=='mid':   # each finger a spike, so stout at its foot that neighbours touch
        for e,d,o_,q in ends(seed,96,lod): k=q.uniform(.84,1.12); finger(b,[e-d*.17,e+d*.012],[.036,.01],[.45,1.],3,np.stack([base*1.0,mix(base,tip,.80)*1.15])*k,tile=.05,uv0=q.random(2),spike=True)
        return b
    for i,(e,d,o_,q) in enumerate(ends(seed,n,lod)):
        L=(.150-.02*o_)*q.uniform(.85,1.1); P0=e-d*L; m=P0*.45+e*.55-np.array([0,0,.010*o_]); rr=q.uniform(.0150,.0190); k=q.uniform(.84,1.12)*np.array([1,1,1.])+q.normal(0,.03,3); u=q.random(2)
        cc=np.stack([base*.46,base*1.02,mix(base,tip,.55)])*k; finger(b,[P0,e-d*rr*1.35],[rr*.95,rr*1.02],[.45,.84],5,cc[[0,1]]*[[1],[1.04]],tile=.052,round_=2,uv0=u,cap=1.30); c=b.c[-1]=b.c[-1].copy(); c[-11:-5]=mix(base,tip*1.1,.88); c[-5:]=tip*1.30
        if i%6==0:   # a side branchlet, half as long
            s1=unit(np.cross(d,q.normal(0,1,3))); g=m*.8+e*.2; e2=g+unit(d+s1*.8)*L*.40; h=math.hypot(*e2[:2]); e2[:2]*=min(1,.49/max(h,1e-6)); finger(b,[g,e2],[rr*.80,rr*.80],[.65,.86],5,cc[[1,1]],tile=.052,round_=2,uv0=u,cap=1.30); c=b.c[-1]=b.c[-1].copy(); c[-11:-5]=mix(base,tip*1.1,.88); c[-5:]=tip*1.30
    return b
def skin(B,base,tip,dead,seed,z0=0,zh=.16):
    """colour along a branch: old and overgrown at the foot, the living brown, the pale growing end"""
    rng=np.random.default_rng(seed)
    for b in B:
        t=b['t']; q=rng.uniform(.88,1.1)*np.array([1,1,1.])+rng.normal(0,.025,3); c=mix(base,tip*1.22,S(.74,1.,t)); c=c*(1+.10*S(.3,.7,t))[:,None]; d=(1-S(z0,zh,b['P'][:,2]+.05*NZ(b['P'],6.,seed)))*.85; b['c']=mix(c*q,dead,d)
    return B
def foot(s,R,H,seg,rings,z,st=1,col=(.50,.44,.30)):
    """the crust the branches stand on, grown over the rock"""
    v=[];q=np.linspace(0,1,rings+1)
    for k in q[:-1]:
        a=np.arange(seg)/seg*2*np.pi; rr=R*(1-k**1.3)*(1+.16*np.sin(a*3+st)+.08*np.sin(a*5+st*2)); v+=[[x*math.cos(t),x*math.sin(t),z+H*k**.7*1.15] for x,t in zip(rr,a)]
    v.append([0,0,z+H]); v=np.array(v); f=[t for k in range(rings-1) for j in range(seg) for t in((k*seg+j,k*seg+(j+1)%seg,(k+1)*seg+j),(k*seg+(j+1)%seg,(k+1)*seg+(j+1)%seg,(k+1)*seg+j))]+[((rings-1)*seg+j,(rings-1)*seg+(j+1)%seg,rings*seg) for j in range(seg)]; s.add(v,f,v[:,:2]/.085,np.array(col)*(.8+.4*np.random.default_rng(st).random((len(v),1))),0)

def simple(b,lod):
    """a branch as the lighter levels draw it: two or three points of its line, its foot on its parent as that is drawn"""
    n=len(b['P']); i=np.round(np.linspace(0,n-1,3 if lod=='mid' and b['depth']<1 else 2)).astype(int); Q=b['P'][i].copy()
    if b.get('foot') is not None: Q[0]=b['foot']
    return i,Q
def on(b,u,lod): i,Q=simple(b,lod); s=i/(len(b['P'])-1); return np.array([np.interp(u,s,Q[:,k]) for k in range(3)])
def draw(B,n,lod,cols,foot_=(.165,.085,-.023),wide=dict(mid=1.5,far=2.4,shadow=1.1)):
    s=Soup(); rng=np.random.default_rng(1)
    if lod=='far':   # from afar: one dark ragged heart, its points where the branches reach furthest, all round and on top
        T_=np.array([b['P'][-1] for b in B]); carpet=len(cols)>3; k,n_=(9,24) if carpet else (6,16); zt=T_[:,2].max(); a=np.arange(k)/k*2*np.pi
        if carpet: r=np.where(np.arange(k)%2,.64,.50); v=np.r_[np.stack([np.cos(a)*r,np.sin(a)*r,0*a-.02],1),np.stack([np.cos(a)*r*.9,np.sin(a)*r*.9,.08+.05*(np.arange(k)%2)],1),[[0,0,.13]]]; f=[q for i in range(k) for q in((i,(i+1)%k,k+i),((i+1)%k,k+(i+1)%k,k+i))][:2*k]+[(k+i,k+(i+1)%k,2*k) for i in range(k)]
        else: v=np.r_[[[0,0,-.02]],np.stack([np.cos(a)*.27,np.sin(a)*.27,.26+.09*(np.arange(k)%2)],1),[[0,0,.42]]]; f=[q for i in range(k) for q in((0,1+(i+1)%k,1+i),(1+i,1+(i+1)%k,k+1))]
        c=np.tile(mix(cols[0],cols[1],.25)*(.20 if carpet else .24),(len(v),1)); s.add(v,f,v[:,:2]/.12,c,np.clip(v[:,2]*1.4,.05,.6))   # a low dark heart, so that nobody looks through
        Q=[int(np.argmax(np.hypot(T_[:,0],T_[:,1])))]; W=T_*[1,1,1.2]
        while len(Q)<n_: Q.append(int(np.argmax(np.min(np.linalg.norm(W[:,None]-W[Q][None],axis=2),axis=1)*(1+.5*(T_[:,2]>.45*zt)))))
        for j in Q:
            e=T_[j]; o0=e*[.42,.42,.34] if not carpet else e*[.80,.80,0]+[0,0,.03]; d=e-o0; finger(s,[o0,e+unit(d)*.02],[.056 if not carpet else .046,.02],[.45,1.],3,np.stack([cols[0]*.75,mix(cols[0],cols[1],.95)]),tile=.12,spike=True)
        return s
    if foot_ and lod!='far': foot(s,foot_[0],foot_[1],{'near':12,'mid':6,'far':4,'shadow':5}[lod],2 if lod=='near' else 1,foot_[2],st=7)
    for b in keep(B,n):
        if lod!='near' and b['up'] is not None: b['foot']=on(B[b['up']],b['at'],lod)
        P,r,t,c=b['P'],b['r'],b['t'],b['c']; n=len(P)
        if lod=='near':
            D=np.diff(P,axis=0); D/=np.linalg.norm(D,axis=1)[:,None]+1e-9; bend=np.arccos(np.clip((D[1:]*D[:-1]).sum(1),-1,1)).sum(); m=max(3,2+int(round(bend/.55+(b['depth']==0)))); q=np.r_[np.linspace(0,.80,m-1),1.]*(n-1); g=lambda A:np.stack([np.interp(q,np.arange(n),A[:,k]) for k in range(A.shape[1])],1) if A.ndim>1 else np.interp(q,np.arange(n),A)
            rr=g(r); rr[0]*=1.18 if b['depth'] or len(cols)<4 else 1.30; finger(s,g(P),rr,g(t),5,g(c),tile=.085,round_=2 if b['depth']==0 else 1,knob=.10,rng=rng,uv0=rng.random(2),cap=1.3); w=s.c[-1]=s.c[-1].copy(); w[-5:]=cols[1]*1.38
        else:
            i,Q=simple(b,lod); q=r[i]*wide[lod]
            finger(s,Q,q*(1.12 if lod=='mid' else 1),t[i],3,np.stack([c[i[0]],mix(c[i[0]],cols[1],.97)]) if len(i)<3 else c[i],tile=.085,uv0=rng.random(2),spike=True)
    return s
STAG=np.array([.70,.44,.15]),np.array([.98,.84,.86]),np.array([.30,.27,.17])   # ochre, ends pale pink
CORY=np.array([.53,.44,.17]),np.array([.42,.52,1.0]),np.array([.30,.27,.17])   # olive, ends blue
THIC=np.array([.86,.60,.17]),np.array([1.0,.93,.70]),np.array([.33,.28,.16]),1   # honey, ends cream; the 1: a carpet, not a bush
DEAD=np.array([.30,.27,.17])
def most(f,lim,hi):
    """as many pieces as the budget lets in"""
    a,b=1,hi
    while a<b:
        n=(a+b+1)//2; a,b=(n,b) if f(n).tris()<=lim else (a,n-1)
    return a,f(a)
def build(o):
    for st,key in(('staghorn','branch 0'),('corymbose','branch 1'),('thicket','branch 2')):
        if st not in o.states: continue
        F=o.frozen(st); R=room(key); lims=limits(F,R)
        if st=='staghorn': B=skin(staghorn(5,lims),*STAG,5)
        if st=='thicket': B=skin(thicket(17,lims),*THIC[:3],17,.0,.13)
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); lim=o.spec['states'][st].get('triangles',{}).get(lod,o.spec['triangles'][lod])
            n,s=most((lambda n:corymbose(Soup(),8,n,lod,CORY)) if st=='corymbose' else (lambda n:draw(B,n,lod,STAG if st=='staghorn' else THIC,None if st=='thicket' else (.165,.085,-.023))),lim,290)
            v,k=inbox(s.all()[0],F); print(st,lod,n,'pieces',s.tris(),'tri, stretched',k.round(2)); s.out(f'{st}_{lod}','polyp',v)
        report(o,st,key)
