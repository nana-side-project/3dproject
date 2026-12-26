import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# Lantern's table: three riven boards on four thin legs, rails pegged below, ropes at the corners.
def build(o):
    s='whole'; C=V(-.8,-1.3,0); LG=[(x,y) for x in(-.38,.38) for y in(-.2,.2)]; tone=np.array([.96,1.02,1.10]); dark=np.array([.58,.72,.95])
    for l in('near','mid'):
        o.shape(s,l); N_=l=='near'; W=(.172,.150,.170); y=-.25
        for i,w in enumerate(W): plank(f'{l}p{i}',.9-(0 if i!=1 else .016),w,.050 if i!=1 else .047,7 if N_ else 2,'wood',tone*(1,.90,.96)[i],Matrix.Translation(C+[0,y+w/2,.750]),i+1,live=.030,k=2 if N_ else 1,ends=True); y+=w+.004
        R=[Rod(C+[-.36,q,.700],C+[.36,q,.700],.021,.020,seed=60+k,bend=.002) for k,q in enumerate((-.2,.2))]+[Rod(C+[q,-.235,.22+.0*k],C+[q,.235,.22],.017,.016,seed=62+k,bend=.003) for k,q in enumerate((-.38,.38))]+[Rod(C+[-.41,0,.255],C+[.41,0,.255],.017,.015,seed=65,bend=.006)]
        for k,r in enumerate(R): hewn(r,I4,f'r{k}',6,2,dark*1.08,knots=0) if N_ else stub(r,I4,f'mr{k}',4,dark)
        if N_:
            for k,x in enumerate((-.38,.38)): coil(f'rc{k}',C+[x,0,.238],V(.7,.7*(1-2*k),0),(R[4],R[2+k]),r=.0055,turns=1.3,n=7,seed=20+k,tail=.03)
        for k,(x,y_) in enumerate(LG):
            g=Rod(C+[x,y_,-.005],C+[x,y_,.727],.0265,.024,seed=50+k,bend=.004)
            if N_: hewn(g,I4,f'g{k}',7,2,dark,knots=0,shade=lambda t,p:1-.30*max(0,1-p[2]/.12)); coil(f'c{k}',C+[x,y_,.700],V(0,0,1) if False else V(.6*(1 if x>0 else -1),0,1),(g,R[k%2]),r=.0062,turns=1.4,n=7,seed=k,tail=.04)
            else: stub(g,I4,f'mg{k}',5,dark)
    o.shape(s,'far'); box('ft',C+[-.45,-.25,.725],C+[.45,.25,.775],'wood',tone*.95); [stub(Rod(C+[x,y_,-.005],C+[x,y_,.73],.026),I4,f'fg{x}{y_}',3,dark) for x,y_ in LG]; 
    for again in(0,1):
        if again:
            o.fit(s)
            for q in o.meshes(s,'shadow'): bpy.data.objects.remove(q)
        o.shape(s,'shadow'); box(f'st{again}',C+[-.438,-.238,.733],C+[.438,.238,.762],'wood',tone); [stub(Rod(C+[x,y_,-.002],C+[x,y_,.735],.021),I4,f'sg{again}{x}{y_}',3,dark) for x,y_ in LG[:3]]
