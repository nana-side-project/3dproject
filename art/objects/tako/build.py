import sys,os; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from skin import *
from skin import _h
# Day octopus. A sac of a mantle behind a narrow head, the eyes high in their turrets with a level slit, horns of skin over them; maroon brown skin crossed by a dark net,
# pale spots in rows down the arms, a dark false eye below each eye; two rows of suckers under every arm. The arms' curves are today's shader's own.
T2=2*np.pi; CR=np.array([0,.07,.05]); CRR=.13; AL=.98
MAR=hexc('6a3b30'); BROWN=hexc('7d5646'); NET=hexc('2c1513'); BUFF=hexc('b48f78'); SPOT=hexc('eee5d6'); PINK=hexc('c79a8a'); CREAM=hexc('dcc8b4')
# ---- the arms: today's armSpread at time 0, seed 0, spread 1, walk 0
armR=lambda s:.058*np.power(np.maximum(1-s,0),.85)+.004
def armC(a,s):
    s=np.asarray(s,float); th=a*.785398+.39; ph=a*2.17; side=(a%2)*2-1; ck=2.2*(.7+.3*np.sin(ph)); p=np.zeros(s.shape+(3,)); h=th; ds=1/24
    for k in range(24):
        u=(k+.5)*ds; hd=h+(np.sin(ph*1.3-u*5)*.18*u*4+side*ck*u*u*1.6)*ds; w=np.where(u>s,0,np.minimum(ds,s-k*ds)); p=p+np.array([np.sin(hd),0,np.cos(hd)])*(AL*w)[...,None]; h=hd
    p[...,1]=-.06*ss(s,0,.22)-.09*s*s+.06*ss(s,.55,1)*(.6+.4*np.sin(ph)); return CR+np.array([np.sin(th),0,np.cos(th)])*CRR*.75+p
def frame(a,t): tg=unit(armC(a,np.minimum(1,t+.02))-armC(a,np.maximum(0,t-.02))+[0,0,1e-5]); sd=unit(np.cross([0,1.,0],tg)+[1e-5,0,0]); return tg,sd,unit(np.cross(tg,sd))
def armf(a):
    def f(u,v):
        v=np.asarray(v,float); t=np.maximum(v,0); an=np.asarray(u,float)*T2; x,y=np.cos(an),np.sin(an); _,sd,up=frame(a,t); r=armR(t)*(v>=0); return armC(a,t)+(sd*(x*1.05)[...,None]+up*(np.where(y<0,y*.55,y*.92))[...,None])*r[...,None]
    return f
def armn(a):   # the direction today's shader gives a point of the arm
    def f(u,v): an=np.asarray(u,float)*T2; y=np.sin(an); _,sd,up=frame(a,np.maximum(np.asarray(v,float),0)); return unit(sd*np.cos(an)[...,None]+up*np.where(y<0,y*1.6,y)[...,None])
    return f
def straight(u,v): t=np.asarray(v,float); an=np.asarray(u,float)*T2; y=np.sin(an); r=armR(t); return np.stack([np.cos(an)*1.05*r,np.where(y<0,y*.55,y*.92)*r,AL*t],-1)
def webf(a):
    def f(u,v):
        k=np.asarray(u,float); t=.001+.199*np.asarray(v,float); b=(a+1)%8; S=lambda q:unit(np.cross([0,1.,0],armC(q,t+.02)-armC(q,np.maximum(0,t-.02))+[0,0,1e-9]))*(armR(t)*.6)[...,None]
        sa=armC(a,t)+S(a); sb=armC(b,t)-S(b); m=sa+(sb-sa)*k[...,None]; q=np.sin(k*np.pi); return m+(CR-[0,.01,0]-m)*(q*.35*ss(t,0,.2))[...,None]+np.array([0,.012,0])*q[...,None]
    return f
# ---- the body: today's bent axis and widths, closed at both ends; t of today's u from v
V0,V1=.035,.93
def tv(v): return np.clip((np.asarray(v,float)-V0)/(V1-V0),0,1)
def ax(u): u=np.asarray(u,float)[...,None]; return np.array([0,.46,-.46])*(1-u)**2+np.array([0,.36,-.12])*2*u*(1-u)+CR*u*u
def rad(u): return keys(np.asarray(u,float),[(0,.012),(.04,.045),(.10,.099),(.20,.174),(.31,.205),(.42,.180),(.53,.140),(.63,.121),(.70,.126),(.77,.140),(.86,.116),(.93,.119),(1,.13)])   # today's widths, the pinch between sac and head filled
def rad0(u): u=np.asarray(u,float); sac=np.sin(np.minimum(1,u/.62)*np.pi)*.205; s5=ss(u,.5,.62); q=np.maximum(.012*ss(u,.62,.5),np.where(u<.62,sac,0))+.030*bump(u,.60,.055); return q+np.where(u>=.5,s5*.11+np.exp(-((u-.76)/.09)**2)*.035+ss(u,.86,1)*(CRR-.11),0)*np.where(u<.62,s5,1)
def bframe(u): t=unit(ax(np.minimum(1,u+.01))-ax(np.maximum(0,u-.01))); return t,-unit(np.cross(t,[1.,0,0]))
EA=-.72; EU=.74   # (today's `up` of the body's frame points down, so its eyes at +.45 look back and down, against its own comment; here they stand high and ahead)
def body(u,v):
    v=np.asarray(v,float); an=np.asarray(u,float)*T2; t=tv(v); ca,sa=np.cos(an),np.sin(an); r=rad(t); d=lambda b:np.exp(-(((an-b+np.pi)%T2-np.pi)/.36)**2); eye=np.exp(-((t-EU)/.062)**2)*(d(EA)+d(np.pi-EA)); r=r+eye*.047+.008*np.sin(an*3+t*9)*np.sin(t*13)*ss(t,.6,.42)
    # soft folds of the sac, a neck drawn in, the arms' roots swelling out at the crown
    r=r+.004*np.sin(an*5+t*17+1)*ss(t,.1,.3)*ss(t,.62,.5)+.007*np.cos(8*(an-np.pi/8))*ss(t,.86,1.)
    ty,up=bframe(t); o=np.array([1.,0,0])*(ca*r*1.08)[...,None]+up*(sa*r*(.92-.10*ss(t,.54,.70)))[...,None]; e=np.clip(v/V0,0,1); c=np.clip((v-V1)/(1-V1),0,1); k=np.sqrt(np.clip(1-(1-e)**2,0,1))*np.sqrt(np.clip(1-c*c,0,1)); p=ax(t)+o*k[...,None]-ty*((1-e)*.012)[...,None]
    # the crown: a skirt of skin, level all round, that runs out over the eight arms' roots; beneath it closes round the mouth
    s=np.clip((v-V1)/(1-V1),0,1); al=.5+.5*np.cos(8*(an-np.pi/8)); R=keys(t,[(.70,.122),(.80,.122),(.88,.129),(.95,.143),(1,.152)])+.010*al*ss(t,.84,1); y=keys(t,[(.70,.225),(.80,.190),(.88,.160),(.95,.128),(1,.098)])+.014*al*ss(t,.84,.97); R=R*np.sqrt(np.clip(1-s**1.6,0,1)); y=y-.078*ss(s,-.12,.50)+.078*ss(0,-.12,.50); z=keys(t,[(.70,-.05),(.80,-.012),(.88,.018),(.95,.040),(1,.05)]); q=np.stack([ca*R,y,z-sa*R],-1); return mix(p,q,ss(t,.72,.93)[...,None])
def at(t,an): return body(np.array(an/T2),np.array(V0+t*(V1-V0)))
_t,_up=bframe(np.array(EU)); EO=unit(np.array([np.cos(EA)*1.08,0,0])+_up*np.sin(EA)*.82+[0,.22,.04]); ER=.030; EC=ax(np.array(EU))+np.array([1.,0,0])*np.cos(EA)*(rad(EU)+.030)*1.08+_up*np.sin(EA)*(rad(EU)+.030)*.82
EX=unit(np.cross([0,1.,0],EO)); EY=np.cross(EO,EX)
def eyef(u,v): a=np.asarray(u,float)*T2; q=(1-np.asarray(v,float))*1.25; s=np.sin(q); return EC+(EX*(np.cos(a)*s)[...,None]+EY*(np.sin(a)*s)[...,None]+EO*np.cos(q)[...,None])*ER
def lidf(u,v):   # hood of skin round the eye: from the turret's skin up over the ball and in
    a=np.asarray(u,float)*T2; v=np.asarray(v,float); c,n=np.cos(a),np.sin(a); xi,yi=c*.0215,n*np.where(n>0,.0105,.0115); xo,yo=c*.046,n*.043; k=np.clip(1-v/.9,-.03,1); x=xi+(xo-xi)*k; y=yi+(yo-yi)*k; ri=np.hypot(xi,yi); hi=np.sqrt(np.maximum(ER**2-ri**2,0))+.0022+.003*np.maximum(n,0); h=hi+(-.016-hi)*np.maximum(k,0)**1.35+.004*np.sin(np.pi*np.clip(k,0,1))*(1+.6*n)-.010*np.clip((v-.9)/.1,0,1); return EC+EX*x[...,None]+EY*y[...,None]+EO*h[...,None]
def cone(b,d,L,r):   # a horn of skin
    d=unit(np.asarray(d,float)); X=unit(np.cross(d,[.3,.2,1.])); Yy=np.cross(d,X)
    def f(u,v): v=np.asarray(v,float); a=np.asarray(u,float)*T2; q=r*(.80*np.sqrt(np.clip(1-v**1.6,0,1))+.45*np.exp(-(v/.42)**2)*(1-v))*(1+.10*np.sin(a*2+v*7)); return b-d*r*.8+d*(v*(L+r*.8))[...,None]+X*(.10*L*np.sin(v*4)*v)[...,None]+X*(np.cos(a)*q)[...,None]+Yy*(np.sin(a)*q)[...,None]
    return f
FB=ax(np.array(.68))+[-.124,-.040,0]; FD=unit(np.array([-.66,-.10,.85])); F1=unit(np.cross(FD,[0,1.,0])); F2=np.cross(F1,FD); ft=lambda v:np.where(np.asarray(v,float)<.6,np.asarray(v,float)/.6,1-(np.asarray(v,float)-.6)/.4*.75)
def funnel(u,v): v=np.asarray(v,float); a=np.asarray(u,float)*T2; t=ft(v); root=ss(v,.16,0); r=(.03*(1-t*.35)*(1+.14*bump(t,1.,.10))-.0065*ss(v,.57,.66))*np.sqrt(np.clip(1-root**2,0,1)); return FB+np.array([.055,0,-.01])*root[...,None]+FD*(.09*t)[...,None]+(F1*np.cos(a)[...,None]+F2*np.sin(a)[...,None])*r[...,None]
# ---- skin
def hide(P,sc=1.):
    """the net: dark branching seams between pale-cored patches, big soft clouds, fine grain -> colour, height"""
    W=P+.010*np.stack([fbm(P,22,3,k) for k in(1,2,3)],-1); f1,f2,o=cells(W,34*sc,5); e=f2-f1; g1,g2,o2=cells(W,88*sc,6); e2=g2-g1; big=fbm(P,5,3,7); n3=fbm(P,160,3,8); c=mixc(MAR,BROWN,ss(big+.3*n3,-.35,.45)); c=mixc(c,BUFF,(.18+.40*ss(o,.45,1.))*ss(e,.10,.45)*ss(big,-.6,.5)); c=mixc(c,CREAM,.55*ss(fbm(P,13,3,9),.22,.50)*ss(e2,.05,.3)); c=mixc(c,NET,.50*ss(e+.05*n3,.13,.03)); c=mixc(c,NET,.28*ss(e2+.05*n3,.16,.04)); return c*(.95+.12*n3)[...,None],.0009*ss(e,.0,.35)+.0005*ss(e2,0,.3)+.00022*n3,big
def p_body(u,v,P,N):
    c,h,big=hide(P); t=tv(v); w1,w2,o=cells(P,17,11); wd=ss(w1,.24,.15)*(o>.45)*ss(t,.95,.8); c=mixc(c,SPOT,.75*wd); h=h+.0022*ss(w1,.34,.05)*(o>.45); un=ss(N[...,1],-.35,-.8)*ss(t,.7,.5); c=mixc(c,CREAM,.22*un)
    e=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)-EC; d=np.linalg.norm(e,axis=-1); ray=np.sin(np.arctan2(e@EY,e@EX)*9+2*fbm(P,20,2,4)); c=mixc(c,NET,.50*ss(ray,.35,.9)*ss(d,.10,.06)*ss(d,.036,.05))
    # the false eye under each real one, over the roots of the second and third arm
    f=np.stack([np.abs(P[...,0]),P[...,1],P[...,2]],-1)-at(.93,-.12); d=1.14*np.linalg.norm(f*[1,1.25,1],axis=-1)+.0015*fbm(P,60,3,6); c=mixc(c,CREAM,.65*np.exp(-((d-.041)/.006)**2)); c=mixc(c,hexc('150909'),.94*ss(d,.036,.029)); c=mixc(c,hexc('6b4a3c'),.45*np.exp(-((d-.021)/.0025)**2)); h=h*(1-.7*ss(d,.036,.029))
    cap=ss(v,.965,.975); m=ss(v,.990,.996); oral=mixc(CREAM,PINK,ss(fbm(P,40,2,3),-.3,.5)); c=mixc(c,oral,cap); c=mixc(c,hexc('1d0f0c'),m); return c,h*(1-cap)-.002*m
_s=np.linspace(0,1,4001); _w=np.concatenate([[0],np.cumsum(AL/(1.02*armR((_s[1:]+_s[:-1])/2))*np.diff(_s))])
def p_arm(u,v,P,N):
    t=v; an=u*T2; x,y=np.cos(an),np.sin(an); r=armR(t); Q=np.stack([P[...,0]*1.,P[...,1],P[...,2]],-1); c,h,big=hide(Q+[3,0,0],1.15+0*1.); und=ss(y,-.18,-.42); w=np.interp(t,_s,_w)
    # pale spots down each flank, smaller ones between, as far as the tip
    ws=w*.62; k=ws%1-.5; dy=(y-.12)*1.35; o=_h(np.stack([np.floor(ws),(x>0)*1.,0*ws],-1),5); sp=ss(np.hypot(k*1.6,dy),.29+.07*o,.19); c=mixc(c,SPOT,.88*sp*ss(t,1.,.97)); h=h+.0010*sp*(r/.058)
    k2=(ws+.5)%1-.5; sp2=ss(np.hypot(k2*1.6,(y-.62)*1.5),.16,.09); c=mixc(c,SPOT,.55*sp2)
    pale=mixc(mixc(CREAM,PINK,.35+.3*ss(fbm(Q,60,2,4),-.4,.4)),MAR,.25*ss(y,-.45,-.25)); c=mixc(c,pale,und)
    ring=np.zeros(t.shape); cup=ring.copy(); hole=ring.copy(); rim=ring.copy()
    for j,sx in enumerate((-1,1)): d=np.hypot((x-sx*.41)*1.12/.94,((w+.5*j)%1-.5)); q=ss(y,-.35,-.6); rim=np.maximum(rim,np.exp(-((d-.46)/.05)**2)*q); ring=np.maximum(ring,np.exp(-((d-.33)/.075)**2)*q); cup=np.maximum(cup,ss(d,.31,.22)*q); hole=np.maximum(hole,ss(d,.13,.08)*q)
    c=mixc(c,hexc('a87c68'),.38*rim*(1-ring)); c=mixc(c,hexc('efe3d3'),.85*ring); c=mixc(c,hexc('b98274'),.75*cup*(1-ring)); c=mixc(c,hexc('5e302a'),.8*hole); return c,h*(1-und)*np.minimum(1,r/.03)+r*(.26*ring-.16*cup-.20*hole)
def p_web(kind):
    def g(u,v,P,N):
        c,h,big=hide(P,1.); n1=fbm(P,30,3,3); 
        if kind=='U': c=mixc(mixc(CREAM,PINK,.4+.3*n1),MAR,.25*ss(v,.4,1.)); return c,.0006*n1
        c=mixc(c,MAR,.35*ss(v,.3,1.)); f=np.abs(np.sin((u-.5)*22+2*n1)); c=c*(.90+.12*f)[...,None]; c=mixc(c,SPOT,.55*ss(np.abs(v-.975),.05,.01)*ss(((u*9)%1-.5)**2,.05,.01))
        return c,h*.8+.0005*f
    return g
def p_eye(u,v,P,N):
    q=np.sin((1-v)*1.25); x=np.cos(u*T2)*q; y=np.sin(u*T2)*q; pu=ss(np.abs(y+.02-.10*x*x)*1.+np.maximum(np.abs(x)-.34,0)*1.6,.125,.085); ir=mixc(hexc('d9b45c'),hexc('8b5a2a'),ss(noise(np.stack([np.arctan2(y,x)*9,q*3,0*q],-1),1,3)+.8*(q-.35),-.1,.9)); c=mixc(ir,hexc('f3e6c4'),.75*ss(pu,.02,.25)*(1-ss(pu,.4,.8))); c=mixc(c,hexc('0a0606'),ss(pu,.4,.85)); return mixc(c,hexc('2a1512'),ss(q,.70,.80)),0*v
def p_lid(u,v,P,N): c,h,b=hide(P,1.5); fo=np.sin(v*26+1.5*fbm(P,40,2,3)); c=c*(.93+.09*fo)[...,None]; c=mixc(c,CREAM,.40*ss(v,.62,.80)*ss(v,.90,.84)); return mixc(c,hexc('1a0c0a'),ss(v,.87,.93)),h*.7+.0005*fo
def p_fun(u,v,P,N): c,h,b=hide(P,1.3); i=ss(v,.58,.66); c=mixc(mixc(c,BUFF,.35),SPOT,.45*bump(v,.58,.04)); return mixc(c,hexc('3a1a16'),i),h*(1-i)
def p_cone(u,v,P,N): n1=fbm(uvp(np.cos(u*T2)*2,v*5+np.sin(u*T2)*2),1,3,3); f1,f2,o=cells(uvp(np.cos(u*T2)*1.5,v*4+np.sin(u*T2)*1.5),1.,4); c=mixc(mixc(MAR,BROWN,ss(n1,-.4,.5)),BUFF,.7*ss(v+.3*n1,.55,1.)); c=mixc(c,NET,.4*ss(f2-f1,.14,.03)); return c,.0004*n1
C=lambda n:np.linspace(0,1,n+1)
def build(o):
    K=Skin('tako',int(os.environ.get('DRAFT',1504)),rough=.42,nstr=1.,spec=.9); A=K.patch('arm',(0,0,.34,1.),straight,p_arm,wrap=True); B_=K.patch('body',(.34,0,.66,.60),body,p_body,wrap=True)
    for k,x,a in(('webT',.34,3),('webU',.56,3)): K.patch(k,(x,.60,.22,.17),webf(a),p_web(k[3]),flip=None,e=.12)
    K.patch('eye',(.34,.77,.12,.12),eyef,p_eye,wrap=True); K.patch('lid',(.46,.77,.24,.23),lidf,p_lid,wrap=True); K.patch('fun',(.70,.77,.20,.23),funnel,p_fun,wrap=True); K.patch('cone',(.90,.77,.10,.12),cone(np.zeros(3),[0,1,0],.04,.012),p_cone,wrap=True); P=K.P
    up=lambda p,w:setattr(p,'sg',p.sg*(1 if p.n(np.array([.5]),np.array([.6]))[0,1]*w>0 else -1)); [up(P[k],w) for k,w in(('webT',1),('webU',-1))]
    for k in('eye','lid'): p=P[k]; p.sg*=1 if (p.n(np.array([.02]),np.array([.7 if k=='eye' else .4]))[0]@EO)>0 else -1
    K.paint(__file__)
    # horns of skin: two over each eye, a few on the sac
    H=[(.690,EA-.16,.017,.021,EO*.5+[0,1.,-.25]),(.735,EA-.40,.009,.014,EO*.5+[0,1.,.0])]; G=[(.22,-1.05,.013,.017),(.34,-.62,.012,.016),(.42,-1.35,.014,.017),(.14,-.50,.010,.014),(.52,-1.0,.012,.015)]
    ats=np.concatenate([np.linspace(0,.2,8),np.linspace(.2,1,32)[1:]]); D=lambda part,arm,t,cs:{'_APART':part,'_AARM':arm,'_AT':t,'_ACS':cs}; ring=lambda u,v:np.stack([np.cos(u*T2),np.sin(u*T2)],-1); zero=lambda u,v:np.stack([1+0*u,0*u],-1)
    LV=dict(near=dict(arm=(11,np.concatenate([[-.001],ats])),body=(36,[0,.012,.035]+list(np.linspace(.035,.93,31)[1:])+[.945,.975,1]),web=(6,5),eye=(12,[0,.25,.5,.75,1]),lid=(16,[0,.25,.5,.72,.9,1]),fun=(10,[0,.09,.22,.40,.56,.63,1]),cone=(8,[0,.30,.52,.74,.92,1])),
            mid=dict(arm=(6,[-.001,0,.07,.14,.21,.30,.40,.50,.60,.70,.80,.90,1]),body=(16,[0,.035]+list(np.linspace(.035,.93,13)[1:])+[.95,.975,1]),web=(3,2),eye=(6,[.45,.72,1]),lid=(8,[0,.45,.7,.9,1]),fun=(5,[0,.15,.58,.64]),cone=(3,[0,1])),
            far=dict(arm=(3,[0,.20,.42,.68,1]),body=(8,[0,.16,.36,.58,.78,.93,.96,1]),web=None,eye=None,lid=None,fun=None,cone=None),
            shadow=dict(arm=(3,[0,.25,.6,1]),body=(6,[0,.2,.42,.62,.80,.93,1]),web=(1,1),eye=None,lid=None,fun=None,cone=None))
    for lod,L in LV.items():
        o.shape('whole',lod); sh=lod=='shadow'; n,vs=L['body']; Patch(K,'body',B_.r,body,None,wrap=True,flip=B_.sg).mesh(C(n),vs,data=D(0,0,lambda u,v:tv(v),ring),poles=(True,True))
        for a in range(8):
            n,vs=L['arm']; q=Patch(K,f'arm{a}',A.r,armf(a),None,wrap=True,flip=A.sg); q.n=armn(a); q.mesh(C(n),vs,data=D(1,a,lambda u,v:np.maximum(v,0),lambda u,v:ring(u,v)*(np.asarray(v)>=0)[...,None]),poles=(vs[0]<0,True))
            if not L['web']: continue
            n,m=L['web']
            for k,w in(('webT',1),('webU',-1)):
                if w<0 and sh: continue
                q=Patch(K,f'{k}{a}',P[k].r,webf(a),None,flip=1,e=.12); up(q,w); q.mesh(C(n),C(m),data=D(3,a,lambda u,v:.001+.199*v,lambda u,v:np.stack([u,0*u],-1)))
        if L['fun']: n,vs=L['fun']; P['fun'].mesh(C(n),vs,data=D(4,0,lambda u,v:ft(v),ring),poles=(True,False))
        for sg in(1,-1):
            m=sg<0
            if L['eye']: n,vs=L['eye']; P['eye'].mesh(C(n),vs,mirror=m,name=f'eye{sg}',poles=(False,True),data=D(2,sg,0,lambda u,v:((eyef(u,v)-EC)/ER)[...,:2])); n,vs=L['lid']; P['lid'].mesh(C(n),vs,mirror=m,name=f'lid{sg}',data=D(0,0,EU,lambda u,v:np.stack([np.cos(EA)*sg+0*u,np.sin(EA)+0*u],-1)))
            if L['cone']:
                n,vs=L['cone']
                for i,(t,an,l,r,*d) in enumerate(H+(G if lod=='near' else [])):
                    b=at(t,an); d=d[0] if d else b-ax(np.array(t))+[0,.03,0]; q=Patch(K,'cone',P['cone'].r,cone(b,d,l,r),None,wrap=True); q.mesh(C(n),vs,mirror=m,name=f'cone{i}{sg}',data=D(0,0,t,(np.cos(an)*sg,np.sin(an))),poles=(False,True))
