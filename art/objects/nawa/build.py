# Coir yarn (two plies) and rope (three): the plies are really there, wound round each other, fibres standing off them; each a loose coil on today's own line.
from helpers import *
KIND=dict(yarn=dict(R=.0045,turns=2.1,r0=.035,r1=.10,plies=2,lay=.044,col=np.array([1.22,1.36,1.62])),rope=dict(R=.009,turns=1.7,r0=.05,r1=.14,plies=3,lay=.102,col=np.array([.86,.94,1.10])))
CAP=[.02]; XM=[.137]
def inside(v): v[:,0]=np.where(v[:,0]>XM[0],XM[0]+(v[:,0]-XM[0])*.4,v[:,0]); lim=.080 if XM[0]<.13 else .134; v[:,1]=np.where(np.abs(v[:,1])>lim,np.sign(v[:,1])*(lim+(np.abs(v[:,1])-lim)*.4),v[:,1]); return v   # nothing past today's box
def coil(t,K):
    """today's line (coilAt in coir-look.ts), Blender axes"""
    a=t*K['turns']*2*np.pi; r=(K['r0']+(K['r1']-K['r0'])*np.sqrt(t))*(1+.16*np.sin(a*1.5+.7)+.07*np.sin(a*3.7+2.1)); return np.stack([np.cos(a)*r*1.15,-np.sin(a)*r*.9,K['R']*(1.12+.16*np.sin(a*2.3+1))+0*a],-1)
def along(t0,t1,n,K):
    """n points evenly spaced on the coil between t0 and t1, with the length run so far from the coil's start"""
    T=np.linspace(0,1,4001)**2; P=coil(T,K); s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); a,b=np.interp([t0,t1],T,s); q=np.linspace(a,b,n); C=np.stack([np.interp(q,s,P[:,i]) for i in range(3)],1); return C,q
def axes(C): D=unit(np.gradient(C,axis=0)); S=unit(np.cross(D,[0,0,1.])); return D,S,np.cross(S,D)
def laid(bag,t0,t1,K,steps,rng,thin=None,ends=(True,True),rough=.05):
    """the strand: a section of 2 or 3 round plies turning as it goes, so that every edge runs along a ply"""
    p=K['plies']; R=K['R']; L=np.diff(along(t0,t1,2,K)[1])[0]; n=max(6,int(L/K['lay']*steps)); C,s=along(t0,t1,n+1,K); D,S,U=axes(C); turn=s/K['lay']*2*np.pi
    # section: valley, shoulder, shoulder, ... ; a yarn's two plies: a figure eight
    if p==3: th=np.concatenate([np.array([0,.36,.76])+q for q in range(3)])*2*np.pi/3; rr=np.tile([.77,1.015,1.015],3); sh=np.tile([.26,1.06,1.0],3)
    else: th=np.concatenate([np.array([0,.32,.68])+q for q in range(2)])*np.pi; rr=np.tile([.66,1.02,1.02],2); sh=np.tile([.34,1.05,1.0],2)
    m=len(th); th=np.append(th,th[0]+2*np.pi); rr=np.append(rr,rr[0]); sh=np.append(sh,sh[0]); k=np.ones(n+1)
    e=np.minimum(s-s[0] if ends[0] else 9,s[-1]-s if ends[1] else 9); k=np.interp(e,[0,.006,.02],[.25,.86,1.]); k=k*(1+rough*np.array([nz(q*60,1,p) for q in s]))
    if thin is not None: k=k*thin(s)
    a=th[None]+turn[:,None]; v=C[:,None]+(S[:,None]*np.cos(a)[...,None]+U[:,None]*np.sin(a)[...,None])*(rr[None]*k[:,None]*R)[...,None]; v[...,2]=np.maximum(v[...,2],.0004)
    tone=np.array([[nz(q*14+9*(j//3%p),j//3%p*5,3)+.8*nz(q*70,j*1.7,5) for j in range(m+1)] for q in s]); c=sh[None]*(1+.30*tone); c=c[...,None]*K['col']*(1+tone[...,None]*np.array([-.03,0,.09]))
    # fibres run along the ply: v along, u round it
    uv=np.stack([np.tile(np.arange(m+1)*R*2.2/3/.10,(n+1,1)),np.repeat((s/.16)[:,None],m+1,1)],-1); i,j=np.meshgrid(np.arange(n),np.arange(m),indexing='ij'); g=(i*(m+1)+j).ravel(); f=np.stack([g,g+m+1,g+m+2,g+1],1); V_=v.reshape(-1,3)
    # its own round plies as normals
    cen=np.concatenate([np.full(3,(q+.5)) for q in range(p)])*2*np.pi/p; cen=np.append(cen,cen[0]+2*np.pi); w=(th-cen); nn=np.cos(cen)[None]*0; ca=cen[None]+turn[:,None]; pc=C[:,None]+(S[:,None]*np.cos(ca)[...,None]+U[:,None]*np.sin(ca)[...,None])*(.50*R*k[:,None,None]); N=unit(v-pc); val=np.isin(np.arange(m+1)%3,[0]); N[:,val]=unit(np.cos(a)[:,val][...,None]*S[:,None]+np.sin(a)[:,val][...,None]*U[:,None])
    q=np.cross(V_[f[0,1]]-V_[f[0,0]],V_[f[0,3]]-V_[f[0,0]]); o=V_[f[0,0]]-C[0]; bag.add(V_,f if np.dot(q,o)>0 else f[:,::-1],uv.reshape(-1,2),c.reshape(-1,3),N.reshape(-1,3)); return n*m*2
def hair(bag,o,d,L,w,rng,col,bend=.4,two=False):
    """one loose fibre: a sliver, curved if it is long"""
    d=unit(d); sd=unit(np.cross(d,rng.normal(0,1,3)+[0,0,1.5])); up=np.array([0,0,1.]); q=rng.uniform(.75,1.25); uv0=rng.random(2)
    if two: m=o+d*L*.5+up*L*bend*.18; T=o+d*L*.96+rng.normal(0,.2,3)*L*bend-up*L*bend*.22; V_=np.array([o-sd*w,o+sd*w,m-sd*w*.8,m+sd*w*.8,T]); F=[[0,1,3],[0,3,2],[2,3,4]]; c=np.array([.75,.75,1,1,1.2])
    else: V_=np.array([o-sd*w,o+sd*w,o+d*L+rng.normal(0,.12,3)*L]); F=[[0,1,2]]; c=np.array([.8,.8,1.2])
    V_[:,2]=np.where(V_[:,2]>CAP[0],CAP[0]+(V_[:,2]-CAP[0])*.15,V_[:,2]); V_[:,2]=np.maximum(V_[:,2],.0006); V_=inside(V_); f=np.array(F); f=np.concatenate([f,f[:,::-1]]) if False else f; nn=unit(np.cross(sd,d)); nn=nn if nn[2]>0 else -nn; w_=np.cross(V_[f[0,1]]-V_[f[0,0]],V_[f[0,2]]-V_[f[0,0]]); f=f if np.dot(w_,nn)>0 else f[:,::-1]; bag.add(V_,f,uv0+np.column_stack([np.where(np.arange(len(V_))%2,.012,0),np.linspace(0,L/.16,len(V_))]),np.outer(c*q,col),np.tile(unit(nn+[0,0,.8]),(len(V_),1)))
def fuzz(bag,t0,t1,K,n,rng,l=(.006,.014),w=.0006,at=None,two=False,open_=None):
    C,s=along(t0,t1,600,K); D,S,U=axes(C); R=K['R']
    for k in range(n):
        i=int((rng.random() if at is None else at(rng))*599); a=rng.uniform(-.5,math.pi+.5); o=S[i]*math.cos(a)+U[i]*math.sin(a); d=o*rng.uniform(.35,1.0)+D[i]*rng.choice([-1,1])*rng.uniform(.5,1.3); hair(bag,C[i]+o*R*.80,d,rng.uniform(*l),w,rng,K['col']*np.array([1.12,1.12,1.10]),two=two)
def tuft(bag,t,K,sg,n,rng,l,spread,w=.0006):
    """an end come undone: fibres carrying on out of it, spreading"""
    C,_=along(max(t-.004,0),min(t+.004,1),3,K); D,S,U=axes(C); d=D[1]*sg
    for k in range(n): a=rng.uniform(0,2*math.pi); q=rng.random()**.5; o=S[1]*math.cos(a)+U[1]*math.sin(a); hair(bag,C[1]-d*.004+o*K['R']*.55*q,d+o*spread*q*rng.uniform(.5,1.2)-[0,0,.10],rng.uniform(*l),w,rng,K['col']*np.array([1.10,1.12,1.10]),two=True)
def strandend(bag,t,K,sg,rng,l,open_):
    """the plies themselves, let go of each other"""
    C,s=along(max(t-.004,0),min(t+.004,1),3,K); D,S,U=axes(C); d=D[1]*sg; p=K['plies']; r=K['R']*.50
    for q in range(p):
        a=q/p*2*math.pi+s[1]/K['lay']*2*math.pi; o=S[1]*math.cos(a)+U[1]*math.sin(a); b=C[1]-d*.006+o*r*.9; L=l*rng.uniform(.7,1.2); P=[b,b+d*L*.4+o*open_*L*.35,b+d*L*.95+o*open_*L*1.0+rng.normal(0,.12,3)*L-[0,0,.0]]; P=inside(np.array(P)); P[:,2]=np.clip(P[:,2],r*np.array([1,.9,.6]),.021); v,f,uv,c=tube(P,[r,r*.95,r*.40],5,5); n_=unit(v-np.repeat(catmull(P,5),6,0)); bag.add(v,f,np.column_stack([uv[:,0]*.1+q*.3,uv[:,1]*.1]),c*K['col']*np.interp(np.repeat(np.arange(5),6),[0,2,4],[.7,1,1.15])[:,None],n_)
        for k in range(4): hair(bag,P[2]-unit(P[2]-P[1])*.004,unit(P[2]-P[1])+rng.normal(0,.35,3),rng.uniform(.010,.022),.0005,rng,K['col']*1.12,two=False)
def flat(bag,t0,t1,K,n,wide=1.,z=1.7):
    C,s=along(t0,t1,n+1,K); D,S,U=axes(C); R=K['R']*wide; i=np.arange(n); q=C*[1,1,0]+[0,0,K['R']*z]; v=np.concatenate([q-S*R,q+S*R]); f=np.stack([i,i+n+1,i+n+2,i+1],1); w=np.cross(v[f[0,1]]-v[f[0,0]],v[f[0,3]]-v[f[0,0]]); bag.add(v,f if w[2]>0 else f[:,::-1],np.concatenate([np.column_stack([s*0,s/.16]),np.column_stack([s*0+.12,s/.16])]),np.tile(K['col']*.85,(2*n+2,1)),np.tile([0,0,1.],(2*n+2,1)))
def twist(bag,t0,t1,K,n):
    """the rope a few steps off: a roof of two slopes whose light and dark run aslant, as the plies do"""
    C,s=along(t0,t1,n+1,K); D,S,U=axes(C); R=K['R']; m=n+1; i=np.arange(n); per=max(3.0,n/(s[-1]-s[0])*K['lay']/K['plies']); w=[np.cos(2*np.pi*np.arange(m)/per)]*3; full=along(0,1,3000,K); dl=K['lay']/K['plies']*.42; pt=lambda q: np.stack([np.interp(np.clip(q,s[0],s[-1]),full[1],full[0][:,x]) for x in range(3)],1); Cl,Cr=pt(s-dl),pt(s+dl); Sl,Sr=axes(Cl)[1],axes(Cr)[1]
    v=np.concatenate([Cl-Sl*(R*(1.0+.13*w[0]))[:,None]-U*R*.6,C+U*(R*(.95+.10*w[1]))[:,None],Cr+Sr*(R*(1.0+.13*w[2]))[:,None]-U*R*.6]); v[:,2]=np.maximum(v[:,2],.0004); f=np.concatenate([np.stack([i+k*m,i+k*m+m,i+k*m+m+1,i+k*m+1],1) for k in(0,1)]); x=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,3]]-v[f[:,0]]).sum(0)
    c=np.concatenate([(b*(1+.50*q))[:,None]*K['col'] for b,q in zip((.66,.92,.66),w)]); bag.add(v,f if x[2]>0 else f[:,::-1],np.concatenate([np.column_stack([s*0+.07*k,s/.16]) for k in range(3)]),c,np.concatenate([unit(U*.45-S+D*w[0][:,None]*.35),unit(U+D*w[1][:,None]*.45),unit(U*.45+S+D*w[2][:,None]*.35)]))
def ridge(bag,t0,t1,K,n):
    """the rope from far away: a low roof of two slopes, so that it does not vanish when seen from the side"""
    C,s=along(t0,t1,n+1,K); D,S,U=axes(C); R=K['R']; m=n+1; i=np.arange(n); q=C*[1,1,0]; v=np.concatenate([q-S*R*1.15+[0,0,R*.5],q+[0,0,R*2.7],q+S*R*1.15+[0,0,R*.5]]); f=np.concatenate([np.stack([i+k*m,i+k*m+m,i+k*m+m+1,i+k*m+1],1) for k in(0,1)]); w=np.cross(v[f[0,1]]-v[f[0,0]],v[f[0,3]]-v[f[0,0]]); up=np.tile([0,0,1.],(m,1)); bag.add(v,f if w[2]>0 else f[:,::-1],np.concatenate([np.column_stack([s*0+.06*k,s/.16]) for k in range(3)]),np.repeat([.66,1.0,.66],m)[:,None]*K['col']*.92,np.concatenate([unit(up-S),up,unit(up+S)]))
def build(o):
    for st in o.states:
        K=KIND['yarn' if st in('fuzzy','smooth') else 'rope']; XM[0]=.126 if st in('fuzzy','smooth') else .137; CAP[0]=.0145 if st in('fuzzy','smooth') else .025; parts=[(0,.55),(.60,1)] if st=='broken' else [(0,1)]
        for lod in('near','mid','far','shadow'):
            o.shape(st,lod); b=Bag(); rng=np.random.default_rng(dict(fuzzy=1,smooth=2,rope=3,frayed=4,broken=5)[st])
            if lod=='near':
                C,s=along(0,1,2,K); worn=[.17,.47,.80]
                thin=(lambda s: 1-.52*sum(np.exp(-((s/1.03-q)/.026)**2) for q in worn)) if st=='frayed' else None
                for t0,t1 in parts: laid(b,t0,t1,K,(7.6 if st in('frayed','broken') else 8.9) if K['plies']==3 else 6.6,rng,thin=thin,rough=.20 if st=='fuzzy' else .05,ends=(t0==0,t1==1) if st=='broken' else (True,True))
                left=2480-b.tris(); 
                for t,sg in((0,-1),(1,1)): tuft(b,t,K,sg,12,rng,(.010,.022) if K['plies']==3 else (.006,.014),.45)
                if st=='fuzzy': K=dict(K,col=K['col']*1.10); fuzz(b,0,1,K,150,rng,(.012,.024),.00055,two=True); fuzz(b,0,1,K,2390-b.tris(),rng,(.009,.019),.0005)
                elif st=='smooth': fuzz(b,0,1,K,110,rng,(.004,.008),.0003)
                elif st=='rope': fuzz(b,0,1,K,215,rng,(.006,.015),.00042)
                elif st=='frayed':
                    for q in worn: fuzz(b,0,1,K,62,rng,(.014,.036),.0008,at=lambda r,q=q: np.clip(q+r.normal(0,.016),0,1),two=True)
                    fuzz(b,0,1,K,2390-b.tris(),rng,(.007,.017),.00045)
                else:
                    for t,sg in((.55,1),(.60,-1)): strandend(b,t,K,sg,rng,.016,.6); tuft(b,t,K,sg,46,rng,(.012,.028),.75,.0007)
                    fuzz(b,0,.55,K,70,rng,(.006,.014),.00042); fuzz(b,.60,1,K,30,rng,(.006,.014),.00042)
            elif lod=='mid':
                for t0,t1 in parts:
                    twist(b,t0,t1,K,int((74 if K['plies']==2 else 100)*(t1-t0)+.5))
                q=dict(fuzzy=60,smooth=0,rope=24,frayed=40,broken=0)[st]
                if q: fuzz(b,0,1,K,q,rng,(.012,.024) if st!='rope' else (.008,.016),.0014)
                if st=='broken': [tuft(b,t,K,sg,9,rng,(.018,.032),.8,.0018) for t,sg in((.55,1),(.60,-1))]
            else:
                for t0,t1 in parts:
                    if lod=='far': ridge(b,t0,t1,K,int(14*(t1-t0)+.5))
                    else: flat(b,t0,t1,K,int(19*(t1-t0)+.5))
            b.out(st+'_'+lod,'husk',smooth=180)
