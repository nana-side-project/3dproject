# Rakko, the resident sea otter: every part modelled from numbers. y up, nose at +z, metres before the island's x1.2 (src/robots/acting/rig.ts).
# One soft body on one skeleton; the same joints in every level. Shapes, fur, colours: the approved body of docs/proposals/look-acting/cast/rakko.
# python body.py [rays] [levels: full,near,mid,far,shadow]
import sys,os,json,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import geo; from geo import *
FUR,PALE,PAW,NOSE=lin('4c3426')*.74,lin('dcc6a2'),lin('3a2b24'),lin('17110f'); KELP,KELP2=lin('66752f'),lin('69702f')
HS=1.19; HO=A(0,.02,.31)                      # head: scale, and where it is hung on the body
mix=lambda a,b,k: a*(1-k)[:,None]+b*k[:,None]
def grizzle(p,c,a=.22,f=26): return c*(1+a*fbm(p*[f,f,f*.45],3))[:,None]
# ---------------------------------------------------------------- the two great shapes, and what is hung on them
T=Union([((0,-.006,-.218),(.184,.157,.168)),((0,-.004,-.09),(.160,.143,.21)),((0,-.033,-.03),(.152,.140,.235)),((0,-.010,.13),(.130,.118,.19)),((0,.002,.265),(.106,.100,.125)),((.072,-.050,.180),(.050,.058,.070)),((-.072,-.050,.180),(.050,.058,.070))],.022)
h=lambda c,r,R=None:(A(*c)*HS,A(*r)*HS,R)
H=Union([h((0,.024,.058),(.090,.062,.092)),h((0,-.002,.103),(.064,.052,.054)),h((.040,.000,.070),(.050,.052,.064)),h((-.040,.000,.070),(.050,.052,.064)),h((0,.006,-.004),(.090,.077,.076)),h((.036,.060,.105),(.036,.024,.030)),h((-.036,.060,.105),(.036,.024,.030))],.020)
EYE=[A(sx*.0535,.0410,.1290)*HS for sx in(-1,1)]
for i_ in(0,1):
    for _ in range(25): EYE[i_]=EYE[i_]-H.grad(EYE[i_][None])[0]*float(H(EYE[i_][None])[0])*.9
EYEN=[H.grad(e[None])[0] for e in EYE]
JO=A(0,-.034,.100)*HS
KN=A(.080,-.086,.245)                             # the knot, on its left under the chin
kn=unit(T.grad(KN[None])[0]); o_=KN.copy()
for _ in range(20): o_=o_-kn*float(T(o_[None])[0])*.9
KN=o_+kn*.020; e1=unit(np.cross(kn,A(0,0,1.))); e2=np.cross(kn,e1)
# ---------------------------------------------------------------- joints: name -> (parent, place in the body's frame). All unturned at rest but the eye sockets.
K=1; GROUND=-.18                                # (the island draws it 1.2 times this: src/robots/acting/rig.ts); the sand under it, seen from the body
S_=lambda x: lambda sx: A(sx*x[0],x[1],x[2])
SH,EL,WR=S_((.074,-.050,.205)),S_((.083,-.108,.179)),S_((.074,-.166,.204)); CU=lambda sx: WR(sx)+A(0,-.006,.022)
HP,KN_,AN=S_((.096,-.030,-.222)),S_((.121,-.090,-.178)),S_((.116,GROUND+.0130,-.226)); TOEOUT=.21
TOE=lambda sx: AN(sx)+rot('y',sx*TOEOUT)@A(0,-.002,.085)
J={'JBody':(None,(0,0,0)),'JHip':('JBody',(0,.020,-.215)),'JWaist':('JHip',(0,.025,-.120)),'JChest':('JWaist',(0,.020,.030)),'JNeck':('JChest',(0,.010,.205)),'JHead':('JNeck',tuple(HO)),
   'JSeat':('JHip',(0,-.060,-.270)),'JBelly':('JWaist',(0,-.060,-.060)),'JTail':('JHip',(0,-.010,-.365)),'JTail2':('JTail',(0,-.010,-.490))}
for sx,d in((1,'L'),(-1,'R')):
    J['JArm'+d]=('JChest',SH(sx)); J['JElbow'+d]=('JArm'+d,EL(sx)); J['JPaw'+d]=('JElbow'+d,WR(sx)); J['JCurl'+d]=('JPaw'+d,CU(sx))
    J['JThigh'+d]=('JHip',HP(sx)); J['JKnee'+d]=('JThigh'+d,KN_(sx)); J['JFoot'+d]=('JKnee'+d,AN(sx)); J['JToes'+d]=('JFoot'+d,TOE(sx))
J['JJaw']=('JHead',tuple(HO+JO)); J['JScarf1']=('JNeck',tuple(KN+kn*.004)); J['JScarf2']=('JNeck',tuple(KN+kn*.010+e1*.004)); EYER=A(.0205,.0166,.0130)*HS; ERO={}
RQ={}                                           # joints that are turned or scaled at rest: name -> (3x3 turn, scale)
for i,(sx,d) in enumerate(((-1,'R'),(1,'L'))):
    e_=EYEN[i]; ERO[d]=rot('y',math.atan2(e_[0],e_[2])*.85)@rot('x',-math.asin(e_[1])*.8)@rot('z',-sx*.30); at=HO+EYE[i]-e_*.0102
    J['JSock'+d]=('JHead',tuple(at)); RQ['JSock'+d]=(ERO[d],EYER); J['JLid'+d]=('JSock'+d,None); J['JLow'+d]=('JSock'+d,None); RQ['JLid'+d]=RQ['JLow'+d]=(rot('z',-sx*.20),None)   # the lids turn in a round space, the socket makes it an eye
    J['JWhisk'+d]=('JHead',tuple(HO+A(sx*.040,-.0085,.146)*HS))
# ---- who carries a point: weights by where it lies in the body's frame
def W0(n): return np.zeros((n,len(J)))
def spine(p):
    z=p[:,2]; w=W0(len(p)); a=sm(-.205,-.055,z); b=sm(-.050,.110,z); c=sm(.165,.245,z); w[:,ji('JHip')]=1-a; w[:,ji('JWaist')]=a*(1-b); w[:,ji('JChest')]=b*(1-c); w[:,ji('JNeck')]=c; return w
def pull(w,j,k): w=w*(1-k)[:,None]; w[:,ji(j)]+=k; return w
def wtorso(p):
    w=spine(p); x,y,z=p.T
    w=pull(w,'JBelly',.62*sm(.02,-.09,y)*sm(-.24,-.12,z)*sm(.14,.02,z)); w=pull(w,'JSeat',.80*sm(-.13,-.25,z)*sm(.03,-.09,y))
    for sx,d in((1,'L'),(-1,'R')):
        w=pull(w,'JThigh'+d,.50*np.exp(-(((p-A(sx*.135,-.075,-.225))/A(.062,.070,.090))**2).sum(1))); w=pull(w,'JArm'+d,.42*np.exp(-(((p-A(sx*.080,-.075,.198))/A(.040,.045,.048))**2).sum(1)))
    return w
def one(j): 
    def f(p): w=W0(len(p)); w[:,ji(j)]=1; return w
    return f
def chain(js,pts,half):                          # along a limb: each stretch its own joint, mixed over `half` on both sides of a bend
    def f(p):
        pt=[A(*q) for q in pts]; L=[np.linalg.norm(b-a) for a,b in zip(pt,pt[1:])]; best=np.full(len(p),9.); s=np.zeros(len(p)); at=0
        for k,(a,b,l) in enumerate(zip(pt,pt[1:],L)):
            t=(p-a)@(b-a)/l; t=np.clip(t,-9 if k==0 else 0,9 if k==len(L)-1 else l); d=np.linalg.norm(p-(a+np.outer(t/l,b-a)),axis=1); m=d<best-1e-6; best=np.where(m,d,best); s=np.where(m,at+t,s); at+=l
        w=W0(len(p)); at=0; k=np.ones(len(p))
        for i,j in enumerate(js):
            nx=sm(at+L[i]-half[i],at+L[i]+half[i],s) if i<len(js)-1 else 0*s; w[:,ji(j)]+=k*(1-nx); k=k*nx; at+=L[i]
        return w
    return f
ji=lambda n:list(J).index(n)
def shapes(Q):
    """Q: g fineness of the skins, c share of the locks, w their width, fine: claws, whiskers, floats and other small things"""
    P={}
    def M(node,mat): m=P.setdefault((node,mat),Mesh()); m.mat=mat; return m
    geo.Q=Q; ring=round(72*Q.get('t',1))+1; geo.rng=rng=np.random.default_rng(7)
    # ---- body
    def ruffle(p,th,ph): return .0035*fbm(np.stack([np.cos(th)*7,ph*9,np.sin(th)*7],1),2)*np.sin(ph)
    def belly(p,n):                                # the cream running from the throat down the belly
        e=.026*fbm(p*34,2); x=np.abs(p[:,0]); w=.098-.030*sm(-.10,-.30,p[:,2])+.0*x; return sm(.016,-.016,x-w+e)*sm(-.030,-.062,p[:,1]+e*.8)*sm(-.285,-.120,p[:,2]+e*2.4+.03*vnoise(p*70))
    def bodycol(p,n):
        c=FUR*(1+.18*sm(.02,.14,p[:,1])[:,None]*-1.); c=mix(np.broadcast_to(c,(len(p),3)),np.broadcast_to(PALE,(len(p),3)),belly(p,n)); return grizzle(p,c)
    S=star(T,(0,-.012,-.03),(0,0,1),(0,1,0),38,44,.10,math.pi-.02,disp=ruffle); m=M('torso','fur'); put(m,S,bodycol(S['p'],S['n'])*.80)
    def bflow(p,n,f): f=f+A(0,-.30,0)*sm(-.2,.6,1-np.abs(n[:,1:2]))+A(0,0,-.25); return f
    under=lambda p,n: 1-.55*sm(-.5,-.9,n[:,1])
    locks(m,S,2160,bodycol,lambda p,n:.044-.012*sm(.1,.3,p[:,2]),lambda p,n:.0108+.0014*sm(.0,-.2,p[:,2]),lambda p,n:.16*under(p,n),flow=bflow,gap=.66,keep=lambda p,n:np.where((p[:,2]>.30)|(Q['c']<.5)*(belly(p,n)<.99)*(np.abs(p[:,0])<.135)*(p[:,1]<-.02),.0,1.))
    rc=lambda p,n: grizzle(p,np.broadcast_to(FUR,(len(p),3)))
    # ---- thighs, shins
    for sx,sd in((-1,'R'),(1,'L')):
        U=Union([((0,0,0),(.068,.062,.088)),((sx*.004,-.030,-.052),(.034,.026,.042))],.012); S=star(U,(0,0,0),(0,.35,1),(0,1,0),20,28); m=M('thigh'+sd,'fur'); put(m,S,rc(S['p'],0)*.8)
        locks(m,S,230,rc,.040,.0115,.17,flow=lambda p,n,f:f*.6+A(0,-.35,-.8),gap=.62)
        k,a=KN_(sx),AN(sx); d=unit(a-k); U=Union([(k+d*.012,(.037,.037,.040)),((k*.55+a*.45),(.029,.040,.030)),(a+A(0,.012,-.002),(.023,.024,.024))],.012); S=star(U,(k+a)/2,d,(0,0,1),16,20); m=M('shin'+sd,'fur')
        sc=lambda p,n: grizzle(p,mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PAW,(len(p),3)),sm(GROUND+.045,GROUND+.015,p[:,1]))); put(m,S,sc(S['p'],0)*.8); locks(m,S,120,sc,.028,.011,.15,flow=lambda p,n,f:f*.4+A(0,-1,-.1),gap=.62)
    # ---- tail: a short thick paddle
    U=Union([((0,0,-.135),(.050,.021,.150)),((0,.002,-.03),(.050,.036,.065))],.016); S=star(U,(0,0,-.11),(0,0,1),(0,1,0),30,26,.25,disp=ruffle); m=M('tail','fur'); put(m,S,rc(S['p'],0)*.8)
    locks(m,S,300,rc,.034,.0125,.15,flow=lambda p,n,f:f+A(0,0,-1.),gap=.62,keep=lambda p,n:(p[:,2]<.0).astype(float))
    # ---- arms and paws
    for sx,sd in((-1,'R'),(1,'L')):
        s,e,w=SH(sx),EL(sx),WR(sx); aim=lambda a,b:(lambda y:(lambda x:np.stack([x,y,np.cross(x,y)],1))(unit(np.cross(y,A(0,0,1.)))))(unit(b-a))
        U=Union([(s*.5+e*.5,(.033,.050,.035),aim(e,s)),(e*.52+w*.48+A(0,0,.002),(.0270,.050,.0285),aim(w,e)),(e,(.028,.026,.027))],.012); S=star(U,e*.8+w*.2+A(0,0,.010),(0,1,.0),(0,0,1),26,26,.05); m=M('arm'+sd,'fur')
        ac=lambda p,n: grizzle(p,mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PAW*1.05,(len(p),3)),sm(-.140,-.164,p[:,1]))); put(m,S,ac(S['p'],0)*.8)
        locks(m,S,260,ac,lambda p,n:.026-.006*sm(-.12,-.16,p[:,1]),.0105,.17,flow=lambda p,n,f:f+A(0,-1,-.25),gap=.60,keep=lambda p,n:(p[:,1]<-.056).astype(float))
        PV=A(0,-.096,-.006); U=Union([((0,-.098,.004),(.0250,.0165,.0270))]+[((k*.0112,-.1030-.0008*abs(k),.0290-.0032*abs(k)),(.0072,.0082,.0135),rot('y',k*.13)) for k in(-2,-1,0,1,2)]+[((-sx*.018,-.1055,.012),(.007,.006,.010))],.0032)
        S=star(U,(0,-.099,.010),(0,.25,-1),(0,1,0),22,32); m=M('paw'+sd,'skin'); up=sm(-.4,.3,S['n'][:,1])[:,None]; put(m,S,(PAW*1.25*(1-up)+PAW*.85*up)*(1+.14*fbm(S['p']*150,2))[:,None])
        if Q['fine']:
            for k in(-2,-1,0,1,2):
                a=k*.13; d=A(math.sin(a),-.35,math.cos(a)); r=A(k*.0112,-.1015,.0290-.0032*abs(k))+unit(d)*.0105; C=np.stack([r+unit(d)*t*.0095+A(0,-.004,0)*t*t for t in(0,.4,.75,1)]); tube(m,C,A(.0021,.0019,.0011,.0002),lin('6b5a49'),seg=5)
        m.p=[q-PV for q in m.p]; m.o=[np.hstack([q[:,:3]-PV,q[:,3:]]) for q in m.o]   # the paw turns at its heel
    # ---- hind feet: five webbed toes, the outer one longest; flat on the sand, toes ahead and a little out
    for sx,sd in((-1,'R'),(1,'L')):
        par=[((sx*.004,0,-.062),(.030,.0125,.045)),((sx*.006,-.001,-.095),(.050,.0055,.070))]; tips=[]
        for k in range(5):
            a=(k-2)*.200*sx; L=.142+.009*k; d=A(math.sin(a),0,-math.cos(a)); o=A(sx*.004,0,-.020); par.append((o+d*(L*.56),(.0088,.0092,L*.46),rot('y',-a))); par.append((o+d*(L-.009),(.0088,.0088,.0125),rot('y',-a))); tips.append((o+d*(L+.001),d))
        U=Union(par,.0042); S=star(U,(sx*.005,0,-.075),(0,0,1),(0,1,0),27,36); m=M('foot'+sd,'skin'); q=S['p']; w=sm(.0072,.0040,np.abs(q[:,1]))[:,None]; rad=np.linalg.norm(q-A(0,0,-.02),axis=1)
        put(m,S,(PAW*(1-w)+PAW*1.5*A(1.05,.95,.9)*w)*(1+.16*fbm(q*[120,120,60],2))[:,None]*(.85+.25*sm(.05,.16,rad))[:,None])
        if Q['fine']:
            for o,d in tips:
                l=q-o; al=l@d; la=np.linalg.norm(l-np.outer(al,d),axis=1); i=np.argmax(np.where(la<.010,al,-9)); o=q[i]-d*.0045
                C=np.stack([o+A(0,-.002,0)+d*t*.013+A(0,.004,0)*t*t for t in(0,.4,.75,1)]); tube(m,C,A(.0031,.0027,.0015,.0002),lin('8a7763'),seg=5)
        m2=M('foot'+sd,'fur'); U2=Union([((sx*.003,-.006,-.018),(.036,.024,.040))]); S=star(U2,(sx*.003,-.006,-.018),(0,0,1),(0,1,0),14,20); fc=lambda p,n: grizzle(p,mix(np.broadcast_to(FUR,(len(p),3)),np.broadcast_to(PAW,(len(p),3)),sm(-.02,-.055,p[:,2]))); put(m2,S,fc(S['p'],0)*.8); locks(m2,S,80,fc,.026,.012,.12,flow=lambda p,n,f:f*.2+A(0,.1,-1),gap=.6,keep=lambda p,n:(p[:,1]<.004).astype(float))
        FR=rot('y',sx*TOEOUT)@rot('x',math.pi)       # modelled with the toes behind; turned over the toes to stand on
        for q_ in(m,m2): q_.p=[q@FR.T for q in q_.p]; q_.n=[q@FR.T for q in q_.n]; q_.o=[np.hstack([q[:,:3]@FR.T,q[:,3:]@FR.T]) for q in q_.o]
    # ---- head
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
    locks(m,S,1330,headcol,lambda p,n:.0140+.024*back(p),lambda p,n:.0042+.0058*back(p),lambda p,n:.13+.05*back(p),flow=hflow,gap=.72,keep=lambda p,n:edge(p)*(de(p)>(.0290 if not Q.get('kite') else .0345))*(dn(p)>.040)*np.where(p[:,2]>.10,1.,.55),shade=(.62,.96,1.22))
    # the tuft on its crown: three locks (its mark), each of several strands, off one root
    for k,(x,l,lean) in enumerate(((-.021,.061,-.50),(.001,.0625,.02),(.022,.062,.52))):
        base=A(x,.0815-abs(x)*.12,.080)*HS
        for j in(range(3) if Q['fine'] else (1,)): d=unit(A(lean*.62+(j-1)*.05,1,-.10+.10*(j%2)-.05*k)); tuft(m,base+A((j-1)*.0035,-.010,(j%2)*.005),d,l*(1-.30*abs(j-1)),.0122-.003*abs(j-1),FUR*.62,curl=(lean*.012,-.004,-.010),n=6 if Q['fine'] else 3,seg=3 if Q['fine'] else 2)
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
    F_=Nose(); S=star(F_,NP,(0,0,1),(0,1,0),20,32,0,2.0,fine=.85,dens=([0,.6,1],[0,.5,1])); m=M('head','nose'); q=(S['p']-NP)@rot('x',-.16); dk=0
    for sx in(-1,1): v=(q-A(sx*.0145,-.001,.0175)*HS)@rot('z',sx*.55); dk=np.maximum(dk,np.exp(-((v[:,0]/.0058)**2+(v[:,1]/.0033)**2)))
    put(m,S,np.broadcast_to(NOSE*1.5,(len(q),3))*(1-.85*dk)[:,None]*(1+.22*fbm(S['p']*260,2))[:,None])
    # whiskers: five a side, stiff and pale, fanning back from small dark roots
    for sx in(-1,1):
        m=M('whisk'+'RL'[sx>0],'skin')
        for w in(range(5) if Q['fine'] else()):
            k=w-2; o=A(sx*(.0400+.0030*abs(k)),-.0085+k*.0055,.1500-.0022*abs(k))*HS; g=unit(H.grad(o[None])[0]); t=.05
            for _ in range(20): o=o-g*float(H(o[None])[0])*.9
            L=.080-.006*abs(k); d=unit(A(sx*1.,.02+k*.20,.16)); C=np.stack([o-g*.002+d*L*t+A(0,-.012+.002*k,-.030)*t*t for t in(0,.33,.66,1)]); tube(m,C,A(.00125,.00095,.0006,.00015),lin('efe6d2'),seg=3,cap=False)
            S=star(Union([(o-g*.0004,A(.0016,.0016,.0016))]),o-g*.0004,g,(0,1,.01),3,7,0,1.7); put(m,S,lin('6a5240'))
    # chin: a flap of the cream that drops when it chews
    U=Union([(A(0,-.0085,.0170)*HS,A(.0250,.0125,.0225)*HS)]); S=star(U,A(0,-.0085,.0170)*HS,(0,0,1),(0,1,0),12,20); m=M('jaw','fur'); cc=lambda p,n: grizzle(p,np.broadcast_to(PALE,(len(p),3)),.12,40); put(m,S,cc(S['p'],0)*.88); locks(m,S,60,cc,.015,.008,.10,flow=lambda p,n,f:A(0,-.3,-1.)+0*p,gap=.6,shade=(.62,.96,1.18))
    # eyes: near-black, a warm brown low in them, a glint up and to one side; each its own node so it can close
    for i,sx in enumerate((-1,1)):
        r=A(.0205,.0166,.0130)*HS; U=Union([((0,0,0),r)]); S=star(U,(0,0,0),(0,0,1),(0,1,0),10,22,0,1.9,fine=.9); q=S['p']/r; k=sm(.95,.35,np.hypot(q[:,0]*.95,(q[:,1]+.32)*1.05))*.85; m=M('eye'+'RL'[i],'wet'); put(m,S,mix(np.broadcast_to(lin('0b0807'),(len(q),3)),np.broadcast_to(lin('34190c'),(len(q),3)),k*.7))
        for c,s in(((.26,.42),.25),((-.34,-.36),.10)): z=math.sqrt(max(0,1-c[0]**2-c[1]**2)); o=A(c[0],c[1],z)*r; S=star(Union([(o,A(s,s*1.05,s*.35)*r)]),o,(0,0,1),(0,1,0),4,12,0,1.6,fine=.9); S['n']=unit(S['p']/r)/r; S['p']=unit(S['p']/r)*1.010*r; S['n']=unit(S['n']); put(m,S,A(1.,1.,1.))
    # upper lids: a soft fold over each eye, lower at the outer corner (its gentle, drooping look)
    for i,sx in enumerate((-1,1)):
        e_=EYEN[i]; Re=rot('y',math.atan2(e_[0],e_[2])*.85)@rot('x',-math.asin(e_[1])*.8)@rot('z',-sx*.30); r=A(.0205,.0166,.0130)*HS*A(1.05,1.07,1.10); S=star(Union([((0,0,0),r)]),(0,0,0),(sx*.22,1,-.05),(0,0,1),8,22,0,.86); c=EYE[i]-EYEN[i]*.0098; q=S['p']; S['p']=q@Re.T+c; S['n']=S['n']@Re.T; put(M('head','fur'),S,np.outer(.78-.42*sm(.66,.86,S['ph']),FUR))
    # the lids that move: half shells over each eye, tucked under the fold at rest, in the colour of the fur round the eye. Nothing is drawn on them: the line of a shut eye is the eye between them
    for d in 'RL':
        for nm,r,up,a in(('lid',1.052,1,-1.02),('low',1.040,-1,.98)):
            S=star(Union([((0,0,0),(r,r,r))]),(0,0,0),(0,up,0),(0,0,1),7,22,0,math.pi/2,rmax=3,tile=.12/.02,dens=([0,.5,.75,.88,1],[0,.55,.86,.955,1]),fine=.9); Ra=rot('x',a); S['p']=S['p']@Ra.T; S['n']=S['n']@Ra.T; put(M(nm+d,'fur'),S,np.outer(.80+.08*sm(.5,1.4,S['ph']),FUR))
    # ---- the kelp round its neck
    m=M('scarf','kelp'); a=np.linspace(0,2*np.pi,ring); D0=np.stack([np.sin(a),np.cos(a),0*a],1); lo=np.zeros(ring); hi=np.full(ring,.3); zc=.232
    def neck(z):
        l=np.zeros(ring); g=np.full(ring,.3)
        for _ in range(26): k=(l+g)/2; s=T(D0*k[:,None]+np.stack([0*a,0*a,z],1))<0; l=np.where(s,k,l); g=np.where(s,g,k)
        return l
    def ribbon(z0,wd,off,ph,col,tilt,nv=7 if Q.get('t',1)>.9 else 5 if ring>30 else 4,amp=.0062,front=.0045):
        v=np.linspace(-1,1,nv); pts=[];cs=[]
        for j,q in enumerate(v):
            z=z0+tilt*np.cos(a-.5)+q*wd*(1+.14*np.sin(3*a+ph)+.05*np.sin(17*a+ph)); r=neck(z); e=abs(q)**2.2; o=off+.0050*(1-q*q)+amp*e*(np.sin(13*a+ph+q*1.5)*.75+.55*np.sin(29*a+2*ph-q))-front*max(q,0)**2; pts.append(D0*(r+np.maximum(o,.004))[:,None]+np.stack([0*a,0*a,z],1)); cs.append(np.outer(1.+.42*(abs(q)<.2)+.16*np.sin(23*a+q*7+ph)*np.sin(9*a+ph)-.22*e+.10*np.sin(61*a+q*4),col)*(1+A(.30,.05,-.2)*e*.6))
        g=np.stack(pts,1); g[-1]=g[0]; n=unit(np.cross(np.gradient(g,axis=1),np.gradient(g,axis=0))); n=n*np.sign((n*D0[:,None]).sum(2,keepdims=True)); uv=np.stack([np.repeat(v[None]*.24+ph,ring,0),np.repeat(a[:,None]*.955,nv,1)],-1); i=grid(ring,nv); p=g.reshape(-1,3); nn=n.reshape(-1,3); cr=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); i=i if (cr*nn[i[:,0]]).sum()>0 else i[:,::-1]; m.add(p,nn,np.stack(cs,1).reshape(-1,3),uv.reshape(-1,2),i)
    ribbon(zc-.014,.026,.0095,0.,KELP,.010); ribbon(zc+.012,.021,.0140,1.9,KELP2*.95,-.012,6 if Q.get('t',1)>.9 else 5 if ring>30 else 3)
    if ring<30: return P
    r=neck(np.full(ring,zc)+.004*np.sin(2*a)); C=D0*(r+.0225)[:,None]+np.stack([0*a,0*a,np.full(ring,zc)+.006*np.sin(2*a+.6)],1); tube(m,C[::2],.0052,KELP2*1.15,seg=6,cap=False)
    def ell(m,c,r,col,R=None,n=(10,14)): S=star(Union([(c,A(*r),R)]),c,(0,0,1) if R is None else R@A(0,0,1.),(0,1,.01),*n); put(m,S,np.outer(1+.18*fbm(S['p']*160,2),col)); return S
    t=np.linspace(0,2*np.pi,34); C=KN+np.outer(.0165*np.sin(t)+.0*t,e1)+np.outer(.0110*np.sin(2*t+.4),e2)+np.outer(.0075*np.cos(3*t),kn); tube(m,C,.0088,KELP*1.05,seg=7,cap=False)
    C=KN+np.outer(.0135*np.cos(t),e2)+np.outer(.0165*np.sin(t),kn)+np.outer(.003*np.sin(2*t),e1); tube(m,C[::2],.0072,KELP2,seg=6,cap=False)
    for an,z,s in((-1.25,.240,1.),(-.95,.222,.8),(1.95,.246,.9),(2.35,.228,.7)):   # its floats
        d=A(math.sin(an),math.cos(an),0); rr=neck(np.full(ring,z))[int((an%(2*np.pi))/(2*np.pi)*(ring-1))]; c=d*(rr+.0265)+A(0,0,z); ell(m,c,(.0098*s,.0098*s,.0145*s),lin('8a7430'),n=(8,10)); tube(m,np.stack([d*(rr+.013)+A(0,0,z-.020),d*(rr+.0265)+A(0,0,z-.011*s)]),A(.0036,.0046),KELP2,seg=5,cap=False)
    # two trailing blades: each hangs from the knot along -z of its own node, face at +y
    for k,(L,W,tw) in enumerate(((.128,.0185,.5),(.100,.0155,-.6))):
        m=M(f'scarfEnd{k+1}','kelp'); nu,nv=(15,5) if Q['fine'] else (7,3); t=np.linspace(0,1,nu); v=np.linspace(-1,1,nv); g=np.zeros((nu,nv,3)); cs=np.zeros((nu,nv,3))
        for j,q in enumerate(v):
            w=W*np.interp(t,[0,.12,.45,.8,1],[.34,.75,1.,.72,.05]); e=abs(q)**1.5; g[:,j]=np.stack([q*w+.010*np.sin(t*4+k*2)*t,.0055*e*np.sin(t*24+q*1.2+k)*sm(0,.2,t)+.0035*(1-q*q)+.010*np.sin(t*3.2+k)*t+q*w*np.sin(tw*t*2.)*.5,-L*t],1); cs[:,j]=np.outer(1.+.32*(abs(q)<.3)-.12*e+.10*np.sin(t*31+q*4),(KELP,KELP2)[k])
        n=unit(np.cross(np.gradient(g,axis=1),np.gradient(g,axis=0))); n=n*np.sign(n[:,:,1:2]+1e-9); i=grid(nu,nv); p=g.reshape(-1,3); nn=n.reshape(-1,3); cr=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); i=i if (cr*nn[i[:,0]]).sum()>0 else i[:,::-1]; m.add(p,nn,cs.reshape(-1,3),np.stack([np.repeat(v[None]*.2,nu,0),np.repeat(t[:,None]*1.1,nv,1)],-1).reshape(-1,2),i)
    return P
def props():
    P={}
    def M(node,mat): return P.setdefault((node,mat),Mesh())
    geo.Q=dict(g=1,c=1,w=1); geo.rng=rng=np.random.default_rng(7)
    def ell(m,c,r,col,R=None,n=(10,14)): S=star(Union([(c,A(*r),R)]),c,(0,0,1) if R is None else R@A(0,0,1.),(0,1,.01),*n); put(m,S,np.outer(1+.18*fbm(S['p']*160,2),col)); return S
    U=Union([((0,0,0),(.050,.026,.042))]); 
    def lump(p,t,g): return .0026*fbm(p*32,2)+.0007*fbm(p*110,2)
    S=star(U,(0,0,0),(0,1,0),(0,0,1),19,29,disp=lump); q=S['p']; vein=sm(.0062,.0034,np.abs(q[:,1]*.45+q[:,2]*.72+q[:,0]*.35+.001+.0035*fbm(q*55+9,2))); S['p']=q+S['n']*(vein*.0008)[:,None]; g_=lin('87837b'); m=M('stone','hard'); put(m,S,mix(np.outer(1+.24*fbm(q*75,3)-.10*(vnoise(q*320)>.55),g_),np.broadcast_to(lin('efece4'),(len(q),3)),vein))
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
    return P

# ---------------------------------------------------------------- parts: where each is modelled from, and who carries it
EYES={}
def parts():
    D={'torso':(A(0,0,0),wtorso),'head':(HO,lambda p: pull(one('JHead')(p),'JNeck',.55*sm(.325,.255,p[:,2])*sm(.10,.0,p[:,1]))),'scarf':(A(0,0,0),lambda p: (lambda w: (w.__setitem__((slice(None),ji('JChest')),1-sm(.195,.265,p[:,2])),w.__setitem__((slice(None),ji('JNeck')),sm(.195,.265,p[:,2])),w)[2])(W0(len(p)))),
       'jaw':(A(*J['JJaw'][1]),one('JJaw')),'scarfEnd1':(A(*J['JScarf1'][1]),one('JScarf1')),'scarfEnd2':(A(*J['JScarf2'][1]),one('JScarf2')),'tail':(A(*J['JTail'][1]),lambda p: (lambda k: pull(pull(one('JTail')(p),'JTail2',k),'JHip',.6*sm(-.40,-.35,p[:,2])))(sm(-.445,-.525,p[:,2])))}
    for sx,d in((1,'L'),(-1,'R')):
        D['arm'+d]=(A(0,0,0),(lambda c,d: lambda p: pull(c(p),'JChest',.55*sm(-.075,-.040,p[:,1])))(chain(['JArm'+d,'JElbow'+d,'JPaw'+d],[SH(sx),EL(sx),WR(sx),WR(sx)+A(0,-.03,0)],[.016,.007]),d))
        D['paw'+d]=(WR(sx),(lambda d,sx: lambda p: pull(one('JPaw'+d)(p),'JCurl'+d,sm(.012,.026,p[:,2]-WR(sx)[2])))(d,sx))
        D['thigh'+d]=(A(sx*.110,-.045,-.255),(lambda d: lambda p: pull(one('JThigh'+d)(p),'JHip',.25*sm(-.02,.02,p[:,1])))(d))
        D['shin'+d]=(A(0,0,0),chain(['JKnee'+d,'JFoot'+d],[KN_(sx),AN(sx),AN(sx)+A(0,-.02,.02)],[.012]))
        D['foot'+d]=(AN(sx),(lambda d,sx: lambda p: pull(one('JFoot'+d)(p),'JToes'+d,sm(.055,.115,((p-AN(sx))@rot('y',sx*TOEOUT))[:,2])))(d,sx))
        D['lid'+d]=(None,'JLid'+d); D['low'+d]=(None,'JLow'+d); D['eye'+d]=(None,'JSock'+d); D['whisk'+d]=(HO,one('JWhisk'+d))
    return D
# ---- one level: every part put in the body's frame, its openness traced against what does not move from it, sorted by material
import subprocess,struct,io,re
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; CACHE=os.environ.get('ART_CACHE',HERE+'../../.cache/'); TMP=CACHE+'rakko/'; os.makedirs(TMP,exist_ok=True); RAYS=int(sys.argv[1]) if len(sys.argv)>1 else 96
PBR=dict(nose=(.42,0,.40,1),skin=(.50,0,0,1),wet=(.12,0,.35,0),kelp=(.48,0,.15,1),hard=(.62,0,0,0),fur=(.86,0,0,1))
GROUP=dict(fur='fur',kelp='kelp',nose='skin',skin='skin',wet='skin',hard='hard')
def REST():
    """world place, turn, scale of every joint at rest (metres, on the sand)"""
    R={}
    for n,(pa,o) in J.items():
        q,sc=RQ.get(n,(np.eye(3),None)); M=np.eye(4); 
        if o is None: L=np.eye(4); L[:3,:3]=q; M=R[pa]@L
        else: M[:3,:3]=q*(1 if sc is None else np.asarray(sc)*K); M[:3,3]=(A(*o)-A(0,GROUND,0))*K
        R[n]=M
    return R
zup=lambda p: np.column_stack([p[:,0],-p[:,2],p[:,1]])
def level(Q):
    D=parts(); G=[]; occ={}
    for (n,mt),m in shapes(Q).items():
        if not m.p or re.match(Q.get('skip','$^'),n+mt): continue
        g=m.get(); at,wf=D[n]
        if at is None:                            # eye and lids: modelled round their socket
            d=n[-1]; so=A(*J['JSock'+d][1]); B=ERO[d]*(1 if n[:3]=='eye' else EYER)@(rot('z',-(1 if d=='L' else -1)*.20) if n[:3] in('lid','low') else np.eye(3)); g['p']=g['p']@B.T+so; Bn=np.linalg.inv(B).T; g['n']=unit(g['n']@Bn.T); g['o']=np.hstack([g['p'],g['n']]); w=one(wf)(g['p'])
        else: g['p']=g['p']+at; g['o'][:,:3]+=at; w=wf(g['o'][:,:3] if mt=='fur' else g['p'])
        own='body' if n in('torso','scarf') else 'head' if n in('head','jaw','whiskL','whiskR') else n
        g.update(part=n,mat=mt,w=w,own=own); G.append(g); i=g['i'].reshape(-1,3)
        if n[:5]!='whisk': p=zup(g['p']); occ.setdefault(own,[]).append(np.concatenate([p[i[:,0]],p[i[:,1]],p[i[:,2]],np.full((len(i),3),.3),np.zeros((len(i),1))],1))
    for own,oc in occ.items():
        t=f'{TMP}{os.getpid()}'; np.concatenate(oc).astype('<f4').tofile(t+'a'); ks=[g for g in G if g['own']==own]
        np.concatenate([np.column_stack([zup(g['o'][:,:3]+g['o'][:,3:]*(.010 if g['mat']=='fur' else .0015)),zup(g['o'][:,3:]),np.zeros(len(g['o']))]) for g in ks]).astype('<f4').tofile(t+'b')
        subprocess.run([CACHE+'trace',t+'a',t+'b',t+'c',str(RAYS),'3','.004'],check=True,stderr=subprocess.DEVNULL); r=np.fromfile(t+'c','<f4').reshape(-1,10); s=0
        for g in ks: n=len(g['p']); v=np.clip(r[s:s+n,3]+r[s:s+n,4],0,1); s+=n; g['ao']=np.clip(v*1.06,.55 if g['part'][:3]=='paw' else .62 if g['part'][:2]=='lo' or g['part'][:3]=='lid' else .12,1)
        for k in 'abc': os.remove(t+k)
    out={}
    for k in('fur','kelp','skin','hard'):
        L=[g for g in G if GROUP[g['mat']]==k]
        if not L: continue
        n=0; I=[]
        for g in L: I.append(g['i']+n); n+=len(g['p'])
        r={q:np.concatenate([g[q] for g in L]) for q in('p','n','c','uv','al','w','ao')}; r['i']=np.concatenate(I); r['pbr']=np.concatenate([np.tile(A(*PBR[g['mat']]),(len(g['p']),1)) for g in L]); r['part']=np.concatenate([np.full(len(g['i'])//3,g['part'],dtype='U10') for g in L]); r['p']=(r['p']-A(0,GROUND,0))*K; out[k]=r
    return out
def four(w):                                      # the four that matter, as bytes that add up to 255
    i=np.argsort(-w,axis=1)[:,:4]; v=np.take_along_axis(w,i,1); v=v/v.sum(1,keepdims=True); b=np.floor(v*255+.5).astype(int); b[:,0]+=255-b.sum(1); i=np.where(b>0,i,0); return i.astype('u1'),b.astype('u1')
class Glb:
    def __init__(s,name): s.J=dict(asset=dict(version='2.0',generator='art/objects/rakko/body.py'),scene=0,scenes=[dict(nodes=[],extras=dict(id=name))],nodes=[],meshes=[],skins=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497,magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp']); s.b=bytearray(); s.M={}
    def view(s,b,**k):
        while len(s.b)%4: s.b.append(0)
        s.J['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(b),**k)); s.b.extend(b); return len(s.J['bufferViews'])-1
    def acc(s,a,ct,ty,norm=False,target=34962,mm=False):
        d=dict(bufferView=s.view(a.tobytes(),**({} if target is None else dict(target=target)),**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 and target else {})),componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        s.J['accessors'].append(d); return len(s.J['accessors'])-1
    def node(s,parent=None,**k):
        s.J['nodes'].append(k); i=len(s.J['nodes'])-1; (s.J['scenes'][0]['nodes'] if parent is None else s.J['nodes'][parent].setdefault('children',[])).append(i); return i
    def tex(s,fn,**k): b=io.BytesIO(); Image.open(TMP+fn).save(b,'WEBP',method=6,**k); s.J['images'].append(dict(bufferView=s.view(b.getvalue()),mimeType='image/webp',name=fn[:-4])); s.J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(s.J['images'])-1)))); return dict(index=len(s.J['textures'])-1)
    def material(s,k):
        if k in s.M: return s.M[k]
        pb=dict(metallicFactor=0,roughnessFactor=dict(fur=.86,kelp=.48,skin=.5,hard=.62)[k]); x=dict(name='rakko_'+k,pbrMetallicRoughness=pb,extras=dict(spec=1,trans=0))
        if k=='fur': pb['baseColorTexture']=s.tex('fur_d.png',lossless=True); x['normalTexture']=dict(**s.tex('fur_n.png',quality=92),scale=.75); x['alphaMode']='MASK'; x['alphaCutoff']=.5; x['extensions']=dict(KHR_materials_sheen=dict(sheenColorFactor=[.20,.15,.11],sheenRoughnessFactor=.45),KHR_materials_specular=dict(specularFactor=.55))
        if k=='kelp': pb['baseColorTexture']=s.tex('kelp_d.png',quality=90); x['normalTexture']=dict(**s.tex('kelp_n.png',quality=92),scale=.8); x['doubleSided']=True; x['extensions']=dict(KHR_materials_clearcoat=dict(clearcoatFactor=.15,clearcoatRoughnessFactor=.30))
        if k=='skin': x['normalTexture']=dict(**s.tex('skin_n.png',quality=92),scale=.34); x['extensions']=dict(KHR_materials_clearcoat=dict(clearcoatFactor=1,clearcoatRoughnessFactor=.18))
        for e in x.get('extensions',{}): s.J['extensionsUsed']+=[e] if e not in s.J['extensionsUsed'] else []
        s.J['materials'].append(x); s.M[k]=len(s.J['materials'])-1; return s.M[k]
    def mesh(s,name,k,r,skin,parent=None,**extras):
        used,ix=np.unique(r['i'],return_inverse=True); q=lambda a:a[used]; i=ix.ravel(); p=q(r['p']).astype('<f4'); at=dict(POSITION=s.acc(p,5126,'VEC3',mm=True)); jj,ww=four(q(r['w'])); u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1')
        n4=np.zeros((len(p),4),'<i2'); n4[:,:3]=np.round(unit(q(r['n']))*32767); at['NORMAL']=s.acc(n4,5122,'VEC3',True)
        if k!='shadow':
            c=np.ones((len(p),4),'<u2'); c[:,:3]=np.clip(q(r['c']),0,1)*65535; c[:,3]=np.round(q(r['al'])*65535); ao=np.zeros((len(p),4),'u1'); ao[:]=[128,255,128,0]; ao[:,3]=np.round(q(r['ao'])*255)
            at.update(COLOR_0=s.acc(c,5123,'VEC4',True),TEXCOORD_0=s.acc(q(r['uv']).astype('<f4'),5126,'VEC2'),_AO=s.acc(ao,5121,'VEC4',True)); 
            if k in('skin','hard'): at['_PBR']=s.acc(u8(q(r['pbr'])),5121,'VEC4',True)
        at['JOINTS_0']=s.acc(jj,5121,'VEC4'); at['WEIGHTS_0']=s.acc(ww,5121,'VEC4',True); big=len(p)>65535
        pr=dict(attributes=at,indices=s.acc(i.astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR',target=34963))
        if k!='shadow': pr['material']=s.material(k)
        s.J['meshes'].append(dict(name=name,primitives=[pr])); s.node(parent,name=name,mesh=len(s.J['meshes'])-1,skin=skin,extras=dict(material=k if k=='shadow' else 'rakko_'+k,**extras)); return len(i)//3,len(p)
    def write(s,fn):
        while len(s.b)%4: s.b.append(0)
        J_={k:v for k,v in s.J.items() if v!=[]}; J_['buffers'][0]['byteLength']=len(s.b); js=json.dumps(J_,separators=(',',':'),default=float).encode(); js+=b' '*(-len(js)%4)
        raw=TMP+'raw.glb'; open(raw,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(s.b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b)); subprocess.run(['node',HERE+'../../kit/pack.mjs',raw,fn],check=True); os.remove(raw); return os.path.getsize(fn)
def quat(R): 
    w=math.sqrt(max(0,1+np.trace(R)))/2
    if w>1e-3: return [(R[2,1]-R[1,2])/(4*w),(R[0,2]-R[2,0])/(4*w),(R[1,0]-R[0,1])/(4*w),w]
    x,y,z=[math.sqrt(max(0,1+2*R[i,i]-np.trace(R)))/2 for i in range(3)]; y,z=(math.copysign(y,R[0,1]+R[1,0]) if x>1e-6 else y,math.copysign(z,R[0,2]+R[2,0]) if x>1e-6 else math.copysign(z,R[1,2]+R[2,1])); return [x,y,z,0]
r6=lambda v:[round(float(x),6) for x in v]
def skeleton(g,root,joints,rq,rest,marks,limits,poles):
    ids={}
    for n,(pa,o) in joints.items():
        L=np.linalg.inv(rest[pa])@rest[n] if pa else rest[n]; sc=np.linalg.norm(L[:3,:3],axis=0); d=dict(name=n,translation=r6(L[:3,3])); R=L[:3,:3]/sc
        if not np.allclose(R,np.eye(3),atol=1e-6): d['rotation']=r6(quat(R))
        if not np.allclose(sc,1,atol=1e-5): d['scale']=r6(sc)
        ex=dict(joint=n)
        if n in limits: ex['limit']=dict(min=list(limits[n][0]),max=list(limits[n][1]))
        if n in poles: ex['pole']=list(poles[n])
        if ex: d['extras']=ex
        ids[n]=g.node(ids[pa] if pa else root,**d)
    ibm=np.stack([np.linalg.inv(rest[n]).T for n in joints]).astype('<f4').reshape(-1,16)
    for n,(pa,at,R,ex) in marks.items(): g.node(ids[pa],name=n,translation=r6((A(*at)-A(*joints[pa][1]))*K),**({} if R is None else dict(rotation=r6(quat(R)))),extras=dict(marker=n,**ex))
    g.J['skins'].append(dict(name='rakko',joints=list(ids.values()),skeleton=ids[next(iter(joints))],inverseBindMatrices=g.acc(ibm,5126,'MAT4',target=None))); return len(g.J['skins'])-1

# ---------------------------------------------------------------- limits (radians), poles, markers
def LR(d): return {k+s:([v[0][0],v[0][1] if s=='L' else -v[1][1],v[0][2] if s=='L' else -v[1][2]],[v[1][0],v[1][1] if s=='L' else -v[0][1],v[1][2] if s=='L' else -v[0][2]]) for k,v in d.items() for s in 'LR'}
LIMITS={'JBody':([-3.2,-3.2,-6.3],[3.2,3.2,6.3]),'JHip':([-6.3,-6.3,-6.3],[6.3,6.3,6.3]),'JWaist':([-.75,-.45,-.45],[1.05,.45,.45]),'JChest':([-.75,-.5,-.45],[1.0,.5,.45]),'JNeck':([-.6,-.6,-.5],[.95,.6,.4]),'JHead':([-.8,-1.0,-1.0],[1.9,1.0,1.0]),'JJaw':([0,0,0],[.45,0,0]),'JTail':([-.9,-.8,-.4],[1.9,.8,.4]),'JTail2':([-.8,-.7,-.3],[.8,.7,.3]),
  **LR({'JArm':([-2.9,-1.2,-1.2],[1.9,1.2,1.5]),'JElbow':([-2.5,-1.2,-1.2],[1.0,1.2,1.2]),'JPaw':([-1.9,-1.4,-1.4],[1.9,1.4,1.4]),'JCurl':([-.35,-.2,-.2],[1.15,.2,.2]),'JThigh':([-2.4,-.9,-.9],[1.9,.9,1.1]),'JKnee':([-1.2,-.8,-.8],[2.4,.8,.8]),'JFoot':([-2.0,-.8,-.8],[2.9,.8,.8]),'JToes':([-.9,-.2,-.2],[.9,.2,.2])})}
POLES={k+d:(sx*x,y,z) for sx,d in((1,'L'),(-1,'R')) for k,x,y,z in(('JArm',.35,0,-1.),('JElbow',.35,0,-1.),('JThigh',.42,.1,1.),('JKnee',.42,.1,1.))}   # on the upper joint (the actor reads it there) and on the bend itself
for s_ in 'LR': LIMITS.pop('JPaw'+s_,None); LIMITS.pop('JFoot'+s_,None)   # (a wrist and an ankle turn past 90 degrees, where a clamp of three angles flips them: the acting keeps them in bounds)
MARKS={'at_look':('JHead',HO+A(0,.052,.178),None,{}),'at_nose':('JHead',HO+A(0,.008,.2085),None,{}),'at_mouth':('JHead',HO+A(0,-.040,.190),None,{}),'at_chin':('JHead',HO+A(0,-.058,.120),None,{}),
  'at_chest':('JChest',(0,-.128,.165),rot('x',math.pi/2),{}),'at_hug':('JChest',(0,-.176,.165),rot('x',math.pi/2),{}),'at_carry':('JChest',(0,-.176,.165),rot('x',math.pi/2),{}),'at_belly':('JWaist',(0,-.163,.000),rot('x',math.pi/2),{}),
  'at_pouch':('JChest',(.088,-.085,.150),None,{}),'at_stow':('JChest',(.088,-.085,.150),None,{}),'at_light':('JHead',HO+A(0,.110,.060),None,{}),'at_seat':('JHip',(0,-.060,-.385),None,{})}
for sx,d in((1,'L'),(-1,'R')):
    l=d.lower(); dn=rot('x',math.pi/2); MARKS['at_paw_'+l]=('JPaw'+d,WR(sx)+A(0,-.0185,.018),dn,{}); MARKS['at_sole_f'+l]=('JPaw'+d,(sx*.074,GROUND,WR(sx)[2]+.016),dn,dict(len=.050,wid=.044))   # y ahead, z out of the palm or sole
    MARKS['at_sole_h'+l]=('JFoot'+d,tuple(AN(sx)*A(1,0,1)+A(0,GROUND,0)+rot('y',sx*TOEOUT)@A(0,0,.080)),dn,dict(len=.160,wid=.090))
LEVEL=dict(full=dict(g=1,c=1,w=1,fine=1),near=dict(g=.72,c=.74,w=1.12,t=.75,kite=1,fine=1),mid=dict(g=.46,c=.17,w=2.0,t=.5,kite=1,puff=.003,lift=1.12,fine=0,skip='lid|low'),far=dict(g=.29,c=0,w=1,t=.33,puff=.006,lift=1.2,fine=0,skip='lid|low|jaw|foot.fur'),shadow=dict(g=.20,c=0,w=1,t=.2,puff=.006,lift=1,fine=0,skip='lid|low|jaw|foot.fur|eye|.*nose|scarfEnd'))
if __name__=='__main__':
    TOT={}; want=(sys.argv[2] if len(sys.argv)>2 else 'full').split(','); out=sys.argv[3] if len(sys.argv)>3 else TMP+'rakko.glb'
    if not os.path.exists(TMP+'fur_d.png') or os.path.getmtime(TMP+'fur_d.png')<os.path.getmtime(HERE+'tex.py'): subprocess.run([sys.executable,HERE+'tex.py',TMP],check=True)
    g=Glb('rakko'); root=g.node(name='whole',extras=dict(state='whole')); rest=REST(); skin=skeleton(g,root,J,RQ,rest,MARKS,LIMITS,POLES)
    for l in want:
        n=g.node(root,name='whole__'+l,extras=dict(state='whole',lod=l)); tot=0; r=level(LEVEL[l])
        if l=='shadow': o={}; ks=list(r); o={q:np.concatenate([r[k][q] for k in ks]) for q in r[ks[0]] if q!='i'}; s=np.cumsum([0]+[len(r[k]['p']) for k in ks]); o['i']=np.concatenate([r[k]['i']+s[a] for a,k in enumerate(ks)]); r=dict(shadow=o)
        for k,m in r.items(): t,v=g.mesh(f'whole__{l}__{k}',k,m,skin,n,lod=l); tot+=t; print(l,k,t,'triangles',v,'corners',{str(a):int(b) for a,b in zip(*np.unique(m['part'],return_counts=True))})
        print(l,tot); TOT[l]=dict(triangles=int(tot),draws=len(r),min=[round(float(x),4) for x in np.min([m['p'].min(0) for m in r.values()],0)],max=[round(float(x),4) for x in np.max([m['p'].max(0) for m in r.values()],0)])
    size=g.write(out); print(out,size/1e6,'MB')
    if '--entry' in sys.argv: json.dump(dict(id='rakko',name='ラッコ (Rakko)',lane='C',file='models/rakko.glb',stateNames=['whole'],bytes=size,materials=['rakko_fur','rakko_kelp','rakko_skin'],states=dict(whole=TOT),upto=dict(near=5,mid=35),joints=len(J),anchors={},sway=False,sources=['shapes, fur, kelp, skin and their pictures: own (body.py, geo.py, tex.py)'],matched={}),open(HERE+'entry.json','w'),indent=1,ensure_ascii=False); open(HERE+'entry.json','a').write('\n')
