"""sango-taku: a table of Acropora hyacinthus. One foot, a thin plate of branches that have grown together (ribs from below), a turf of short upright branchlets on top, a pale ragged growing rim. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *
from pictures import NUBS
from mathutils.geometry import delaunay_2d_cdt as cdt
BASE=np.array([.68,.50,.22]); RIM=np.array([.96,.84,1.0]); FOOT=np.array([.36,.31,.20])
def edge(a): return 1+.06*np.sin(a*5)+.04*np.sin(a*11+1)   # today's lobes (a: today's angle, z against x)
def top(x,y):
    """the plate is a shallow dish: lowest over the foot, rising to a rim that turns up a little, in soft waves"""
    r=np.hypot(x,y); a=np.arctan2(-y,x); return .428+.070*S(.05,1.05,r)**1.2+np.sin(a*7)*.010*r+.016*np.sin(a*3+1)*r*r+.012*NZ(np.stack([x,y,0*x],1),2.2,4)
def ring(k,n,jag=0,rng=None):
    a=np.arange(n)/n*2*np.pi+(.5*(np.log2(48/n)%2))*np.pi/n; q=edge(-a)*k
    if jag: a=a+rng.normal(0,.16,n)*2*np.pi/n; w=np.arange(n); q=edge(-a)*(1.0-jag*(.5+.5*np.cos(w*2*np.pi/3))*rng.uniform(.5,1.3,n)+rng.normal(0,.012,n))   # blunt growing ends, with bays between
    return q*np.cos(a),q*np.sin(a),a
def tint(x,y,seed=2):
    r=np.hypot(x,y)/edge(-np.arctan2(y,x)); P=np.stack([x,y,0*x],1); m=NZ(P,2.1,seed)*.5+NZ(P,6.,seed+3)*.35; c=mix(BASE*(.94+.30*m)[:,None],RIM,S(.80,1.02,r+.05*m)*.85); return mix(c,np.array([.50,.46,.24]),np.clip(m*1.6-.1,0,.55)*(1-S(.7,.9,r)))   # olive patches
SC=.50   # one picture is half a metre
def fringe(s,e,cx,cy,out,up,rng,pale,both=True,back=.8):
    """the growing edge: a tuft of branchlets on every step of the rim e, bending out and up, each to its own length; seen from both sides"""
    n=len(e); i_=np.arange(n); j=(i_+1)%n; o_=unit(np.c_[e[:,:2]-[cx,cy],0*e[:,0]]); m=(e+e[j])/2+(e[j]-e)*rng.uniform(-.22,.22,(n,1)); d=unit(o_+o_[j]); k=rng.uniform(.45,1.25,n)*(.72+.42*np.sin(i_*.9+1)*np.sin(i_*.37)); t=m+d*(out*k)[:,None]+np.array([0,0,1.])*(up*rng.uniform(.6,1.3,n)*k)[:,None]
    v=np.concatenate([e,e[j],t]); c0=tint(v[:,0],v[:,1]); c=np.concatenate([mix(c0[:2*n],RIM,pale*.55*np.ones(2*n)),np.tile(RIM*1.22,(n,1))*rng.uniform(.88,1.08,(n,1))]); u=(v[:,:2]+(v[:,2:]-e.mean(0)[2])*.6*v[:,:2])/SC; r=np.hypot(v[:,0],v[:,1]); i=np.arange(n); f=np.stack([i,i+2*n,i+n],1)
    f=np.array([q if np.cross(v[q[1]]-v[q[0]],v[q[2]]-v[q[0]])@(np.array([0,0,1.])-d[q[0]]*.3)>0 else q[::-1] for q in f]); s.add(v,f,u,c,r)
    if both: s.add(v-[0,0,.002],f[:,::-1],u,c*back,r)
TIER=((-.30,.20,.40,38,.036,1,6),(.34,-.33,.27,25,.032,3,3))   # two younger plates that have grown out over the old one: middle, reach, points, height, dice, inner points
def sheet(s,cx,cy,R,n,inner,lift,rng,lod,seed=0):
    """the upper skin of a plate or of a smaller one grown on it; returns its rim"""
    a=np.arange(n)/n*2*np.pi; q=edge(-a)*R if not seed else (1+.10*np.sin(a*3+seed)+.06*np.sin(a*5))*R; q=q*(1+.022*np.sin(a*17+seed)+.014*np.sin(a*29)) if lod!='far' else q; x,y=cx+q*np.cos(a),cy+q*np.sin(a); R_=np.stack([x,y],1)
    g=np.arange(inner)+.5; w=.90*np.sqrt(g/max(inner,1)); t=g*2.39996; k=edge(-t) if not seed else 1; P=np.stack([cx+w*k*R*np.cos(t),cy+w*k*R*np.sin(t)],1) if inner else np.zeros((0,2))
    G=np.concatenate([R_,P]); z=top(G[:,0],G[:,1])+lift; h=rng.uniform(-1,1,len(P)); z[n:]+=.013*h-(.010 if seed else 0)
    vs,_,f,ov,_,_=cdt([Vector(p) for p in G],[(i,(i+1)%n) for i in range(n)],[],1,1e-6); f=[tuple(ov[i][0] for i in t) for t in f]; v=np.c_[G,z]; f=[t if np.cross(v[t[1]]-v[t[0]],v[t[2]]-v[t[0]])[2]>0 else t[::-1] for t in f]; c=tint(G[:,0],G[:,1]); c[n:]*=(1+.10*h)[:,None]
    if seed: c[:n]=mix(c[:n],RIM,.38*np.ones(n))
    elif lod in('near','mid'):   # shade and old growth where the young plates lie over the old
        for X_,Y_,r_,*_ in TIER: d=np.hypot(G[:,0]-X_,G[:,1]-Y_); c=c*(1-.38*S(r_*1.45,r_*1.0,d))[:,None] if lod=='near' else mix(c,RIM*.95,.40*np.exp(-((d-r_)/.08)**2))
    s.add(v,f,G/SC,c,np.hypot(G[:,0],G[:,1])); return v[:n]
def plate(s,lod):
    rng=np.random.default_rng(6); sg={'near':(9,18,126),'mid':(8,40),'far':(16,),'shadow':(11,)}[lod]; TH=.014; n=sg[-1]
    e=sheet(s,0,0,{'near':.958,'mid':.945}.get(lod,1.0),n,{'near':56,'mid':14,'far':6,'shadow':0}[lod],0,rng,lod); X=[e]; I=[[(i,t) for i,t in enumerate(np.arange(n)/n*2*np.pi)]]
    if lod in('near','mid'):
        fringe(s,e,0,0,.062 if lod=='near' else .075,.030,rng,1.); 
    if lod=='near':
        for cx,cy,R,m,l,sd,inn in TIER:
            r=sheet(s,cx,cy,R,m,inn,l,rng,lod,sd); lowr=np.c_[cx+(r[:,0]-cx)*.84,cy+(r[:,1]-cy)*.84,0*r[:,0]]; lowr[:,2]=top(lowr[:,0],lowr[:,1])-.012; i=np.arange(m); j=(i+1)%m
            s.add(np.concatenate([r,lowr]),np.concatenate([np.stack([i,m+i,m+j],1),np.stack([i,m+j,j],1)]),np.concatenate([r[:,:2],lowr[:,:2]])/SC,np.concatenate([tint(r[:,0],r[:,1])*.7,tint(lowr[:,0],lowr[:,1])*.28]),np.hypot(*np.concatenate([r,lowr])[:,:2].T)); fringe(s,r,cx,cy,.036,.020,rng,.8,back=1.)
    # the underside: fused branches that run out from the foot, and the foot itself in one piece with them
    a=np.array([t for _,t in I[-1]]); rows=[e]; m=[n]
    prof={'near':[(.60,.400,18,.008),(.29,.352,11,.008),(.165,.29,9,.004),(.130,.17,9,.003),(.185,0,9,.010)],'mid':[(.42,.372,8,0),(.150,.25,5,0),(.185,0,5,0)],'far':[(.19,.33,4,0),(.17,0,4,0)],'shadow':[(.13,.34,4,0),(.17,0,4,0)]}[lod]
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
    c=mix(FOOT*1.2,BASE*.80,S(.10,.42,z)); c=mix(c,RIM*.8,S(.86,1.,r)*.6); F=np.array(f); V2=v[F]; uv=u[F].copy(); 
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
        if lod=='shadow': v[:,2]=np.where(v[:,2]>.4,.445,v[:,2])   # under the turf, or it would darken it
        print(lod,s.tris(),'tri, stretched',k.round(3)); s.out(f'table_{lod}','nubs',v)
    report(o,'table','table 0')
mats.extra('nubs',d='sango-eda/nubs_d.png',n='sango-eda/nubs_n.png',rough=.82,nstr=1.0,spec=.3,px=512,mul=(1.42,1.42,1.45))
