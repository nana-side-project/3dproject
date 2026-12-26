# Rakko, the resident sea otter: every part modelled here from numbers, in the game's own frame (y up, nose at +z, metres before the island's x1.2).
import sys,os,json,struct,io,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from geo import *; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; TMP=HERE+'../tmp/'; RAYS=int(sys.argv[1]) if len(sys.argv)>1 else 96
FUR,PALE,PAW,NOSE=lin('4c3426')*.74,lin('dcc6a2'),lin('3a2b24'),lin('17110f'); KELP,KELP2=lin('66752f'),lin('69702f')
HS=1.19; HO=A(0,.02,.31)                      # head: scale, and where it is hung on the body
P={}                                           # (node, material) -> Mesh
def M(node,mat): return P.setdefault((node,mat),Mesh())
mix=lambda a,b,k: a*(1-k)[:,None]+b*k[:,None]
def grizzle(p,c,a=.22,f=26): return c*(1+a*fbm(p*[f,f,f*.45],3))[:,None]
# ---------------------------------------------------------------- body
T=Union([((0,-.006,-.218),(.184,.157,.168)),((0,-.004,-.09),(.160,.143,.21)),((0,-.033,-.03),(.152,.140,.235)),((0,-.010,.13),(.130,.118,.19)),((0,.002,.265),(.106,.100,.125)),((.072,-.050,.180),(.050,.058,.070)),((-.072,-.050,.180),(.050,.058,.070))],.022)
def ruffle(p,th,ph): return .0035*fbm(np.stack([np.cos(th)*7,ph*9,np.sin(th)*7],1),2)*np.sin(ph)
def belly(p,n):                                # the cream running from the throat down the belly
    e=.026*fbm(p*34,2); x=np.abs(p[:,0]); w=.098-.030*sm(-.10,-.30,p[:,2])+.0*x; return sm(.016,-.016,x-w+e)*sm(-.030,-.062,p[:,1]+e*.8)*sm(-.285,-.120,p[:,2]+e*2.4+.03*vnoise(p*70))
def bodycol(p,n):
    c=FUR*(1+.18*sm(.02,.14,p[:,1])[:,None]*-1.); c=mix(np.broadcast_to(c,(len(p),3)),np.broadcast_to(PALE,(len(p),3)),belly(p,n)); return grizzle(p,c)
S=star(T,(0,-.012,-.03),(0,0,1),(0,1,0),38,44,.10,math.pi-.02,disp=ruffle); m=M('torso','fur'); put(m,S,bodycol(S['p'],S['n'])*.80)
def bflow(p,n,f): f=f+A(0,-.30,0)*sm(-.2,.6,1-np.abs(n[:,1:2]))+A(0,0,-.25); return f
under=lambda p,n: 1-.55*sm(-.5,-.9,n[:,1])
locks(m,S,2160,bodycol,lambda p,n:.044-.012*sm(.1,.3,p[:,2]),lambda p,n:.0108+.0014*sm(.0,-.2,p[:,2]),lambda p,n:.16*under(p,n),flow=bflow,gap=.66,keep=lambda p,n:np.where(p[:,2]>.30,.0,1.))
# rump: shown only when it sits up
R=Union([((0,0,0),(.171,.125,.120))]); S=star(R,(0,0,0),(0,0,1),(0,1,0),18,28,disp=lambda p,t,h:.003*fbm(np.stack([np.cos(t)*7,h*9,np.sin(t)*7],1),2)); m=M('rump','fur'); rc=lambda p,n: grizzle(p,np.broadcast_to(FUR,(len(p),3))); put(m,S,rc(S['p'],0)*.8)
locks(m,S,500,rc,.050,.0135,.17,flow=lambda p,n,f:f*.25+A(0,-.30,-1.),gap=.62,keep=lambda p,n:(p[:,2]<.085).astype(float))
# thighs
for sx,sd in((-1,'R'),(1,'L')):
    U=Union([((0,0,0),(.068,.062,.088)),((sx*.004,-.030,-.052),(.034,.026,.042))],.012); S=star(U,(0,0,0),(0,.35,1),(0,1,0),20,28); m=M('thigh'+sd,'fur'); put(m,S,rc(S['p'],0)*.8)
    locks(m,S,230,rc,.040,.0115,.17,flow=lambda p,n,f:f*.6+A(0,-.35,-.8),gap=.62)
# tail: a short thick paddle
U=Union([((0,0,-.135),(.050,.021,.150)),((0,.002,-.03),(.050,.036,.065))],.016); S=star(U,(0,0,-.11),(0,0,1),(0,1,0),30,26,.25,disp=ruffle); m=M('tail','fur'); put(m,S,rc(S['p'],0)*.8)
locks(m,S,300,rc,.034,.0125,.15,flow=lambda p,n,f:f+A(0,0,-1.),gap=.62,keep=lambda p,n:(p[:,2]<.0).astype(float))
# ---------------------------------------------------------------- arms and paws
for sx,sd in((-1,'R'),(1,'L')):
    U=Union([((0,-.022,-.002),(.034,.044,.036)),((0,-.060,.0),(.0265,.045,.028))],.012); S=star(U,(0,-.045,0),(0,1,.0),(0,0,1),24,26,.05); m=M('arm'+sd,'fur')
    ac=lambda p,n: grizzle(p,mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PAW*1.05,(len(p),3)),sm(-.070,-.094,p[:,1]))); put(m,S,ac(S['p'],0)*.8)
    locks(m,S,230,ac,lambda p,n:.026-.006*sm(-.05,-.09,p[:,1]),.0105,.17,flow=lambda p,n,f:f+A(0,-1,-.25),gap=.60,keep=lambda p,n:(p[:,1]<.008).astype(float))
    PV=A(0,-.096,-.006); U=Union([((0,-.098,.004),(.0250,.0165,.0270))]+[((k*.0112,-.1030-.0008*abs(k),.0290-.0032*abs(k)),(.0072,.0082,.0135),rot('y',k*.13)) for k in(-2,-1,0,1,2)]+[((-sx*.018,-.1055,.012),(.007,.006,.010))],.0032)
    pad=lambda p,t,h:0*t; S=star(U,(0,-.099,.010),(0,.25,-1),(0,1,0),22,32); m=M('paw'+sd,'skin'); up=sm(-.4,.3,S['n'][:,1])[:,None]; put(m,S,(PAW*1.25*(1-up)+PAW*.85*up)*(1+.14*fbm(S['p']*150,2))[:,None])
    for k in(-2,-1,0,1,2):
        a=k*.13; d=A(math.sin(a),-.35,math.cos(a)); r=A(k*.0112,-.1015,.0290-.0032*abs(k))+unit(d)*.0105; C=np.stack([r+unit(d)*t*.0095+A(0,-.004,0)*t*t for t in(0,.4,.75,1)]); tube(m,C,A(.0021,.0019,.0011,.0002),lin('6b5a49'),seg=5)
    m.p=[q-PV for q in m.p]; m.o=[np.hstack([q[:,:3]-PV,q[:,3:]]) for q in m.o]   # the paw turns at its heel: a node of its own
# ---------------------------------------------------------------- hind feet: five webbed toes, the outer one longest
for sx,sd in((-1,'R'),(1,'L')):
    par=[((sx*.004,0,-.062),(.030,.0125,.045)),((sx*.006,-.001,-.095),(.050,.0055,.070))]; tips=[]
    for k in range(5):
        a=(k-2)*.200*sx; L=.142+.009*k; d=A(math.sin(a),0,-math.cos(a)); o=A(sx*.004,0,-.020); par.append((o+d*(L*.56),(.0088,.0092,L*.46),rot('y',-a))); par.append((o+d*(L-.009),(.0088,.0088,.0125),rot('y',-a))); tips.append((o+d*(L+.001),d))
    U=Union(par,.0042); S=star(U,(sx*.005,0,-.075),(0,0,1),(0,1,0),27,36); m=M('foot'+sd,'skin'); q=S['p']; w=sm(.0072,.0040,np.abs(q[:,1]))[:,None]; rad=np.linalg.norm(q-A(0,0,-.02),axis=1)
    put(m,S,(PAW*(1-w)+PAW*1.5*A(1.05,.95,.9)*w)*(1+.16*fbm(q*[120,120,60],2))[:,None]*(.85+.25*sm(.05,.16,rad))[:,None])
    for o,d in tips:
        l=q-o; al=l@d; la=np.linalg.norm(l-np.outer(al,d),axis=1); i=np.argmax(np.where(la<.010,al,-9)); o=q[i]-d*.0045   # rooted in the toe as it was meshed
        C=np.stack([o+A(0,.002,0)+d*t*.013+A(0,-.004,0)*t*t for t in(0,.4,.75,1)]); tube(m,C,A(.0031,.0027,.0015,.0002),lin('8a7763'),seg=5)
    # short fur over the instep, closing the join to the thigh
    m2=M('foot'+sd,'fur'); U2=Union([((sx*.003,.004,-.018),(.036,.024,.040))]); S=star(U2,(sx*.003,.004,-.018),(0,0,1),(0,1,0),14,20); fc=lambda p,n: grizzle(p,mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PAW,(len(p),3)),sm(-.02,-.055,p[:,2]))); put(m2,S,fc(S['p'],0)*.8); locks(m2,S,80,fc,.026,.012,.12,flow=lambda p,n,f:f*.2+A(0,-.1,-1),gap=.6)
# ---------------------------------------------------------------- head
h=lambda c,r,R=None:(A(*c)*HS,A(*r)*HS,R)
H=Union([h((0,.024,.058),(.090,.062,.092)),h((0,-.002,.103),(.064,.052,.054)),h((.040,.000,.070),(.050,.052,.064)),h((-.040,.000,.070),(.050,.052,.064)),h((0,.006,-.004),(.090,.077,.076)),h((.036,.060,.105),(.036,.024,.030)),h((-.036,.060,.105),(.036,.024,.030))],.020)
EYE=[A(sx*.0535,.0410,.1290)*HS for sx in(-1,1)]
for i_ in(0,1):
    for _ in range(25): EYE[i_]=EYE[i_]-H.grad(EYE[i_][None])[0]*float(H(EYE[i_][None])[0])*.9
EYEN=[H.grad(e[None])[0] for e in EYE]
def socket(p):  # shallow hollows the eyes sit in, and a flat for the nose
    d=0
    for e in EYE: d=d+.0030*np.exp(-((p-e)**2).sum(1)/(2*.017**2))
    return d
H.extra=socket
def face(p,n):   # cream: from just under the eyes down, round the cheeks to the throat; edge broken by the pile
    q=p/HS; x=np.abs(q[:,0]); e=(.0030+.004*sm(.12,.07,q[:,2]))*fbm(p*30,2); top=.0250+.010*np.exp(-(x/.022)**2)-.10*np.maximum(0,.115-q[:,2])*sm(.03,.08,x)-.45*np.maximum(0,.060-q[:,2]); return sm(-.0055,.0055,top-q[:,1]+e)*sm(-.045,.0,q[:,2]+e)
def headcol(p,n):
    c=mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PALE,(len(p),3)),face(p,n)); q=p/HS
    for e in EYE: d=np.linalg.norm((p-e)*[1,1.15,.7],axis=1); c=c*(1-.72*sm(.0345,.0240,d))[:,None]
    return grizzle(p,c,.16,40)
S=star(H,A(0,.018,.055)*HS,(0,0,1),(0,1,0),40,48,.0,math.pi-.02,dens=([0,.42,1],[0,.36,1]),disp=lambda p,t,g:.0022*fbm(np.stack([np.cos(t)*8,g*8,np.sin(t)*8],1),2)*sm(.7,1.5,g)); m=M('head','fur'); put(m,S,headcol(S['p'],S['n'])*.88)
NP=A(0,.0070,.1560)*HS
de=lambda p: np.min([np.linalg.norm(p-e,axis=1) for e in EYE],0); dn=lambda p: np.linalg.norm((p-NP)*[.8,1.1,1],axis=1)
def hflow(p,n,f):
    out=0
    for e in EYE: v=p-e; d=np.linalg.norm(v,axis=1); out=out+unit(v)*np.exp(-(d/.030)**2)[:,None]*1.2
    return f+out+A(0,-.35,-.1)*sm(.02,-.03,p[:,1])[:,None]
back=lambda p: sm(.150,.045,p[:,2])
edge=lambda p: ((face(p,p)<.03)|(face(p,p)>.97)|(p[:,2]<.075)).astype(float)
locks(m,S,1330,headcol,lambda p,n:.0140+.024*back(p),lambda p,n:.0042+.0058*back(p),lambda p,n:.13+.05*back(p),flow=hflow,gap=.72,keep=lambda p,n:edge(p)*(de(p)>.0290)*(dn(p)>.040)*np.where(p[:,2]>.10,1.,.55),shade=(.62,.96,1.22))
# the tuft on its crown: three locks (its mark), each of several strands, off one root
for k,(x,l,lean) in enumerate(((-.021,.061,-.50),(.001,.0625,.02),(.022,.062,.52))):
    base=A(x,.0815-abs(x)*.12,.080)*HS
    for j in range(3): d=unit(A(lean*.62+(j-1)*.05,1,-.10+.10*(j%2)-.05*k)); tuft(m,base+A((j-1)*.0035,-.010,(j%2)*.005),d,l*(1-.30*abs(j-1)),.0122-.003*abs(j-1),FUR*.62,curl=(lean*.012,-.004,-.010),n=6,seg=3)
# ears: small, round, low on the sides, a dark hollow in each
for sx in(-1,1):
    c=A(sx*.0830,.066,.030)*HS; Rm=rot('z',-sx*.70)@rot('y',sx*.55); U=Union([(c,A(.0185,.0195,.0105)*HS,Rm)]); fwd=Rm@A(0,0,1.); U.extra=lambda p,c=c,f=fwd:.0062*np.exp(-(np.linalg.norm(p-(c+f*.012),axis=1)/.0110)**2)
    S=star(U,c-fwd*.004,fwd,(0,1,0),18,22); u=np.linalg.norm(S['p']-(c+fwd*.012),axis=1); put(m,S,mix(np.broadcast_to(FUR*1.05,(len(u),3)),np.broadcast_to(lin('2a1a14'),(len(u),3)),sm(.0150,.0090,u))); locks(m,S,54,rc,.0095,.0062,.10,flow=lambda p,n,f:f*.5+A(sx*.4,.8,-.3),gap=.6,keep=lambda p,n:(np.linalg.norm(p-(c+fwd*.012),axis=1)>.0135).astype(float))
# the nose: big, black, broad above and narrowing to a blunt point, standing a little out; two comma nostrils, a groove below
def nd(p): q=(p-NP)/HS; return q
NR=A(.0335,.0240,.0185)*HS
class Nose:
    def __call__(s,p):
        q=(p-NP)@rot('x',-.16); y=np.clip(q[:,1]/NR[1],-1,1); w=.54+.46*sm(-1,.45,y); x=q[:,0]/w; r=np.stack([x/NR[0],q[:,1]/NR[1],q[:,2]/(NR[2]*(.84+.16*(y+1)/2))],1); e=2.35; k=(np.abs(r)**e).sum(1)**(1/e); d=(k-1)*NR[2]
        for sx in(-1,1): a=A(sx*.0145,-.001,.0175)*HS; v=(q-a)@rot('z',sx*.55); d=d+.0060*np.exp(-((v[:,0]/.0066)**2+(v[:,1]/.0040)**2+(v[:,2]/.010)**2))
        return d+.0022*np.exp(-(q[:,0]/.0014)**2)*sm(-.002,-.016,q[:,1])
    grad=Union.grad
F_=Nose(); S=star(F_,NP,(0,0,1),(0,1,0),20,32,0,2.0,dens=([0,.6,1],[0,.5,1])); m=M('head','nose'); q=(S['p']-NP)@rot('x',-.16); dk=0
for sx in(-1,1): v=(q-A(sx*.0145,-.001,.0175)*HS)@rot('z',sx*.55); dk=np.maximum(dk,np.exp(-((v[:,0]/.0058)**2+(v[:,1]/.0033)**2)))
put(m,S,np.broadcast_to(NOSE*1.5,(len(q),3))*(1-.85*dk)[:,None]*(1+.22*fbm(S['p']*260,2))[:,None])
# whiskers: five a side, stiff and pale, fanning back from small dark roots
m=M('head','skin')
for sx in(-1,1):
    for w in range(5):
        k=w-2; o=A(sx*(.0400+.0030*abs(k)),-.0085+k*.0055,.1500-.0022*abs(k))*HS; g=unit(H.grad(o[None])[0]); t=.05
        for _ in range(20): o=o-g*float(H(o[None])[0])*.9
        L=.080-.006*abs(k); d=unit(A(sx*1.,.02+k*.20,.16)); C=np.stack([o-g*.002+d*L*t+A(0,-.012+.002*k,-.030)*t*t for t in(0,.33,.66,1)]); tube(m,C,A(.00125,.00095,.0006,.00015),lin('efe6d2'),seg=3,cap=False)
        S=star(Union([(o-g*.0004,A(.0016,.0016,.0016))]),o-g*.0004,g,(0,1,.01),3,7,0,1.7); put(m,S,lin('6a5240'))
# chin: a flap of the cream that drops when it chews
JO=A(0,-.034,.100)*HS; U=Union([(A(0,-.0085,.0170)*HS,A(.0250,.0125,.0225)*HS)]); S=star(U,A(0,-.0085,.0170)*HS,(0,0,1),(0,1,0),12,20); m=M('jaw','fur'); cc=lambda p,n: grizzle(p,np.broadcast_to(PALE,(len(p),3)),.12,40); put(m,S,cc(S['p'],0)*.88); locks(m,S,60,cc,.015,.008,.10,flow=lambda p,n,f:A(0,-.3,-1.)+0*p,gap=.6,shade=(.62,.96,1.18))
# eyes: near-black, a warm brown low in them, a glint up and to one side; each its own node so it can close
for i,sx in enumerate((-1,1)):
    r=A(.0205,.0166,.0130)*HS; U=Union([((0,0,0),r)]); S=star(U,(0,0,0),(0,0,1),(0,1,0),10,22,0,1.9); q=S['p']/r; k=sm(.95,.35,np.hypot(q[:,0]*.95,(q[:,1]+.32)*1.05))*.85; m=M('eye'+'RL'[i],'wet'); put(m,S,mix(np.broadcast_to(lin('0b0807'),(len(q),3)),np.broadcast_to(lin('34190c'),(len(q),3)),k*.7))
    for c,s in(((.26,.42),.25),((-.34,-.36),.10)): z=math.sqrt(max(0,1-c[0]**2-c[1]**2)); o=A(c[0],c[1],z)*r; S=star(Union([(o,A(s,s*1.05,s*.35)*r)]),o,(0,0,1),(0,1,0),4,12,0,1.7); put(m,S,A(1.,1.,1.))
# upper lids: a soft fold over each eye, lower at the outer corner (its gentle, drooping look)
for i,sx in enumerate((-1,1)):
    e_=EYEN[i]; Re=rot('y',math.atan2(e_[0],e_[2])*.85)@rot('x',-math.asin(e_[1])*.8)@rot('z',-sx*.30); r=A(.0205,.0166,.0130)*HS*A(1.05,1.07,1.10); S=star(Union([((0,0,0),r)]),(0,0,0),(sx*.22,1,-.05),(0,0,1),8,22,0,.86); c=EYE[i]-EYEN[i]*.0098; q=S['p']; S['p']=q@Re.T+c; S['n']=S['n']@Re.T; put(M('head','fur'),S,np.outer(.78-.42*sm(.66,.86,S['ph']),FUR))
# ---------------------------------------------------------------- the kelp round its neck
m=M('scarf','kelp'); a=np.linspace(0,2*np.pi,73); D0=np.stack([np.sin(a),np.cos(a),0*a],1); lo=np.zeros(73); hi=np.full(73,.3); zc=.232
def neck(z):
    l=np.zeros(73); g=np.full(73,.3)
    for _ in range(26): k=(l+g)/2; s=T(D0*k[:,None]+np.stack([0*a,0*a,z],1))<0; l=np.where(s,k,l); g=np.where(s,g,k)
    return l
def ribbon(z0,wd,off,ph,col,tilt,nv=7,amp=.0062,front=.0045):
    v=np.linspace(-1,1,nv); pts=[];cs=[]
    for j,q in enumerate(v):
        z=z0+tilt*np.cos(a-.5)+q*wd*(1+.14*np.sin(3*a+ph)+.05*np.sin(17*a+ph)); r=neck(z); e=abs(q)**2.2; o=off+.0050*(1-q*q)+amp*e*(np.sin(13*a+ph+q*1.5)*.75+.55*np.sin(29*a+2*ph-q))-front*max(q,0)**2; pts.append(D0*(r+np.maximum(o,.004))[:,None]+np.stack([0*a,0*a,z],1)); cs.append(np.outer(1.+.42*(abs(q)<.2)+.16*np.sin(23*a+q*7+ph)*np.sin(9*a+ph)-.22*e+.10*np.sin(61*a+q*4),col)*(1+A(.30,.05,-.2)*e*.6))
    g=np.stack(pts,1); g[-1]=g[0]; n=unit(np.cross(np.gradient(g,axis=1),np.gradient(g,axis=0))); n=n*np.sign((n*D0[:,None]).sum(2,keepdims=True)); uv=np.stack([np.repeat(v[None]*.24+ph,73,0),np.repeat(a[:,None]*.955,nv,1)],-1); i=grid(73,nv); p=g.reshape(-1,3); nn=n.reshape(-1,3); cr=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); i=i if (cr*nn[i[:,0]]).sum()>0 else i[:,::-1]; m.add(p,nn,np.stack(cs,1).reshape(-1,3),uv.reshape(-1,2),i)
ribbon(zc-.014,.026,.0095,0.,KELP,.010); ribbon(zc+.012,.021,.0140,1.9,KELP2*.95,-.012,6)
r=neck(np.full(73,zc)+.004*np.sin(2*a)); C=D0*(r+.0225)[:,None]+np.stack([0*a,0*a,np.full(73,zc)+.006*np.sin(2*a+.6)],1); tube(m,C[::2],.0052,KELP2*1.15,seg=6,cap=False)
KN=A(.080,-.086,.245)                             # the knot, on its left under the chin
def ell(m,c,r,col,R=None,n=(10,14)): S=star(Union([(c,A(*r),R)]),c,(0,0,1) if R is None else R@A(0,0,1.),(0,1,.01),*n); put(m,S,np.outer(1+.18*fbm(S['p']*160,2),col)); return S
kn=unit(T.grad(KN[None])[0]); o=KN.copy()
for _ in range(20): o=o-kn*float(T(o[None])[0])*.9
KN=o+kn*.020; e1=unit(np.cross(kn,A(0,0,1.))); e2=np.cross(kn,e1); t=np.linspace(0,2*np.pi,34)
C=KN+np.outer(.0165*np.sin(t)+.0*t,e1)+np.outer(.0110*np.sin(2*t+.4),e2)+np.outer(.0075*np.cos(3*t),kn); tube(m,C,.0088,KELP*1.05,seg=7,cap=False)
C=KN+np.outer(.0135*np.cos(t),e2)+np.outer(.0165*np.sin(t),kn)+np.outer(.003*np.sin(2*t),e1); tube(m,C[::2],.0072,KELP2,seg=6,cap=False)
for an,z,s in((-1.25,.240,1.),(-.95,.222,.8),(1.95,.246,.9),(2.35,.228,.7)):   # its floats
    d=A(math.sin(an),math.cos(an),0); rr=neck(np.full(73,z))[int((an%(2*np.pi))/(2*np.pi)*72)]; c=d*(rr+.0265)+A(0,0,z); ell(m,c,(.0098*s,.0098*s,.0145*s),lin('8a7430'),n=(8,10)); tube(m,np.stack([d*(rr+.013)+A(0,0,z-.020),d*(rr+.0265)+A(0,0,z-.011*s)]),A(.0036,.0046),KELP2,seg=5,cap=False)
# two trailing blades: each hangs from the knot along -z of its own node, face at +y
for k,(L,W,tw) in enumerate(((.128,.0185,.5),(.100,.0155,-.6))):
    m=M(f'scarfEnd{k+1}','kelp'); nu,nv=15,5; t=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); g=np.zeros((nu,nv,3)); cs=np.zeros((nu,nv,3))
    for j,q in enumerate(v):
        w=W*np.interp(t,[0,.12,.45,.8,1],[.34,.75,1.,.72,.05]); e=abs(q)**1.5; g[:,j]=np.stack([q*w+.010*np.sin(t*4+k*2)*t,.0055*e*np.sin(t*24+q*1.2+k)*sm(0,.2,t)+.0035*(1-q*q)+.010*np.sin(t*3.2+k)*t+q*w*np.sin(tw*t*2.)*.5,-L*t],1); cs[:,j]=np.outer(1.+.32*(abs(q)<.3)-.12*e+.10*np.sin(t*31+q*4),(KELP,KELP2)[k])
    n=unit(np.cross(np.gradient(g,axis=1),np.gradient(g,axis=0))); n=n*np.sign(n[:,:,1:2]+1e-9); i=grid(nu,nv); p=g.reshape(-1,3); nn=n.reshape(-1,3); cr=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); i=i if (cr*nn[i[:,0]]).sum()>0 else i[:,::-1]; m.add(p,nn,cs.reshape(-1,3),np.stack([np.repeat(v[None]*.2,nu,0),np.repeat(t[:,None]*1.1,nv,1)],-1).reshape(-1,2),i)
# ---------------------------------------------------------------- its stone: grey, sea-worn, a white vein right round it
U=Union([((0,0,0),(.050,.026,.042))]); 
def lump(p,t,g): return .0026*fbm(p*32,2)+.0007*fbm(p*110,2)
S=star(U,(0,0,0),(0,1,0),(0,0,1),19,29,disp=lump); q=S['p']; vein=sm(.0062,.0034,np.abs(q[:,1]*.45+q[:,2]*.72+q[:,0]*.35+.001+.0035*fbm(q*55+9,2))); S['p']=q+S['n']*(vein*.0008)[:,None]; g_=lin('87837b'); m=M('stone','hard'); put(m,S,mix(np.outer(1+.24*fbm(q*75,3)-.10*(vnoise(q*320)>.55),g_),np.broadcast_to(lin('efece4'),(len(q),3)),vein))
# ---------------------------------------------------------------- what it eats
m=M('urchin','hard'); S=star(Union([((0,0,0),(.0290,.0225,.0290))]),(0,0,0),(0,1,0),(0,0,1),10,18); put(m,S,np.outer(.8+.4*(np.cos(S['th']*10)>.2),lin('4a1f46')))
for j in range(118):
    y=1-2*(j+.5)/118; a_=j*2.39996; rr=math.sqrt(1-y*y); d=A(rr*math.cos(a_),y,rr*math.sin(a_)); o=d*A(.0285,.0220,.0285); L=.021*(1+.35*hsh(A(j,1,2)))*(.75+.25*abs(rr)); d=unit(d+rng.normal(0,.10,3)); tube(m,np.stack([o,o+d*L]),A(.0017,.0001),np.array([lin('3f1a3c'),lin('8a4a80')]),seg=3,cap=False)
m=M('crab','hard'); CR=lin('b5482a'); 
U=Union([((0,.001,0),(.041,.0145,.029)),((.018,.007,.006),(.014,.008,.012)),((-.018,.007,.006),(.014,.008,.012))],.006); S=star(U,(0,0,0),(0,1,0),(0,0,1),14,26,disp=lambda p,t,g:.0007*fbm(p*190,2)+.0012*np.abs(np.sin(t*9))*np.exp(-((g-1.45)/.18)**2)*(np.cos(t)>-.2)); q=S['p']; put(m,S,mix(np.outer(1+.35*fbm(q*120,2),CR),np.broadcast_to(lin('ead2ac'),(len(q),3)),sm(-.002,-.008,q[:,1])))
for sx in(-1,1):
    a_=A(sx*.034,-.001,.018); b_=A(sx*.050,.000,.034); tube(m,np.stack([a_,(a_+b_)/2+A(sx*.004,.004,0),b_]),A(.005,.0062,.0045),CR*1.05,seg=6); ell(m,A(sx*.046,.001,.044),(.0095,.0080,.0135),CR*1.1,rot('y',-sx*.45),n=(8,10))
    for s2 in(-1,1): o=A(sx*.042+s2*.0045,.001,.054); tube(m,np.stack([o,o+A(-sx*.002+s2*.0025,0,.009),o+A(-sx*.005-s2*.001,0,.016)]),A(.0042,.0032,.0005),mix(np.broadcast_to(CR*1.1,(3,3)),np.broadcast_to(lin('2a1512'),(3,3)),A(0,.2,1)),seg=5,cap=False)
    tube(m,np.stack([A(sx*.010,.006,.026),A(sx*.011,.011,.030)]),A(.0014,.0022),lin('241410'),seg=5)
    for k in range(4): an=.25-k*.38; d=A(sx*math.cos(an),0,math.sin(an)); o=d*A(.036,0,.025); L=.034-.003*abs(k-1); tube(m,np.stack([o,o+d*L*.45+A(0,.007,0),o+d*L*.78+A(0,-.001,0),o+d*L+A(0,-.012,0)]),A(.0036,.0032,.0024,.0004),mix(np.broadcast_to(CR,(4,3)),np.broadcast_to(lin('6e2417'),(4,3)),A(0,.1,.4,1)),seg=5,cap=False)
m=M('clam','hard')
for s_ in(-1,1):
    nu,nv=12,20; u=np.linspace(.02,1,nu); a_=np.linspace(0,2*np.pi,nv+1); g=np.zeros((nu,nv+1,3)); 
    for i_,r_ in enumerate(u): g[i_]=np.stack([np.sin(a_)*.036*r_*(1+.0*a_),0*a_,np.cos(a_)*.029*r_-.014*(1-r_)],1)
    y=.0185*(1-u**2.4)**.62; rib=.0009*np.cos(u*46); g[:,:,1]=s_*(.0012+y+rib*(u<.97))[:,None]; n=unit(np.cross(np.gradient(g,axis=0),np.gradient(g,axis=1))); n=n*np.sign(n[:,:,1:2]*s_+1e-9); p=g.reshape(-1,3); nn=n.reshape(-1,3); i=grid(nu,nv+1); cr=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); i=i if (cr*nn[i[:,0]]).sum()>0 else i[:,::-1]; c=np.outer((.82+.30*np.repeat(np.sin(u*17+.6)**2,nv+1)+.10*fbm(p*150,2)),lin('d3c3a4')); m.add(p,nn,c,None,i)
# ---------------------------------------------------------------- openness: what each part does to itself (locks read it at the skin under them)
JOINTS=dict(body=(None,(0,.18,0)),torso=('body',(0,0,0)),head=('body',HO),jaw=('head',JO),eyeL=('head',EYE[1]-EYEN[1]*.0102),eyeR=('head',EYE[0]-EYEN[0]*.0102),eye=('head',A(0,.044,.150)*HS),armL=('body',(.074,-.070,.210)),armR=('body',(-.074,-.070,.210)),pawL=('armL',PV),pawR=('armR',PV),thighL=('body',(.110,-.045,-.255)),thighR=('body',(-.110,-.045,-.255)),footL=('body',(.110,-.080,-.300)),footR=('body',(-.110,-.080,-.300)),rump=('body',(0,-.050,-.290)),tail=('body',(0,-.010,-.365)),scarf=('body',(0,0,0)),scarfEnd1=('body',KN+kn*.004),scarfEnd2=('body',KN+kn*.010+e1*.004),stone=('body',(0,-.150,.128)),hand=('body',(0,-.150,.140)),food=('hand',(0,-.043,.035)),urchin=('food',(0,0,0)),crab=('food',(0,0,0)),clam=('food',(0,.010,.010)))
EYEROT={'eyeR':(-1,),'eyeL':(1,)}
zup=lambda p: np.column_stack([p[:,0],-p[:,2],p[:,1]])
OWN=lambda n:'body' if n in('torso','scarf') else 'head' if n in('jaw',) else n
def off(n):
    o=np.zeros(3)
    while n and n not in('body','head'): o=o+np.array(JOINTS[n][1],float); n=JOINTS[n][0]
    return o
G={k:v.get() for k,v in P.items()}
for own in {OWN(n) for n,_ in G}:
    ks=[k for k in G if OWN(k[0])==own]; occ=[]
    for k in ks: g=G[k]; p=zup(g['p']+off(k[0])); i=g['i'].reshape(-1,3); occ.append(np.concatenate([p[i[:,0]],p[i[:,1]],p[i[:,2]],np.full((len(i),3),.3),np.zeros((len(i),1))],1))
    np.concatenate(occ).astype('<f4').tofile(TMP+'occ.bin'); ks=[k for k in ks]; qs=[]
    for k in ks: o=G[k]['o']; qs.append(np.column_stack([zup(o[:,:3]+off(k[0])+o[:,3:]*(.010 if k[1]=='fur' else .0015)),zup(o[:,3:]),np.zeros(len(o))]))
    np.concatenate(qs).astype('<f4').tofile(TMP+'q.bin'); subprocess.run([HERE+'trace',TMP+'occ.bin',TMP+'q.bin',TMP+'o.bin',str(RAYS),'3'],check=True,stderr=subprocess.DEVNULL); r=np.fromfile(TMP+'o.bin','<f4').reshape(-1,10); s=0
    for k in ks: n=len(G[k]['p']); v=np.clip(r[s:s+n,3]+r[s:s+n,4],0,1); s+=n; G[k]['ao']=np.clip(v*1.06,.55 if k[0][:3]=='paw' else .12,1)
# ---------------------------------------------------------------- GLB: plain glTF 2.0, one node for each moving part
MT=dict(fur=dict(rough=.86,mask=True,tex='fur',nscale=.75,ext=dict(KHR_materials_sheen=dict(sheenColorFactor=[.20,.15,.11],sheenRoughnessFactor=.45),KHR_materials_specular=dict(specularFactor=.55))),nose=dict(rough=.42,ntex='skin',nscale=.30,ext=dict(KHR_materials_clearcoat=dict(clearcoatFactor=.40,clearcoatRoughnessFactor=.28))),skin=dict(rough=.50,ntex='skin',nscale=.35),wet=dict(rough=.12,ext=dict(KHR_materials_clearcoat=dict(clearcoatFactor=.35,clearcoatRoughnessFactor=.05),KHR_materials_specular=dict(specularFactor=.7))),kelp=dict(rough=.48,tex='kelp',nscale=.8,two=True,ext=dict(KHR_materials_clearcoat=dict(clearcoatFactor=.15,clearcoatRoughnessFactor=.30))),hard=dict(rough=.62))
J=dict(asset=dict(version='2.0',generator='Rakko, modelled in rakko.py'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='Rakko',children=[])],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['KHR_materials_sheen','KHR_materials_specular','KHR_materials_clearcoat']); buf=bytearray()
def view(b,**k):
    while len(buf)%4: buf.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**k)); buf.extend(b); return len(J['bufferViews'])-1
def acc(a,ct,ty,norm=False,target=34962,mm=False):
    d=dict(bufferView=view(a.tobytes(),target=target,**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 else {})),componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
def tex(fn,q=90):
    b=io.BytesIO(); im=Image.open(TMP+fn); png=im.mode=='RGBA'; im.save(b,'PNG',optimize=True) if png else im.save(b,'JPEG',quality=q,subsampling=0); J['images'].append(dict(bufferView=view(b.getvalue()),mimeType='image/png' if png else 'image/jpeg',name=fn[:-4])); J['textures'].append(dict(sampler=0,source=len(J['images'])-1)); return len(J['textures'])-1
MI={}
for k,v in MT.items():
    pb=dict(metallicFactor=0,roughnessFactor=v['rough']); x=dict(name='rakko_'+k,pbrMetallicRoughness=pb)
    if 'tex' in v: pb['baseColorTexture']=dict(index=tex(v['tex']+'_d.png')); x['normalTexture']=dict(index=tex(v['tex']+'_n.png',93),scale=v['nscale'])
    if 'ntex' in v: x['normalTexture']=dict(index=tex(v['ntex']+'_n.png',93),scale=v['nscale'])
    if v.get('mask'): x['alphaMode']='MASK'; x['alphaCutoff']=.5
    if v.get('two'): x['doubleSided']=True
    if 'ext' in v: x['extensions']=v['ext']
    J['materials'].append(x); MI[k]=len(J['materials'])-1
NI={}
for n,(pa,o) in JOINTS.items():
    d=dict(name=n,translation=[round(float(x),6) for x in o]); 
    if n in EYEROT: sx=EYEROT[n][0]; e_=EYEN[0 if sx<0 else 1]; R=rot('y',math.atan2(e_[0],e_[2])*.85)@rot('x',-math.asin(e_[1])*.8)@rot('z',-sx*.30); w=math.sqrt(1+np.trace(R))/2; d['rotation']=[(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w]
    if n=='crab': d['rotation']=[0,0,1,0]   # shell outward when it lies on the otter's chest
    J['nodes'].append(d); NI[n]=len(J['nodes'])-1; q=J['nodes'][NI[pa] if pa else 0]; q.setdefault('children',[]).append(NI[n])
rep=[]; ELL={}
for (n,mt),g in G.items():
    p=g['p'].astype('<f4'); n4=np.zeros((len(p),4),'<i2'); n4[:,:3]=np.round(unit(g['n'])*32767); c=np.ones((len(p),4),'<u2'); c[:,:3]=np.clip(g['c'],0,1)*65535; c[:,3]=np.round(g['al']*65535); ao=np.zeros((len(p),4),'u1'); ao[:]=[128,255,128,0]; ao[:,3]=np.round(g['ao']*255)
    at=dict(POSITION=acc(p,5126,'VEC3',mm=True),NORMAL=acc(n4,5122,'VEC3',True),COLOR_0=acc(c,5123,'VEC4',True),TEXCOORD_0=acc(g['uv'].astype('<f4'),5126,'VEC2'),_AO=acc(ao,5121,'VEC4',True))
    i=g['i']; J['meshes'].append(dict(name=f'{n}_{mt}',primitives=[dict(attributes=at,indices=acc(i.astype('<u2') if len(p)<65536 else i.astype('<u4'),5123 if len(p)<65536 else 5125,'SCALAR',target=34963),material=MI[mt])])); J['nodes'].append(dict(name=f'{n}_{mt}',mesh=len(J['meshes'])-1)); J['nodes'][NI[n]].setdefault('children',[]).append(len(J['nodes'])-1); rep.append((n,mt,len(p),len(i)//3))
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':'),default=float).encode(); js+=b' '*(-len(js)%4)
out=HERE+'../out/rakko.glb'; open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
import shutil; shutil.copy(out,HERE+'../page/assets/rakko.glb')
for r in rep: print('%-10s %-5s v %5d t %5d'%r)
tot=sum(r[3] for r in rep); fd=sum(r[3] for r in rep if r[0] in('urchin','crab','clam')); print('tris all',tot,'without food',tot-fd,'draws',len(rep),'MB',len(buf)/1e6)
