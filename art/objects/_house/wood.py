# Round poles and the ropes that tie them, for the pieces of the house and the hut. Everything is worked out where the piece stands in the finished building
# (places.json: read from the island's own code by places.mjs) and handed over in the piece's own space, so that a rope of one piece meets the pole of another.
from helpers import *
import json,os
PL=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/places.json'))
G=lambda p:np.array([p[0],-p[2],p[1]],float)                       # island -> Blender
C_=np.array([[1,0,0,0],[0,0,-1,0],[0,1,0,0],[0,0,0,1]],float)      # the same as a matrix
def inv(what,i):
    """house space -> the piece's own space (both Blender axes)"""
    M=np.array(PL[what][i]['matrix'],float).reshape(4,4).T; return Matrix((C_@np.linalg.inv(M)@C_.T).tolist())
class Pole:
    """a pole as it stands: at(t) its middle, rad(t) its thickness, t from 0 at the foot to 1 at the top. The same pole is the same whoever asks"""
    def __init__(s,what,i,k=0,bend=.006):
        q=PL[what][i]['poles'][k]; s.a,s.b=G(q['foot']),G(q['top']); s.ra,s.rb=q['r']; s.L=np.linalg.norm(s.b-s.a); s.ax=(s.b-s.a)/s.L; s.seed=(i*7+k*3+(100 if what=='hut' else 0)); rng=np.random.default_rng(s.seed)
        F=np.array(frame((0,0,0),s.ax))[:3,:3]; s.X,s.Y=F[:,0],F[:,1]; a=rng.random()*6.28; s.w=(s.X*math.cos(a)+s.Y*math.sin(a))*bend*rng.uniform(.7,1.2); s.w2=(s.X*math.cos(a+1.8)+s.Y*math.sin(a+1.8))*bend*.45*rng.uniform(.6,1.2)
    def at(s,t): t=np.asarray(t,float); return s.a+s.ax*(t*s.L)[...,None]+s.w*np.sin(t*math.pi)[...,None]+s.w2*np.sin(t*2*math.pi)[...,None]
    def rad(s,t): return s.ra+(s.rb-s.ra)*t
    def near(s,p): return float(np.clip((np.asarray(p)-s.a)@s.ax/s.L,0,1))
def hewn(P,M,name,seg,rings,col,m='wood',end='end',knots=2,wob=.055,t0=0.,t1=1.,round_=.10,shade=None,plumb=False):
    """the pole itself: peeled with a knife, so never quite round; knots; ends rubbed round. Never thicker than today's"""
    rng=np.random.default_rng(P.seed+50); T=list(np.linspace(t0,t1,rings)); K=[]
    for _ in range(knots):
        k=rng.uniform(.10,.90); K.append((k,rng.random()*6.28)); T+=[k-.035/P.L,k,k+.035/P.L]
    T=np.array(sorted(T)); T=T[(T>=t0)&(T<=t1)]; e=.012/P.L; T=np.concatenate([[t0,t0+e],T[(T>t0+2*e)&(T<t1-2*e)],[t1-e,t1]]); th=np.arange(seg+1)/seg*2*math.pi; n=len(T); C=P.at(T); vs=[];uv=[];cc=[]; u0=rng.random(2)*5
    h=unit(P.ax*[1,1,0]); lowest=P.at(T[0])-unit(np.cross(np.cross(P.ax,[0,0,1.]),P.ax))*P.rad(T[0])   # plumb: the foot is cut upright, its under edge as long as ever
    for i,t in enumerate(T):
        for j,a in enumerate(th):
            a_=th[j%seg]; r=P.rad(t)*(1-round_*(i in(0,n-1))); f=nz(math.cos(a_)*1.3+P.seed,math.sin(a_)*1.3,t*P.L*2.2); g=nz(math.cos(a_)*3+P.seed,math.sin(a_)*3,t*P.L*7); w=1-wob*(.5+.5*f)*1.2-.010*max(0,g); c=1+.14*f+.16*nz(t*P.L*1.7,P.seed,a_*.4)-(.18 if i in(0,n-1) else 0)
            for kt,ka in K:
                d=math.hypot((t-kt)*P.L/.036,((a_-ka+math.pi)%(2*math.pi)-math.pi)/.55)
                if d<1.6: b=max(0,1-d/1.6); w+=.075*b; c*=1-.50*b
            w=min(w,1.02); q=C[i]+(P.X*math.cos(a)+P.Y*math.sin(a))*r*w; q=q+P.ax*max(0,(lowest-q)@h)/(P.ax@h) if plumb and i<3 else q; vs.append(q); uv.append((t*P.L*.9+u0[0],j/seg+u0[1])); gy=np.clip(.5+1.2*nz(math.cos(a_)*1.1+P.seed,math.sin(a_)*1.1,t*P.L*1.1+5),0,1); cc.append(np.array(col)*(1-gy*np.array([.16,.06,-.04]))*c*(shade(t,q) if shade else 1))
    i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); add(name,np.array(vs),np.stack([g,g+1,g+seg+2,g+seg+1],1),m,uv=np.array(uv),col=np.array(cc),M=M,smooth=180)
    vs=np.array(vs).reshape(n,seg+1,3)
    for q,s in((0,-1),(n-1,1)):   # the cut ends: rings of the year, a little hollow and dark at the rim
        R=vs[q][:seg]; cen=R.mean(0); out=-h if plumb and q==0 else s*P.ax; lip=cen+(R-cen)*.88+out*.004; t=th[:seg]; i=np.arange(seg); j=(i+1)%seg; U=np.stack([np.cos(t),np.sin(t)],1); f=np.concatenate([np.stack([i,j,seg+j],1),np.stack([i,seg+j,seg+i],1),np.stack([seg+i,seg+j,np.full(seg,2*seg)],1)]) if seg>6 else np.stack([i,j,np.full(seg,seg)],1); V_=np.vstack([R,lip,cen+out*.005]) if seg>6 else np.vstack([R,cen]); uvv=np.vstack([U*.46+.5,U*.40+.5,[.5,.5]]) if seg>6 else np.vstack([U*.45+.5,[.5,.5]])
        k=np.asarray(col)*(shade(T[q],cen) if shade else 1)*1.05; add(f'{name}_e{q}',V_,f if s>0 else f[:,::-1],end,uv=uvv,col=np.vstack([np.tile(k*.75,(seg,1)),np.tile(k,(len(V_)-seg,1))]),M=M,smooth=40)
def _ray(p,q,w,ok=None):
    """how far out from the middle the ray w meets these edges (2D), 0 if it meets none"""
    e=q-p; d=w[0]*e[:,1]-w[1]*e[:,0]; d=np.where(abs(d)<1e-9,1e-9,d); t=(p[:,0]*e[:,1]-p[:,1]*e[:,0])/d; s=(p[:,0]*w[1]-p[:,1]*w[0])/d; m=(s>=-1e-6)&(s<=1+1e-6)&(t>0)
    if ok is not None: m&=ok
    return float(t[m].max()) if m.any() else 0.
def _hull(X):
    P_=sorted(map(tuple,np.round(X,6))); 
    def half(p):
        h=[]
        for q in p:
            while len(h)>1 and (h[-1][0]-h[-2][0])*(q[1]-h[-2][1])-(h[-1][1]-h[-2][1])*(q[0]-h[-2][0])<=0: h.pop()
            h.append(q)
        return h[:-1]
    return np.array(half(P_)+half(P_[::-1]))
def loops(name,c,D,poles,M,r=.010,turns=2.5,pitch=None,n=14,seg=4,start=0.,tail=.06,seed=0,col=(.88,.92,.98),lod='near'):
    """rope pulled tight round all these poles, square to D, at c: a hull of what the poles really are there, their ends counted, then drawn in to the wood as a lashing is. tail: the loose end"""
    D=unit(np.asarray(D,float)); c=np.asarray(c,float); u=unit(np.cross(D,[.31,.52,.8])); v=np.cross(D,u); pitch=pitch or r*2.02; Q=[]; N_=int(turns*48); G_=[]; ph=np.arange(32)/32*2*math.pi
    for P in poles:
        k=P.ax@D
        if abs(k)<.12: continue
        t0=float(np.clip(((c-P.a)@D)/(k*P.L),0,1)); m=P.at(t0)-P.ax*t0*P.L; G_.append((m+(P.X*np.cos(ph)[:,None]+P.Y*np.sin(ph)[:,None])*P.rad(t0)*.945,P,k))
    for i in range(N_+1):
        a=start+i/48*2*math.pi; w=np.array([math.cos(a),math.sin(a)]); cc=c+D*((i/48-turns/2)*pitch); X=[]; hit=0.
        for g,P,k in G_:
            t=((cc-g)@D)/k; ok=(t>=-.004)&(t<=P.L+.004); q=g+P.ax*t[:,None]-cc; q=np.stack([q@u,q@v],1); X.append(q[ok]); e=np.roll(q,-1,0); hit=max(hit,_ray(q,e,w,ok&np.roll(ok,-1)))
        X=np.concatenate(X); H=_hull(X); far=_ray(H,np.roll(H,-1,0),w); Q.append((cc,u*w[0]+v*w[1],hit,far))
    hit=np.array([q[2] for q in Q]); far=np.array([q[3] for q in Q]); h=np.where(hit>0,hit+(far-hit)*.32,far); K=np.exp(-(np.arange(-7,8)/3.6)**2); h=np.maximum(np.convolve(np.pad(h,7,'edge'),K/K.sum(),'valid'),hit)
    Q=[cc+w*(x+r*.80) for (cc,w,_,_),x in zip(Q,h)]; Q=np.array(Q); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]); L=.5*L/L[-1]+.5*np.linspace(0,1,len(L)); m=max(6,int(turns*n)); s=np.linspace(0,1,m); R=np.stack([np.interp(s,L,Q[:,k]) for k in range(3)],1)
    if tail:
        d=unit(R[-1]-R[-2]); o=unit(R[-1]-c-D*((R[-1]-c)@D)); R=np.vstack([R,R[-1]+d*r*1.5+o*r*.45,R[-1]+d*r*2.1+o*r*.75-np.array([0,0,tail*.5]),R[-1]+d*r*1.9+o*r*.5-np.array([0,0,tail])])
    T_,X,Y=frames(R); th=np.linspace(0,2*math.pi,seg+1); k=len(R); V_=(R[:,None]+r*(np.cos(th)[None,:,None]*X[:,None]+np.sin(th)[None,:,None]*Y[:,None])).reshape(-1,3); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(R,axis=0),axis=1))])
    i,j=np.meshgrid(np.arange(k-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); f=np.stack([g,g+1,g+seg+2,g+seg+1],1); q=(k-1)*(seg+1); e=[[q,q+x,q+x+1] for x in range(1,seg-1)]; f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]],np.array(e)])
    sh=np.repeat(1+.10*np.array([nz(x*9,seed,1.) for x in L]),seg+1)[:,None]*np.asarray(col); return add(name,V_,f,'rope',uv=np.stack([np.tile(np.linspace(0,1,seg+1),k),np.repeat(L/(r*7),seg+1)],1),col=sh,M=M,smooth=180)
def cross(name,p1,p2,M,at=None,r=.010,turns=2.,also=(),seed=0,lod='near',tail=.06,det=None,side=1.,**k):
    """two poles tied where they cross: tight turns on the first beside the second, and rope slung across both"""
    if at is None:   # where the two lines pass closest
        d1,d2=p1.ax,p2.ax; w=p1.a-p2.a; b=d1@d2; s=(b*(d2@w)-(d1@w))/(1-b*b); at=(p1.a+d1*s+p2.a+d2*((d2@w)+b*s))/2
    a,b=p1.ax,p2.ax; b=b if a@b>=0 else -b; near=lod=='near'; det=det or dict(n=10 if near else 5,seg=3); t=p1.near(at); sn=max(.45,math.sqrt(max(0,1-(a@b)**2))); d=(p2.rad(p2.near(at))/sn+p1.rad(t)*abs(a@b)/sn+r*(1.5 if near else 1.2)*side); tl=tail
    for q in(-1,1):   # tight turns round the first pole on either side of the second
        x=t+q*d/p1.L
        if .012/p1.L<x<1-.012/p1.L: loops(f'{name}{q}',p1.at(x),p1.ax,(p1,),M,r=r,turns=(turns if near else 1.),start=q*1.6+seed,tail=tl if near else 0,seed=seed+q,**det,**k); tl=0
    if near: e,g=unit(a+b),unit(a-b); loops(name+'x',at,e if (seed%2 or a@b>.42) else g,(p1,p2,*also),M,r=r*1.02,turns=1.35,start=seed,tail=0,seed=seed+5,n=det['n']+2,seg=3,**k)   # and one across both
def collar(name,c,ax,R,M,h=.05,seg=6):
    """a tie seen from far away: a short sleeve of rope"""
    F=np.array(frame(c,ax)); t=np.arange(seg)/seg*2*math.pi; A=np.stack([np.cos(t)*R,np.sin(t)*R],1); v=np.vstack([np.column_stack([A,np.full(seg,-h)]),np.column_stack([A,np.full(seg,h)])])@F[:3,:3].T+np.asarray(c); i=np.arange(seg); j=(i+1)%seg; add(name,v,np.stack([i,j,seg+j,seg+i],1),'rope',uv=np.stack([np.tile(i/seg*3,2),np.repeat([0,.6],seg)],1),M=M,smooth=60)
def stub(P,M,name,seg,col,k=1.,m='wood',n=2,t0=0.,t1=1.):
    """the plain pole for far away and for the shadow, closed"""
    t=np.arange(seg)/seg*2*math.pi; T=np.linspace(t0,t1,n); vs=np.concatenate([P.at(x)+(P.X*np.cos(t)[:,None]+P.Y*np.sin(t)[:,None])*P.rad(x)*k for x in T]); f=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[tuple(range(seg))[::-1],tuple(range((n-1)*seg,n*seg))]
    return add(name,vs,f,m,uv=np.stack([np.repeat(T*P.L*.9,seg),np.tile(np.abs(np.arange(seg)/seg*2-1)*.5,n)],1),col=np.tile(col,(len(vs),1)),M=M,smooth=60)
def same(o,state,P,M,tol=.006):
    """the bare pole (its ropes apart) must have today's length and thickness: stops the build if not"""
    p=np.concatenate([np.array([M@q.matrix_world.inverted()@q.matrix_world@v.co for v in q.data.vertices]) for q in o.meshes(state,'near') if q.data.materials[0].name.split('.')[0]!='rope']); ax=M.to_3x3()@Vector(P.ax); a=M@Vector(P.a); d=np.array([(Vector(x)-a) for x in p]); s=d@np.array(ax); r=np.linalg.norm(d-np.outer(s,np.array(ax)),axis=1)
    if abs(s.min())>tol or abs(s.max()-P.L)>tol or r.max()>max(P.ra,P.rb)+tol+.008 or r.max()<max(P.ra,P.rb)*.85: raise SystemExit(f"{o.id} {state}: pole from {s.min():.3f} to {s.max():.3f} of {P.L:.3f}, thickness {r.max():.4f} of {P.ra:.4f}: not today's pole")
