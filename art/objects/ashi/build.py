import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
def stem(b,P,r0,r1,seg,col,rng,ends=True,nodes=()):
    """one reed along the points P; nodes: shares of the length with a joint"""
    P=np.asarray(P,float); n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; A=np.cross(T,[0,.3,1.]); A/=np.linalg.norm(A,axis=1)[:,None]; B=np.cross(T,A); t=np.arange(seg+1)/seg*2*math.pi+rng.uniform(0,6); R=np.linspace(r0,r1,n); L=np.linalg.norm(P[-1]-P[0]); s=np.linspace(0,1,n); V_=(P[:,None]+R[:,None,None]*(np.cos(t)[None,:,None]*A[:,None]+np.sin(t)[None,:,None]*B[:,None])).reshape(-1,3); k=np.array([.62 if q in nodes else 1. for q in range(n)]); C=np.repeat(k,seg+1)[:,None]*np.asarray(col); U=np.column_stack([np.tile(np.arange(seg+1)/seg*.12,n)+rng.random(),np.repeat(s*L*1.2,seg+1)+rng.random()])
    i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); m=seg+1; b.add(V_,np.stack([g,g+1,g+m+1,g+m],1),U,C)
    if ends:
        for e,f in((0,-1),(n-1,1)):
            q=V_[e*m:e*m+seg]; F=np.array([(0,j,j+1) for j in range(1,seg-1)]); d=np.dot(np.cross(q[1]-q[0],q[2]-q[0]),T[e])*f; b.add(q,F if d>0 else F[:,::-1],np.full((seg,2),.5)+rng.random(),np.full((seg,3),1.)*np.array([.17,.13,.09])*(1. if f<0 else .8))
def blade(b,p,d,s,up,L,w,bend,col,rng,n=2):
    P=[];U=[];u=rng.random()
    for i in range(n+1):
        t=i/n; c=p+d*L*t+up*bend*t*t; W=w*(1-.75*t**1.5); P+=[c-s*W,c+s*W]; U+=[[u,t*L*1.4],[u+.03,t*L*1.4]]
    P=P[:-2]+[(P[-1]+P[-2])/2]; U=U[:-2]+[U[-1]]; F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n-1)]; T=[(2*n-2,2*n-1,2*n)]
    if F: b.add(np.array(P)[:2*n],np.array(F),np.array(U)[:2*n],np.full((2*n,3),1.)*col)
    b.add(np.array(P)[-3:],np.array([(0,1,2)]),np.array(U)[-3:],np.full((3,3),1.)*col)
def reeds(l):
    N=l=='near'; rng=np.random.default_rng(5); b=Bag(); R=.0805
    ring=26 if N else 13; seg=5 if N else 4; rr=.0098 if N else .019
    for i in range(ring):
        a=i/ring*6.2832; q=R*(1 if i%2 else .965)-(0 if N else .012); y,z=math.sin(a)*q,math.cos(a)*q; e=rng.uniform(0,.035,2); g=rng.uniform(.72,1.12); c=np.array([1.0,.98,.80] if rng.random()<.7 else [.86,.98,.62])*g; j=rng.uniform(-.004,.004,(4,2)); X=np.array([-.65+e[0],rng.uniform(-.36,-.20),rng.uniform(.02,.2),.64-e[1]*1.6]); sq=np.array([1,.97,.97,1.02]); X=X[[0,1,3]]; j=j[:3]; sq=sq[[0,1,3]]
        stem(b,np.column_stack([X,z*sq+j[:,0],.09+y*sq+j[:,1]])*[1,-1,1],rr*rng.uniform(.88,1.08),rr*.72,seg,c,rng,N,(1,))
    if N:   # the ends of the reeds inside, seen at both cut faces
        for sx,m,rr in((-1,28,.0112),(1,14,.0100)):
            for k in range(m):
                r=.070*math.sqrt((k+.4)/m); a=k*2.39996; x=sx*(.640-rng.uniform(0,.028)); p=V(x,r*math.cos(a),.09+r*math.sin(a)); stem(b,[p-V(.045,0,0),p] if sx>0 else [p,p+V(.045,0,0)],rr,rr,5,np.array([.95,.9,.72])*rng.uniform(.55,.95),rng)
    b.out('reeds_'+l,'thatch',smooth=50)
    t=np.arange(6)/6*6.2832; P=np.vstack([np.column_stack([np.full(6,x),.074*np.cos(t),.09+.074*np.sin(t)]) for x in(-.60,.59)]); q=np.arange(6); w=(q+1)%6; add('core_'+l,P,np.vstack([np.stack([q,w,w+6],1),np.stack([q,w+6,q+6],1),[(0,j+1,j) for j in range(1,5)],[(6,j+6,j+7) for j in range(1,5)]])[:,::-1],'thatch',uv=P[:,:2],col=np.full((12,3),1.)*[.13,.10,.06],smooth=60)
    for i,x in enumerate((-.33,.31)): tieround(f'tie{i}_{l}',[(0,0)],.0895 if N else .088,(0,1,0),(0,0,1),(x,0,.09),r=.0055 if N else .009,turns=2.3 if N else 1,per=16 if N else 8,seg=4 if N else 3,seed=i+4)
    if N:
        c=Bag()
        for i in range(11):   # dry leaves still on the upper half
            a=rng.uniform(-.5,3.6); u=V(0,math.cos(a),math.sin(a)); s=np.cross([1,0,0],u); x=rng.uniform(-.1,.42); d=unit(V(1,0,0)+s*rng.uniform(-.25,.25)+u*rng.uniform(.0,.10)); L=rng.uniform(.14,.24); L=min(L,.645-x); blade(c,V(x,0,.09)+u*.089,d,unit(np.cross(d,u)),u,L,rng.uniform(.004,.008),rng.uniform(-.012,.0),np.array([1.1,1.0,.72])*rng.uniform(.7,1.15),rng,3)
        c.out('leaves','thatch',smooth=60)
def prof(z): t=(z+.45)/.9; return .084+.030*t**1.5-.030*math.exp(-((z)/.12)**2)
def grass(l):
    N=l=='near'; rng=np.random.default_rng(8); b=Bag(); m=186 if N else 88
    # the tight heart of the bundle, grooved
    zs=np.array([-.435,-.25,-.10,0,.10,.24]) if N else np.array([-.435,0,.24]); seg=16 if N else 7
    revolve('heart_'+l,np.array([(0,-.425)]+[(prof(z)*.95,z) for z in zs]+[(.075,.275),(0,.29)]),seg,'thatch',lambda p,t,s:p*np.column_stack([1+.06*np.sin(t*9),1+.06*np.sin(t*9),1+0*t]),lambda p,t,s:np.array([.52,.46,.36])[None]*(1+.25*np.sin(t*9))[:,None]*(1-.55*np.maximum(S(p[:,2],.08,.24),S(p[:,2],-.425,-.44)*.4))[:,None],smooth=80)
    for i in range(m):   # stalks over it, laid from the cut end up; tips stand out ragged at the head
        a=i*2.39996; u=V(math.cos(a),math.sin(a),0); s=V(-u[1],u[0],0); low=i%3!=2; inn=i%8>4; rho=math.sqrt(rng.uniform(.02,.80)); low=low and not inn; z0=rng.uniform(-.45,-.41) if low else (rng.uniform(.10,.18) if inn else rng.uniform(-.2,.05)); z1=rng.uniform(.22,.44) if low else rng.uniform(.34,.45); n=(2 if inn else 4) if N else 2; w=rng.uniform(.004,.0075)*((1.5 if inn else 1) if N else 1.9); g=np.array([1.12,1.0,.74] if rng.random()<.75 else [.95,1.0,.64])*rng.uniform(.62,1.15); tw=rng.uniform(-.25,.25); P=[];U=[];v0=rng.random(); C=[]
        for k in range(n+1):
            t=k/n; z=z0+(z1-z0)*t; r=prof(z)*rho*(1+.25*t) if inn else prof(z)+.003+.002*(i%4)-.022*S(z,.2,.45)*(i%7)/7; aa=a+tw*t*t; e=V(math.cos(aa),math.sin(aa),0)*r; W=w*(1-.85*S(t,.45,1.)); q=V(-math.sin(aa),math.cos(aa),0); P+=[e-q*W+[0,0,z],e+q*W+[0,0,z]]; U+=[[v0,(z-z0)*1.4],[v0+.03,(z-z0)*1.4]]; C+=[g*(.8 if k==0 else 1)]*2
        b.add(np.array(P),np.array([(2*k,2*k+1,2*k+3,2*k+2) for k in range(n)]),np.array(U),np.array(C))
    b.out('stalks_'+l,'thatch',smooth=70)
    tieround('tie_'+l,[(0,0)],prof(0)+.0135,(1,0,0),(0,1,0),(0,0,0),r=.0058 if N else .009,turns=3.2 if N else 1,per=14 if N else 8,seg=4 if N else 3,seed=9)
def low(st,l):
    n=6 if l=='far' else 4
    if st=='reed': stick('b_'+l,[[-.64,0,.09],[.63,0,.09]],.090,seed=1,seg=n,n=2,m='thatch',col=(.57,.55,.44),ends=(.40,.36,.26),knots=0,rough=0)
    else: revolve('b_'+l,np.array([(0,-.44),(.087,-.44),(.078,0),(.110,.36),(.045,.30)] if l=='far' else [(0,-.44),(.085,-.44),(.110,.41),(0,.42)]),7 if l=='far' else 6,'thatch',(lambda p,t,s:p+np.column_stack([0*t,0*t,(p[:,2]>.33)*.045*np.cos(np.round(t/6.2832*7)*2.4)])) if l=='far' else None,lambda p,t,s:np.array([.55,.49,.36])[None]*(1+.38*np.cos(np.round(t/6.2832*7)*2.4)-.5*(np.hypot(p[:,0],p[:,1])<.06)*(p[:,2]>0))[:,None],smooth=20)
def build(o):
    for l in('near','mid','far','shadow'):
        for st in('reed','thatch'):
            o.shape(st,l)
            if l in('near','mid'): (reeds if st=='reed' else grass)(l)
            else: low(st,l)
    for st in('reed','thatch'): o.fit(st,('near','mid')); tuck(o,st,most=.02)
