import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# The bed: sixteen culms side by side on two bearers and four short legs, a rope woven over and under them all.
def build(o):
    s='whole'; X=1.1; zs=[-1.6+k*.085 for k in range(16)]; BR=.034; BZ=.32-.0385-BR
    for l in('near','mid'):
        rng=np.random.default_rng(3); o.shape(s,l); N_=l=='near'
        for k,z in enumerate(zs):
            e0,e1=(0,0) if k in(0,5,15) else (rng.uniform(0,.022),rng.uniform(0,.022)); a,b=V(-1.2+e0,-z,.32),V(1.2-e1,-z,.32); a,b=(a,b) if k%2 else (b,a); g=np.clip(.12+rng.normal(0,.16),0,.6); c=(np.array([1.12,1.04,.90])*(1-g)+np.array([.70,.84,.46])*g)*rng.uniform(.88,1.06)
            cane_pole(f'{l}c{k}',a,b,.0390,6 if N_ else 4,c,20+k,nodes=2+k%2 if N_ else 0,fine=False,sides=.55,hollow=N_,taper=.92,bend=.0025)
        for q,x in enumerate((-X,X)):
            R=Rod(V(x,1.63,BZ),V(x,.295,BZ),BR,.032,seed=30+q,bend=.004)
            if N_: hewn(R,I4,f'b{q}',7,3,np.array([.62,.76,1.0]),knots=0)
            else: stub(R,I4,f'mb{q}',5,np.array([.62,.76,1.0]))
            for w,z in enumerate((-1.6,-.35)):
                G_=Rod(V(x,-z,-.08),V(x,-z,.262),.040,.036,seed=40+q*2+w,bend=.003)
                if N_: hewn(G_,I4,f'l{q}{w}',7,2,np.array([.48,.62,.88]),knots=0,shade=lambda t,p:1-.35*max(0,1-(p[2]+.0)/.10)); coil(f'lt{q}{w}',V(x,-z,.215),V(0,.55,1),(G_,R),r=.008,turns=2.2,n=8,seed=q*2+w)
                else: stub(G_,I4,f'ml{q}{w}',5,np.array([.48,.62,.88]))
            for h,x2 in enumerate((x-.030,x+.030)):   # over one culm, under the next, and back the other way
                P=[]
                for k,z in enumerate(zs):
                    up=(k+h)%2
                    if up: P+=[(x2+(1-2*h)*.006*(q-.5),-z+.034,.334),(x2,-z,.3655 if N_ else .362),(x2,-z-.034,.334)] if N_ else [(x2,-z,.362)]
                    else: P+=[(x2,-z,.300)]
                P=[(x2,1.648,.29)]+P+[(x2,.285,.29)]
                if N_: rope(f'w{q}{h}',P,.0072,n=27,seg=3)
                else: rope(f'mw{q}{h}',P,.008,n=len(P),seg=3)
    o.shape(s,'far')
    # far: a ridged mat (each ridge two culms) and four legs
    zz=np.linspace(1.64,.285,17); up=np.array([.336 if i%2==0 else .3546 for i in range(17)]); vs=np.concatenate([np.column_stack([np.full(17,x),zz,up]) for x in(-1.2,1.2)]); q=np.arange(16); rng=np.random.default_rng(1); c=np.tile(np.array([1.08,1.02,.86]),(34,1))*np.tile(rng.uniform(.8,1.05,17),2)[:,None]; add('ftop',vs,np.stack([q,q+1,q+18,q+17],1),'bamboo',uv=np.stack([np.tile(np.arange(17)/8,2),np.repeat([0,3.],17)],1),col=c,smooth=20)
    lo=[(-1.2,1.64,.285),(1.2,1.64,.285),(1.2,.285,.285),(-1.2,.285,.285)]; hi=[(x,y,.336) for x,y,_ in lo]; add('fside',np.array(lo+hi),[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(3,2,1,0)],'bamboo',uv=np.array([(0,0),(0,3),(1,3),(1,0),(.1,0),(.1,3),(1.1,3),(1.1,0)]),col=np.full((8,3),.6),smooth=20)
    for x in(-X,X):
        for z in(-1.6,-.35): v3=np.array([[x+.04*math.cos(a),-z+.04*math.sin(a),h] for h in(-.08,.29) for a in(.3,2.4,4.5)]); add(f'fl{x}{z}',v3,[(0,1,4,3),(1,2,5,4),(2,0,3,5)],'wood',uv=np.array([[h,a*.05] for h in(0,.37) for a in range(3)]),col=np.full((6,3),.6),smooth=60)
    for again in(0,1):   # fit would stretch the shadow shape onto the full box, proud of the culms: so once for fit, and once more as it should be
        if again:
            o.fit(s)
            for q in o.meshes(s,'shadow'): bpy.data.objects.remove(q)
        o.shape(s,'shadow'); box(f'st{again}',(-1.17,.300,.292),(1.17,1.625,.322),'wood',(1,1,1))
        for x in(-X,X):
            for z in(-1.6,-.35): stub(Rod(V(x,-z,-.08),V(x,-z,.29),.033),I4,f'sl{again}{x}{z}',4,(1,1,1))
