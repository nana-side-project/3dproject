"""sango-taku: a table of Acropora hyacinthus. One foot, a thin plate of branches that have grown together (ribs from below), a turf of short upright branchlets on top, a pale ragged growing rim. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *
from pictures import scatter
from mathutils.geometry import delaunay_2d_cdt as cdt
BASE=np.array([.64,.53,.33]); RIM=np.array([1.0,.92,.78]); FOOT=np.array([.36,.31,.20])
def edge(a): return 1+.06*np.sin(a*5)+.04*np.sin(a*11+1)   # today's lobes (a: today's angle, z against x)
def top(x,y):
    r=np.hypot(x,y); a=np.arctan2(-y,x); return .462+.028*S(.1,.95,r)+np.sin(a*7)*.012*r+.010*NZ(np.stack([x,y,0*x],1),2.6,4)
def ring(k,n,jag=0,rng=None):
    a=np.arange(n)/n*2*np.pi+(.5*(np.log2(48/n)%2))*np.pi/n; q=edge(-a)*k
    if jag: a=a+rng.normal(0,.16,n)*2*np.pi/n; w=np.arange(n); q=edge(-a)*(1.0-jag*(.5+.5*np.cos(w*2*np.pi/3))*rng.uniform(.5,1.3,n)+rng.normal(0,.012,n))   # blunt growing ends, with bays between
    return q*np.cos(a),q*np.sin(a),a
def zip_(A,B):
    """triangles between two rings of unlike count, each a list of (index, angle), counter-clockwise from above when A is inside"""
    f=[];i=j=0;n,m=len(A),len(B); a0=lambda i:A[i%n][1]+2*np.pi*(i//n); b0=lambda j:B[j%m][1]+2*np.pi*(j//m)
    while i<n or j<m:
        if j>=m or (i<n and a0(i+1)<=b0(j+1)): f.append((A[i%n][0],B[j%m][0],A[(i+1)%n][0])); i+=1
        else: f.append((A[i%n][0],B[j%m][0],B[(j+1)%m][0])); j+=1
    return f
def tint(x,y,seed=2):
    r=np.hypot(x,y)/edge(-np.arctan2(y,x)); P=np.stack([x,y,0*x],1); m=NZ(P,2.1,seed)*.5+NZ(P,6.,seed+3)*.35; c=mix(BASE*(.94+.30*m)[:,None],RIM,S(.80,1.02,r+.05*m)*.85); return mix(c,np.array([.50,.46,.24]),np.clip(m*1.6-.1,0,.55)*(1-S(.7,.9,r)))   # olive patches
TUFT=scatter(10,8,.16,21)   # the tallest branchlets of the picture: every modelled one is painted with one of them, foot at its edge and end at its middle
def plate(s,lod):
    rng=np.random.default_rng(6); K,U,sg={'near':((.46,.86,1.0),(),(9,30,75)),'mid':((.62,1.0),(),(9,30)),'far':((1.0,),(),(20,)),'shadow':((1.0,),(),(11,))}[lod]
    TH=.014; X=[];I=[];k=0; sc=.50
    n=sg[-1]; x,y,a=ring(K[-1],n,dict(near=.055,mid=.035).get(lod,0),rng); I=[[(i,t) for i,t in enumerate(a)]]; X=[np.stack([x,y,top(x,y)],1)]
    if lod in('near','mid'):
        # its top: a peak on the tallest branchlet of many tufts of the picture, low ground between, all one skin; so the turf stands up against the light and no edge shows
        gap={'near':.137,'mid':.345}[lod]; T_=np.array([q+[i,j] for i in range(-4,4) for j in range(-4,4) for q in TUFT])*sc; T_=T_[rng.permutation(len(T_))]; r=np.hypot(T_[:,0],T_[:,1])/edge(-np.arctan2(T_[:,1],T_[:,0])); T_=T_[r<.86]; P=[]
        for q in T_:
            if all(np.hypot(*(q-w))>gap for w in P): P.append(q)
        R_=X[0][:,:2]; tri=lambda pts:cdt([Vector(q) for q in pts],[],[],0,1e-6)[2]
        P=np.array(P); lowin=R_[1::1]*0; W=np.concatenate([P,R_*.93]); L=[W[list(t)].mean(0) for t in tri(W) if min(t)<len(P)]; L=[q for q in L if np.hypot(*q)<.90*edge(-math.atan2(q[1],q[0]))]
        G=np.concatenate([R_,P,np.array(L)]); vs,_,f,ov,_,_=cdt([Vector(q) for q in G],[(i,(i+1)%n) for i in range(n)],[],1,1e-6); assert len(vs)==len(G)
        r=np.hypot(P[:,0],P[:,1]); up=(.032 if lod=='near' else .040)*rng.uniform(.45,1.25,len(P)); z=np.concatenate([X[0][:,2]+.012*(np.arange(n)%2),np.minimum(top(P[:,0],P[:,1])+up,.544),top(np.array(L)[:,0],np.array(L)[:,1])-.012*(1-S(.45,.7,np.hypot(*np.array(L).T)))]); c=tint(G[:,0],G[:,1]); c[n:n+len(P)]*=1.08; c[n+len(P):]*=.80
        X=[np.c_[R_,z[:n]]]; v=np.c_[G,z]; f=[tuple(ov[i][0] for i in t) for t in f]
    else: v=np.r_[X[0],[[0,0,top(0*x[:1],0*x[:1])[0]+.03]]]; f=[(i,(i+1)%n,n) for i in range(n)]; c=tint(v[:,0],v[:,1])*.9
    f=[t if np.cross(v[t[1]]-v[t[0]],v[t[2]]-v[t[0]])[2]>0 else t[::-1] for t in f]; r=np.hypot(v[:,0],v[:,1]); s.add(v,f,v[:,:2]/sc,c,r)
    # the underside: fused branches that run out from the foot, and the foot itself in one piece with them
    n=sg[-1]; a=np.array([t for _,t in I[-1]]); e=X[-1].copy(); 
    if lod=='near':   # the edge is as thick as a branch
        d=(.013 if lod=='near' else .022); e2=e*[.978,.978,1]-[0,0,d]; ii=np.arange(n); w=np.r_[ii,0]; uu=np.arange(n+1)/n*round(2*np.pi/.5); rr=np.hypot(e[w,0],e[w,1]); s.add(np.concatenate([e[w],e2[w]]),[q for i in range(n) for q in((i,n+1+i,n+2+i),(i,n+2+i,i+1))],np.concatenate([np.c_[uu,np.zeros(n+1)],np.c_[uu,np.full(n+1,.05)]]),np.concatenate([tint(e[w,0],e[w,1]),mix(BASE,RIM,.8*np.ones(n+1))*1.2]),np.r_[rr,rr]); e=e2
    rows=[e]; m=[n]
    prof={'near':[(.55,.418,20,.008),(.27,.372,11,.007),(.165,.30,9,.004),(.130,.19,9,.003),(.142,.08,9,.004),(.185,0,9,.010)],'mid':[(.42,.388,9,0),(.150,.25,5,0),(.185,0,5,0)],'far':[(.19,.33,4,0),(.17,0,4,0)],'shadow':[(.13,.34,4,0),(.17,0,4,0)]}[lod]
    A=[a]
    for q,z,c_,rib in prof:
        aa=np.arange(c_)/c_*2*np.pi+.11*len(m); k_=edge(-aa) if q>.5 else 1+.10*np.sin(aa*2+1); w=q*k_; zz=z+np.where(np.arange(c_)%2,1,-1)*rib; 
        if q>.9: zz=top(w*np.cos(aa),w*np.sin(aa))-TH
        if z==0: zz=zz*0
        rows.append(np.stack([w*np.cos(aa),w*np.sin(aa),zz],1)); m.append(c_); A.append(aa)
    v=np.concatenate(rows); at=np.cumsum([0]+m); f=[]
    for i in range(len(m)-1): f+=[(p,r_,q) for p,q,r_ in zip_([(at[i+1]+j,t) for j,t in enumerate(A[i+1])],[(at[i]+j,t) for j,t in enumerate(A[i])])]
    # ribs: the picture drawn out along them, its seam where two rings close
    an=np.concatenate(A); r=np.hypot(v[:,0],v[:,1]); z=v[:,2]; L=np.where(z>.3,r,.2-(.34-z)); u=np.stack([an/(2*np.pi)*7,L/.60],1)
    c=mix(FOOT*1.5,BASE*1.05,S(.10,.42,z)); c=mix(c,RIM*.9,S(.8,1.,r)*.7); F=np.array(f); V2=v[F]; uv=u[F].copy(); 
    for t in uv: t[:,0]+=np.round((t[0,0]-t[:,0])/7)*7
    # one vertex for each side of the seam
    key={};nv=[];nu=[];nc=[];nt=[];nf=[]
    for t,w in zip(F,uv):
        g=[]
        for i,q in zip(t,w):
            kk=(i,round(q[0],4))
            if kk not in key: key[kk]=len(nv); nv.append(v[i]);nu.append(q);nc.append(c[i]);nt.append(r[i] if z[i]>.36 else 0)
            g.append(key[kk])
        nf.append(g)
    s.add(nv,nf,nu,nc,nt)
def build(o):
    F=o.frozen('table')
    for lod in('near','mid','far','shadow'):
        o.shape('table',lod); s=Soup(); plate(s,lod); 
        v,k=inbox(s.all()[0],F)
        if lod=='shadow': v[:,2]=np.where(v[:,2]>.4,.455,v[:,2])   # under the turf, or it would darken it
        print(lod,s.tris(),'tri, stretched',k.round(3)); s.out(f'table_{lod}','nubs',v)
    report(o,'table','table 0')
mats.extra('nubs',d='sango-eda/nubs_d.png',n='sango-eda/nubs_n.png',rough=.82,nstr=1.0,spec=.3,px=512,mul=(1.42,1.42,1.45))
