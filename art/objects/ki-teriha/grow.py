# How the trees of lane A are grown (used by ki-*, wakagi, kirikabu). Blender axes, unit height: a tree of height 1 is worked as if 5 m tall.
#   1 the trunk line is given (frozen); main limbs are laid by hand     limb()
#   2 the crown is a set of overlapping tufts; shoots sit on their skins, few inside, none where another tuft covers them   crown()
#   3 every shoot is joined to the nearest wood by a short way that also keeps the way to the root short, so twigs, boughs and limbs come out of each other
#     and each is as thick as the shoots it feeds ask for (r ~ shoots^.45)     Tree.join()
#   4 the same wood and the same shoots, in the same order of rank, make every level: fewer shoots, larger leaves, so the outline stays   Tree.wood(), foliage()
#   5 settle(): the crown alone is eased onto the frozen box; the trunk line does not move
from helpers import *
from leaf import fine,held
M5=5.; KR={18:(7,2),16:(6,2),14:(6,1),12:(5,1),10:(4,1),8:(4,0),6:(3,0),4:(2,0)}
def limb(a,az,L,up0,up1,r0,r1,crook=.10,seed=0,n=6):
    """a limb from a: azimuth in degrees, length, its rise at the start and at the end (slope angle, degrees), radii, how crooked"""
    rng=np.random.default_rng(seed); P=[np.array(a,float)]; az=math.radians(az); w=0
    for i in range(n):
        t=(i+.5)/n; e=math.radians(up0+(up1-up0)*t)+rng.normal(0,crook*.8); w+=rng.normal(0,crook)-w*.35; P.append(P[-1]+L/n*np.array([math.cos(az+w)*math.cos(e),math.sin(az+w)*math.cos(e),math.sin(e)]))
    return np.array(P),np.linspace(r0,r1,n+1)**1.0
def crown(tufts,n,seed,low=-.62,deep=.42,wob=.10,cover=.80,lone=0.):
    """tufts: [(centre, radii)]. n shoots over their skins in proportion to size. -> pos, out (away from the tuft's heart), dep (1 skin .. .5 inside), tuft number. lone: this share, standing furthest from its neighbours, is left out (a sprig alone in the sky looks lost)"""
    rng=np.random.default_rng(seed); A=np.array([np.prod(np.sort(r)[1:]) for _,r in tufts]); K=np.maximum(3,np.round(n*1.35*A/A.sum())).astype(int); P=[];D=[];Q=[];T=[]
    for i,((c,r),k) in enumerate(zip(tufts,K)):
        c,r=np.array(c,float),np.array(r,float); d=mound(k,rng,low,wob); d=d@np.array(RZ(rng.uniform(0,360)))[:3,:3].T; dep=1-deep*rng.random(k)**2.2; bump=1+.13*np.sin(d[:,0]*5+c[0]*31)*np.sin(d[:,1]*5+c[1]*37)
        p=c+d*r*(dep*bump)[:,None]; ok=np.ones(k,bool)
        for j,(c2,r2) in enumerate(tufts):
            if j!=i: ok&=np.linalg.norm((p-c2)/r2,axis=1)>cover
        P.append(p[ok]);D.append(d[ok]);Q.append(dep[ok]);T.append(np.full(ok.sum(),i))
    P,D,Q,T=map(np.concatenate,(P,D,Q,T)); near=np.sort(np.linalg.norm(P[:,None]-P[None],axis=-1),axis=1)[:,3]; ok=near<np.quantile(near,1-lone) if lone else near<9; P,D,Q,T=P[ok],D[ok],Q[ok],T[ok]; o=rng.permutation(len(P))[:n]; return dict(pos=P[o],out=D[o],dep=Q[o],tuft=T[o],rank=np.arange(len(o))/len(o),lum=rng.uniform(.9,1.1,len(o)))
def stretch(p,box,z0,at):
    """ease points above z0 onto box=(x0,x1,y0,y1,top): each side by itself, nothing at z0, all of it a little higher"""
    p=p.copy(); t=np.clip((p[:,2]-z0)/.12,0,1); t=t*t*(3-2*t); lo,hi=p.min(0),p.max(0)
    for a in(0,1):
        q=p[:,a]-at[a]; k=np.where(q>0,(box[2*a+1]-at[a])/max(hi[a]-at[a],1e-6),(box[2*a]-at[a])/min(lo[a]-at[a],-1e-6)); p[:,a]=at[a]+q*(1+(k-1)*t)
    k=(box[4]-z0)/(hi[2]-z0); p[:,2]=np.where(p[:,2]>z0,z0+(p[:,2]-z0)*k,p[:,2]); return p
class Tree:
    def __init__(s,limbs,tip=.0022,power=.45,pull=.35,top=None,stems=(),wander=0.,closed=()):
        """limbs: [(points, radii)], the trunk first; each later one begins on an earlier one; top: where the trunk forks, if its first line runs on as the leader (it should: no seam at the fork); stems: numbers of further trunks from the ground, drawn as finely; wander: how far a long twig strays from its line, in its own lengths; closed: limbs nothing grows out of (pillar roots)"""
        s.wander=wander; s.rng=np.random.default_rng(7)
        s.limbs=limbs; s.stems=set(stems); s.closed=set(closed); s.top=limbs[0][0][-1] if top is None else np.asarray(top,float); s.tip=tip; s.power=power; s.pull=pull; s.span=[]; s.X=[];s.par=[];s.path=[];s.dir=[];s.free=[]
        for q,(P,r) in enumerate(limbs):
            L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); C=catmull(P,max(4,int(L/.03))); last=-1 if not q else int(np.argmin(np.linalg.norm(np.array(s.X)-C[0],axis=1))); s0=len(s.X)
            for i,c in enumerate(C):
                if i==0 and q: continue
                s.node(c,last,q not in closed and (q!=0 and i>len(C)*.45) or (q==0 and c[2]>s.top[2]+.05)); last=len(s.X)-1
            s.span.append((s0,len(s.X)))
        s.nl=len(s.X)
    def node(s,p,par,free=True):
        p=np.asarray(p,float); s.par.append(par); s.path.append(0 if par<0 else s.path[par]+np.linalg.norm(p-s.X[par])); s.dir.append(np.array([0,0,1.]) if par<0 else unit(p-s.X[par])); s.X.append(p); s.free.append(free); return len(s.X)-1
    def reach(s,p,via=.05,sag=0.,last=False):
        """join point p to the wood; the way there gets nodes of its own, so later ones can leave from it"""
        X=np.array(s.X); v=p-X; d=np.linalg.norm(v,axis=1)+1e-9; turn=1-(v*np.array(s.dir)).sum(1)/d; c=d*(1+.45*turn)+s.pull*np.array(s.path); c[~np.array(s.free)]=9e9; k=int(np.argmin(c)); L=d[k]; m=max(1,int(L/via)); a=X[k]; b=a+s.dir[k]*L*.35; g=s.rng.normal(0,s.wander*L,(2,3)) if s.wander and m>2 else np.zeros((2,3))
        for i in range(1,m+1): t=i/m; q=(1-t)**2*a+2*t*(1-t)*(b*.6+(a+p)/2*.4)+t*t*p; k=s.node(q+[0,0,-sag*math.sin(t*math.pi)*L]+g[0]*math.sin(t*math.pi)+g[1]*math.sin(2*t*math.pi) if i<m else p,k,i<m or not last)
        return k
    def join(s,hubs,sh,via=.05,sag=0.):
        for h in sorted(hubs,key=lambda h:np.linalg.norm(np.array(h)-s.top)): s.reach(np.array(h,float),via,sag)
        o=np.argsort(-sh['pos'][:,2]*0+np.linalg.norm(sh['pos']-s.top,axis=1)); s.at=np.zeros(len(o),int)
        for i in o: s.at[i]=s.reach(sh['pos'][i],via,sag,True)
        s.sh=sh; sh['way']=np.array([s.dir[k] for k in s.at]); return s
    def trimmed(s,keep):
        """the given limbs, each ended where its last branch leaves it and as thin there as that branch: no bare stubs in the air"""
        w=np.zeros(len(s.X)); w[s.at[keep]]=1; f=len(s.at)/max(1,len(keep)); out=[]
        for g in s.closed: w[s.span[g][0]]+=6   # a pillar root hangs there: the limb goes on that far, and is no thinner than a bough of six shoots
        for i in range(len(w)-1,-1,-1):
            if s.par[i]>=0: w[s.par[i]]+=w[i]
        for g,((P,r),(a,b)) in enumerate(zip(s.limbs,s.span)):
            k=[i for i in range(a,b) if w[i]>0]
            if g in s.closed or len(k)<2: out.append((P,r)); continue
            L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); X=np.array(s.X[a:b]); n=len(X); e=s.X[k[-1]]; t=min(L[-1],L[-1]*(k[-1]-a+(1 if g else 0))/max(1,n-(0 if g else 1))); m=max(2,int((L<t-L[-1]*.04).sum())); Q=np.vstack([P[:m],e[None]]); q=np.append(r[:m],np.interp(t,L,r)); tip=s.tip*max(1,max([w[i] for i in range(b,len(w)) if s.par[i]==k[-1]] or [1])*f)**s.power*1.04; tip=max(tip,s.tip*(6*f)**s.power) if any(s.par[s.span[h][0]]==k[-1] for h in s.closed) else tip; z=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]); z=np.clip((z/z[-1]-.35)/.65,0,1); out.append((Q,np.maximum(q*(1-z)+tip*z,tip)))
        return out
    def chains(s,keep):
        """the wood that feeds the shoots `keep`, as lines: [(points, radii, shoots at the foot)], thick ones first"""
        n=len(s.X); w=np.zeros(n); w[s.at[keep]]=1; f=len(s.at)/max(1,len(keep))
        for i in range(n-1,-1,-1):
            if s.par[i]>=0: w[s.par[i]]+=w[i]
        kid=[[] for _ in range(n)]; [kid[s.par[i]].append(i) for i in range(n) if s.par[i]>=0 and w[i]>0]; R=s.tip*np.maximum(w*f,1)**s.power; out=[]
        starts=[(p,i) for i in range(s.nl,n) if w[i]>0 for p in [s.par[i]] if p<s.nl]
        while starts:
            p,i=starts.pop(); C=[p,i]
            while kid[C[-1]]: ks=sorted(kid[C[-1]],key=lambda k:-w[k]); starts+=[(C[-1],k) for k in ks[1:]]; C.append(ks[0])
            r=R[C]; r[0]=r[1]; out.append((np.array([s.X[c] for c in C]),r,w[i],C))
        return sorted(out,key=lambda q:-q[2])
    def wood(s,bag,keep,trunk=(44,24),limb=(14,12),bough=6,twig=True,disp=None,roots=(),col=(1,1,1),dark=.55,ring=.065,weld=.010,tile=.62,mini=0.,lowest=1,first=99,fat=1.):
        """bark of everything. trunk, limb: rings and sides (0 rings: one at every given point, so that coarse limbs still meet); bough: most sides of a grown branch; twig: single shoots too; mini: nothing thinner than this; roots: caps the trunk swells round, (from, to, radius, radius[, which root]): pieces with one number make one root; fat: the foot of the trunks so much thicker (far levels, where no roots swell it); first: only so many of the given limbs (far levels of small trees)"""
        caps=[]; cut=s.trimmed(keep)   # (the skin swells round the limbs as cut: round the uncut ones it stood off the end like a sleeve)
        for g,(P,r) in enumerate(cut): C=catmull(P,max(6,len(P)*3)); rr=np.interp(np.linspace(0,len(P)-1,len(C)),np.arange(len(P)),r); caps+=[(C[i],C[i+1],rr[i],rr[i+1],g) for i in range(len(C)-1)]
        for g,(a,b,ra,rb,*q) in enumerate(roots): caps.append((np.array(a,float),np.array(b,float),ra,rb,len(s.limbs)+(q[0] if q else g)))
        u=(tile/M5,)*2; line={}
        def mark(N,Q):
            for i in N: line[i]=Q
        def onto(i,p):   # the nearest point of the line really drawn there: few rings cut the corners, and a branch must not start beside its limb
            if i not in line: return p
            Q=line[i]; a,d=Q[:-1],np.diff(Q,axis=0); t=np.clip(((p-a)*d).sum(1)/np.maximum((d*d).sum(1),1e-12),0,1); q=a+d*t[:,None]; return q[np.argmin(np.linalg.norm(q-p,axis=1))]
        for g,(P,r) in enumerate(cut[:first]):
            if g not in s.closed and (trunk if g==0 or g in s.stems else limb)[0]>0: P=np.vstack([P,P[-1]+unit(P[-1]-P[-2])*r[-1]*.9]); r=np.append(r,r[-1]*.05)   # a round shoulder, no open rim, where the last branch goes on
            if fat!=1 and (g==0 or g in s.stems): r=r*(1+(fat-1)*np.linspace(1,0,len(r)))
            if g and g not in s.stems: j=s.par[s.span[g][0]]; P=np.array(P,float); P[0]=onto(j,P[0])   # every limb starts inside its parent as drawn (few rings cut the corners: it stood in the air beside the stem); a hanging root unswollen, so that its open top never shows
            n,sg=trunk if g==0 else (trunk[0] and max(3,int(trunk[0]*.72)),max(3,int(trunk[1]*.8))) if g in s.stems else (min(limb[0],max(3,limb[0]-3)),max(3,limb[1]-2)) if g in s.closed else limb; n=n or len(P); mark(range(*s.span[g]),catmull(P,n)); v,f,uv,c=tube(P,r,n,sg,caps if weld and g not in s.closed else None,weld or .01,disp(g) if disp else None,uvs=u,dive=0,dive0=0 if g==0 else .12); bag.add(v,f,uv,c*np.asarray(col)*(1 if g==0 else .92))
        for P,r,w,N in s.chains(keep):
            e=onto(N[0],P[0])-P[0]; P=P.copy(); P[0]+=e
            if len(P)>3: P[1]+=e*.5
            if mini>1 or max(r)<mini or (w<=lowest and not twig): continue
            L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum()
            if w<=1: mark(N[1:],np.stack([P[0],P[-1]])); a,b=P[0],P[-1]; cone(bag,a,P[len(P)//2] if len(P)>2 else (a+b)/2,b,max(r[0],s.tip)*1.15,np.asarray(col)*dark,bend=L>ring*2.2 and twig is True); continue
            sg=max(3,min(bough,3+int(max(r)/.0032))); n=max(3,min(12,int(L/ring)+2)); mark(N[1:],catmull(P,n)); v,f,uv,c=tube(P,np.maximum(r,s.tip*.7),n,sg,uvs=u,dive=0); z=dark+(1-dark)*min(1,max(r)/.012)*.85; bag.add(v,f,uv,c*np.asarray(col)*z)
def cone(bag,a,m,b,r,col,bend=False):
    """a twig: three sides, closed to a point at the shoot; one more ring in it if long"""
    d=unit(b-a); x=unit(np.cross(d,[.3,.2,1.])); y=np.cross(d,x); t=np.arange(3)*2.0944; q=np.cos(t)[:,None]*x+np.sin(t)[:,None]*y
    if bend: v=np.vstack([a+q*r,m+q*r*.75,b[None]]); f=[[0,1,4],[0,4,3],[1,2,5],[1,5,4],[2,0,3],[2,3,5],[3,4,6],[4,5,6],[5,3,6]]
    else: v=np.vstack([a+q*r,b[None]]); f=[[0,1,3],[1,2,3],[2,0,3]]
    bag.add(v,np.array(f),np.column_stack([np.linspace(0,.3,len(v)),(v@d)*M5/.62]),np.tile(col,(len(v),1)))
def pick(sh,n): return np.nonzero(sh['rank']<n/len(sh['rank'])-1e-9)[0]
def shoot_axis(sh,up=.5,wob=.16,seed=0,way=.35,flat=.8): rng=np.random.default_rng(seed); n=len(sh['pos']); sh['axis']=unit(sh['out']*[1,1,flat]+sh['way']*way+[0,0,up]+rng.normal(0,wob,(n,3))); return sh
# leaves of few triangles that still read as leaves: a true oval outline, no straight-sided diamond. The rib is in the picture; the fold is in the normals.
# stations (v along, u half width): 4 triangles base-2-2-tip, 3 triangles base-2-blunt tip, 2 a kite, 6 base-2-2-2-tip, 8 base-2-2-2-2-tip, 1 a pointed triangle (far levels: twice the leaves at the same cost)
# where the first station lies behind the foot (v<0) the leaf is a heart: the foot becomes the notch, at no extra cost
OUT=dict(calo={1:[(.12,.62)],8:[(.09,.29),(.32,.485),(.64,.475),(.89,.29)],6:[(.13,.34),(.45,.50),(.83,.37)],4:[(.25,.47),(.74,.46)],3:[(.34,.50),(.88,.30)],2:[(.50,.58)]},
 hau={1:[(.02,.64)],8:[(-.12,.27),(.10,.50),(.40,.51),(.72,.29)],6:[(-.12,.31),(.21,.54),(.62,.38)],4:[(-.09,.38),(.38,.53)],3:[(.12,.52),(.70,.36)],2:[(.34,.60)]},
 hern={1:[(.06,.64)],8:[(.02,.27),(.20,.48),(.48,.50),(.77,.32)],6:[(.03,.30),(.34,.52),(.72,.38)],4:[(.10,.44),(.56,.48)],3:[(.16,.50),(.78,.32)],2:[(.38,.60)]},
 fig={1:[(.12,.60)],8:[(.10,.27),(.33,.45),(.62,.44),(.87,.24)],6:[(.15,.32),(.45,.47),(.80,.32)],4:[(.27,.45),(.70,.42)],3:[(.40,.50),(.86,.22)],2:[(.48,.55)]})
def blades(bag,P,Dr,Up,L,W,bend,fold,colm,tint,shape='calo',soft=None,detail=4,rank=None,lean=.45,plain=False,foot=0.):
    P,Dr,Up,L,W,bend,fold,colm,tint=[np.asarray(q,float) for q in(P,Dr,Up,L,W,bend,fold,colm,tint)]; n=len(P)
    if n==0: return
    S_=OUT[shape][detail]; u=[0.];v=[0.]
    for a,b in S_: u+=[-b,b]; v+=[a,a]
    k=len(S_); hrt=S_[0][0]<0; f=[[0,3,1],[0,2,4],[0,4,3]] if hrt else [[0,2,1]] if detail!=1 else []
    if detail==1: u,v=u[1:],v[1:]
    for i in range(1 if hrt else 0,k-1): a=1+2*i; f+=[[a,a+1,a+3],[a,a+3,a+2]] if i%2 else [[a,a+1,a+2],[a+1,a+3,a+2]]
    if detail!=3: u.append(0.);v.append(1.); a=2*k-1 if detail!=1 else 0; f.append([a,a+1,a+2])
    u,v,f=np.array(u),np.array(v),np.array(f)[:,::-1]; f=f[:,[0,2,1]]; m=len(u); Dr=unit(Dr); Up=unit(Up-Dr*(Up*Dr).sum(1,keepdims=True)); S=np.cross(Dr,Up)
    hz=-bend[:,None]*v[None]**2+fold[:,None]*np.abs(u)[None]*2; vs=P[:,None]+Dr[:,None]*(v[None]*L[:,None])[...,None]+S[:,None]*(u[None]*W[:,None])[...,None]+Up[:,None]*(hz*L[:,None])[...,None]
    nr=unit(Up[:,None]+Dr[:,None]*(2*bend[:,None]*v[None])[...,None]-S[:,None]*(np.sign(u)[None]*fold[:,None]*L[:,None]/np.maximum(W[:,None],1e-6)*1.6)[...,None])
    if soft is not None: nr=unit(nr*(1-lean)+unit(soft)[:,None]*lean)
    uv=np.stack([(colm[:,None]+(.25+u[None]*.30 if plain=='fine' else .28+u[None]*.10 if plain else .5+u[None]*.80))/4,np.repeat(np.clip((v+foot)/(1+foot),0,1)[None],n,0)*(.98 if plain=='fine' else .12 if plain else .98)+(.01 if plain=='fine' else .4 if plain else .01)],-1); g=(np.arange(n)[:,None,None]*m+f[None]).reshape(-1,3); at=(np.arange(n)+bag.n)*.6180339%1; R=at if rank is None else np.asarray(rank,float)
    sw=np.stack([np.repeat(np.clip(v,0,1)[None],n,0),np.repeat(at[:,None],m,1),np.zeros((n,m)),np.repeat(R[:,None],m,1)],-1); bag.add(vs.reshape(-1,3),g,uv.reshape(-1,2),np.repeat(tint,m,0),nr.reshape(-1,3),sw.reshape(-1,4))
def foliage(bag,sh,keep,leaf,per,shape,seed=0,wide=.5,detail=(4,4,2),pairs=False,back=.35,stalk=.10,el=(-.15,1.1),droop=.12,bend=(.05,.24),fold=(.04,.10),size=(1.,.45),young=.72,old=.04,dark=(.72,.30),tint=(1,1,.95),second=.45,soft=1.1,heart=None,jit=.25,lean=.28,filler=2,plain=False,fresh=0.,petiole=0.,into=.04):
    """leaves at the shoots `keep`: per a shoot, in pairs crosswise or in a spiral, the lower ones further down the twig (back, in leaf lengths), on stalks.
    size: largest and smallest (the top ones); heart: (share, factor): shoots inside the crown get so much fewer and so much larger, darker leaves; petiole: half width of the stalk; into: how far it runs under the blade (Hernandia: joined inside the edge)"""
    rng=np.random.default_rng(seed); P,A,O,dep,lum=[sh[k][keep] for k in('pos','axis','out','dep','lum')]; n=len(keep); rk=sh['rank'][keep]; t1=unit(np.cross(A,rng.normal(0,1,(n,3)))); t2=np.cross(A,t1)
    for j in range(per):
        k=(j//2)/max(1,(per-1)//2) if pairs else j/max(1,per-1); a=(j%2*math.pi+(j//2)*math.pi/2 if pairs else j*2.39996)+rng.normal(0,jit,n); e=el[0]+(el[1]-el[0])*k**1.3+rng.normal(0,.13,n); s=leaf*(size[0]+(size[1]-size[0])*k**1.6)*rng.uniform(.84,1.12,n)*np.sqrt(lum)
        side=t1*np.cos(a)[:,None]+t2*np.sin(a)[:,None]; d=side*np.cos(e)[:,None]+A*np.sin(e)[:,None]; up=A*np.cos(e)[:,None]-side*np.sin(e)[:,None]; d=d-[0,0,1.]*np.asarray(droop*(1-.6*k)); c=np.where(rng.random(n)<second,1,0); c=np.where((k>=young)|((rng.random(n)<fresh) if fresh else False),2,c); c=np.where((k<.35)&(dep>.82)&(rng.random(n)<old),3,c)
        q=(dark[0]+dark[1]*np.clip(O[:,2]*.5+.5,0,1))*(.55+.45*dep)*rng.uniform(.86,1.12,n)*lum; D=detail[0] if k<.4 else detail[1] if k<.75 else detail[2]; m=np.ones(n,bool)
        inn=np.zeros(n,bool)
        if heart: inn=dep<.82; m=~inn|(rng.random(n)<heart[0]); s=np.where(inn,s*heart[1],s); q=np.where(inn,q*.8,q)
        root=P-(sh['way'][keep] if petiole else A)*back*leaf*(1-k); base=root+unit(d)*stalk*leaf
        if petiole:   # the stalk from the twig to the blade: one thin triangle, on the outer leaves
            K=np.nonzero(m&~inn)[0]; x=unit(np.cross(d[K],[.2,.1,1.]))*petiole; a0=root[K]-unit(d[K])*petiole; v=np.stack([a0-x,a0+x,base[K]+unit(d[K])*into*leaf-unit(up[K])*(.006*leaf if into>.1 else 0)],1); z=np.zeros((len(K),3)); at=np.arange(len(K))*.618%1
            bag.add(v.reshape(-1,3),np.arange(len(K)*3).reshape(-1,3),np.tile([[2.5/4,.3],[2.5/4,.3],[2.5/4,.5]],(len(K),1)),np.repeat((q[K,None]*np.asarray(tint)*[1.0,.9,.8]),3,0),np.repeat(unit(O[K]+[0,0,.3]),3,0),np.stack([z+[0,0,.02],np.repeat(at[:,None],3,1),z,np.repeat(rk[K][:,None],3,1)],-1).reshape(-1,4))
        w=s*wide*rng.uniform(.9,1.1,n); bd=rng.uniform(*bend,n); fo=rng.uniform(*fold,n); tn=np.stack([q*tint[0]*rng.uniform(.93,1.08,n),q*tint[1],q*tint[2]],1); so=O*[1,1,soft]+[0,0,.15]; rr=(rk+j*.0137)%1
        for M_,D_ in((m&~inn,D),(m&inn,filler)): blades(bag,base[M_],d[M_],up[M_],s[M_],w[M_],bd[M_],fo[M_],c[M_],np.round(tn[M_]*64)/64,shape,so[M_],D_,rr[M_],lean,plain)
def barkskin(A,F,deep=1.,**k):
    """nature.bark_disp worked at the size of a 5 m tree; deep: how dark the cracks are (1 plated bark, .4 smooth bark)"""
    g=bark_disp(A,F,**k)
    def f(th,s,R,p): d,c=g(th,s*M5,R*M5,p*M5); return d/M5,1-(1-c)*deep
    return f
def roots(base,r,n,seed,reach=2.6,drop=.045,h=.05,size=.62):
    """caps for the swelling at the foot: n root heads running out and down from the trunk"""
    rng=np.random.default_rng(seed); o=[]; b=np.array(base,float)
    for i in range(n): a=i/n*6.283+rng.uniform(-.35,.35); q=reach*rng.uniform(.75,1.2)*r; u=np.array([math.cos(a),math.sin(a),0]); o.append((b+[0,0,-b[2]+h*rng.uniform(.8,1.3)]+u*r*.35,[*(b[:2]+u[:2]*q),-drop],r*size,r*size*.5))
    return o
def settle(o,state,box,z0,foot,at,lods=('near','mid','far','shadow'),again=0):
    """the finished shape's crown eased onto the box (x0,x1,y0,y1,top), its foot cut level at `foot`; the shadow a hair inside. The shadow is kept inside the near shape's own reach. again: ease it so many times more (needed where the crown hangs low, near z0)"""
    for l in lods:
        ms=o.meshes(state,l); P=[np.array([v.co[:] for v in q.data.vertices]) for q in ms]; A=np.concatenate(P); b=box if l!='shadow' else (box[0]*.97,box[1]*.97,box[2]*.97,box[3]*.97,z0+(box[4]-z0)*.98); B=stretch(A,b,z0,at)
        for _ in range(again): B=stretch(B,b,z0,at)
        if l=='near': W=B[B[:,2]>z0-.12]; reach=W.min(0)*.97,W.max(0)*.97
        if l=='shadow': h=B[:,2]>z0-.12; B[h,:2]=np.clip(B[h,:2],reach[0][:2],reach[1][:2])
        f=B[:,2]<foot+.004
        if f.any() and l!='shadow': B[:,2]=np.maximum(B[:,2],foot); B[np.argmin(A[:,2]),2]=foot
        B=np.round(B*4096)/4096
        k=(B.max(0)-B.min(0))/(A.max(0)-A.min(0)); print(f'  {state}/{l}: eased by {np.round(k,3)}, '+', '.join(f"{q.name.split('.')[0]} {len(q.data.polygons)}" for q in ms)); i=0
        for q,p in zip(ms,P): q.data.vertices.foreach_set('co',B[i:i+len(p)].astype(np.float32).ravel()); q.data.update(); i+=len(p)
# ---- second way of leafing: every leaf has one place for all levels, and the levels draw a first part of one evenly spread list, a little larger the fewer they are.
# So nothing jumps where levels change, and the budget is spent to the last triangle: leafage() once, then dress() for each level.
OUTB={k:dict(v) for k,v in OUT.items()}   # narrower ends: with a broad one a leaf of three triangles reads as a pentagon
OUTB['calo'].update({6:[(.12,.33),(.48,.51),(.88,.33)],4:[(.24,.45),(.80,.42)],3:[(.46,.53),(.95,.20)]}); OUTB['fig'].update({6:[(.13,.32),(.46,.49),(.84,.32)],4:[(.24,.43),(.74,.43)],3:[(.44,.52),(.92,.12)]}); OUTB['hau'][3]=[(.20,.56),(.88,.12)]; OUTB['hern'][4]=[(.12,.42),(.52,.47)]
def leafage(sh,leaf,per,seed,mode='turn',back=2.2,el=(.0,.85),flat=.55,size=(1.,.62),inner=1.,skin=.5,few=1.,tip=0.):
    """leaves at the nodes of every shoot, from its tip back along its twig (back: how far, in leaf lengths). mode 'pair' crosswise pairs or 'turn' one leaf a node; inner: size of those in the shade of the crown, few: how many of them stay; skin: how much sooner the leaves of the skin come in the list, tip: and those that close the end of a twig"""
    rng=np.random.default_rng(seed); n=len(sh['pos']); A=unit(sh['axis']); U=np.array([0,0,1.]); h=unit(np.cross(A,U)+1e-6); v=np.cross(h,A); lie=1-(1-flat)*(1-A[:,2]**2); ph=rng.uniform(0,6.28,n); L=[]
    for j in range(per):
        nd=j//2 if mode=='pair' else j; k=nd/max(1,((per-1)//2 if mode=='pair' else per-1)); a=ph+(nd%2*math.pi/2+j%2*math.pi if mode=='pair' else j*2.39996)+rng.normal(0,.22,n); side=unit(h*np.cos(a)[:,None]+v*(np.sin(a)*lie)[:,None]); e=el[0]+(el[1]-el[0])*k**1.3+rng.normal(0,.13,n)
        w=unit(sh['way']*.65+A*.35); inn=sh['dep']<.82; s=leaf*(size[0]+(size[1]-size[0])*max(0,k-.45)/.55)*rng.uniform(.84,1.14,n)*np.where(inn,inner,1); L.append((sh['pos']-w*back*leaf*(1-k),side*np.cos(e)[:,None]+A*np.sin(e)[:,None],A,s,np.full(n,k),sh['out'],sh['dep'],sh['lum'],~inn|(rng.random(n)<few)))
    q=[np.concatenate(x) for x in zip(*L)]; q=[x[q[8]] for x in q[:8]]; m=len(q[0]); d=np.full(m,9.); w=(1-skin+skin*q[6]**2)*(1+tip*(q[4]>.99)); o=[int(np.argmax(q[0][:,2]))]
    for _ in range(m-1): d=np.minimum(d,np.linalg.norm(q[0]-q[0][o[-1]],axis=1)); d[o[-1]]=-1; o.append(int(np.argmax(d*w)))
    r=dict(zip(('P','D','U','S','k','o','dep','lum'),[x[o] for x in q])); r.update(age=rng.random(m),tw=rng.normal(0,.22,(m,3)),wi=rng.uniform(.9,1.1,m),fo=rng.uniform(.04,.10,m),bd=rng.random(m),dr=rng.uniform(.5,1.3,m)); return r
def dress(bag,Q,tris,shape,wide,cls,big=1.,bend=(.04,.20),droop=.16,stalk=.12,sky=.55,dark=(.74,.42),tint=(1,1,.9),second=.4,old=.015,young=.92,petiole=0.,into=.05,lean=.28,plain=False,flat_=False,fold=1.,curved=None,foot=0.,cut=None):
    """as many leaves of Q as `tris` triangles pay for. cls: [(triangles a leaf, share)], the outermost and lowest first, which are the ones people come close to; flat_: turned to the sky (shadow shapes); petiole: half width of the stalk, drawn on leaves of more than 4 triangles; curved: (least and most bend, cup, wave): the leaves of kit/leaf.py, of KR[triangles] points; cut: (least and most bend, cup): leaves cut to their outline by the shader (leaf.held), of 12, 8, 4, 2 or 1 triangles; foot: where the foot stands in the picture (leaf.FOOT). Returns how many"""
    pt=2 if cut else 4; c0=sum(d*h for d,h in cls)+(sum(h for d,h in cls if d>pt) if petiole else 0); n=len(Q['P']); N=min(n,int(tris/c0)-(len(cls)>1)*2); K=slice(0,N); P,D,U,S,k,o,dep,lum,age,tw=[Q[x][K] for x in('P','D','U','S','k','o','dep','lum','age','tw')]; up0=np.array([0,0,1.])
    r=np.argsort(np.argsort(-(dep-.25*o[:,2])))/max(1,N); det=np.zeros(N,int); t=0
    for d_,h in cls: det[(r>=t)&(det==0)]=d_; t+=h; det[r>=t]=0
    det[det==0]=cls[-1][0]
    d=unit(unit(D)-up0*(droop*Q['dr'][K])[:,None]); up=unit(up0*sky+o*.80+U*.2+tw*1.5); up=up0+up*.35 if flat_ else up; sz=S*big; base=P+d*((np.where(det>pt,stalk,min(stalk,.10)) if petiole else stalk)*S)[:,None]
    c=np.where(age<second,1,0); c=np.where((k>=young)&(dep>.8),2,c); c=np.where((age>1-old)&(k<.5)&(dep>.8),3,c); v=(dark[0]+dark[1]*np.clip(o[:,2]*.5+.5,0,1))*(.45+.55*dep)*lum; tn=np.round(np.stack([v*tint[0]*(1+tw[:,0]*.25),v*tint[1],v*tint[2]],1)*64)/64; so=o*[1,1,1.1]+[0,0,.15]; rk=np.arange(N)/n; keep_=OUT[shape]; OUT[shape]=OUTB[shape]
    for d_ in sorted(set(det)):
        m=det==d_
        if cut: bd=Q['bd'][K][m]; held(bag,base[m],d[m],up[m],sz[m],(sz*wide*Q['wi'][K])[m],cut[0]+(cut[1]-cut[0])*bd,cut[2]*(.4+Q['fo'][K][m]*8.5),c[m],tn[m],shape,int(d_),so[m],lean,rk[m],twist=tw[:,1][m]*.6); continue
        if curved: bd=Q['bd'][K][m]; fine(bag,base[m],d[m],up[m],sz[m],(sz*wide*Q['wi'][K])[m],curved[0]+(curved[1]-curved[0])*bd,curved[2]*(.5+Q['fo'][K][m]*7),c[m],tn[m],shape,KR[int(d_)],so[m],lean*.8,rk[m],wave=curved[3],twist=tw[:,1][m]*.6); continue
        blades(bag,base[m],d[m],up[m],sz[m],(sz*wide*Q['wi'][K])[m],(bend[0]+(bend[1]-bend[0])*Q['bd'][K])[m],Q['fo'][K][m]*fold,c[m],tn[m],shape,so[m],int(d_),rk[m],lean,plain,foot)
    OUT[shape]=keep_
    if petiole: P,d,base,sz,up,tn,o,rk=[x[det>pt] for x in(P,d,base,sz,up,tn,o,rk)]; m=len(P); x=unit(np.cross(d,[.2,.1,1.]))*petiole; e=base+d*(into*sz)[:,None]-up*.0006; bag.add(np.stack([P-x,P+x,e],1).reshape(-1,3),np.arange(m*3).reshape(-1,3),np.tile([[2.5/4,.3],[2.5/4,.3],[2.5/4,.5]],(m,1)),np.repeat(tn*[1,.9,.8],3,0),np.repeat(unit(o+[0,0,.3]),3,0),np.stack([np.tile([0,0,.02],m),np.repeat(np.arange(m)*.618%1,3),np.zeros(m*3),np.repeat(rk,3)],1))
    return N
