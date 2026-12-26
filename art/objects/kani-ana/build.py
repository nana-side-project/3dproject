import sys; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from skin import *
# A mouth in the sand: a worn lip, a wall going steeply down on the far side and as a trodden ramp on the near one, a throat without light;
# the ghost crab's has the damp sand it threw out, a low uneven fan; the den a worn rim, broken down on the side it is entered by.
SC=dict(ghost=1.,coconut=3.)
def mouth(den,A,rings,clods,seed):
    rng=np.random.default_rng(seed); n=A; t=np.pi/2+np.arange(n)/n*2*np.pi; c,s=np.cos(t),np.sin(t)   # s: towards +z
    def Rf(t):
        c,s=np.cos(t),np.sin(t)
        w=lambda k,a:a*np.sin(k*t+seed*1.7+k); fr=ss(s,-.15,.9)
        if den: lip=.0222*(1+w(2,.10)+w(3,.07)+w(5,.02)); end=.0415*(1+w(2,.04)+w(3,.09)+w(5,.06)); hl=.0044*(1+w(2,.15)+w(3,.08)+w(5,.03))*(1-.55*ss(s,-1.,1.)); heap=0*t
        else: lip=.0195*(1+w(2,.05)+w(3,.05)); end=np.where(s>0,1/np.sqrt((c/.056)**2+(s/.111)**2),.0385)*(1+w(3,.03)+w(5,.02)); end=end*(1-.0*fr); hl=.0062*(1+w(2,.15)+w(3,.12))-.0022*ss(s,.6,1.); heap=.0104*ss(s,.0,.75)
        wet=fr*(not den); mid=lip*1.13+(end-lip)*.40; R={ 'throat':((.0092+.002*fr)*(1+w(2,.10)+w(3,.08)),(.0018 if den else .0035)+0*t,-.0045,.0), 'wall':(lip*.78,np.where(den,.50*np.maximum(hl,.0034)+.0010,.0047+.0008*fr),-.0022,.13+.20*fr-.02*den), 'lip':(lip*1.13,np.maximum(hl,.0034 if den else .0060)+.0014,0,.88-.18*wet), 'heap':(mid,np.maximum(hl*(.38 if den else .50),heap*(1+.16*np.sin(4*t+1)+.09*np.sin(7*t))),0,(.95-.38*wet)*(1+.07*np.sin(4*t))), 'toe':(mid+(end-mid)*(.76+.16*np.sin(3*t+2)+.10*np.sin(7*t)),np.maximum(hl*(.14 if den else .03),heap*(.12+.09*np.sin(5*t+2))),0,(1-.05*wet)+0*t), 'under':(end*1.03,-.0034-.0050*(np.arange(n)==n//2),0,1.+0*t) }
        return R
    P=[[0,.0014 if den else .0032,-.006]];C=[.0];F=[]; prev=None
    for q_,k in enumerate(rings):   # (the den's rings stand turned by half a step, one against the next, so that no ridge runs straight out from the rim)
        tt=t+(np.pi/n if den and q_%2 and k!='under' else 0); c,s=np.cos(tt),np.sin(tt); r,y,dz,g=Rf(tt)[k]; b=len(P); P+=np.stack([r*c,y,r*s+dz],1).tolist(); C+=(g+0*t).tolist(); i=np.arange(n); j=(i+1)%n
        if prev is None: F+=[[0,b+b_,b+a_] for a_,b_ in zip(i,j)]
        else: F+=[q for a_,b_ in zip(i,j) for q in ([prev+a_,prev+b_,b+b_],[prev+a_,b+b_,b+a_])]
        prev=b
    for k in range(clods):   # clods: a five-sided crumb standing in the heap
        a=(.5+rng.uniform(-.30,.30))*np.pi if not den else rng.uniform(.1,.9)*np.pi*2; q=[.050,.066,.083][k] if not den else rng.uniform(.028,.036); r=[.0075,.0062,.0050][k] if not den else rng.uniform(.002,.0034); x,z=q*np.cos(a)*(.55 if not den else 1),q*np.sin(a); y0=.0115*(1-abs(q-.055)/.052) if not den else .003; b=len(P); m=6 if n>9 else 5; o=rng.uniform(0,6)
        P+=[[x+r*np.cos(o+e*2*np.pi/m)*rng.uniform(.85,1.2),y0-.002,z+r*np.sin(o+e*2*np.pi/m)*rng.uniform(.85,1.2)] for e in range(m)]+[[x+r*.2,y0+r*rng.uniform(.7,1.),z]]; C+=[.42]*m+[.60] if not den else [.75]*m+[.95]; F+=[[b+e,b+m,b+(e+1)%m] for e in range(m)]
    P=np.array(P); C=np.array(C); F=np.array(F); N=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); F=np.where((N[:,1]<0)[:,None],F[:,::-1],F); K=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); V=np.zeros_like(P); u0=1+n*(len(rings)-1); low=((F>=u0)&(F<u0+n)).any(1); [np.add.at(V,F[~low][:,q],K[~low]) for q in range(3)]; V=unit(V); V[u0-n:u0]=unit(V[u0-n:u0]+[0,1.2,0]); V[u0:u0+n]=[0,1,0]; q0=u0-n*(len(rings)-1-rings.index('lip')); V[q0:u0]=unit(V[q0:u0]+[0,1.6*den,0]); return P,F,C,V   # (the edge lies as the beach does, so that it takes the same light; the den's low slope nearly so, or it stands out as a pale patch)
def build(o):
    for den,st in((0,'ghost'),(1,'coconut')):
        for lod,(A,rings,cl) in dict(near=(18,('throat','wall','lip','heap','toe','under'),0),mid=(8,('throat','lip','toe','under'),0)).items():
            o.shape(st,lod); P,F,C,V=mouth(den,A,rings,cl,3 if not den else 8); B=np.stack([P[:,0],-P[:,2],P[:,1]],1); d=1-C; add('mouth',B,F,'sand',uv=B[:,:2]*SC[st]/1.2+.37,col=np.stack([C,C*(1-.05*d*C),C*(1-.10*d*C)],1),smooth=180,normals=np.stack([V[:,0],-V[:,2],V[:,1]],1))
