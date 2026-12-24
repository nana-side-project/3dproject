# The sail: a mat of アダン strips woven on the slant, its edges folded in as a hem. Spread and half woven, spread and torn, rolled and tied, rolled round the mast.
import mats
from helpers import *
mats.extra('sail',d='ho/sail_d.png',n='ho/sail_n.png',rough=.66,nstr=1.0,spec=.55,px=768,note='plain weave on the slant; one tile = .3168 m')
T=.3168; W_,L_=1.25,1.6; CORD=np.array([.70,.70,.66]); DRY=np.array([.94,1.08,1.42])
def ribbon(bag,C,w,cc,v,roll=0.,hw=.10,u=.5,N=None,col=3):
    """one strip along C, flat"""
    C=np.asarray(C,float); n=len(C); D=unit(np.gradient(C,axis=0)); up=np.tile([0,0,1.],(n,1)) if N is None else np.asarray(N,float); S=unit(np.cross(D,up)); U=np.cross(S,D); r_=np.broadcast_to(roll,n)[:,None]; S,U=S*np.cos(r_)+U*np.sin(r_),U*np.cos(r_)-S*np.sin(r_)
    w=np.broadcast_to(w,n)[:,None]; m=(col+u)/4; e=hw/4; i=np.arange(n-1); bag.add(np.concatenate([C-S*w,C+S*w]),np.stack([i,i+n,i+n+1,i+1],1),np.concatenate([np.column_stack([np.full(n,m-e),v]),np.column_stack([np.full(n,m+e),v])]),np.tile(np.broadcast_to(cc,(n,3)),(2,1)),np.concatenate([unit(U-S*.3),unit(U+S*.3)]))
def sheet(bag,P,uv,c,flip=False,back=0.):
    """a grid of points (r,k,3); back: a second face this far under it"""
    r,k=P.shape[:2]; n=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); n=unit(n)*(-1 if flip else 1); i,j=np.meshgrid(np.arange(r-1),np.arange(k-1),indexing='ij'); a=(i*k+j).ravel(); f=np.stack([a,a+1,a+k+1,a+k],1)
    g=np.cross(P[0,1]-P[0,0],P[1,0]-P[0,0]); f=f if np.dot(g,n[0,0])>0 else f[:,::-1]; c=np.broadcast_to(c,(r,k,3)); bag.add(P.reshape(-1,3),f,uv.reshape(-1,2),c.reshape(-1,3),n.reshape(-1,3))
    if back: bag.add((P-n*back).reshape(-1,3),f[:,::-1],uv.reshape(-1,2)*[1,-1],c.reshape(-1,3)*.8,-n.reshape(-1,3))
HEM=.024
def hem(e):
    """height over the ground by how far in from the edge: rounded edge, a doubled band, then the single mat"""
    return np.interp(e,[0,.003,HEM-.002,HEM+.002],[-.012,.0158,.0166,.0128])
def swell(x,y): return .0058*(np.sin(x*4.1-y*2.3)*np.sin(y*3.7)+.6*np.sin(x*9+y*5+1)*np.sin(x*3-y*8))+.0042
def spread(bag,lod,x0,x1,y0,y1,nx,ny,far=None,l=lambda y:0*y,r=lambda y:0*y,hems=(1,1,1),lift=None,back=0.,top=None):
    """a sheet of mat between x0+l(y), x1+r(y) and y0..y1 (Blender axes); hems: left, right, start; top(x): the far edge, not straight"""
    near=lod=='near'; edge=[0,.003,HEM-.002,HEM+.002] if near else [0,.004,HEM] if lod=='mid' else [0]
    def rows(a,b,n,h0,h1):
        lo=np.array(edge if h0 else [0]); hi=np.array(edge if h1 else [0]); return np.concatenate([a+lo[:-1] if h0 else [],np.linspace(a+lo[-1],b-hi[-1],n),(b-hi[:-1])[::-1] if h1 else []])
    X=rows(x0,x1,nx,hems[0],hems[1]); Y=rows(y0,y1,ny,hems[2],False); X,Y=np.meshgrid(X,Y); s=(X-x0)/(x1-x0); t=(Y-y0)/(y1-y0); Yn=Y
    if top is not None: Yn=y0+(Y-y0)*(1+(top(X)-y1)/(y1-y0)*t**6)
    Xn=X+l(Yn)*(1-s)+r(Yn)*s; e=np.minimum(np.minimum(X-x0 if hems[0] else 9,x1-X if hems[1] else 9),Y-y0 if hems[2] else 9); e=np.broadcast_to(e,X.shape)
    if lod in('near','mid'): Z=hem(e)+swell(Xn,Yn)-.001
    else: Z=.017+0*X
    if lift is not None: Z=Z+lift(Xn,Yn)
    c=(np.interp(e,[0,.003,HEM-.004,HEM+.0005,HEM+.012],[.62,1.04,1.06,.66,1.]) if near else np.interp(e,[0,.004,HEM],[.8,1.05,.95]) if lod=='mid' else 1+0*e)
    b=np.array([[nz(p*3.1,q*3.1,4)+.5*nz(p*8,q*8,1) for p,q in zip(u,v)] for u,v in zip(Xn,Yn)]); c=(c*(1+.24*b))[...,None]*(1+b[...,None]*np.array([-.02,0,.05])); uv=np.stack([Xn/T,Yn/T],-1); h=(e<HEM+.0001)&(e<8); uv=uv+np.where(h,.31,0)[...,None] if False else uv
    P=np.stack([Xn,Yn,Z],-1); sheet(bag,P,uv,c); 
    if back: # the edge that shows its thickness
        pass
    return P
def straw(rng): return DRY*(.68+.42*rng.random())*(1+(rng.random()-.5)*np.array([.14,0,-.3]))
def weaving(mat,st,lod):
    rng=np.random.default_rng(6); y1=L_/2-L_*.62   # Blender y: the mat's start is at +y (island -z); woven towards -y
    n=dict(near=(17,20),mid=(9,8),far=(3,3),shadow=(3,3))[lod]; tooth=lambda x: -.030*np.abs(((x*1.0/.112)%2)-1)-.020*np.sin(x*5+1)
    B=Bag(); spread(B,lod,-W_/2,W_/2,-L_/2,-y1,*n,top=(lambda x:-y1+tooth(x)) if lod in('near','mid') else None); put(mat,B)
    k_=dict(near=96,mid=36,far=12,shadow=9)[lod]; m=dict(near=9,mid=5,far=3,shadow=3)[lod]
    for k in range(k_):   # two families, slanting one way and the other, bent aside so that the weaver can reach the edge
        q=rng.random(9); x0=-W_/2+.01+(k+.5)/k_*(W_-.02); s=1 if k%2 else -1; L=(.735+.09*q[0]-.05*abs(x0)) if k%7 else .40+.2*q[0]; t=np.linspace(0,1,m)**1.35; a0=s*.78; a1=x0/W_*.62+s*(.10+.12*q[1])+(q[2]-.5)*.22
        T_=np.linspace(0,1,81); ss=lambda t: (lambda q:q*q*(3-2*q))(np.clip(t/(.42+.25*q[8]),0,1)); an=a0+(a1-a0)*ss(T_)+(q[3]-.5)*.5*np.sin(T_*4+q[4]*6)*T_; d=np.stack([np.sin(an),np.cos(an)],1)*L/80; p=np.vstack([[0,0],np.cumsum((d[1:]+d[:-1])/2,0)]); p=np.stack([np.interp(t,T_,p[:,i]) for i in(0,1)],1)+[x0-s*.012,-y1+tooth(x0)-.012]
        p[:,0]=np.clip(p[:,0],-.745-.02*q[5]*0,.735); p[:,1]=np.minimum(p[:,1],.90); lay=k%5; z=np.interp(t,[0,.06,.3,1],[.0165,.0190,.010+lay*.0030,.0055+lay*.0012])+.004*np.abs(np.sin(t*6+q[6]*6))*t*(1-t)*2
        w=.0068*dict(near=1,mid=1.7,far=3.6,shadow=3.6)[lod]*np.interp(t,[0,.9,1],[1,1,.6]); c=straw(rng)*(np.interp(t,[0,.05,.12],[.62,.8,1])[:,None] if lod=='near' else 1)*[.74,.86,.94,1.02,1.1][lay]
        ribbon(st,np.column_stack([p[:,0],-p[:,1],z if lod in('near','mid') else .013+lay*.0008+0*t]),w,c,.1+t*L*1.2,.7*np.sin(t*3+q[7]*6)*t*(lod=='near'),u=.18+.64*q[8])
def put(mat,B):
    """a spread sheet is built with its start at -y; the island's start (z -.8) is at Blender +y"""
    for v,f,uv,c,nr in zip(B.v,B.f,B.uv,B.c,B.nr): mat.v.append(v*[1,-1,1]); mat.f.append((f-0+0)[:,::-1]+mat.n-0); mat.uv.append(np.asarray(uv)*[1,-1]); mat.c.append(c); mat.nr.append(nr*[1,-1,1]); mat.sw.append(np.zeros((len(v),4)))
    mat.n+=B.n
def tear(y): return .18+(y/L_+.5)*-.30   # y as island z: where the slit runs
def torn(mat,st,lod):
    rng=np.random.default_rng(9); near=lod=='near'; jag=lambda y,s: (.015*(np.abs(((y/.045+s*.3)%2)-1)*2-1)+.006*np.sin(y*61+s)) if near else 0*y
    gap=lambda y: np.clip((y+.10)/.9,0,1)**.75*.050+.0005*0
    open_=lambda y: np.clip((y+.12)/.06,0,1)
    lf=lambda x,y: (np.clip(1-np.abs(x-tear(y))/.16,0,1)**2*np.clip((y-.05)/.75,0,1)*.013) if lod in('near','mid') else 0*x
    ny=dict(near=26,mid=9,far=4,shadow=4)[lod]; nx=dict(near=(11,7),mid=(5,4),far=(2,2),shadow=(2,2))[lod]
    B=Bag(); spread(B,lod,-W_/2,0,-L_/2,L_/2,nx[0],ny,r=lambda y: tear(y)-gap(y)+jag(y,0)*open_(y),hems=(1,0,1),lift=lf); spread(B,lod,0,W_/2,-L_/2,L_/2,nx[1],ny,l=lambda y: tear(y)+gap(y)+jag(y,1)*open_(y),hems=(0,1,1),lift=lf); put2(mat,B)
    if lod in('far','shadow'): return
    k_=64 if near else 16; m=6 if near else 3
    for k in range(k_):   # strips pulled loose along the slit, both slants
        q=rng.random(9); y=-.10+.89*(k+.5)/k_; s=1 if k%2 else -1; x=tear(y)+s*gap(y); L=(.03+.07*q[0]) if k%5 else .10+.09*q[0]; t=np.linspace(0,1,m); an=(.78 if q[1]<.5 else 2.36)*1.+(q[2]-.5)*.5+(q[3]-.5)*1.4*t; d=np.stack([-s*np.sin(an),np.cos(an)],1)*L/(m-1); p=np.vstack([[0,0],np.cumsum((d[1:]+d[:-1])/2,0)])+[x+s*.020,y]; p[:,1]=np.clip(p[:,1],-.8,.80)
        z0=.0185+lf(np.array([x]),np.array([y]))[0]; z=np.interp(t,[0,.45,1],[z0-.0075,z0+.002+.004*q[4],.009+.014*q[5]*(k%3==0)]); ribbon(st,np.column_stack([p[:,0],-p[:,1],z]),(.0064 if near else .011)*np.interp(t,[0,.8,1],[1,.95,.35]),straw(rng)*(.8+.35*q[6]),.1+t*L*1.2,.9*(q[7]-.5)*t,u=.18+.64*q[8])
put2=put
def roll(mat,ro,st,lod,up=False):
    """the mat wound up: a spiral you can see into at both ends, its last edge lying along it; two cords (three, furled)"""
    near=lod=='near'; R=.0735; th=.0062; seg=dict(near=22,mid=14,far=7,shadow=6)[lod]; rng=np.random.default_rng(12); core=np.array([-.026,.004]) if up else np.array([.006,-.002])
    # in the section: u right, v up, the roll's middle at 0. The outer turn is a full circle with a step where the last edge lies
    def rad(a): return R-.0055*np.clip(1-a/(2*np.pi),0,1)   # a from the loose edge backwards: under it by a mat's thickness after one turn
    nl=dict(near=10,mid=5,far=2,shadow=2)[lod]; X=np.linspace(-W_/2,W_/2,nl); ties=[-.4375,.4375]+([0.] if up else [])
    if near: X=np.sort(np.concatenate([X,[q+d for q in ties for d in(-.026,0,.026)],[-W_/2+.004,W_/2-.004]]))
    a0=2.0; a=np.linspace(0,2*np.pi,seg+1); sag=0 if up else .0
    def ring(x,k): # tie: pulled in under the cord
        p=1-.045*sum(np.exp(-((x-q)/.017)**2) for q in ties)*(near) ; wob=1+(.012*np.sin(x*7+a*2+1)+.010*np.sin(x*13-a*3))*(near or lod=='mid')*np.clip((W_/2-abs(x))/.05,0.35,1); r=rad(a)*p*wob; return np.stack([np.cos(a0-a)*r,np.sin(a0-a)*r],1)
    P=np.array([np.column_stack([np.full(seg+1,x),ring(x,0)]) for x in X]); arc=a*R
    uv=np.stack([np.repeat((X/T)[:,None],seg+1,1),np.repeat((arc/T)[None],len(X),0)],-1); bl=np.array([[nz(x*4,math.cos(t)*2,math.sin(t)*2) for t in a] for x in X]); edge=np.interp(W_/2-np.abs(X),[0,.004,.022,.028,.05],[.80,1.05,1.06,.72,1.]) if near else 1+0*X
    lipc=np.interp(a,[0,.05,.32,.38,.6,5.9,6.28],[1.05,1.06,1.04,.74,1.,1.,.55]) if near else 1+0*a; tie=1-.38*sum(np.exp(-((np.abs(X-q)-.011)/.006)**2) for q in ties)*near
    c=((1+.12*bl)*edge[:,None]*lipc[None]*tie[:,None])[...,None]*np.array([1.,.985,.95]); sheet(mat,P,uv,c)
    if np.dot(np.cross(P[0,1]-P[0,0],P[1,0]-P[0,0]),P[0,0]*[0,1,1])<0: mat.f[-1]=mat.f[-1][:,::-1]
    if np.dot(mat.nr[-1][3],P[0,3]*[0,1,1])<0: mat.nr[-1]*=-1
    if near:   # the step: the loose edge's own thickness
        q0=P[:,0]; q1=P[:,-1]; n_=np.tile([0,math.cos(a0+1.57),math.sin(a0+1.57)],(2*len(X),1)); i=np.arange(len(X)-1); k=len(X); f=np.stack([i,i+1,i+k+1,i+k],1); g=np.cross(q0[1]-q0[0],q1[1]-q0[0]); f=f if np.dot(g,n_[0])>0 else f[:,::-1]; mat.add(np.concatenate([q0,q1]),f,np.concatenate([uv[:,0],uv[:,0]+[0,.02]]),np.concatenate([c[:,0]*.8,c[:,0]*.4]),n_)
    # the ends: the spiral itself, going in a hand's breadth, over a dark bottom
    turns=dict(near=3.0,mid=0,far=0,shadow=0)[lod]
    for s in(-1,1):
        x=s*W_/2
        if near:
            m=int(turns*13)+1; b=np.linspace(0,turns*2*np.pi,m); f_=b/(turns*2*np.pi); g_=np.clip((b-2*np.pi)/(b[-1]-2*np.pi),0,1); r=np.where(b<2*np.pi,np.array([rad(2*np.pi-q) for q in b])-.0010,(R-.0065)*(1-g_*(.50 if up else .72))); ab=a0+b; f_=g_; cen=np.outer(f_**1.2,core); Q=np.stack([np.cos(ab)*r,np.sin(ab)*r],1)+cen; Qi=np.stack([np.cos(ab)*(r-th*.42),np.sin(ab)*(r-th*.42)],1)+cen; tel=.004*np.sin(b*.9+s)-.0035*f_*3; xe=np.minimum(np.abs(x)+tel-.001,W_/2-.0005)*s; dp=.040; nrm=unit(np.column_stack([0*b,np.cos(ab),np.sin(ab)])); dark=np.linspace(1.,.72,m)[:,None]
            i=np.arange(m-1); base=lambda A,xx: np.column_stack([xx,A])
            for A,B_,n_,cA,cB in((base(Q,xe),base(Q,xe-s*dp),nrm,.80,.16),(base(Qi,xe),base(Qi,xe-s*dp),-nrm,.70,.14),(base(Q,xe),base(Qi,xe),np.tile([s,0,0],(m,1)),1.12,1.0)):
                v=np.concatenate([A,B_]); f=np.stack([i,i+1,i+m+1,i+m],1); g=np.cross(v[f[0,1]]-v[f[0,0]],v[f[0,3]]-v[f[0,0]]); f=f if np.dot(g,n_[0])>0 else f[:,::-1]; u_=np.concatenate([np.column_stack([A[:,0]/T,b*.05/T]),np.column_stack([B_[:,0]/T+(.01 if B_ is not None else 0),b*.05/T])]); mat.add(v,f,u_,np.concatenate([np.ones((m,3))*cA*dark,np.ones((m,3))*cB*dark])*[1,.97,.9],np.tile(n_,(2,1)))
            d_=x-s*.038
        else: d_=x-s*.001
        k=seg; t=np.linspace(0,2*np.pi,k,endpoint=False); v=np.vstack([np.column_stack([np.full(k,d_),np.cos(t)*R*(.90 if near else .955),np.sin(t)*R*(.90 if near else .955)]),[d_,*core]]); f=np.array([[j,(j+1)%k,k] if s>0 else [(j+1)%k,j,k] for j in range(k)]); mat.add(v,f,np.column_stack([v[:,1]/T,v[:,2]/T]),np.tile(np.array([.10,.09,.075]) if near else np.array([.50,.47,.42]),(k+1,1)),np.tile([s,0,0],(k+1,1)))
    if lod in('far','shadow'): return
    # cords, wound three times and knotted on top, the ends hanging
    for ti,x0 in enumerate(ties):
        rr=.0042; tn=2 if up else 3; n=tn*(13 if near else 9); t=np.linspace(0,tn*2*np.pi,n) if near else np.linspace(0,2*np.pi,11); q=R*.955+rr*.75 if near else R+.0005; h=(t/(tn*2*np.pi)-.5)*tn*rr*2.0 if near else 0*t; ka=2.39; A=np.column_stack([x0+h,np.cos(ka-t)*q,np.sin(ka-t)*q])
        if near:
            v,f,uv,c=tube(A,[rr]*n,n,5); uv=np.stack([np.tile(np.linspace(0,1,6),n),np.repeat(np.linspace(0,tn*2*np.pi*q/(rr*7),n),6)],1); ro.append((v,f,uv,c*CORD*np.random.default_rng(ti).uniform(.9,1.1)))
            o=np.array([x0,math.cos(ka)*(q+rr),math.sin(ka)*(q+rr)]); nn=np.array([0,math.cos(ka),math.sin(ka)]); tt=np.array([0,math.sin(ka),-math.cos(ka)]); ex=np.array([1.,0,0])
            K=[o+ex*.010-tt*.004,o+nn*.003+tt*.008-ex*.004,o+nn*.007-ex*.010-tt*.002,o+nn*.007-tt*.010+ex*.002,o+nn*.004+ex*.012+tt*.004,o+nn*.002+tt*.010]; kn=[(K,[rr]*6,12)]
            for s in(-1,1): e=o+nn*.004+ex*s*.006; P=[e,e+ex*s*.016-tt*.010+nn*.004,e+ex*s*.024-tt*.034-nn*.0058,e+ex*s*.026-tt*.054-nn*.0215]; kn.append((P,[rr,rr,rr,rr*1.25],6))
            for P,r_,m in kn:
                v,f,uv,c=tube(P,r_,m,6); L=len(P)*.012; uv=np.stack([np.tile(np.linspace(0,1,7),m),np.repeat(np.linspace(0,L/(rr*7),m),7)],1); ro.append((v,f,uv,c*CORD*1.05))
                ax=unit(v[-7:-1].mean(0)-v[-14:-8].mean(0)); v=np.vstack([v[-7:-1],v[-7:-1].mean(0)+ax*.0015]); fw=np.dot(np.cross(v[1]-v[0],v[6]-v[0]),ax)>0; ro.append((v,np.array([[i,(i+1)%6,6] if fw else [(i+1)%6,i,6] for i in range(6)]),np.full((7,2),.4),np.full((7,3),1.)*CORD*1.25))
        else:
            w=.0135; e=np.stack([np.concatenate([A-[w,0,0],A+[w,0,0]])],0)[0]; m=len(A); i=np.arange(m-1); f=np.stack([i,i+1,i+m+1,i+m],1); g=np.cross(e[1]-e[0],e[m]-e[0]); f=f if np.dot(g,A[0]*[0,1,1])>0 else f[:,::-1]; ro.append((e,f,np.concatenate([np.column_stack([t*0,t*3]),np.column_stack([t*0+.75,t*3])]),np.tile(CORD,(2*m,1))))
def build(o):
    for lod in('near','mid','far','shadow'):
        for s in('weaving','torn'):
            o.shape(s,lod); m,b=Bag(),Bag(); (weaving if s=='weaving' else torn)(m,b,lod); m.out('mat_'+lod,'sail',smooth=180); b.out('strips_'+lod,'pand',smooth=180)
        for s in('done','furled'):
            o.shape(s,lod); m=Bag(); ro=[]; roll(m,ro,None,lod,s=='furled'); r=Bag(); [r.add(*q) for q in ro]
            L=[m.out('roll_'+lod,'sail',smooth=180),r.out('cord_'+lod,'rope',smooth=180)]
            A=Matrix.Translation((0,0,.075)) if s=='done' else Matrix(((0,0,-1,-.075),(0,1,0,0),(1,0,0,0),(0,0,0,1)))
            o.move(s,lod,A)
        for s in o.states:
            if lod in('near','mid') and s in('weaving','torn'): pass
