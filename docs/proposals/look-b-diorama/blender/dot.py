from lib import *
def materials():
    k=dict(d=T+'dot_d.png',r=T+'dot_r.png')
    mat('shell','f7f4ec',coat=.35,coat_r=.12,rmul=.95,**k); mat('orange','ee8a2a',coat=.3,coat_r=.15,rmul=1.0,**k); mat('teal','35a89c',coat=.3,coat_r=.15,rmul=1.0,**k)
    mat('joint','23282c',rmul=1.15,**k); mat('rubber','1b1d1f',rough=.8); mat('steel','a9adb0',metal=1,r=T+'dot_r.png',rmul=.8)
    mat('bezel','0a0c0e',rough=.22,coat=.6,coat_r=.04); mat('warm','ffb648',emit='ff9a2e',estr=2.2,rough=.3); mat('glow','000000',emit='78ecdd',estr=1.7,vcol=False)
    mat('solar',d=T+'solar_d.png',rough=.22,coat=1,coat_r=.03); mat('woodh','e8c79a',d=T+'wood_d.png',n=T+'wood_n.png',rough=.55,nstr=.5)
    f=mat('face',rough=.4,vcol=False,color='000000',d=None); N=f.node_tree.nodes; L=f.node_tree.links; t=N.new('ShaderNodeTexImage'); t.image=img(T+'face_d.png'); b=N['Principled BSDF']; L.new(t.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=2.6; b.inputs['Base Color'].default_value=(.004,.007,.009,1)
    # eyes: emission takes the vertex colour, so each disc is brightest low and inside, softer at the rim
    e=MATS['glow']; N=e.node_tree.nodes; L=e.node_tree.links; a=N.new('ShaderNodeVertexColor'); a.layer_name='Col'; L.new(a.outputs[0],N['Principled BSDF'].inputs['Emission Color'])
    mat('finger','6d777c',rmul=1.0,**k)
    g=bpy.data.materials.new('glass'); MATS['glass']=g
    try: g.use_nodes=True
    except Exception: pass
    N=g.node_tree.nodes; L=g.node_tree.links; N.clear(); o=N.new('ShaderNodeOutputMaterial'); mx=N.new('ShaderNodeMixShader'); tr=N.new('ShaderNodeBsdfTransparent'); gl=N.new('ShaderNodeBsdfGlossy'); fr=N.new('ShaderNodeFresnel'); fr.inputs[0].default_value=1.30; gl.inputs['Roughness'].default_value=.04; tr.inputs[0].default_value=(.93,.97,.98,1)
    L.new(fr.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
class Part:
    """collects Dot's parts; root matrix applied, sand dust by world height as vertex colour"""
    def __init__(s,root): s.root=root; s.obs=[]
    def __call__(s,name,vfc,m,M=None,uvs=2.2,smooth=38,dust=True,uv=None):
        v,f=vfc[0],vfc[1]; c=vfc[2] if len(vfc)>2 else np.ones((len(v),3)); W=s.root@(M or Matrix()); A=np.array(W); w=v@A[:3,:3].T+A[:3,3]
        if dust:
            z=w[:,2]; n=np.array([mn.noise(Vector(p*14)) for p in w]); k=np.clip((.13-z)/.13+n*.35,0,1)*.62+np.clip((.34-z)/.3,0,1)*np.clip(.2+n*.6,0,1)*.35; k=np.clip(k,0,.75)[:,None]
            c=c*(1-k)+np.array([[.80,.70,.55]])*k
        o=add('Dot_'+name,v,f,m,uv=boxuv(v,f,uvs) if uv is None else uv,col=c,M=W,smooth=smooth,group='Dot'); s.obs.append(o); return o
def head_profile():
    # (y, scale-w, scale-h, exponent, shade): back to front, along -Y
    A,B=.236,.172; P=[]
    for t in np.linspace(.22,1,9): a=t*math.pi/2; P.append((.172-.075*(1-math.sin(a)) if 0 else .176-.10*(1-math.sin(a))-.0,0,0)) 
    return A,B
def build(root,pose):
    p=Part(root); MT=Matrix.Translation; RX=lambda a:Matrix.Rotation(math.radians(a),4,'X'); RY=lambda a:Matrix.Rotation(math.radians(a),4,'Y'); RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z')
    def capz(P,seg=24): return lathe(P,seg)
    def dome(r,h,seg=24,k=6,base=0): return lathe([(r,base)]+[(r*math.cos(t),base+h*math.sin(t)) for t in np.linspace(0,math.pi/2*.97,k)],seg)
    def ball(r,seg=20,k=10): return lathe([(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(.12,math.pi-.12,k)],seg)
    def bolt(r,h=.006): return lathe([(r,0),(r,h*.55),(r*.86,h),(r*.5,h,.9),(r*.44,h*.45,.35),(.0005,h*.45,.35)],18)
    # ---- body group leans over the work
    B=pose['body']; 
    # pelvis
    pr=[]; 
    for z,s in((.268,.55),(.275,.72),(.288,.84),(.305,.88),(.345,.90)): pr.append(z3(sq(.128*s,.10*s,3.2,40),z))
    p('pelvis',loft(pr),'joint',B)
    # belt
    rs=[]; 
    for z,i in((.334,.010),(.336,.004),(.341,0),(.366,0),(.371,.004),(.373,.010)): rs.append(z3(sq(.160-i,.128-i,3.6,64),z))
    p('belt',loft(rs),'orange',B)
    rs=[z3(sq(.1535,.1215,3.6,64),z) for z in(.371,.379)]; p('beltgap',loft(rs),'joint',B)
    # torso: a soft tapering barrel, with a collar seam and a lower seam
    a=lambda z:np.interp(z,[.378,.41,.48,.56,.62,.66],[.158,.1645,.166,.157,.140,.118]); b=lambda z:np.interp(z,[.378,.41,.48,.56,.62,.66],[.126,.132,.134,.127,.113,.095])
    def ring(z,i=0,sh=1): return z3(sq(a(z)-i,b(z)-i,3.5,64),z),sh
    R=[ring(.378,.012),ring(.3795,.004),ring(.384,0)]+[ring(z) for z in(.40,.42,.45,.48,.51,.54,.566)]+[ring(.5680,.0008),ring(.5695,.0045,.25),ring(.5735,.0045,.25),ring(.575,.0008),ring(.577)]+[ring(z) for z in(.595,.612)]
    for t in np.linspace(.1,1,6): R.append(ring(.612+.034*math.sin(t*math.pi/2),.055*(1-math.cos(t*math.pi/2))))
    v,f=loft([r[0] for r in R]); c=np.repeat([r[1] for r in R],64)[:,None]*np.ones((1,3)); p('torso',(v,f,c),'shell',B)
    ex=3.5
    def front(x,z,side=-1): return side*b(z)*(1-np.minimum(np.abs(x/a(z)),.999)**ex)**(1/ex)
    def patch(name,x0,z0,w,h,r,off,m,side=-1,bev=.0022,k=5,sh=1.,uv=None):
        rg=[]; cs=[]
        steps=[(0,-.004),(0,off-bev),(bev*.3,off-bev*.3),(bev,off)]
        q=[rrect(w-2*i,h-2*i,max(r-i,1e-4),k) for i,_ in steps]+[rrect(w,h,r,k)*s for s in(.66,.33)]
        of=[o for _,o in steps]+[off,off]; vs=[]
        for e,o in zip(q,of): x=e[:,0]+x0; z=e[:,1]+z0; vs.append(np.column_stack([x,front(x,z,side)+side*o,z]))
        v,f=loft(vs if side<0 else [u for u in vs],cap0=False); 
        if side>0: f=[t[::-1] for t in f]
        return p(name,(v,f,np.full((len(v),3),sh)),m,B)
    patch('chest',0,.487,.196,.118,.026,.0035,'shell')                 # raised access panel
    patch('chest_gap',0,.487,.204,.126,.030,.0004,'joint',bev=.0004)   # its shadow gap
    for i in range(4): patch(f'vent{i}',.040,.465+i*.0125,.062,.0052,.0025,.0042,'joint',bev=.0005,k=3)
    patch('badge',-.052,.512,.026,.026,.0129,.0052,'orange',bev=.0012); patch('badge2',-.052,.476,.013,.013,.0064,.0052,'teal',bev=.0010)
    patch('badge3',-.030,.476,.013,.013,.0064,.0052,'shell',bev=.0010)
    for sx in(-1,1):
        for z in(.447,.527): 
            x=sx*.087; p(f'screw{sx}{z}',bolt(.0044,.0022),'steel',B@frame((x,front(x,z)-.0030,z),(0,-1,0)))
    # neck: bellows
    zz=[]; 
    for i in range(5): z=.640+i*.0085; zz+=[(.054,z,.7),(.063,z+.0022),(.063,z+.0050),(.054,z+.0072,.7)]
    p('neck',lathe(zz,28),'rubber',B)
    p('neckring',lathe([(.060,.640),(.080,.640),(.084,.6435),(.084,.650),(.080,.654),(.060,.654)],36),'orange',B)
    # ---- solar pack on the back
    K=B@MT((0,.158,.520))@RX(9)
    v,f=rbox(.33,.31,.040,.009,.034); p('pack',(v,f),'shell',K@RX(-90))
    v,f=rbox(.30,.28,.012,.003,.022); p('packframe',(v,f),'joint',K@MT((0,.0175,0))@RX(-90))
    q=.128; g=.118; p('solar',(V((q,.0245,-g),(-q,.0245,-g),(-q,.0245,g),(q,.0245,g)),[(0,1,2,3)]),'solar',K,uv=V((0,0),(1,0),(1,1),(0,1)),dust=False)
    v,f=rbox(.17,.05,.17,.012,.02); p('packmount',(v,f),'joint',B@MT((0,.122,.505)))
    for sx in(-1,1): v,f=rbox(.012,.026,.10,.004,.008); p(f'packclip{sx}',(v,f),'orange',K@MT((sx*.1655,0,0)))
    # ---- head
    H=B@pose['head']; A,Bh=.238,.170; E=4.3; N=72
    def hr(y,i=0,sh=1,e=E,bow=0): 
        q=sq(A-i,Bh-i,e,N); return np.column_stack([q[:,0],np.full(N,y),-q[:,1]]),sh       # loft towards -Y needs clockwise
    R=[]; D=.150
    for t in np.linspace(.06,1,9): an=t*math.pi/2; R.append(hr(D-.085*(1-math.cos(an)) if 0 else D-.085*(1-math.cos(an)),.115*(1-math.sin(an)) ))
    R+=[hr(.050),hr(.0440),hr(.0425,.0008),hr(.0410,.0050,.22),hr(.0365,.0050,.22),hr(.0350,.0008),hr(.0335),hr(.02),hr(-.03),hr(-.08),hr(-.104)]
    for t in np.linspace(.15,1,7): an=t*math.pi/2; R.append(hr(-.104-.048*math.sin(an),.030*(1-math.cos(an))))
    R+=[hr(-.1525,.034),hr(-.1510,.0365),hr(-.146,.0375,.8),hr(-.128,.0385,.5)]
    v,f=loft([r[0] for r in R],cap1=False); c=np.repeat([r[1] for r in R],N)[:,None]*np.ones((1,3)); p('head',(v,f,c),'shell',H)
    # bezel: dark ring stepping down to the display
    R=[hr(-.130,.0375),hr(-.1445,.0378),hr(-.1475,.0400),hr(-.1475,.0440),hr(-.1455,.0465),hr(-.128,.0500)]
    v,f=loft([r[0] for r in R],cap0=False,cap1=False); p('bezel',(v,f),'bezel',H,dust=False)
    a2,b2=A-.049,Bh-.049; q=sq(a2,b2,E,N); p('display',(np.column_stack([q[:,0],np.full(N,-.1290),-q[:,1]]),[tuple(range(N))]),'face',H,uv=np.column_stack([q[:,0]/(2*a2)+.5,-q[:,1]/(2*b2)+.5]),dust=False)
    # eyes and mouth stand just off the display, under the glass
    for sx in(-1,1):
        v,f,c=lathe([(.0315,0),(.0315,.0012),(.0305,.0020),(.024,.0025),(.012,.0028),(.0005,.0028)],40); rr=np.hypot(v[:,0],v[:,1])/.0315; k=np.clip((rr-.55)/.45,0,1)**1.6; k=np.clip(k*.75+.16*(v[:,1]*(1)/.0315*.5+.5),0,1)[:,None]
        p(f'eye{sx}',(v,f,np.array(lin('b4fff0'))*(1-k)+np.array(lin('2fb9b4'))*k),'glow',H@frame((sx*.075,-.1295,.012),(0,-1,0))@Matrix.Diagonal((1.0,.94,1,1)),dust=False)
    v,f=rbox(.050,.0085,.003,.001,.0042); p('mouth',(v,f,np.tile(lin('9cf6e8'),(len(v),1))),'glow',H@MT((0,-.1305,-.052))@RX(90),dust=False)
    # glass: gently domed
    rs=[]; 
    for s,o in((1,0),(.985,.0010),(.94,.0024),(.8,.0048),(.6,.0070),(.35,.0086),(.1,.0094)): q=sq((A-.0445)*s,(Bh-.0445)*s,E-(1-s)*1.8,N); rs.append(np.column_stack([q[:,0],np.full(N,-.1445-o),-q[:,1]]))
    v,f=loft(rs,cap0=False); p('glass',(v,f),'glass',H,dust=False,smooth=180)
    # crown hatch with two screws, a pinhole sensor over the screen
    F=H@MT((-.075,.02,Bh-.0135))
    v,f=rbox(.125,.085,.012,.003,.016); p('hatchgap',(v,f),'joint',F@MT((0,0,.0062))@RY(-1.2)); v,f=rbox(.119,.079,.014,.003,.014); p('hatch',(v,f),'shell',F@MT((0,0,.0066))@RY(-1.2))
    for sx in(-1,1): p(f'hatchs{sx}',bolt(.0050,.0025),'steel',F@MT((sx*.047,0,.0130+sx*.001)))
    p('sensor',lathe([(.0085,0),(.0085,.0022),(.0070,.0030),(.0056,.0030),(.0050,.0012,.5),(.0005,.0012,.5)],20),'bezel',H@frame((0,-.1512,Bh-.0185),(0,-1,.12)),dust=False)
    # ears: round caps with a coloured ring
    for sx in(-1,1):
        F=H@frame((sx*(A-.004),.0,-.004),(sx,0,0))
        p(f'ear_a{sx}',lathe([(.062,0),(.062,.010),(.058,.014),(.050,.014)],36),'joint',F); p(f'ear_b{sx}',lathe([(.053,.008),(.053,.019),(.050,.022),(.042,.022),(.040,.020)],36),'orange',F)
        p(f'ear_c{sx}',lathe([(.040,.014),(.040,.023),(.036,.0265),(.018,.028),(.0168,.0262,.4),(.0145,.0262,.4),(.0135,.028),(.0005,.0285)],32),'shell',F)
    # antenna: base, sprung collar, rod, warm tip
    F=H@MT((.115,.004,Bh-.005))@RY(7)
    p('ant_base',lathe([(.030,-.004),(.030,.006),(.027,.010),(.017,.012),(.015,.020),(.011,.022)],28),'joint',F)
    sp=[]; 
    for i in range(4): z=.022+i*.006; sp+=[(.0065,z),(.0095,z+.0015),(.0095,z+.0035),(.0065,z+.005)]
    p('ant_coil',lathe(sp,16),'steel',F); p('ant_rod',lathe([(.0048,.044),(.0040,.128),(.0072,.130),(.0085,.133),(.0085,.137),(.007,.139)],14),'joint',F)
    p('ant_tip',lathe([(.021*math.sin(t),.157-.021*math.cos(t)) for t in np.linspace(.25,math.pi-.05,12)],22),'warm',F,dust=False)
    # printed marks on the crown seam and a small hatch on top
    # ---- limbs
    def limb(name,a_,b_,prof,m,seg=28,x=(0,0,1),sx=1,sy=1):
        a_=Vector(a_); b_=Vector(b_); L=(b_-a_).length; v,f,c=lathe([(q[0],q[1]*L)+tuple(q[2:]) for q in prof],seg); v=v*[sx,sy,1]; return p(name,(v,f,c),m,frame(a_,b_-a_,x))
    def hinge(name,o,ax,r,w,m='joint',cap='steel'):
        F=frame(o,ax); p(name,lathe([(r*.80,-w),(r,-w+r*.18),(r,-w*.30),(r*.93,-w*.26,.6),(r*.93,w*.26,.6),(r,w*.30),(r,w-r*.18),(r*.80,w)],26),m,F)
        for s in(-1,1): p(name+f'b{s}',bolt(r*.62,.006),cap,F@(MT((0,0,w-.001)) if s>0 else MT((0,0,-w+.001))@RX(180)))
    def groove(prof,at,d=.0035,w=.012):
        """cut a seam into a (r,t) profile at t=at"""
        o=[];r=np.interp(at,[q[1] for q in prof],[q[0] for q in prof]); o=[q for q in prof if abs(q[1]-at)>w]; o+=[(r,at-w),(r-d,at-w*.6,.25),(r-d,at+w*.6,.25),(r,at+w)]; return sorted(o,key=lambda q:q[1])
    X=B.to_3x3()@Vector((1,0,0))
    for s,arm in pose['arms'].items():
        sh=B@Vector((s*.183,-.002,.592)); el,wr=arm['elbow'],arm['wrist']; ax=(el-sh).cross(wr-el).normalized()
        p(f'sh{s}',ball(.047),'joint',MT(sh)); p(f'shcol{s}',lathe([(.036,0),(.036,.030),(.030,.034)],24),'joint',B@frame((s*.128,0,.592),(s,0,0)))
        out=(B.to_3x3()@Vector((s*.85,0,.52))).normalized()
        p(f'pauld{s}',lathe([(.050,-.004),(.0545,-.004)]+[(.0565*math.cos(t),.0565*math.sin(t)) for t in np.linspace(0,1.50,8)],28),'shell',frame(sh,out)); p(f'pauldring{s}',lathe([(.052,-.011),(.0555,-.010),(.0555,-.004),(.052,-.003)],28),'orange',frame(sh,out))
        up=groove([(.030,.20),(.036,.225),(.0385,.27),(.040,.40),(.0385,.60),(.0365,.70),(.031,.745),(.024,.76)],.62,.003,.014); limb(f'up{s}',sh,el,[(.022,.02),(.022,.9)],'joint',16); limb(f'upsh{s}',sh,el,up,'shell',28)
        hinge(f'el{s}',el,ax,.034,.031)
        fo=[(.022,.13),(.032,.145),(.0365,.18),(.0395,.30),(.044,.55),(.0465,.74),(.0465,.80),(.044,.83),(.034,.835)]; limb(f'foin{s}',el,wr,[(.021,.02),(.021,.98)],'joint',16); limb(f'fo{s}',el,wr,groove(fo,.68,.0035,.014),'teal',32)
        limb(f'cuff{s}',el,wr,[(.034,.83),(.0405,.835),(.0425,.85),(.0425,.89),(.0405,.905),(.030,.91)],'shell',28)
        # hand
        d=arm['d'].normalized(); n=arm['n']; n=(n-d*n.dot(d)).normalized(); sd=d.cross(n)
        P=lambda dd,nn,ss_=0:wr+d*dd+n*nn+sd*ss_
        p(f'wr{s}',ball(.024,16,8),'joint',MT(wr)); v,f=rbox(.052,.026,.046,.008,.012); M=Matrix.Identity(4)
        for i,axv in enumerate((sd,n,d)): 
            for j in range(3): M[j][i]=axv[j]
        p(f'palm{s}',(v,f),'joint',MT(P(.030,-.002))@M); v,f=rbox(.040,.010,.034,.004,.008); p(f'back{s}',(v,f),'teal',MT(P(.030,-.0175))@M)
        def digit(nm,pts,r=(.0100,.0095,.0088,.0082)):
            for i in range(len(pts)-1):
                q0,q1=pts[i],pts[i+1]; last=i==len(pts)-2; ra,rb=r[i],r[i+1]
                pr=[(ra*.55,-.0),(ra*.96,.0015),(ra,.004)]; L=(q1-q0).length; pr=[(ra*.6,.10),(ra*.97,.16),(ra,.26),(rb,.80),(rb*.96,.88),(rb*.6,.93)] if not last else [(ra*.6,.10),(ra*.97,.16),(ra,.28),(rb,.72)]+[(rb*math.cos(t),.72+.42*rb/ L*2*math.sin(t)) for t in np.linspace(.3,1.5,5)]
                limb(f'{nm}{i}',q0,q1,pr,'finger',14); p(f'{nm}j{i}',ball(ra*.93,12,7),'steel' if i<2 else 'joint',MT(q0))
        g=arm.get('grip',1.); 
        for k_,ss_ in enumerate((-.0155,.0155)): digit(f'f{s}{k_}',[P(.052,-.002,ss_),P(.078,.010,ss_*1.05),P(.082*g,.038,ss_*1.05),P(.058*g,.051,ss_)])
        digit(f'th{s}',[P(.020,.008,0),P(.014,.034,.0),P(.030,.056,0)],(.0108,.0100,.0090))
    for s,leg in pose['legs'].items():
        hip=B@Vector((s*.074,0,.300)); kn,an,yaw=leg['knee'],leg['ankle'],leg['yaw']; ax=X
        p(f'hip{s}',ball(.047),'joint',MT(hip)); hinge(f'hipb{s}',hip,X,.036,.050)
        limb(f'th{s}',hip,kn,[(.030,.1),(.040,.24),(.0425,.34),(.0405,.44,.6),(.0425,.5),(.0425,.60),(.0405,.66,.6),(.041,.72),(.032,.90)],'joint',26)
        hinge(f'kn{s}',kn,ax,.040,.041); limb(f'shin_in{s}',kn,an,[(.024,.05),(.024,1.0)],'joint',16)
        limb(f'shin{s}',kn,an,groove([(.030,.20),(.043,.215),(.0475,.25),(.049,.36),(.0515,.60),(.054,.80),(.054,.88),(.051,.925),(.034,.93)],.72,.0035,.02),'shell',32)
        F=MT((an.x,an.y,0))@RZ(yaw)
        def fr(z,w,l,cy,sh=1.,e=3.0): q=sq(w,l,e,44); q=q+[0,cy]; return z3(q,z),sh
        R=[fr(.002,.054,.082,-.022),fr(.004,.0585,.0875,-.022),fr(.0165,.0595,.0885,-.022),fr(.019,.057,.086,-.022)]; v,f=loft([r[0] for r in R]); p(f'sole{s}',(v,f),'rubber',F)
        R=[fr(.018,.054,.083,-.022,.4),fr(.021,.0580,.0868,-.022),fr(.026,.0590,.0880,-.022),fr(.038,.0588,.0872,-.022),fr(.050,.0565,.080,-.0175,1,2.8),fr(.060,.052,.069,-.0095,1,2.6),fr(.068,.046,.055,-.002,1,2.4),fr(.073,.040,.043,.003,1,2.2),fr(.075,.034,.036,.004,.6,2.1)]
        v,f=loft([r[0] for r in R]); p(f'foot{s}',(v,f,np.repeat([r[1] for r in R],44)[:,None]*np.ones((1,3))),'orange',F)
        p(f'ank{s}',ball(.036),'joint',MT((an.x,an.y,an.z)))
        for k_ in(-1,1): p(f'footb{s}{k_}',bolt(.0085,.004),'steel',F@frame((k_*.0578,-.012,.040),(k_,0,.05)))
    return p
def ik(sh,wr,l1,l2,pole):
    d=wr-sh; L=min(d.length,l1+l2-1e-3); u=d.normalized(); wr=sh+u*L; a=(l1*l1-l2*l2+L*L)/(2*L); h=math.sqrt(max(l1*l1-a*a,0)); q=(pole-u*pole.dot(u)).normalized(); return sh+u*a+q*h,wr
def hammer(p,grip,axis,strike):
    """grip: a point in the hand; axis: from the grip to the head; strike: the face direction"""
    F=frame(grip-axis.normalized()*.050,axis,strike); L=.215
    p('ham_handle',lathe([(.004,0),(.0125,.002),(.0145,.010),(.0135,.05),(.0118,.10),(.0105,.15),(.0110,L-.01),(.0105,L+.016),(.008,L+.018)],16),'woodh',F,uvs=4,dust=False)
    G=F@Matrix.Translation((0,0,L-.012))@Matrix.Rotation(math.radians(90),4,'Y')   # +Z = strike
    r=lambda z,s,e:z3(sq(s,s,e,28),z)
    v,f=loft([r(-.052,.004,2),r(-.050,.0080,2.2),r(-.034,.0135,3),r(-.018,.0165,4),r(.018,.0175,5),r(.024,.0155,3),r(.030,.0145,2),r(.036,.0165,2),r(.040,.0200,2),r(.054,.0200,2),r(.0565,.0180,2)]); p('ham_head',(v,f),'steel',G,dust=False)
