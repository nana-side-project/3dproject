# Dot, after the approved sample (docs/proposals/look-b-diorama/blender/dot.py), standing with his arms hanging. Same head, chest, pack and limbs, part for part.
# New: every part belongs to a joint. The hips sit 4 cm higher INSIDE the pelvis, so the legs are longer where nobody sees it.
# Blender axes here: z up, front = -y. +x is his LEFT.
from helpers import *
from mats import PAINT
HIP=(.074,0,.340); ANK=.090; LEG=.1315          # hip joint; ankle height; thigh = shin (straight .263 for .250 standing: the rest goes into the step)
SH=(.183,-.002,.592); UP,FO,OUT=.165,.180,.18   # shoulder; upper arm, forearm as in the sample; how far the hanging arm stands off the body (rad)
CHEST=.376; NECK=.640; HEAD=.704; HC=.842        # joints up the middle; HC: the middle of the head
EYE=(.075,.0,.012); D1,D2,D3=.031,.031,.030      # an eye from the head's middle; finger pieces
KN=math.acos(.250/2/LEG)
def ang(h,k): return Matrix.Rotation(h,4,k)
def joints():
    """name: (parent, place, turn) in the world, neutral pose. Bones of arms and legs run down their own -z (the island's -y)"""
    J={'JBody':(None,(0,0,.340),None),'JChest':('JBody',(0,0,CHEST),None),'JNeck':('JChest',(0,0,NECK),None),'JHead':('JNeck',(0,0,HEAD),None),
       'JAntenna':('JHead',(.115,-.002,HC+.187),ang(math.radians(7),'Y')),'JMouth':('JHead',(0,-.1365,HC-.052),None)}
    for s,n in((1,'L'),(-1,'R')):
        J['JEye'+n]=('JHead',(s*EYE[0],-.1355,HC+EYE[2]),None); J['JLid'+n]=('JHead',(s*EYE[0],-.1355,HC+EYE[2]+.0335),None)
        R=ang(-s*OUT,'Y'); p=Vector((s*SH[0],SH[1],SH[2])); dn=R@Vector((0,0,-1)); el=p+dn*UP; wr=el+dn*FO
        J['JArm'+n]=('JChest',tuple(p),R); J['JFore'+n]=('JArm'+n,tuple(el),R); J['JHand'+n]=('JFore'+n,tuple(wr),R)
        W=MT(wr)@R; at=lambda d,k,t: tuple(W@Vector((-s*k,-t,-d)))    # d along the fingers, k out of the palm, t towards the thumb
        J['JFingers'+n]=('JHand'+n,at(.052,-.002,0),R); J['JTips'+n]=('JFingers'+n,at(.052+D1,-.002,0),R); J['JThumb'+n]=('JHand'+n,at(.022,.006,.008),R)
        h=Vector((s*HIP[0],HIP[1],HIP[2])); kn=h+ang(KN,'X').to_3x3().inverted()@Vector((0,0,-LEG)); an=(h.x,h.y,ANK)
        J['JThigh'+n]=('JBody',tuple(h),ang(-KN,'X')); J['JShin'+n]=('JThigh'+n,tuple(kn),ang(KN,'X')); J['JFoot'+n]=('JShin'+n,an,None); J['JToe'+n]=('JFoot'+n,(h.x,-.062,.014),None)
    return J
def world(J): return {k:MT(p)@(r or Matrix()) for k,(_,p,r) in J.items()}
def draw(q=1.,low=False):
    """q: how fine; low: without bolts and other small things"""
    J=joints(); W=world(J); P={}
    S=lambda n,least=6: max(least,int(round(n*q)))
    def pr(v,bone,to,w):
        """whose joint moves each point: all of it `bone`, or w (0..1) of it `to`"""
        n=len(v); names=list(J); j=np.zeros((n,4)); k=np.zeros((n,4)); j[:,0]=names.index(bone); k[:,0]=1
        if to: j[:,1]=names.index(to); k[:,1]=w; k[:,0]=1-w
        return {'_J':j,'_W':k}
    def p(name,vfc,m,bone,M=None,to=None,w=None,uvs=2.2,smooth=38,dust=True,uv=None):
        v,f=vfc[0],vfc[1]; c=vfc[2] if len(vfc)>2 else np.ones((len(v),3)); A=np.array(M or Matrix()); x=v@A[:3,:3].T+A[:3,3]
        if dust:
            z=x[:,2]; n=np.array([mn.noise(Vector(t*14)) for t in x]); k=np.clip((.13-z)/.13+n*.35,0,1)*.62+np.clip((.34-z)/.3,0,1)*np.clip(.2+n*.6,0,1)*.35; k=np.clip(k,0,.75)[:,None]; c=c*(1-k)+np.array([[.80,.70,.55]])*k
        pb=None; mm=m
        if m in PAINT: h,pb=PAINT[m]; c=c*np.array(lin(h)); mm='dot'
        d=pr(x,bone,to,w(x) if to else None); o=add('Dot_'+name,v,f,mm,uv=boxuv(v,f,uvs) if uv is None else uv,col=c,M=M,smooth=smooth,pbr=pb,data=d); o['bone']=bone; return o
    def ball(r,seg=16,k=7): return lathe([(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(.12,math.pi-.12,S(k,4))],S(seg))
    def bolt(r,h=.006,seg=12): return lathe([(r,0),(r,h*.55),(r*.86,h),(r*.5,h,.9),(r*.44,h*.45,.35),(.0005,h*.45,.35)] if q>.7 and r>.012 else [(r,0),(r*.86,h),(r*.45,h,.5),(.0005,h)],S(seg,5))
    B=Matrix()
    # ---- hips
    N=S(36,12); p('pelvis',loft([z3(sq(.128*s,.10*s,3.2,N),z) for z,s in((.276,.60),(.281,.74),(.290,.84),(.305,.88),(.345,.90))]),'joint','JBody')
    N=S(48,16); p('belt',loft([z3(sq(.160-i,.128-i,3.6,N),z) for z,i in((.334,.010),(.336,.004),(.341,0),(.366,0),(.371,.004),(.373,.010))]),'orange','JBody')
    # the waist: dark pleats inside the shell, seen only when he bends
    R=[]
    N=S(32,12)
    for i in range(5): z=.352+i*.015; R+=[z3(sq(.136,.106,3.4,N),z),z3(sq(.146,.115,3.4,N),z+.006)]
    p('waist',loft(R),'rubber','JBody',to='JChest',w=lambda x:np.clip((x[:,2]-.358)/.040,0,1),smooth=80)
    # ---- chest: a soft tapering barrel, with a collar seam and a lower seam
    N=S(52,16); a=lambda z:np.interp(z,[.378,.41,.48,.56,.62,.66],[.158,.1645,.166,.157,.140,.118]); b=lambda z:np.interp(z,[.378,.41,.48,.56,.62,.66],[.126,.132,.134,.127,.113,.095])
    def ring(z,i=0,sh=1): return z3(sq(a(z)-i,b(z)-i,3.5,N),z),sh
    R=[ring(.378,.012),ring(.3795,.004),ring(.384,0)]+[ring(z) for z in(.41,.445,.48,.52,.566)]+([ring(.5680,.0008),ring(.5695,.0045,.25),ring(.5735,.0045,.25),ring(.575,.0008)] if q>.4 else [])+[ring(z) for z in(.595,.612)]
    for t in np.linspace(.1,1,S(5,3)): R.append(ring(.612+.034*math.sin(t*math.pi/2),.055*(1-math.cos(t*math.pi/2))))
    v,f=loft([r[0] for r in R]); p('torso',(v,f,np.repeat([r[1] for r in R],N)[:,None]*np.ones((1,3))),'shell','JChest')
    ex=3.5
    def front(x,z,side=-1): return side*b(z)*(1-np.minimum(np.abs(x/a(z)),.999)**ex)**(1/ex)
    def patch(name,x0,z0,w,h,r,off,m,bev=.0022,k=4,sh=1.):
        k=max(1,int(k*q+.5)); st=[(0,-.004),(0,off-bev),(bev*.3,off-bev*.3),(bev,off)] if q>.4 else [(0,-.004),(0,off)]; e=[rrect(w-2*i,h-2*i,max(r-i,1e-4),k) for i,_ in st]+[rrect(w,h,r,k)*s for s in((.66,.33) if w>.1 else ())]; of=[o for _,o in st]+[off]*(2 if w>.1 else 0); vs=[]
        for g,o in zip(e,of): x=g[:,0]+x0; z=g[:,1]+z0; vs.append(np.column_stack([x,front(x,z)-o,z]))
        v,f=loft(vs,cap0=False); return p(name,(v,f,np.full((len(v),3),sh)),m,'JChest')
    patch('chest',0,.487,.196,.118,.026,.0035,'shell'); patch('chest_gap',0,.487,.204,.126,.030,.0004,'joint',bev=.0004)
    for i in range(4): patch(f'vent{i}',.040,.465+i*.0125,.062,.0052,.0025,.0042,'joint',bev=.0005,k=2)
    patch('badge',-.052,.512,.026,.026,.0129,.0052,'orange',bev=.0012); patch('badge2',-.052,.476,.013,.013,.0064,.0052,'teal',bev=.0010,k=3); patch('badge3',-.030,.476,.013,.013,.0064,.0052,'shell',bev=.0010,k=3)
    if not low:
        for sx in(-1,1):
            for z in(.447,.527): x=sx*.087; p(f'screw{sx}{z}',bolt(.0044,.0022,9),'steel','JChest',frame((x,front(x,z)-.0030,z),(0,-1,0)))
    # neck: pleats that go with the chest below and the head above
    n=4 if q>.4 else 2; zz=[]
    for i in range(n): z=.634+i*.056/n; h=.056/n; zz+=[(.054,z,.7),(.063,z+h*.26),(.063,z+h*.60),(.054,z+h*.85,.7)]
    p('neck',lathe(zz,S(18,8)),'rubber','JChest',to='JHead',w=lambda x:np.clip((x[:,2]-.645)/.035,0,1))
    p('neckring',lathe([(.060,.640),(.080,.640),(.084,.6435),(.084,.650),(.080,.654),(.060,.654)],S(30,10)),'orange','JChest')
    # ---- solar pack on the back
    K=MT((0,.158,.520))@RX(9); bx=lambda *a_,k=2,ck=3: rbox(*a_,k=k if q>.4 else 1,ck=ck if q>.4 else 1)
    p('pack',bx(.33,.31,.040,.009,.034),'shell','JChest',K@RX(-90)); p('packframe',bx(.30,.28,.012,.003,.022,k=1),'joint','JChest',K@MT((0,.0175,0))@RX(-90))
    e,g=.128,.118; p('solar',(V((e,.0245,-g),(-e,.0245,-g),(-e,.0245,g),(e,.0245,g)),[(0,1,2,3)]),'solar','JChest',K,uv=V((0,0),(1,0),(1,1),(0,1)),dust=False)
    p('packmount',bx(.17,.05,.17,.012,.02,k=1,ck=2),'joint','JChest',MT((0,.122,.505)))
    for sx in(-1,1): p(f'packclip{sx}',bx(.012,.026,.10,.004,.008,k=1,ck=2),'orange','JChest',K@MT((sx*.1655,0,0)))
    # ---- head
    H=MT((0,-.006,HC)); A,Bh=.238,.170; E=4.3; N=S(68,20); D=.150
    def hr(y,i=0,sh=1): e=sq(A-i,Bh-i,E,N); return np.column_stack([e[:,0],np.full(N,y),-e[:,1]]),sh      # loft towards -Y needs clockwise
    R=[hr(D-.085*(1-math.cos(t*math.pi/2)),.115*(1-math.sin(t*math.pi/2))) for t in np.linspace(.06,1,S(7,4))]
    R+=[hr(.050),hr(.0440),hr(.0425,.0008),hr(.0410,.0050,.22),hr(.0365,.0050,.22),hr(.0350,.0008),hr(.0335)] if q>.4 else [hr(.045)]
    R+=[hr(.0),hr(-.05),hr(-.104)]+[hr(-.104-.048*math.sin(t*math.pi/2),.030*(1-math.cos(t*math.pi/2))) for t in np.linspace(.15,1,S(6,3))]+[hr(-.1525,.034),hr(-.1510,.0365),hr(-.146,.0375,.8),hr(-.128,.0385,.5)]
    v,f=loft([r[0] for r in R],cap1=False); p('head',(v,f,np.repeat([r[1] for r in R],N)[:,None]*np.ones((1,3))),'shell','JHead',H)
    v,f=loft([r[0] for r in [hr(-.130,.0375),hr(-.1445,.0378),hr(-.1475,.0400),hr(-.1475,.0440),hr(-.1455,.0465),hr(-.128,.0500)]],cap0=False,cap1=False); p('bezel',(v,f),'bezel','JHead',H,dust=False)
    a2,b2=A-.049,Bh-.049; e=sq(a2,b2,E,N); p('display',(np.column_stack([e[:,0],np.full(N,-.1290),-e[:,1]]),[tuple(range(N))]),'face','JHead',H,uv=np.column_stack([e[:,0]/(2*a2)+.5,-e[:,1]/(2*b2)+.5]),dust=False)
    for s,n in((1,'L'),(-1,'R')):   # each eye on its own joint; over it a lid, a piece of the display itself, drawn down over it
        v,f,c=lathe([(.0315,0),(.0315,.0012),(.0305,.0020),(.024,.0025),(.012,.0028),(.0005,.0028)] if q>.4 else [(.0315,0),(.0300,.002),(.0005,.0028)],S(32,12)); rr=np.hypot(v[:,0],v[:,1])/.0315; k=np.clip((rr-.55)/.45,0,1)**1.6; k=np.clip(k*.75+.16*(v[:,1]/.0315*.5+.5),0,1)[:,None]
        p('eye'+n,(v,f,np.array(lin('b4fff0'))*(1-k)+np.array(lin('2fb9b4'))*k),'glow','JEye'+n,H@frame((s*.075,-.1295,.012),(0,-1,0))@Matrix.Diagonal((1.0,.94,1,1)),dust=False)
        if not low: # hangs from above the eye; the driver stretches it down: scale y .001 open, 1 shut
            w,h,z0=.036,.0669,.0122+.0335; x0=s*.075; V4=V((x0-w,-.1335,z0),(x0+w,-.1335,z0),(x0+w,-.1335,z0-h),(x0-w,-.1335,z0-h)); p('lid'+n,(V4,[(0,3,2,1)]),'face','JLid'+n,H,uv=np.column_stack([V4[:,0]/(2*a2)+.5,V4[:,2]/(2*b2)+.5]),dust=False)
    v,f=rbox(.050,.0085,.003,.001,.0042,k=1,ck=3); p('mouth',(v,f,np.tile(lin('9cf6e8'),(len(v),1))),'glow','JMouth',H@MT((0,-.1305,-.052))@RX(90),dust=False)
    G=[]
    for s,o in((1,0),(.96,.0018),(.8,.0048),(.5,.0078),(.1,.0094)) if q>.4 else ((1,0),(.94,.0024),(.6,.0070)): e=sq((A-.0445)*s,(Bh-.0445)*s,E-(1-s)*1.8,44); G.append(np.column_stack([e[:,0],np.full(44,-.1445-o),-e[:,1]]))
    v,f=loft(G,cap0=False); p('glass',(v,f),'glass','JHead',H,dust=False,smooth=180)
    if not low:
        F=H@MT((-.075,.02,Bh-.0135)); p('hatchgap',bx(.125,.085,.012,.003,.016,k=1),'joint','JHead',F@MT((0,0,.0062))@RY(-1.2)); p('hatch',bx(.119,.079,.014,.003,.014,k=1,ck=4),'shell','JHead',F@MT((0,0,.0066))@RY(-1.2))
        for sx in(-1,1): p(f'hatchs{sx}',bolt(.0050,.0025,9),'steel','JHead',F@MT((sx*.047,0,.0130+sx*.001)))
        p('sensor',lathe([(.0085,0),(.0085,.0022),(.0070,.0030),(.0056,.0030),(.0050,.0012,.5),(.0005,.0012,.5)],S(12)),'bezel','JHead',H@frame((0,-.1512,Bh-.0185),(0,-1,.12)),dust=False)
    for sx in(-1,1):
        F=H@frame((sx*(A-.004),.0,-.004),(sx,0,0)); n=S(28,10)
        p(f'ear_a{sx}',lathe([(.062,0),(.062,.010),(.058,.014),(.050,.014)],n),'joint','JHead',F); p(f'ear_b{sx}',lathe([(.053,.008),(.053,.019),(.050,.022),(.042,.022),(.040,.020)],n),'orange','JHead',F)
        p(f'ear_c{sx}',lathe([(.040,.014),(.040,.023),(.036,.0265),(.018,.028),(.0168,.0262,.4),(.0145,.0262,.4),(.0135,.028),(.0005,.0285)] if q>.4 else [(.040,.014),(.036,.0265),(.0005,.0285)],n),'shell','JHead',F)
    F=H@MT((.115,.004,Bh-.005))@RY(7); T=-.0068     # antenna: base on the crown; collar, rod and tip on its spring. T: he is 1.177 m tall
    p('ant_base',lathe([(.030,-.004),(.030,.006),(.027,.010),(.017,.012),(.015,.020),(.011,.022)],S(22,8)),'joint','JHead',F)
    sp=[]
    for i in range(3 if q>.4 else 1): z=.022+i*.006; sp+=[(.0065,z),(.0095,z+.0015),(.0095,z+.0035),(.0065,z+.005)]
    p('ant_coil',lathe(sp,S(10,6)),'steel','JHead',F,to='JAntenna',w=lambda x:np.clip((x[:,2]-(HC+.187))/.022,0,1)); p('ant_rod',lathe([(.0048,.044),(.0040,.128+T),(.0072,.130+T),(.0085,.133+T),(.0085,.137+T),(.007,.139+T)],S(10,5)),'joint','JAntenna',F)
    p('ant_tip',(lambda g:(g[0],g[1],g[2]*np.array(lin('ffb648'))))(lathe([(.021*math.sin(t),.157+T-.021*math.cos(t)) for t in np.linspace(.25,math.pi-.05,S(10,5))],S(18,8))),'warm','JAntenna',F,dust=False)
    # ---- limbs
    def limb(name,a_,b_,prof,m,bone,seg=24,x=(0,0,1),**k):
        a_=Vector(a_); b_=Vector(b_); L=(b_-a_).length; return p(name,lathe([(g[0],g[1]*L)+tuple(g[2:]) for g in prof],S(seg)),m,bone,frame(a_,b_-a_,x),**k)
    def hinge(name,o,ax,r,w,bone,m='joint',cap='steel'):
        F=frame(o,ax); p(name,lathe([(r*.80,-w),(r,-w+r*.18),(r,-w*.30),(r*.93,-w*.26,.6),(r*.93,w*.26,.6),(r,w*.30),(r,w-r*.18),(r*.80,w)] if q>.4 else [(r*.8,-w),(r,-w+r*.18),(r,w-r*.18),(r*.8,w)],S(18,8)),m,bone,F)
        if not low:
            for s in(-1,1): p(name+f'b{s}',bolt(r*.62,.006,14),cap,bone,F@(MT((0,0,w-.001)) if s>0 else MT((0,0,-w+.001))@RX(180)))
    def groove(prof,at,d=.0035,w=.012):
        if q<=.4: return prof
        r=np.interp(at,[g[1] for g in prof],[g[0] for g in prof]); o=[g for g in prof if abs(g[1]-at)>w]; o+=[(r,at-w),(r-d,at-w*.6,.25),(r-d,at+w*.6,.25),(r,at+w)]; return sorted(o,key=lambda g:g[1])
    for s,n in((1,'L'),(-1,'R')):
        at=lambda j:W[j+n].translation; sh,el,wr=at('JArm'),at('JFore'),at('JHand'); ax=Vector((1,0,0)); ax=W['JFore'+n].to_3x3()@ax
        p(f'sh{n}',ball(.047),'joint','JArm'+n,MT(sh)); p(f'shcol{n}',lathe([(.036,0),(.036,.030),(.030,.034)],S(20,8)),'joint','JChest',frame((s*.128,0,.592),(s,0,0)))
        out=Vector((s*.85,0,.52)).normalized(); cap=1.50; k=S(7,4)       # the shoulder cap rides on the arm, so it goes up with it
        p(f'pauld{n}',lathe([(.050,-.004),(.0545,-.004)]+[(.0565*math.cos(t),.0565*math.sin(t)) for t in np.linspace(0,cap,k)],S(24,8)),'shell','JArm'+n,frame(sh,out)); p(f'pauldring{n}',lathe([(.052,-.011),(.0555,-.010),(.0555,-.004),(.052,-.003)],S(24,8)),'orange','JArm'+n,frame(sh,out))
        up=groove([(.030,.20),(.036,.225),(.0385,.27),(.040,.40),(.0385,.60),(.0365,.70),(.031,.745),(.024,.76)],.62,.003,.014); limb('up'+n,sh,el,[(.022,.02),(.022,.9)],'joint','JArm'+n,9); limb('upsh'+n,sh,el,up,'shell','JArm'+n,24)
        hinge('el'+n,el,ax,.034,.031,'JFore'+n); fo=[(.022,.13),(.032,.145),(.0365,.18),(.0395,.30),(.044,.55),(.0465,.74),(.0465,.80),(.044,.83),(.034,.835)]
        limb('foin'+n,el,wr,[(.021,.02),(.021,.98)],'joint','JFore'+n,9); limb('fo'+n,el,wr,groove(fo,.68,.0035,.014),'teal','JFore'+n,28); limb('cuff'+n,el,wr,[(.034,.83),(.0405,.835),(.0425,.85),(.0425,.89),(.0405,.905),(.030,.91)],'shell','JFore'+n,24)
        # hand. d along the fingers, k out of the palm, t towards the thumb
        HW=W['JHand'+n]; P_=lambda d,k,t=0: HW@Vector((-s*k,-t,-d)); M=HW.copy(); M.translation=(0,0,0)
        for i,q_ in enumerate((Vector((0,-1,0)),Vector((-s,0,0)),Vector((0,0,-1)))):
            c_=HW.to_3x3()@q_
            for j in range(3): M[j][i]=c_[j]
        M=M if M.to_3x3().determinant()>0 else M@Matrix.Diagonal((-1,1,1,1))
        p('wr'+n,ball(.024,12,5),'joint','JHand'+n,MT(wr)); p('palm'+n,bx(.052,.026,.046,.008,.012),'joint','JHand'+n,MT(P_(.030,-.002))@M); p('back'+n,bx(.040,.010,.034,.004,.008,k=1),'teal','JHand'+n,MT(P_(.030,-.0175))@M)
        def digit(nm,pts,bones,r):
            for i in range(len(pts)-1):
                q0,q1=pts[i],pts[i+1]; last=i==len(pts)-2; ra,rb=r[i],r[i+1]; L=(q1-q0).length
                prf=[(ra*.6,.10),(ra*.97,.16),(ra,.26),(rb,.80),(rb*.96,.88),(rb*.6,.93)] if not last else [(ra*.6,.10),(ra*.97,.16),(ra,.28),(rb,.72)]+[(rb*math.cos(t),.72+.42*rb/L*2*math.sin(t)) for t in np.linspace(.3,1.5,4)]
                limb(f'{nm}{i}',q0,q1,prf,'finger',bones[i],11); p(f'{nm}j{i}',ball(ra*.93,9,5),'steel' if i<2 else 'joint',bones[i],MT(q0))
        a3=.50; x2=.052+D1+D2; e3=(x2+D3*math.cos(a3),-.002+D3*math.sin(a3))    # the last piece of a finger is bent for good, as a finger at rest is
        if not low:
            for k_,t in enumerate((-.0155,.0155)): digit(f'f{n}{k_}',[P_(.052,-.002,t),P_(.052+D1,-.002,t*1.05),P_(x2,-.002,t*1.05),P_(e3[0],e3[1],t)],['JFingers'+n,'JTips'+n,'JTips'+n],(.0100,.0095,.0088,.0082))
            digit('th'+n,[P_(.022,.006,.008),P_(.036,.014,.034),P_(.062,.016,.047)],['JThumb'+n]*2,(.0108,.0100,.0090))
        else:   # a mitten
            for nm,a_,b_,bn in(('fa',P_(.050,-.002),P_(.052+D1,-.002),'JFingers'),('fb',P_(.052+D1,-.002),P_(e3[0],e3[1]),'JTips')): M2=MT((a_+b_)/2)@M; p(nm+n,bx(.046,.018,(b_-a_).length*1.1,.006,.008),'finger',bn+n,M2)
        # leg
        hip,kn,an=at('JThigh'),at('JShin'),at('JFoot'); X=Vector((1,0,0))
        p('hip'+n,ball(.045,14,5),'joint','JThigh'+n,MT(hip))
        # thigh: the sample's shape, begun higher up
        limb('th'+n,hip,kn,[(.030,.1),(.040,.24),(.0425,.34),(.0425,.42),(.0405,.50,.6),(.0425,.56),(.0425,.66),(.0405,.72,.6),(.041,.78),(.032,.93)] if q>.4 else [(.036,.1),(.0425,.4),(.041,.78),(.032,.93)],'joint','JThigh'+n,22)
        hinge('kn'+n,kn,X,.040,.041,'JShin'+n); limb('shin_in'+n,kn,an,[(.024,.05),(.024,1.0)],'joint','JShin'+n,9)
        limb('shin'+n,kn,an,groove([(.030,.24),(.043,.255),(.0475,.29),(.049,.39),(.0515,.61),(.054,.80),(.054,.875),(.051,.92),(.034,.925)],.72,.0035,.02),'shell','JShin'+n,28)
        F=MT((an.x,an.y,0)); N=S(36,14); toe=lambda x:np.clip((-.050-x[:,1])/.022,0,1)   # the shoe bends across the ball of the foot
        def fr(z,w,l,cy,sh=1.,e=3.0): e_=sq(w,l,e,N); return z3(e_+[0,cy],z),sh
        R=[fr(.002,.054,.082,-.022),fr(.004,.0585,.0875,-.022),fr(.0165,.0595,.0885,-.022),fr(.019,.057,.086,-.022)]; v,f=loft([r[0] for r in R]); p('sole'+n,(v,f),'rubber','JFoot'+n,F,to='JToe'+n,w=toe)
        R=[fr(.018,.054,.083,-.022,.4),fr(.021,.0580,.0868,-.022),fr(.026,.0590,.0880,-.022),fr(.038,.0588,.0872,-.022),fr(.050,.0565,.080,-.0175,1,2.8),fr(.060,.052,.069,-.0095,1,2.6),fr(.068,.046,.055,-.002,1,2.4),fr(.073,.040,.043,.003,1,2.2),fr(.075,.034,.036,.004,.6,2.1)]
        if q<=.4: R=[R[i] for i in(0,2,4,6,8)]
        v,f=loft([r[0] for r in R]); p('foot'+n,(v,f,np.repeat([r[1] for r in R],N)[:,None]*np.ones((1,3))),'orange','JFoot'+n,F,to='JToe'+n,w=toe)
        p('ank'+n,ball(.036,14,5),'joint','JFoot'+n,MT(an))
        if not low:
            for k_ in(-1,1): p(f'footb{n}{k_}',bolt(.0085,.004,10),'steel','JFoot'+n,F@frame((k_*.0578,-.012,.040),(k_,0,.05)))
def marks():
    """places on him: name -> (joint, place in Blender axes, x y z axes or None, numbers). At a hand y runs along a held bar towards the thumb, z out of the palm"""
    J=joints(); W=world(J); M={'at_look':('JHead',(0,-.142,HC+.012),None,{}),'at_carry':('JChest',(0,-.27,.50),None,{}),'at_chest':('JChest',(0,-.142,.50),None,{}),'at_stow':('JChest',(0,.150,.665),None,{}),'at_light':('JHead',(0,-.162,HC+.152),None,{}),'at_chin':('JHead',(-.055,-.150,HC-.165),None,{}),'at_shoulder':('JChest',(.205,0,.652),None,{}),'at_tip':('JAntenna',(.115+.022,-.002,HC+.325),None,{})}
    for s,n,k in((1,'L','l'),(-1,'R','r')):
        H=W['JHand'+n]; h3=H.to_3x3(); y=h3@Vector((0,-1,0)); z=h3@Vector((-s,0,0)); x=y.cross(z)
        M['at_hand_'+k]=('JHand'+n,tuple(H@Vector((-s*.011,0,-.050))),(x,y,z),dict(r=.012))        # on the palm's skin, at the root of the fingers
        F=W['JFore'+n]; M['at_forearm_'+k]=('JFore'+n,tuple(F@Vector((0,-.045,-.115))),None,{})     # the forearm's inner side: up when he holds his arms out
        M['at_sole_'+k]=('JFoot'+n,(s*HIP[0],-.022,.002),None,{'len':.175,'wid':.117})
    return M
LIM={'JBody':((-.6,-.6,-.35),(.9,.6,.35)),'JChest':((-.2,-.5,-.2),(.6,.5,.2)),'JNeck':((-.2,-.3,-.15),(.35,.3,.15)),'JHead':((-.45,-1.2,-.45),(.55,1.2,.45)),'JAntenna':((-.7,0,-.7),(.7,0,.7)),
 'JArm':((-3.1,-1.5,-.35),(1.4,1.5,2.6)),'JFore':((-2.5,-1.6,-.05),(.02,1.6,.05)),'JHand':((-1.2,-1.6,-1.2),(1.2,1.6,1.2)),'JFingers':((-.15,-.15,-1.75),(.15,.15,.35)),'JTips':((0,0,-1.75),(0,0,.1)),'JThumb':((-1.2,-1.4,-1.2),(1.2,1.4,1.2)),
 'JThigh':((-1.9,-.8,-.5),(1.1,.8,.7)),'JShin':((-.35,-.1,-.1),(2.3,.1,.1)),'JFoot':((-1.05,-.5,-.4),(.9,.5,.4)),'JToe':((-.9,0,0),(.2,0,0))}   # island axes, turns from the neutral pose, for the left side; z and y change sign on the right
POLE={'JFore':(0,0,-1),'JShin':(0,0,1)}   # elbows point back, knees forward (the chest's and the hips' own axes)
