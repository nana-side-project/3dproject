import sys; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from skin import *
# Horned ghost crab. A square, granulated box with parallel sides and sharp front corners; eyestalks whose swollen eye takes up the stalk's side, a horn standing past it;
# unequal white claws edged with teeth, folded before the mouth; four pairs of flat walking legs (merus broad, carpus short, propodus, pointed dactylus), the last the shortest.
Y=.017; S=(-1,1)
CREAM=hexc('d9c79f'); SAND=hexc('c4ab7c'); PALE=hexc('ece2c8'); MAROON=hexc('5c2a1c'); RUST=hexc('9a5c36'); WHITE=hexc('f3efe6'); GREY=hexc('9d9684')
# ---- the carapace
def half(b): return keys(b,[(-1,.0150),(-.86,.0176),(-.5,.0207),(0,.0223),(.45,.0225),(.8,.0218),(1,.0208)])
def rimz(a,b):
    q=np.abs(a); back=-.0189+.0016*q**2.4; front=.0166+.0017*bump(q,0,.17)-.0014*bump(q,.52,.26)+.0014*ss(q,.86,1.); v=(b+1)/2; return back*(1-v)+front*v
def topy(a,b):
    q=np.abs(a); d=.0056+.0034*(1-q**2.8)*(1-np.abs(b*.98)**4)**.8; d=d-.0016*np.clip(b,0,1)**3-.0012*np.clip(-b,0,1)**3
    g=.00075*bump(q,.36+.10*ss(b,-.2,.7),.055)*ss(b,-.85,-.45)*ss(b,.75,.45)+.0006*bump(b,-.08-.25*q,.05)*ss(q,.62,.3)+.00045*bump(b,.42+.1*q,.05)*ss(q,.85,.5)   # the H between its regions
    return Y+d-g+.0006*bump(q,.70,.2)*bump(b,.1,.6)
def top(u,v): a=2*np.asarray(u,float)-1; b=2*np.asarray(v,float)-1; return np.stack([a*half(b),topy(a,b),rimz(a,b)],-1)
def ring(u):   # once round the rim: front, right, back, left
    s=np.asarray(u,float)%1*4; k=np.clip(np.floor(s),0,3); t=s-k; a=np.select([k==0,k==1,k==2,k==3],[2*t-1,1+0*t,1-2*t,-1+0*t]); b=np.select([k==0,k==1,k==2,k==3],[1+0*t,1-2*t,-1+0*t,2*t-1]); return a,b
def wall(u,v):
    a,b=ring(u); r=top((a+1)/2,(b+1)/2); v=np.asarray(v,float); k=keys(v,[(0,1),(.10,1.015),(.35,.915),(.62,.72),(.82,.47),(1,0)]); y=keys(v,[(0,0),(.10,-.12),(.35,-.53),(.62,-.86),(.82,-.98),(1,-1)]); f=ss(b,.6,1); low=Y-.0095
    return np.stack([r[...,0]*k,r[...,1]+(r[...,1]-low)*y,(r[...,2])*k*(1+.05*f*bump(v,.45,.3))-.001*(1-k)],-1)
GR=lambda P,f: cells(P,f)[0]
def grain(P,f,hi): d=GR(P,f); return hi*(1-ss(d,.05,.55))   # rounded granules
def p_top(u,v,P,N):
    a=2*u-1; b=2*v-1; q=np.abs(a); n1=fbm(P,160,4,1); n2=fbm(P,420,3,5); c=mixc(CREAM,SAND,ss(n1,-.35,.5)*.75); c=mixc(c,PALE,ss(q,.55,1)*.55+.0*q)
    F1,F2,I=cells(P+.0006*np.stack([n1,n2,n1],-1),620,3); net=1-ss(F2-F1,.03,.22); c=mixc(c,hexc('8d5f40'),net*.5*ss(n1,-.5,.3)*(1-ss(q,.75,1)*.6))   # a fine net of brown
    # the dark H behind the middle: two commas and what joins them; a rusty wash behind the eyes
    w=.05*n2+.05*n1; com=np.maximum(bump(q+w,.20+.13*bump(b,-.42,.26),.085+.075*bump(b,-.66,.15)+.03*bump(b,-.18,.1))*ss(b,-.96,-.72)*ss(b,.12,-.16),.42*bump(b+w,-.40,.09)*ss(q,.34,.2)); com=np.maximum(com,.55*bump(q+w,.40,.07)*bump(b,.28,.22)); c=mixc(c,MAROON,np.clip(ss(com+.30*n2+.15*n1,.12,1.0)*.95-.25*ss(n2,.1,.6),0,1))
    c=mixc(c,RUST,.42*ss(b+.2*n1,.45,.95)*ss(q,.9,.3)); e=np.minimum(1-q,(1-np.abs(b))); c=mixc(c,hexc('b9703a'),.55*bump(e,.028,.016)); c=mixc(c,PALE,.8*ss(e,.014,0))
    g=grain(P,1500,.00011)+grain(P+9,800,.00010)*ss(q,.35,.9); c=c*(.86+.20*(g/.00011))[...,None]**.8; return c,g+.00010*n1-.00007*net
TURN=np.array([[.36,.48,-.8],[-.8,.6,0],[.48,.64,.6]])
US=np.concatenate([np.linspace(0,.25,11)[:-1],np.linspace(.25,.5,9)[:-1],np.linspace(.5,.75,11)[:-1],np.linspace(.75,1,9)])
def floor_(u,v,P):   # where the near level's last triangles, that run together in one point, show what is painted at (u,v)
    i=np.clip(np.searchsorted(US,u,'right')-1,0,len(US)-2); a,b=US[i],US[i+1]; s=np.clip((v-.72)/.28,0,.999); d=np.clip(((u-a)/(b-a)-np.where(i%2==0,s,0))/(1-s),0,1); A,B=wall(a,.72+0*v),wall(b,.72+0*v); L=wall(0*u,1+0*v); return np.where((v>.72)[...,None],(A+(B-A)*d[...,None])*(1-s)[...,None]+L*s[...,None],P)
def p_wall(u,v,P,N):
    a,b=ring(u); n1=fbm(P@TURN+.0012*np.stack([noise(P@TURN,310,k) for k in(5,6,7)],-1),260,4,2); c=mixc(CREAM,PALE,ss(v,.05,.4)*.7+.2*n1); f=ss(b,.9,1)*ss(np.abs(a),.98,.8); c=mixc(c,MAROON,.75*f*ss(v,.05,.2)*ss(v,.75,.45)*ss(n1,-.7,.2)); c=mixc(c,hexc('a9724a'),(1-f)*.45*ss(n1+.4*(1-v),.0,.7)*ss(v,.75,.2)); c=mixc(c,WHITE,ss(v,.45,.85)*.6)
    x=np.abs(P[...,0]); jaw=f*ss(v,.22,.3)*ss(v,.8,.66); ln=np.minimum(np.abs(x-.0001),np.minimum(np.abs(x-.0082+.010*(v-.5)**2*4),9*np.abs(v-.40-.02*np.cos(x*500))*.012+9*ss(x,.0078,.0082))); c=mixc(c,hexc('d3b083'),.8*jaw*ss(x,.0108,.0068)); c=mixc(c,hexc('4a2417'),.65*jaw*ss(ln,.00045,.0001)); c=mixc(c,hexc('b9703a'),.5*bump(v,.03,.02))   # the mouth's two lids
    lo=ss(v,.56,.66); Q=floor_(u,v,P); ax=np.abs(Q[...,0]); z=Q[...,2]; hw=keys(np.clip((z+.018)/.026,0,1),[(0,.0052),(.25,.0060),(.45,.0030),(.8,.0018),(1,0)]); bone=ss(ax,.0125,.0115); seg=bump(((z/.0036)%1)-.5,0,.07)*ss(ax,hw,hw-.0003); sut=bump((((z+.35*ax)/.0052)%1)-.5,0,.05)*ss(ax,hw,hw+.0004)*bone; st=np.maximum(np.maximum(bump(ax,hw,.00022)*ss(z,.0085,.0075),.8*bump(ax,.012,.0003)),np.maximum(.7*seg,.9*sut))*lo*ss(z,-.0165,-.0155)*ss(z,.013,.012)   # beneath: the narrow tail flap folded up over the breast's plates
    c=mixc(c,hexc('8f6d49'),.62*st); g=grain(P,1500,.00009); return c*(.9+.14*g/.00009)[...,None],g-.0003*jaw*ss(ln,.0005,.0001)-.00016*st
# ---- the walking legs: today's roots, knees and tips
ROOTS=[(.019,.009),(.021,.002),(.02,-.006),(.017,-.013)]; REACH=[.046,.054,.052,.042]; DZ=[.0185,.0085,-.001,-.0052]   # (the front pair reaches forward, the last back, as the note in today's code says; its own sign crosses them)
def legpts(k): (rx,rz),R=ROOTS[k],REACH[k]; d=DZ[k]; return [(rx,Y-.001,rz),(rx+R*.5,Y+.0125,rz+d*.53),(rx+R*.82,Y-.0015,rz+d*.82),(rx+R,.0006,rz+d)]
import math
LH=[(0,.0024),(.05,.0036),(.10,.0027),(.15,.0037),(.24,.0034),(.305,.0024),(.325,.0021),(.36,.0026),(.41,.0025),(.435,.0021),(.47,.0025),(.55,.0024),(.63,.0017),(.66,.0013),(.69,.0015),(.80,.00125),(.92,.0008),(.985,.0004),(1,.0)]
def legf(k):
    P=np.array(legpts(k)); d=P[3]-P[0]; side=(-d[2],0,d[0]); g=limb(P,side,lambda v:.60*keys(v,LH),lambda v:keys(v,LH),fil=.10,sec=lambda a,v:(1+0*a,1+.10*np.cos(2*a)*ss(v,.3,.1))); back=unit(P[1]-P[0])*.0052; return lambda u,v:g(u,v)-back*ss(v,.09,0)[...,None]   # (its root reaches on into the body)
def p_leg(u,v,P,N):
    a=u*2*np.pi; up=np.sin(a); n1=fbm(uvp(u*2,v*14),1,4,3); c=mixc(CREAM,SAND,ss(n1,-.4,.5)*.7); mer=ss(v,.33,.30); face=np.abs(np.cos(a))
    c=mixc(c,hexc('8c4a33'),(.55*mer*ss(up+.35*n1,.35,.95)+.25*(1-mer)*ss(up+.4*n1,.2,.9)))   # rusty along the upper edge
    band=ss(np.abs(((v*30+.6*n1)%1)-.5),.30,.12)*face; c=mixc(c,hexc('a07a52'),.17*band*ss(v,.02,.1)*ss(v,.66,.6))   # short bars across the broad faces
    c=mixc(c,PALE,.55*ss(-up,.3,.9)); j=np.maximum(bump(v,.322,.010),np.maximum(bump(v,.437,.008),bump(v,.655,.008))); c=mixc(c,hexc('c98d5b'),.75*j); c=mixc(c,hexc('7a4a33'),.65*bump(v,.105,.008)); c=mixc(c,hexc('6b3b28'),.6*np.maximum(bump(v,.306,.004),np.maximum(bump(v,.425,.004),bump(v,.643,.004))))
    da=ss(v,.66,.69); rib=np.cos(a*4); c=mixc(c,PALE,.5*da*ss(rib,.2,.9)); c=mixc(c,hexc('5b3a26'),ss(v,.93,.99)*.8)
    hair=ss(np.sin(v*900+4*n1),.4,1)*ss(np.abs(up),.80,.97)*ss(v,.44,.48)*(1-da); c=mixc(c,hexc('6f5233'),.6*hair)   # fringes of bristles on the propodus
    g=.00008*(1-ss(cells(uvp(u*7,v*70),1,7,flat=True)[0],.1,.55))*(1-da)+.00012*da*rib-.00035*j+.0001*hair; return c*(.92+.10*n1)[...,None],g
WR=(.0240,Y-.0030,.0310); TI=(.0012,Y-.0088,.0366); WL=(.0226,Y-.0040,.0290); TL=(.0066,Y-.0088,.0322); EL=(.0282,Y-.0010,.0215); BR,BL=1.42,.92
# ---- the claws: arm, then the hand with its fixed finger, then the movable finger above it
def armf(big,s0,el,wr):
    d=np.array(wr)-s0; return limb([s0,el,wr],(0,1,0),lambda v:big*keys(v,[(0,.0019),(.12,.0031),(.38,.0032),(.47,.0024),(.52,.0025),(.68,.0032),(.86,.0030),(.97,.0021),(1,0)]),lambda v:big*keys(v,[(0,.0018),(.12,.0028),(.4,.0030),(.48,.0024),(.7,.0033),(.88,.0030),(.97,.0019),(1,0)]),fil=.2)
class Hand:
    def __init__(s,big,wrist,tip): s.o=np.array(wrist,float); d=np.array(tip,float)-s.o; s.L=np.linalg.norm(d); s.A=d/s.L; z=np.array([0,0,1.]); s.D=unit(z-s.A*(z@s.A)); s.H=np.cross(s.D,s.A); s.H=s.H if s.H[1]>0 else -s.H; s.b=big
    LO=[(0,-.0012),(.05,-.0030),(.2,-.0047),(.4,-.0050),(.6,-.0043),(.8,-.0030),(.95,-.0012),(1,-.0003)]; UP=[(0,.0012),(.05,.0032),(.2,.0050),(.38,.0053),(.47,.0040),(.54,.0004),(.62,-.0009),(.8,-.0009),(.95,-.0001),(1,.0002)]
    def place(s,x,y,z): return s.o+s.A*x[...,None]+s.H*(y*s.b)[...,None]+s.D*(z*s.b)[...,None]
    def hand(s,u,v):
        v=np.asarray(v,float); a=np.asarray(u,float)*2*np.pi; lo=keys(v,s.LO); up=keys(v,s.UP); th=keys(v,[(0,.0011),(.06,.0023),(.25,.0034),(.45,.0029),(.6,.0016),(.85,.0010),(1,.0002)]); sn=np.sin(a); cs=np.cos(a); y=(lo+up)/2+(up-lo)/2*np.sign(sn)*np.abs(sn)**.9; tooth=.0006*np.abs(np.sin(v*40))*ss(v,.56,.62)*ss(v,.99,.9)*ss(sn,.55,.95); return s.place(v*s.L,y+tooth,th*np.sign(cs)*np.abs(cs)**.85+.0007*ss(v,.5,1))
    def dact(s,u,v):
        v=np.asarray(v,float); a=np.asarray(u,float)*2*np.pi; x=(.44+.565*v)*s.L; mid=keys(v,[(0,.0030),(.15,.0043),(.45,.0040),(.8,.0021),(1,.0004)]); h=keys(v,[(0,.0008),(.08,.0017),(.3,.0016),(.7,.0010),(.95,.0004),(1,0)]); sn=np.sin(a); tooth=.0004*np.abs(np.sin(v*25+.7))*ss(v,.15,.25)*ss(v,.97,.85)*ss(-sn,.55,.95); return s.place(x,mid+h*sn-tooth,h*.85*np.cos(a)+.0007*ss(v*.5+.5,.5,1))
def p_hand(u,v,P,N):
    a=u*2*np.pi; up=np.sin(a); n1=fbm(uvp(u*3,v*5),1,4,8); c=mixc(WHITE,PALE,ss(n1,-.3,.5)*.6); c=mixc(c,hexc('e2c79a'),.55*ss(v,.22,.02)); c=mixc(c,hexc('d8a873'),.35*ss(up+.3*n1,.6,1)*ss(v,.5,.2)); fx=ss(v,.5,.62)
    d,_,_=cells(uvp(u*13,v*16),1,2,flat=True); g=.00022*(1-ss(d,.05,.5))*(1-.8*fx); c=c*(.93+.09*(1-ss(d,.05,.6)))[...,None]; c=mixc(c,hexc('b07a55'),.35*ss(d,.5,.75)*(1-fx)); c=mixc(c,hexc('e9c9a8'),.3*ss(v,.9,1)); return c,g
def p_dact(u,v,P,N): n1=fbm(uvp(u*3,v*4),1,4,9); d,_,_=cells(uvp(u*8,v*10),1,4,flat=True); c=mixc(WHITE,PALE,ss(n1,-.3,.5)*.5); c=mixc(c,hexc('d8a873'),.4*ss(v,.14,.0)); return c*(.95+.06*(1-ss(d,.1,.6)))[...,None],.00012*(1-ss(d,.05,.5))*ss(v,.7,.3)
def p_arm(u,v,P,N):
    n1=fbm(uvp(u*2,v*6),1,4,11); up=np.sin(u*2*np.pi); c=mixc(CREAM,hexc('a85a3b'),.55*ss(n1+.5*np.cos(u*2*np.pi),-.1,.9)); c=mixc(c,PALE,.6*ss(v,.62,.8)); c=mixc(c,hexc('c98d5b'),.6*bump(v,.49,.03)); d,_,_=cells(uvp(u*8,v*14),1,6,flat=True); return c*(.92+.1*(1-ss(d,.1,.6)))[...,None],.00012*(1-ss(d,.05,.5))-.0003*bump(v,.49,.02)
# ---- the eyes: one stalk from its foot to the tip of the horn, the eye swollen out of its side
EB=np.array([.012,Y+.006,.017]); ET=np.array([.016,Y+.019,.019]); EP=[EB+[-.0008,-.0030,-.0072],EB+(ET-EB)*.42+[0,0,-.0012],ET,(.01675,Y+.0252,.0184)]
def eyef(u,v):
    v=np.asarray(v,float); r=lambda q:keys(q,[(0,.0036),(.08,.0040),(.17,.0026),(.27,.0019),(.34,.0025),(.45,.0032),(.56,.0029),(.64,.0018),(.69,.0011),(.80,.0008),(.93,.00045),(1,0)]); f=limb(EP,(1,0,.1),r,lambda q:r(q)*1.0,fil=.3); p=f(u,v); return p+np.stack([.0007*bump(v,.46,.12),0*v,.0004*bump(v,.46,.12)],-1)
def p_eye(u,v,P,N):
    n1=fbm(uvp(u*3,v*8),1,3,12); a=u*2*np.pi; e=ss(v,.315,.35)*ss(v,.655,.61); inner=ss(np.cos(a),-.75,-.97); eye=e*(1-inner); st=mixc(PALE,GREY,.4+.3*n1); st=mixc(st,hexc('d2ab80'),.85*ss(v,.24,.13)); hn=ss(v,.63,.70); st=mixc(st,hexc('6a2a1e'),hn*.9); st=mixc(st,hexc('2f1512'),ss(v,.8,.95)*.8)
    F1,F2,_=cells(uvp(u*40,v*70),1,4,flat=True); c=mixc(st,mixc(hexc('17110f'),hexc('45332a'),ss(np.abs(v-.48),.05,.15)*.7+.15*n1),eye); c=mixc(c,hexc('8a7663'),.8*bump(e,.5,.25)*(1-inner)); return c,.00001*F1*eye
def shapes():
    K=Skin('tsunomegani',1024,rough=.50,nstr=1.,spec=.9)
    K.patch('top',(0,0,.46,.42),top,p_top,flip=None); K.patch('wall',(.46,0,.54,.20),wall,p_wall,wrap=True)
    K.patch('hand',(.46,.20,.27,.22),lambda u,v:Hand(BR,WR,TI).hand(u,v),p_hand,wrap=True); K.patch('dact',(.73,.20,.15,.22),lambda u,v:Hand(BR,WR,TI).dact(u,v),p_dact,wrap=True)
    K.patch('arm',(.88,.20,.12,.22),armf(1.15,(.015,Y-.0045,.011),EL,(.0232,Y-.0035,.0268)),p_arm,wrap=True); K.patch('leg',(0,.42,.20,.58),legf(1),p_leg,wrap=True); K.patch('eye',(.20,.42,.14,.34),eyef,p_eye,wrap=True); return K
C01=lambda n:np.linspace(0,1,n+1)
LV=dict(near=dict(top=(10,8),wall=[0,.1,.4,.72,1],leg=(5,[0,.05,.105,.22,.315,.37,.55,.655,.72,1]),arm=(6,[0,.11,.36,.48,.62,.88,1]),hand=(8,[0,.05,.2,.40,.48,.56,.75,.92,1]),dact=(5,[0,.12,.45,.8,1]),eye=(8,[0,.12,.27,.345,.45,.56,.655,.72,1])),
        mid=dict(top=(4,3),wall=[0,.4,1],leg=(3,[0,.2,.345,.66,1]),arm=(4,[0,.13,.47,.88,1]),hand=(5,[0,.2,.42,.55,1]),dact=(3,[0,.4,1]),eye=(4,[.10,.33,.48,.67,1])))
def build(o):
    K=shapes(); K.paint(__file__); P=K.P
    for lod,L in LV.items():
        o.shape('whole',lod); na,nb=L['top']; a=C01(na); b=C01(nb); D=lambda part,leg,root,t:{'_APART':part,'_ALEG':leg,'_AROOT':root,'_AT':t}
        body=D(0,-1,(0,Y,0),0); P['top'].mesh(a,b,data=body); us=np.concatenate([a[:-1]/4,.25+C01(nb)[:-1]/4,.5+a[:-1]/4,.75+C01(nb)/4]); P['wall'].mesh(us,L['wall'],data=body,poles=(False,True))
        rng=np.random.default_rng(4)
        for sx in S:
            m=sx<0; big=BR if sx>0 else BL; so=.0 if sx>0 else .0
            eb=(sx*EB[0],EB[1],EB[2]); n,vs=L['eye']; P['eye'].mesh(C01(n),vs,mirror=m,data=D(lambda u,v:np.where((v>.3)&(v<.62),2.,1.),-1,eb,lambda u,v:np.where((v>.3)&(v<.62),np.clip((v-.345)/.225,0,1),np.where(v<=.3,v,np.clip(v,0,1)))),poles=(vs[0]==0,True))
            w=WR if sx>0 else WL; t=TI if sx>0 else TL; H=Hand(big,w,t); wr=(w[0]-.0008,w[1],w[2]+.0002); s0=(.015,Y-.0045,.011); el=EL
            for k,f in(('arm',armf(1.15 if sx>0 else .9,s0,el,wr)),('hand',H.hand),('dact',H.dact)):
                q=Patch(K,k,P[k].r,f,P[k].paint,wrap=True); n,vs=L[k]; q.mesh(C01(n),vs,name=f'{k}{sx}',mirror=m,data=D(5 if k=='dact' else 3,-1,dict(arm=(sx*.014,Y-.002,.016),hand=(sx*.017,Y-.002,.032),dact=(sx*.008,Y-.003,.034))[k],lambda u,v:v),poles=(vs[0]==0,True))
            for i in range(4):
                q=Patch(K,'leg',P['leg'].r,legf(i),p_leg,wrap=True); n,vs=L['leg']; r=legpts(i)[0]; q.mesh(C01(n),vs,name=f'leg{sx}{i}',mirror=m,data=D(4,i+(0 if sx>0 else 4),(sx*r[0],r[1],r[2]),lambda u,v:v),poles=(True,True),col=np.ones(3)*rng.uniform(.94,1.05))
    o.shape('whole','shadow'); us=np.array([0,.25,.5,.75,1.]); q=Patch(K,'sh',P['wall'].r,lambda u,v:wall(u,v)*[.93,.97,.93]+[0,.0,0],None,wrap=True); q.mesh(us,[0,1],data=D(0,-1,(0,Y,0),0),poles=(False,True)); t=Patch(K,'st',P['top'].r,lambda u,v:top(u,v)*[.93,.97,.93],None); t.mesh([0,1],[0,1],data=D(0,-1,(0,Y,0),0))
    for sx in S:
        for i in range(4):   # a leg's shadow: two thin sheets, root to knee and knee to tip
            A=[np.array(p) for p in legpts(i)]; from_=[A[0]+[0,.0008,0],A[1]+[0,.001,0],A[1]*.5+A[2]*.5,A[3]]; sgn=np.array([sx,1,1]); add_leg(K,[p*sgn for p in from_],i+(0 if sx>0 else 4),A[0]*sgn)
        e=np.array([[EB[0]-.0012,EB[1],EB[2]],[EB[0]+.0018,EB[1],EB[2]],[ET[0]+.0018,ET[1],ET[2]],[.0168,Y+.025,.0184]])*[sx,1,1]; sheet(K,e,[[0,1,2],[0,2,3]],1,-1,(sx*EB[0],EB[1],EB[2]),[0,0,.8,1])
        b=1 if sx>0 else .85; h=np.array([[.0235,Y-.003,.026],[.014,Y+.001*b,.029],[.014,Y-.0105*b,.029],[.0022,Y-.009,.0312],[.013,Y-.005,.0370]])*[sx,1,1]; sheet(K,h,[[0,1,2],[1,3,2],[0,3,4]],3,-1,(sx*.017,Y-.002,.032),[0,.4,.4,1,.5])
    # (no o.fit: a stretched shape would leave the numbers of _AROOT behind)
def sheet(K,q,f,part,leg,root,t):
    q=np.asarray(q,float); n=len(q); B=np.stack([q[:,0],-q[:,2],q[:,1]],1); add('cast',B,np.array(f),K.name,uv=np.zeros((n,2)),smooth=0,data={'_APART':np.full(n,float(part)),'_ALEG':np.full(n,float(leg)),'_AROOT':np.tile(np.asarray(root,float),(n,1)),'_AT':np.asarray(t,float)})
def add_leg(K,p,leg,root):
    d=.0011; q=np.array([p[0]+[0,0,d],p[0]-[0,0,d],p[1]+[0,0,d*1.2],p[1]-[0,0,d*1.2],p[3]]); t=np.array([0,0,1/3,1/3,1.]); f=np.array([[0,1,2],[1,3,2],[2,3,4]]); sheet(K,q,f,4,leg,root,t)
