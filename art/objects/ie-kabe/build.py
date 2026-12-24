import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
import mats
# Clay thrown on the lattice from both sides and smeared by hand: thick and thin, rounded at every edge, damp at the foot, chopped straw showing. The door is cut soft, under a rough lintel.
SIDES=dict(back=((-1.35,-1.8),(1.35,-1.8)),right=((1.35,-1.8),(1.35,1.8)),front=((1.35,1.8),(-1.35,1.8)),left=((-1.35,1.8),(-1.35,-1.8))); DOOR,DH=.45,1.45; T=.0355
def lines(L,n,front,near):
    if front:
        a=L/2-DOOR; e=[0,.03]+list(np.linspace(.03,a-.045,max(2,n//3))[1:])+[a-.014,a]; m=[L/2] if not near else [L/2-.15,L/2+.15]; x=e+m+[L-q for q in e[::-1]]
    else: x=[0,.03]+list(np.linspace(.03,L-.03,n)[1:-1])+[L-.03,L]
    return np.array(x)
def slab(name,at,n,L,front,nx,nz_,seed,near,far=False):
    X=lines(L,nx,front,near) if not far else np.array([0,L/2-DOOR,L/2+DOOR,L] if front else [0,L]); Z=[-.1,-.06]+list(np.linspace(-.06,2.07,nz_)[1:-1])+[2.07,2.1] if not far else [-.1,2.1]
    if front: Z=[z for z in Z if abs(z-DH)>(.09 if near else .02)]+([DH,DH+.014,DH+.05] if near else [DH])
    Z=np.array(sorted(Z)); I,J=len(X),len(Z); rng=np.random.default_rng(seed)
    hole=lambda i,j: front and X[i]>=L/2-DOOR-1e-6 and X[i+1]<=L/2+DOOR+1e-6 and Z[j+1]<=DH+1e-6
    vs=[];cc=[];uv=[]
    for side in(1,-1):
        for i,t in enumerate(X):
            for j,z in enumerate(Z):
                e=min(t,L-t); q=[(z+.1),(2.1-z),e+.02]; 
                if front: q.append(max(L/2-DOOR-t,t-L/2-DOOR,z-DH) if not(L/2-DOOR<t<L/2+DOOR and z<DH) else 0)
                k=min(1,max(0,min(q))/.075); th=T*(.40+.60*math.sqrt(k*(2-k))) if not far else T*far
                u,v=t+si_(seed),z; dp=(.0075*(.5+.5*nz(u*1.6,v*1.6,side*3.+seed))+.0055*(.5+.5*nz(u*5,v*3.,side*7.+seed))+.0035*(.5+.5*nz(u*3+v*4,v*9,side*5.+seed))) if not far else 0
                f=.05*nz(u*1.2,v*1.2,seed+side) ; tt,zz=t,z
                if near and .04<e and .04<z<2.0 and not(front and abs(t-L/2)<DOOR+.10 and z<DH+.12): tt+=rng.uniform(-.03,.03); zz+=rng.uniform(-.03,.03)
                if front and near and z<DH and abs(abs(t-L/2)-DOOR)<.05: tt+=.016*(.5+.5*nz(z*5,seed,1.))*(1 if t>L/2 else -1)   # the jamb was shaped by hand
                vs.append(at(tt,zz,side*(th-dp*k))); uv.append(lay(tt,zz,seed,side,far)); damp=np.clip(1-(z+.02-.10*nz(t*2.2,seed,2.))/.42,0,1); m=1.02*(1+.10*nz(u*.7,v*1.1,side+seed*2.)+.05*nz(u*2.3,v*2.9,side*2.+seed)); c=np.array([.84,.92,1.02])*m; c=c*(1-damp**.7*np.array([.50,.52,.52])); c*=(.90+.10*k)*(1-.16*np.clip((z-1.9)/.2,0,1)); cc.append(c)
    vs=np.array(vs); G=lambda s,i,j:s*I*J+i*J+j; f=[]
    for i in range(I-1):
        for j in range(J-1):
            if hole(i,j): continue
            f+=[(G(0,i,j),G(0,i+1,j),G(0,i+1,j+1),G(0,i,j+1)),(G(1,i,j),G(1,i,j+1),G(1,i+1,j+1),G(1,i+1,j))]
            for di,dj,a,b in((-1,0,(i,j+1),(i,j)),(1,0,(i+1,j),(i+1,j+1)),(0,-1,(i,j),(i+1,j)),(0,1,(i+1,j+1),(i,j+1))):
                p,q=i+di,j+dj
                if 0<=p<I-1 and 0<=q<J-1 and not hole(p,q) or far and front and (not 0<=q<J-1 or not 0<=p<I-1): continue   # far: the outer edges stand in the posts, the ground and the plate
                f.append((G(1,*a),G(1,*b),G(0,*b),G(0,*a)))
    f=np.array(f); fn=np.cross(vs[f[0][1]]-vs[f[0][0]],vs[f[0][2]]-vs[f[0][0]])
    if fn@n<0: f=f[:,::-1]
    used=np.unique(f); re=np.zeros(len(vs),int); re[used]=np.arange(len(used)); return add(name,vs[used],re[f],'claywall',uv=np.array(uv)[used],col=np.array(cc)[used],smooth=180 if not far else 40)
si_=lambda s:s*3.1
mats.extra('claywall',**mats.two('clay'),rough=.80,nstr=.30,spec=.5,note='the shared daub picture, laid on by uv: larger, turned and bent, so that its cracks do not come back in rows')
def lay(t,z,seed,side,far):
    a=(.30,-.42,.24,2.85)[seed]; k=.52; w=0 if far else .10; x=t+w*nz(t*.8+seed*3.,z*.8,1.)+.05*side; y=z+w*nz(t*.8,z*.8+seed*3.,7.)+.03*side; return (k*(x*math.cos(a)-y*math.sin(a))+seed*.37,k*(x*math.sin(a)+y*math.cos(a))+seed*.21)
def build(o):
    for si,(s,(a,b)) in enumerate(SIDES.items()):
        A,B=V(a[0],-a[1],0),V(b[0],-b[1],0); L=np.linalg.norm(B-A); d=(B-A)/L; n=np.cross(d,[0,0,1.]); front=s=='front'; at=lambda t,z,e=0.: A+d*t+np.array([0,0,z])+n*e
        o.shape(s,'near'); slab(s+'n',at,n,L,front,(17 if front else 20),(11 if front else 13),si,True); rng=np.random.default_rng(90+si); b_=Bag()
        for _ in range(110):   # chopped straw in the clay
            sd=rng.choice((1,-1)); t,z=rng.uniform(.05,L-.05),rng.uniform(.02,1.98)
            if front and abs(t-L/2)<DOOR+.05 and z<DH+.12: continue
            q=rng.uniform(0,3.14); l=rng.uniform(.018,.045); w=rng.uniform(.0025,.005); u=np.array([math.cos(q),math.sin(q)*.7]); p=at(t,z,sd*(T-.0045)); h=d*u[0]+np.array([0,0,u[1]]); k=np.cross(n,h); P=[p-h*l-n*sd*.004,p+h*l-k*w+n*sd*.0025,p+h*l+k*w+n*sd*.0025]; fl=np.cross(P[1]-P[0],P[2]-P[0])@n*sd>0; b_.add(P,[[0,1,2]] if fl else [[0,2,1]],np.array([[0,0],[.02,.1],[.03,.1]])+rng.random(2),np.full((3,3),rng.uniform(.7,1.15)))
        b_.out(s+'straw','thatch')
        if front: R=Rod(at(L/2-DOOR-.17,DH+.046),at(L/2+DOOR+.17,DH+.042),.0455,.041,seed=5,bend=.004); hewn(R,I4,s+'lin',8,4,np.array([.56,.70,.94]),knots=2)
        o.shape(s,'mid'); slab(s+'m',at,n,L,front,(5 if front else 8),(3 if front else 5),si,False)
        if front: stub(R,I4,s+'linm',5,np.array([.56,.70,.94]))
        o.shape(s,'far'); slab(s+'f',at,n,L,front,2,2,si,False,1.); o.shape(s,'shadow'); slab(s+'s',at,n,L,front,2,2,si,False,1.)
        o.fit(s)
        for q in o.meshes(s,'shadow'):   # fit has stretched it onto the full thickness: draw it back under the hollows of near
            for v in q.data.vertices: v.co-=Vector(n)*float((np.array(v.co)-A)@n)*.52
