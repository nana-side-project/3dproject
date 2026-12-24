import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# The ground of the walls: split bamboo set upright in the order today's rods stand, thinner strips woven in and out between them, tied to the posts. Green where the skin looks out, pale where it was split.
SIDES=dict(back=((-1.35,-1.8),(1.35,-1.8)),right=((1.35,-1.8),(1.35,1.8)),front=((1.35,1.8),(-1.35,1.8)),left=((-1.35,1.8),(-1.35,-1.8))); DOOR,DH=.45,1.45
def tone(rng,green):
    g=np.clip(green+rng.normal(0,.22),0,1); return (np.array([1.,.97,.86])*(1-g)+np.array([.76,.88,.60])*g)*rng.uniform(.86,1.08)
def build(o):
    for si,(s,(a,b)) in enumerate(SIDES.items()):
        A,B=V(a[0],-a[1],0),V(b[0],-b[1],0); L=np.linalg.norm(B-A); d=(B-A)/L; n=np.cross(d,[0,0,1.]); front=s=='front'; at=lambda t,z,e=0.: A+d*t+np.array([0,0,z])+n*e
        ts=[t*L for t in np.arange(.06,.97,.07) if not(front and abs(t*L-L/2)<DOOR)]; jam=[L/2-DOOR-.036,L/2+DOOR+.036] if front else []; short=[L/2-.2,L/2,L/2+.2] if front else []   # short: over the door
        rows=np.linspace(.075,1.975,12)
        for l in('near','mid'):
            rng=np.random.default_rng(60+si); o.shape(s,l); N_=l=='near'
            for i,t in enumerate(ts):
                sg=1 if i%2 else -1; lean=rng.normal(0,.010); e=rng.normal(0,.002); zz=np.linspace(0,2.05,8 if N_ else 2); P=[at(t+lean*(z/2.05-.5)+(.004*nz(z*2,i,si) if N_ else 0),z,e*.5) for z in zz]; c=tone(rng,.75 if sg>0 else .15)
                strip(f'{s}{l}v{i}',P,n*sg,.030*rng.uniform(.85,1.12),.011,'bamboo',np.array([c*(1+.12*((k%3)==1)) for k in range(len(zz))]))
            for i,t in enumerate(jam): cane_pole(f'{s}{l}j{i}',at(t,0),at(t,2.05 if N_ else 2.05),.0125,6 if N_ else 3,tone(rng,.6),i,nodes=5 if N_ else 0,hollow=False,bend=.002)
            for i,t in enumerate(short): strip(f'{s}{l}s{i}',[at(t,DH+.01),at(t,2.05)],n*(1 if i%2 else -1),.030,.011,'bamboo',tone(rng,.5))
            if front: cane_pole(f'{s}{l}h',at(L/2-DOOR-.10,DH+.020),at(L/2+DOOR+.10,DH+.020),.0125,6 if N_ else 3,tone(rng,.6),9,nodes=3 if N_ else 0,hollow=False,bend=.001)
            for r,z in enumerate(rows):
                spans=[(0,L)] if not(front and z<DH+.03) else [(0,L/2-DOOR-.012),(L/2+DOOR+.012,L)]
                for h,(t0,t1) in enumerate(spans):
                    X=sorted([t for t in ts+jam+(short if z>DH else []) if t0+.01<t<t1-.005]); P=[at(t0,z+rng.normal(0,.004))]; w=.024*rng.uniform(.8,1.15); sg=1 if (r+h)%2 else -1; base=rng.normal(0,.007)
                    idx=[(ts+jam+short).index(t) for t in X]
                    for k,t in enumerate(X): e=(.0105 if (k+r)%2 else -.0105); P.append(at(t,z+base+rng.normal(0,.003),e))
                    P.append(at(t1,z+rng.normal(0,.004))); strip(f'{s}{l}r{r}{h}',P,n*sg,w,.0045,'cane',tone(rng,.35)*[1.12,1.08,1.],flat=not N_,sm=180)
            if N_:   # ties: along the ends, and here and there where strips cross
                k=0
                for z in rows[1::3]:
                    for t in (ts[1],ts[-2],ts[len(ts)//2]):
                        z0=z+.02; v_=Rod(at(t,0),at(t,2.05),.009); h_=Rod(at(t-.1,z),at(t+.1,z),.009); D=unit(d*(1 if k%2 else -1)+np.array([0,0,1.])); coil(f'{s}t{k}',at(t,z),D,(v_,h_),r=.0034,turns=1.5,n=8,seed=k,tail=0,col=(.95,.92,.85)); k+=1
        rng=np.random.default_rng(80+si)
        for l,nv,rw in(('far',8,(.25,.62,1.0,1.35,1.7,1.98)),('shadow',5,(.25,.7,1.15,1.6,1.98))):
            o.shape(s,l); vt=np.linspace(.07,L-.07,nv); 
            if front: vt=np.array([.08,.45,.87,L-.87,L-.45,L-.08]) if l=='far' else np.array([.08,.87,L-.87,L-.08]); rw=(.3,.75,1.2,1.62,1.98) if l=='far' else (.4,1.0,1.55,1.98)
            for i,t in enumerate(vt): strip(f'{s}{l}v{i}',[at(t,0,.0105),at(t,2.05,.0105)] if i%2 else [at(t,0,-.0105),at(t,2.05,-.0105)],n,.046 if l=='far' else .035,.020,'bamboo',tone(rng,.45),flat=True)
            for i,z in enumerate(rw):
                for h,(t0,t1) in enumerate([(0,L)] if not(front and z<DH) else [(0,L/2-DOOR),(L/2+DOOR,L)]): strip(f'{s}{l}r{i}{h}',[at(t0,z,.002),at(t1,z,.002)],n,.044 if l=='far' else .035,.012,'cane' if l=='far' else 'bamboo',tone(rng,.35),flat=True)
