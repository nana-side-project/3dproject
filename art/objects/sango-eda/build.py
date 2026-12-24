import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from reef import *
mats.extra('polyp',d='sango-eda/polyp_d.png',n='sango-eda/polyp_n.png',rough=.82,nstr=1.0,spec=.5,px=512,mul=(1.42,1.42,1.45))
# ---- growth: a list of branches, each P (points), r, t (aTip), w (how much it matters to the outline)
def limits(F,R):
    """how far a branch may reach at a height, inside today's box and outline (Blender axes)"""
    lo,hi=F['min'],F['max']; h=hi[1]-lo[1]; zc=lo[1]+h*(np.arange(6)+.5)/6; Rm=np.array([min(R[max(i-1,0)] if i else R[0],R[i],R[min(i+1,5)]) for i in range(6)])
    def ok(p,r=.014):
        q=math.hypot(p[0],p[1])+r
        return all(q<min(np.interp(p[2]+dz,zc,R),R[int(np.clip((p[2]+dz-lo[1])/h*6,0,5))])*.99 for dz in(-r,0,r)) and lo[0]+r<p[0]<hi[0]-r and -hi[2]+r<p[1]<-lo[2]-r and p[2]<hi[1]-r*1.3
    return ok
def grower(B,rng,ok,gap=(.135,.17),deep=3,up_=.16,ang_=(.75,1.1),far=.36,low=.16):
    """grow(foot, direction, length, radius, aTip at the foot, depth, weight, parent, path): one branch and all that springs from it"""
    def grow(p,d,L,r,t0,depth,w,up=None,path=None,at=0):
        n=max(3,int(round(L/.055))+1); s=np.linspace(0,1,n); wob=rng.normal(0,1,3); P=[np.array(p,float)]; q=unit(d)
        if path is not None: P=[*path]; L=np.linalg.norm(np.diff(path,axis=0),axis=1).sum()
        else:
            step=L/(n-1)
            for i in range(1,n):
                q=unit(q+np.array([0,0,up_-.05*depth])*step/.10+wob*.035*math.sin(2.2*s[i]+depth)+rng.normal(0,.03,3)); x=P[-1]+q*step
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
        t=t0+(1-t0)*s; rr=r*(1-.36*s**1.15)*(1-.24*S(.72,1.,s)); B.append(dict(P=P,r=rr,t=t,w=w,depth=depth,up=up,at=at)); me=len(B)-1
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
    rng=np.random.default_rng(seed); B=[]; grow=grower(B,rng,ok)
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
        grow(f,e-f,L,.029 if z<.85 else .031,0,0,1.,None,C)
    return B
def thicket(seed,ok):
    """a patch of a staghorn carpet: slender leaders side by side that fork low, cross and tangle, none taller than its neighbours by much"""
    rng=np.random.default_rng(seed); B=[]; grow=grower(B,rng,ok,gap=(.085,.12),deep=2,up_=.20,ang_=(.70,1.15),far=.34,low=.05); n=22
    for i in range(n):
        r=.62*math.sqrt((i+.4)/n); a=i*2.39996+rng.uniform(-.2,.2); f=np.array([math.cos(a)*r,math.sin(a)*r,-.02]); o_=(.15+.75*(r/.62)**2)+rng.uniform(-.1,.2); d=unit(np.array([math.cos(a)*o_,math.sin(a)*o_,1])+rng.normal(0,.22,3)*[1,1,0]); grow(f,d,rng.uniform(.46,.66)*(1.1-.12*r),rng.uniform(.0205,.0245),0,0,1.)
    return B
def corymbose(b,seed,n,lod,cols):
    """Acropora digitifera: a low cushion on a short foot, its fingers rising side by side to one even dome, shorter and leaning out at the rim; each finger a sheaf of small cups with a blue growing end"""
    rng=np.random.default_rng(seed); base,tip,dead=cols; seg={'near':24,'mid':9,'far':9,'shadow':8}[lod]; rows={'near':4,'mid':2,'far':3,'shadow':2}[lod]; top={'near':.125,'mid':.205,'far':.30,'shadow':.26}[lod]
    if lod=='far':   # from afar: one crumpled cushion, blue peaks and olive hollows by turns, as ragged against the light as the fingers of the nearer levels
        D,T_,A,f=dome([7,14,14]); alt=np.arange(14)%2; r=np.concatenate([[0],.24+.03*(np.arange(7)%2),np.where(alt,.50,.43),np.full(14,.40)]); z=np.concatenate([[.31],.29-.045*(np.arange(7)%2),np.where(alt,.160,.095)*rng.uniform(.9,1.1,14),np.zeros(14)]); v=np.stack([np.cos(A)*r,np.sin(A)*r,z],1); hi=np.concatenate([[1],1-np.arange(7)%2,alt,np.zeros(14)])>0
        b.add(v,f,v[:,:2]/.055,np.where(hi[:,None],mix(base,tip,.50)*.88,mix(base,tip,.12)*.55)*np.where(T_>1.5,.55,1.)[:,None],np.where(T_>1.5,.35,np.where(hi,1.,.62))); return b
    v=[];c=[];t=[]
    for k in range(rows):   # the plate the fingers spring from (far: the whole cushion)
        q=k/rows; e=q*math.pi/2
        for j in range(seg): a=(j+.5*(k%2))/seg*2*np.pi; w=1+.05*math.sin(a*3+1)+.03*math.sin(a*7); r_=[.47,.47,.30][min(k,2)]; far_=lod in('far','shadow') and rows==3; r=.5*(.73 if lod=='near' else .88 if lod=='mid' else .97)*w*math.cos(e); z=top*math.sin(e)*(1+(.10*rng.normal() if lod=='far' and k else 0)); z=(0 if k==0 else [.13,.265][k-1]*(1.08 if j%2 else .84)) if far_ else z; r=r_*w if far_ else r; v.append([r*math.cos(a),r*math.sin(a),z]); u=.3+.5*math.sin(e)
        for j in range(seg):
            if lod in('far','shadow'): u=[.35,.62,.92][min(k,2)]; c.append(mix(base*.9,tip,S(.5,1.05,u)*.6)*([.45,.45,1.1][k] if not j%2 or k==0 else 1.15)); t.append(u)
            elif lod=='mid': c.append(mix(base*.32,mix(base,tip,.3)*.42,q)); t.append(.3+.25*q); continue
            else: c.append(mix(dead*.7,base*.45,q)); t.append(.3+.25*q)
    v.append([0,0,top*1.03]); c.append(tip*.55+base*.45 if lod in('far','shadow') else base*.45); t.append(1 if lod=='far' else .6); v=np.array(v); f=[q for k in range(rows-1) for j in range(seg) for q in(((k*seg+j,k*seg+(j+1)%seg,(k+1)*seg+(j if k%2==0 else (j+1)%seg)),(k*seg+(j+1)%seg if k%2==0 else k*seg+j,(k+1)*seg+(j+1)%seg,(k+1)*seg+j)) )]+[((rows-1)*seg+j,(rows-1)*seg+(j+1)%seg,rows*seg) for j in range(seg)]
    b.add(v,f,(v[:,:2]*(1+1.2*(1-v[:,2:]/top)))/.055,np.array(c),t)
    if lod in('far','shadow'): return b
    N=246 if lod=='near' else 100; i=np.arange(N); near_=lod=='near'
    for i in rng.permutation(N)[:n]:   # (always the same places: the mid level simply takes fewer and stouter ones)
        q=np.random.default_rng(seed*1000+i); u=(i+.5)/N; r=.468*u**.48; a=i*2.39996+q.normal(0,.010)/(r+.05); r*=1+q.normal(0,.02); x,y=r*math.cos(a),r*math.sin(a); o_=min(1,r/.468)**2.4; out=np.array([math.cos(a),math.sin(a),0])
        z1=(.315 if near_ else .33)*(1-.62*o_)*q.uniform(.80,1.); lean=out*o_*1.25+q.normal(0,.13,3)*[1,1,0]; e=np.array([x,y,z1])+out*.012; L=(.16-.03*o_)*q.uniform(.85,1.15); d=unit(lean+[0,0,1.]); P0=e-d*L; m=P0*.5+e*.5-out*o_*.014-[0,0,.006*o_]; h=math.hypot(*e[:2]); e[:2]*=min(1,.488/max(h,1e-6))
        rr=q.uniform(.0125,.0165)*(1 if near_ else 2.3); k=q.uniform(.86,1.12); cc=np.stack([base*.55,base*1.05,mix(base,tip,.22)])*k
        if near_:
            fork=i%5==0
            sg=4 if o_<.3 and i%2 else 5; finger(b,[P0,e-d*rr*1.2],[rr*1.12,rr*.98],[.45,.80],sg,cc[[0,2]],tile=.05,round_=2,uv0=q.random(2)); b.c[-1]=b.c[-1].copy(); b.c[-1][-2*sg-1:]=mix(base,tip,.72); b.c[-1][-sg:]=np.minimum(tip*1.10,1.05)
            if fork: s1=unit(np.cross(d,q.normal(0,1,3))); g=m*.6+e*.4; e2=g+unit(d+s1*.75)*L*.42; h=math.hypot(*e2[:2]); e2[:2]*=min(1,.49/max(h,1e-6)); finger(b,[g,e2],[rr*.85,rr*.80],[.65,.85],4,cc[1:],tile=.05,round_=2,uv0=q.random(2)); b.c[-1]=b.c[-1].copy(); b.c[-1][-9:]=mix(base,tip,.85); b.c[-1][-4:]=np.minimum(tip*1.10,1.05)
        else: finger(b,[P0,e+d*rr*.8],[rr*1.1,rr],[.45,1.],3,np.array([base*.62,tip*.95]),tile=.05,uv0=q.random(2),spike=True)
    return b
def skin(B,base,tip,dead,seed,z0=0,zh=.16):
    """colour along a branch: old and overgrown at the foot, the living brown, the pale growing end"""
    rng=np.random.default_rng(seed)
    for b in B:
        t=b['t']; q=rng.uniform(.88,1.1)*np.array([1,1,1.])+rng.normal(0,.025,3); c=mix(mix(base,tip,S(.60,1.,t)*.85),np.minimum(tip*1.12,1.05),S(.90,1.,t)); d=(1-S(z0,zh,b['P'][:,2]+.05*NZ(b['P'],6.,seed)))*.85; b['c']=mix(c*q,dead,d)
    return B
def foot(s,R,H,seg,rings,z,st=1,col=(.50,.44,.30)):
    """the crust the branches stand on, grown over the rock"""
    v=[];q=np.linspace(0,1,rings+1)
    for k in q[:-1]:
        a=np.arange(seg)/seg*2*np.pi; rr=R*(1-k**1.3)*(1+.16*np.sin(a*3+st)+.08*np.sin(a*5+st*2)); v+=[[x*math.cos(t),x*math.sin(t),z+H*k**.7*1.15] for x,t in zip(rr,a)]
    v.append([0,0,z+H]); v=np.array(v); f=[t for k in range(rings-1) for j in range(seg) for t in((k*seg+j,k*seg+(j+1)%seg,(k+1)*seg+j),(k*seg+(j+1)%seg,(k+1)*seg+(j+1)%seg,(k+1)*seg+j))]+[((rings-1)*seg+j,(rings-1)*seg+(j+1)%seg,rings*seg) for j in range(seg)]; s.add(v,f,v[:,:2]/.085,np.array(col)*(.8+.4*np.random.default_rng(st).random((len(v),1))),0)
STAG=np.array([.60,.40,.19]),np.array([.96,.86,.76])   # honey brown, ends pale
def simple(b,lod):
    """a branch as the lighter levels draw it: two or three points of its line, its foot on its parent as that is drawn"""
    n=len(b['P']); i=np.round(np.linspace(0,n-1,3 if lod=='mid' and b['depth']<1 else 2)).astype(int); Q=b['P'][i].copy()
    if b.get('foot') is not None: Q[0]=b['foot']
    return i,Q
def on(b,u,lod): i,Q=simple(b,lod); s=i/(len(b['P'])-1); return np.array([np.interp(u,s,Q[:,k]) for k in range(3)])
def draw(B,n,lod,foot_=(.165,.085,-.023),wide=dict(mid=1.45,far=2.4,shadow=1.1)):
    s=Soup(); rng=np.random.default_rng(1)
    if foot_ and lod=='far' and foot_[0]>.5:   # a tangle from afar: V-shaped pairs of thin blades, a leader and its longest side branch, seen from both sides
        L=[j for j,b in enumerate(B) if not b['depth']]; L=sorted(L,key=lambda j:-np.linalg.norm(B[j]['P'][-1]))[:24]
        for j in L:
            b=B[j]; c=max([q for q in B if q['up']==j],key=lambda q:np.linalg.norm(q['P'][-1]-b['P'][-1])*(1+.5*(q['P'][-1][2]>.3)),default=None)
            if c is None: continue
            p0,t1,t2=b['P'][0],b['P'][-1],c['P'][-1]; n=p0+(t1+t2-2*p0)*.5*.46; k=[b['c'][0]*.8,b['c'][-2]*.75,b['c'][1]*.7,c['c'][-2]*.75]
            q=[p0,t1,n,t2]; s.add(np.array(q+q),[[0,1,2],[0,2,3],[6,5,4],[7,6,4]],np.array([[0,0],[.3,4],[.5,1.5],[.8,4]]*2),np.array(k*2),[0,1,.4,1]*2)
        return s
    if foot_ and lod!='far': foot(s,foot_[0],foot_[1],{'near':12,'mid':6,'far':4,'shadow':5}[lod],2 if lod=='near' else 1,foot_[2],st=7)
    for b in keep(B,n):
        if lod!='near' and b['up'] is not None: b['foot']=on(B[b['up']],b['at'],lod)
        P,r,t,c=b['P'],b['r'],b['t'],b['c']; n=len(P)
        if lod=='near':
            sg=6 if b['depth']==0 else 5; D=np.diff(P,axis=0); D/=np.linalg.norm(D,axis=1)[:,None]+1e-9; bend=np.arccos(np.clip((D[1:]*D[:-1]).sum(1),-1,1)).sum(); m=max(3,int(n*(.58 if b['depth']==0 else .46)),3+int(bend/.45)); i=np.linspace(0,n-1,m); g=lambda A:np.stack([np.interp(i,np.arange(n),A[:,k]) for k in range(A.shape[1])],1) if A.ndim>1 else np.interp(i,np.arange(n),A)
            rr=g(r); rr[0]*=1.18; finger(s,g(P),rr,g(t),sg,g(c),tile=.085,round_=2,knob=.07,rng=rng,uv0=rng.random(2))
        else:
            i,Q=simple(b,lod)
            if lod=='far':   # two faces back to back: twice as many branches as three-sided spikes would give
                d=unit(Q[1]-Q[0]); a=2.4*len(s.v); x=unit(np.cross(d,[math.cos(a),math.sin(a),.3]))*(r[0]*1.9+.004); q=[Q[0]-x,Q[0]+x,Q[1]]; s.add(np.array(q+q),[[0,1,2],[5,4,3]],np.array([[0,0],[1,0],[.5,4]]*2),np.array([c[0]*.7+c[n//2]*.3]*2+[c[-1]]+[c[0]*.7+c[n//2]*.3]*2+[c[-1]]),[t[0],t[0],1]*2); continue
            finger(s,Q,r[i]*wide[lod],t[i],3,c[i],tile=.085,uv0=rng.random(2),spike=True)
    return s
CORY=np.array([.58,.45,.17]),np.array([.44,.54,1.0]),np.array([.30,.27,.17])   # olive brown, ends blue
THIC=np.array([.80,.50,.16]),np.array([.96,.84,.56]),np.array([.33,.28,.16])   # honey, ends straw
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
        if st=='staghorn': B=skin(staghorn(5,lims),*STAG,DEAD,5)
        if st=='thicket': B=skin(thicket(17,lims),*THIC,17,.02,.17)
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); lim=o.spec['states'][st].get('triangles',{}).get(lod,o.spec['triangles'][lod])
            n,s=most((lambda n:corymbose(Soup(),8,n,lod,CORY)) if st=='corymbose' else (lambda n:draw(B,n,lod,(.62,.060,-.024) if st=='thicket' else (.165,.085,-.023))),lim,290)
            v,k=inbox(s.all()[0],F); print(st,lod,n,'pieces',s.tris(),'tri, stretched',k.round(2)); s.out(f'{st}_{lod}','polyp',v)
        report(o,st,key)
