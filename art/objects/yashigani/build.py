import sys, math; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from skin import *
# Coconut crab. A narrow front shield with a pointed brow, two swollen gill lobes behind it with a pale wedge between, the short abdomen's plates curled under;
# the left claw the larger; two pairs of long legs rough with rows of scales, a third pair short with small pincers; stout eyestalks, long antennae.
Y=.055; S=(-1,1); T2=2*np.pi
DARK=hexc('2c1b27'); PLUM=hexc('4a2a3c'); RUST=hexc('8a4124'); CREAM=hexc('e8d5b4'); VIO=hexc('4d4668'); HORN=hexc('c98e62'); PALE=hexc('d8c6b4'); RED=hexc('5a1a16')
def sg(x,p): return np.sign(x)*np.abs(x)**p
# ---- the gill lobes: one closed body along z, notched down the middle
def lobe(u,v):
    v=np.asarray(v,float); a=np.asarray(u,float)*T2; c,s=np.cos(a),np.sin(a)
    z=keys(v,[(0,.027),(.12,.021),(.3,.006),(.55,-.017),(.8,-.040),(.93,-.050),(1,-.0525)]); W=keys(v,[(0,0),(.05,.017),(.14,.0285),(.32,.0415),(.52,.0462),(.72,.0430),(.88,.0300),(.96,.0170),(1,0)]); H=keys(v,[(0,0),(.05,.0100),(.14,.0165),(.32,.0225),(.52,.0245),(.72,.0220),(.88,.0145),(.96,.0080),(1,0)]); B=keys(v,[(0,0),(.05,.008),(.2,.015),(.5,.020),(.8,.018),(.95,.007),(1,0)])
    x=W*sg(c,.88); q=np.abs(c); up=ss(s,-.1,.35); y=np.where(s>0,H*np.abs(s)**.80,-B*np.abs(s)**.8); notch=up*ss(v,.10,.3)*ss(v,1.,.86)
    y=y-notch*(.0075*bump(q,0,.17+.10*(1-v))-.0022*bump(q,.42,.25)); fold=.0012*bump(q,.90,.05)*ss(s,0,.3); return np.stack([x,Y-.001+y-fold*notch,z-.004*notch*bump(q,0,.2)*ss(v,.6,.9)],-1)
def p_lobe(u,v,P,N):
    a=u*T2; c0=np.abs(np.cos(a)); up=np.sin(a); n1=fbm(P,70,4,1); n2=fbm(P,190,4,5); h,lip,r=scales(u+.012*n1,v+.02*n2,34,17,3,part=.42); top=ss(up,-.15,.25)
    c=mixc(DARK,PLUM,ss(n1+.4*n2,-.45,.5)*.8); c=mixc(c,RUST,.62*ss(n1+.5*bump(c0,.30,.2)*bump(v,.42,.2)+.2*n2,.25,.75)*top); c=mixc(c,VIO,.55*ss(up+.25*n1,.35,-.1))
    wd=.17-.12*ss(v,.25,.62)+.10*ss(v,.68,.88); st=ss(np.abs(np.cos(a))+.035*n1,wd+.05,wd-.02)*top*ss(v,.22,.32)*ss(v,.93,.86); c=mixc(c,mixc(hexc('8a5a48'),CREAM,ss(n2+.5*n1,-.5,.6)),.72*st); lip=lip*(1-st)*top*ss(n2+.6*r,-.35,.35); c=mixc(c,CREAM,.88*lip); c=mixc(c,PALE,.5*ss(up,-.35,-.8))
    e=bump(c0,wd+.04,.03)*top*ss(v,.2,.3); c=c*(1-.4*e)[...,None]; pit=cells(P,520,7)[0]; lo=ss(up,-.45,-.7); ax=np.abs(P[...,0]); z=P[...,2]+.30*ax; lab=.0030+.10*np.clip(.02-P[...,2],0,.07); ln=np.maximum(bump(((z/.0135+.2)%1)-.5,0,.045)*ss(ax,lab,lab+.002),np.maximum(bump(ax,lab,.0006),.8*bump(ax,0,.0005)))*lo; c=mixc(c,mixc(hexc('a98a7c'),PALE,ss(n1+n2,-.5,.5)),.7*lo); c=mixc(c,hexc('5a3c44'),.75*ln)   # beneath: the breast's plates, side by side for each pair of legs
    return c*(.88+.10*n2+.12*h*top)[...,None],(.00040*h*top*(1-st)+.0002*n2-.0004*e-.00008*(1-ss(pit,.1,.4))-.0006*ln)
# ---- the front shield, from between the lobes to the brow's point
def shield(u,v):
    v=np.asarray(v,float); a=np.asarray(u,float)*T2; c,s=np.cos(a),np.sin(a); z=keys(v,[(0,.004),(.12,.008),(.40,.026),(.66,.042),(.80,.0500),(.90,.0565),(1,.0665)]); W=keys(v,[(0,.0125),(.12,.0155),(.35,.0180),(.55,.0205),(.70,.0208),(.80,.0185),(.88,.0112),(.94,.0052),(1,0)]); H=keys(v,[(0,.0195),(.12,.0238),(.35,.0250),(.60,.0225),(.80,.0165),(.92,.0120),(1,.0100)]); B=keys(v,[(0,.012),(.6,.015),(.80,.010),(.90,-.004),(1,-.0095)])
    y=np.where(s>0,H*np.abs(s)**.62,-B*np.abs(s)**.9); y=y-.0022*bump(v,.36,.045)*ss(s,.1,.5)+.0012*bump(v,.48,.07)*bump(np.abs(c),.45,.3)*ss(s,0,.5); k=np.where(s<0,1-.25*(-s),1.); return np.stack([W*sg(c,.8)*k,Y+y,z-.004*ss(-s,0,1)*ss(v,.6,1)],-1)
def p_shield(u,v,P,N):
    a=u*T2; up=np.sin(a); c0=np.abs(np.cos(a)); n1=fbm(P,90,4,11); n2=fbm(P,240,3,15); h,lip,r=scales(u+.01*n1,v+.012*n2,26,17,9,arc=.25,part=.6); top=ss(up,0,.3)
    c=mixc(PLUM,RUST,ss(n1+.9*bump(c0,0,.6)*bump(v,.55,.3),-.1,.8)*.9); c=mixc(c,DARK,.6*ss(n2+n1,.0,.7)); lip=lip*top*ss(v,.05,.2); c=mixc(c,mixc(HORN,CREAM,r),.7*lip); c=mixc(c,CREAM,.7*bump(up,.14,.06)*ss(v,.3,.5)); c=mixc(c,VIO,.6*ss(up,.05,-.25)); c=mixc(c,CREAM,.8*ss(v,.93,.985))
    g=bump(v,.36,.025)*top; return c*(.86+.10*n2+.14*h)[...,None]*(1-.35*g)[...,None],.00038*h*top+.00015*n2-.0003*g
# ---- the abdomen: a row of plates curled down behind
AP=[(0,Y+.0015,-.030),(0,Y-.0005,-.0580),(0,Y-.0170,-.0685),(0,Y-.0320,-.0580),(0,Y-.0330,-.0380)]
def abdo():
    f0=limb(AP,(1,0,0),lambda v:keys(v,[(0,.022),(.18,.0315),(.40,.0325),(.62,.0290),(.82,.0215),(.95,.012),(1,0)]),lambda v:keys(v,[(0,.010),(.2,.0130),(.45,.0135),(.7,.0110),(.9,.007),(1,0)]),fil=.45,sec=lambda a,v:(np.abs(np.cos(a))**-.12*1. if False else 1+0*a,1+.12*np.abs(np.cos(a))))
    def f(u,v):
        v=np.asarray(v,float); t=(v*5.2)%1; p=f0(u,v); q=f0(u,v*0+.5); lift=.0011*(ss(t,0,.8)-ss(t,.90,1))*ss(-np.sin(np.asarray(u)*T2),-.2,.3)*ss(v,.97,.85); c=f0.C(v); return p+unit(p-c+1e-9)*lift[...,None]
    return f
def p_abdo(u,v,P,N):
    a=u*T2; up=-np.sin(a); n1=fbm(P,80,4,21); n2=fbm(P,260,3,25); t=(v*5.2)%1; top=ss(up,-.15,.15); c=mixc(DARK,hexc('4b3a40'),ss(n1,-.4,.5)); c=mixc(c,VIO,.45*ss(np.abs(np.cos(a)),.6,1)); c=mixc(c,RUST,.35*ss(n2+n1,.2,.8))
    d,_,r=cells(uvp(u*30,v*26),1,8,flat=True); dot=ss(d,.26,.14)*(r>.55); c=mixc(c,CREAM,.75*dot*top); ed=bump(t,.90,.05); c=mixc(c,HORN,.6*ed*top); c=c*(1-.55*bump(t,.985,.03)-.55*bump(t,.015,.03))[...,None]; c=mixc(c,hexc('8d7683'),.8*(1-top)); return c*(.9+.12*n2)[...,None],.0002*n2+.0003*dot-.0005*bump(t,.99,.025)*top+(1-top)*.0003*np.sin(v*90)
# ---- the walking legs
ROOTS=[(.036,.022),(.04,0.),(.036,-.022)]; REACH=[.186,.2106,.098]; DZ=[.078,-.012,-.030]
def legpts(k): (rx,rz),R,d=ROOTS[k],REACH[k],DZ[k]; h=[.036,.034,.010][k]; return [(rx-[.022,.020,.014][k],Y-.007,rz-[.010,0,-.006][k]),(rx+R*.45,Y+h,rz+d*.5),(rx+R*(.78 if k<2 else .80),Y+[.010,.008,-.020][k],rz+d*.85),(rx+R,.0006,rz+d)]
LH=[(0,.0060),(.04,.0095),(.07,.0098),(.088,.0088),(.115,.0112),(.185,.0133),(.25,.0136),(.31,.0112),(.335,.0092),(.37,.0112),(.42,.0110),(.445,.0086),(.48,.0100),(.56,.0098),(.64,.0080),(.668,.0062),(.70,.0066),(.80,.0052),(.92,.0030),(.985,.0010),(1,0)]
def legf(k):
    P=legpts(k); d=np.array(P[3])-P[0]; side=(-d[2],0,d[0]); m=[1,1,.62][k]; return limb(P,side,lambda v:.74*m*keys(v,LH),lambda v:m*keys(v,LH),fil=.13,sec=lambda a,v:(1+.0*a,1+.06*np.cos(2*a)))
def pinch(u,v):   # the small second finger of the third pair, beside the tip; v .70..1 as on the leg
    C=legf(2).C; a,b,c=[C(np.array(q)) for q in(.80,.92,1.)]; s=unit(np.cross(c-a,[0,1.,0])); w=lambda q:keys(q,[(0,.0022),(.5,.0024),(.85,.0011),(1,0)]); return limb([a,b+s*.0058+[0,.0012,0],c+s*.0034+[0,.0030,0]],(0,1,0),w,w,fil=.3)(u,(np.asarray(v,float)-.70)/.30)
def uw(u,v,a,b): return np.stack([np.cos(u*T2)*a/T2,v*b,np.sin(u*T2)*a/T2],-1)   # round a limb without a seam
def jnt(v,*p): r=0*v; [r:=np.maximum(r,bump(v,c,w)) for c,w in p]; return r
def p_leg(u,v,P,N):
    a=u*T2; up=np.sin(a); n1=fbm(uw(u,v,2,12),1,4,31); n2=fbm(uw(u,v,6,40),1,3,35); da=ss(v,.668,.70); cox=ss(v,.100,.080); out=ss(up+.25*n1,-.55,.05); w=out*(1-cox)*(1-da)
    h,lip,r=scales(u+.01*n2,v+.004*n1,9,48,5,arc=.22,thin=.13,part=.9); c=mixc(DARK,PLUM,ss(n1,-.4,.4)); c=mixc(c,RUST,.8*ss(.55*up+.9*n1+.35*n2,.15,.95)); c=mixc(c,VIO,.75*(1-out)); lip=lip*ss(n2+n1+1.1*r,-.05,.6); c=mixc(c,mixc(HORN,CREAM,r),.85*lip*w)
    j=jnt(v,(.330,.009),(.441,.007),(.668,.006),(.100,.007)); c=mixc(c,mixc(hexc('8a6a66'),PALE,ss(n1+n2,-.4,.4)),.8*cox); c=mixc(c,mixc(HORN,CREAM,.5+.5*n1),.85*j*ss(n2+.8*n1-.35*up,-.45,.25)); c=mixc(c,hexc('17121a'),.8*jnt(v,(.310,.006),(.428,.005),(.655,.005),(.086,.005)))
    F1,_,q=cells(uvp(u*11,v*60),1,6,flat=True); sp=ss(F1,.36,.2)*da; c=mixc(c,mixc(hexc('6d4638'),hexc('9b7a68'),.5+.6*n1),da*.9); c=mixc(c,hexc('20120f'),.85*sp*ss(v,.99,.95)); c=mixc(c,hexc('17100e'),ss(v,.94,.985))
    return c*(.88+.10*n2+.12*h*w)[...,None],.00055*h*w-.0007*jnt(v,(.320,.006),(.435,.005),(.660,.005))+.0004*sp+.0001*n2
# ---- the claws
class Hand:
    LO=[(0,-.10),(.05,-.17),(.2,-.245),(.42,-.255),(.6,-.215),(.8,-.150),(.93,-.080),(1,-.035)]; UP=[(0,.10),(.05,.18),(.2,.255),(.36,.265),(.46,.20),(.54,.03),(.62,-.040),(.8,-.035),(.94,-.010),(1,-.01)]; TH=[(0,.10),(.05,.150),(.22,.205),(.42,.185),(.6,.115),(.82,.070),(.95,.040),(1,.012)]
    def __init__(s,big,wrist,tip,up=(0,0,1.)): s.o=np.array(wrist,float); d=np.array(tip,float)-s.o; s.L=np.linalg.norm(d); s.A=d/s.L; z=np.array(up,float); s.D=unit(z-s.A*(z@s.A)); s.H=np.cross(s.D,s.A); s.H=s.H if s.H[1]>0 else -s.H; s.b=big*s.L
    def place(s,x,y,z): return s.o+s.A*(x*s.L)[...,None]+s.H*(y*s.b)[...,None]+s.D*(z*s.b)[...,None]
    def hand(s,u,v):
        v=np.asarray(v,float); a=np.asarray(u,float)*T2; lo,up,th=keys(v,s.LO),keys(v,s.UP),keys(v,s.TH); sn,cs=np.sin(a),np.cos(a); tooth=.022*np.abs(np.sin(v*30))*ss(v,.57,.63)*ss(v,.98,.9)*ss(sn,.55,.95); return s.place(v,(lo+up)/2+(up-lo)/2*sg(sn,.9)+tooth,th*sg(cs,.85)+.03*ss(v,.5,1))
    def dact(s,u,v):
        v=np.asarray(v,float); a=np.asarray(u,float)*T2; mid=keys(v,[(0,.150),(.15,.205),(.45,.185),(.8,.090),(1,.008)]); h=keys(v,[(0,.045),(.08,.088),(.3,.088),(.7,.058),(.94,.024),(1,0)]); sn=np.sin(a); tooth=.018*np.abs(np.sin(v*17+.7))*ss(v,.15,.25)*ss(v,.96,.85)*ss(-sn,.55,.95); return s.place(.42+.585*v,mid+h*sn-tooth,h*.95*np.cos(a)+.03*ss(v*.5+.5,.5,1))
def dots(u,v,nu,nv,s): F1,_,r=cells(uvp(u*nu,v*nv),1,s,flat=True); return ss(F1,.20+.10*r,.08+.08*r)
def p_hand(u,v,P,N):
    a=u*T2; n1=fbm(uw(u,v,3,4),1,4,41); n2=fbm(uw(u,v,10,12),1,3,45); c=mixc(hexc('b06a45'),hexc('d8a47c'),ss(n1+v*.8,-.1,.8)); c=mixc(c,PLUM,.80*ss(v+.12*n1,.30,.02)); c=mixc(c,hexc('6b4468'),.35*ss(n1,.1,.6)); c=mixc(c,CREAM,.80*ss(v+.08*n1,.48,.85))
    h,lip,r=scales(u,v+.01*n2,14,22,12,part=.8); k=ss(v,.34,.16); c=mixc(c,CREAM,.6*lip*k); d=dots(u,v,17,17,3)*ss(v,.10,.24); c=mixc(c,hexc('1d1212'),.88*d); return c*(.92+.10*n2)[...,None],.00045*h*k+.00055*d+.00015*n2
def p_dact(u,v,P,N):
    n1=fbm(uw(u,v,3,4),1,4,47); n2=fbm(uw(u,v,9,12),1,3,48); c=mixc(hexc('c98d66'),CREAM,ss(n1+v,.1,.8)); c=mixc(c,hexc('7a4a4f'),.5*ss(v,.2,0)); d=dots(u,v,11,12,5)*ss(np.sin(u*T2),-.7,-.4)*ss(v,.97,.9); c=mixc(c,hexc('1d1212'),.88*d); c=mixc(c,hexc('f5ead6'),.7*ss(-np.sin(u*T2),.7,.95)*ss(v,.1,.2)); return c*(.93+.09*n2)[...,None],.0005*d+.0001*n2
def armf(b,s0,el,wr): W=[(0,.0080),(.12,.0120),(.17,.0112),(.30,.0140),(.42,.0128),(.50,.0108),(.56,.0128),(.72,.0165),(.86,.0160),(.95,.0110),(1,0)]; return limb([s0,el,wr],(0,1,0),lambda v:min(b,1.16)*keys(v,W),lambda v:min(b,1.16)*.92*keys(v,W),fil=.24)
def p_arm(u,v,P,N):
    n1=fbm(uw(u,v,2,6),1,4,51); n2=fbm(uw(u,v,7,18),1,3,55); c=mixc(DARK,PLUM,ss(n1,-.4,.4)); out=ss(np.cos(u*T2)*.7+1.1*n1,-.8,.9); c=mixc(c,RUST,.9*ss(n1+.6*v+.3*out,.2,1.)); c=mixc(c,VIO,.6*(1-out)*ss(v,.6,.4)); h,lip,r=scales(u+.01*n2,v+.01*n1,13,26,13,arc=.2,thin=.14,part=.92); w=ss(v,.05,.12); c=mixc(c,mixc(HORN,CREAM,r),.75*lip*w)
    j=bump(v,.50,.020); c=mixc(c,mixc(HORN,CREAM,.6+0*n1),.8*np.maximum(j,ss(v,.93,.97))); c=mixc(c,hexc('17121a'),.75*bump(v,.468,.010)); return c*(.88+.10*n2+.12*h)[...,None],.0006*h*w-.0008*bump(v,.48,.012)
BL,BR=1.30,1.02; S0=(.008,Y-.004,.022); EL=(.072,Y+.004,.076); W_=(.050,Y-.018,.118); TI=(.004,Y-.031,.1655)
# ---- eyes, feelers, mouth
EB=np.array([.010,Y+.012,.052]); ET=np.array([.014,Y+.030,.060])
def eyef(u,v): v=np.asarray(v,float); r=lambda q:keys(q,[(0,.0040),(.25,.0043),(.50,.0040),(.62,.0046),(.76,.0052),(.90,.0043),(.975,.0021),(1,0)]); d=ET-EB; return limb([EB-d*.25,EB+d*.4,ET+d*.10],(1,0,0),r,lambda q:r(q)*.74,fil=.3)(u,v)
def p_eye(u,v,P,N): n1=fbm(uw(u,v,3,8),1,3,61); e=ss(v+.05*np.cos(u*T2),.58,.63); st=mixc(hexc('5a3140'),HORN,ss(n1+.4*np.sin(u*T2),-.1,.7)); st=mixc(st,CREAM,.35*bump(v,.56,.03)); F1,F2,_=cells(uvp(u*36,v*60),1,4,flat=True); return mixc(st,mixc(hexc('130a0b'),hexc('43171a'),.4+.4*n1),e),.00004*F1*e+.0003*(1-e)*n1
def anu(): return limb([(.004,Y+.005,.055),(.008,Y+.030,.075),(.0098,Y+.0395,.085)],(1,0,0),lambda v:keys(v,[(0,.0019),(.2,.0015),(.48,.0014),(.52,.0018),(.7,.0014),(1,0)]),lambda v:keys(v,[(0,.0019),(.2,.0015),(.48,.0014),(.52,.0018),(.7,.0014),(1,0)]),fil=.15)
def ant(): w=lambda v:keys(v,[(0,0),(.012,.0030),(.03,.0040),(.05,.0042),(.09,.0031),(.11,.0035),(.17,.0030),(.20,.0019),(.5,.0013),(.9,.0008),(1,0)]); return limb([(.0030,Y-.002,.030),(.05,Y+.030,.12),(.09,Y+.035,.2),(.130,Y+.020,.2600)],(1,0,-.5),w,w,fil=.4)
def p_ant(u,v,P,N): n1=fbm(uw(u,v,2,20),1,3,65); seg=ss(np.abs(((v*110)%1)-.5),.5,.32); b=ss(v,.20,.17); c=mixc(hexc('7a2a20'),hexc('3a1213'),.4+.5*n1); c=c*(.75+.25*seg)[...,None]; c=mixc(c,mixc(hexc('4a3a58'),HORN,ss(n1+bump(v,.19,.02),.1,.8)),b); return mixc(c,hexc('2c1c26'),.92*ss(v,.185,.135)),.00015*seg*(1-b)
def p_anu(u,v,P,N): n1=fbm(uw(u,v,2,8),1,3,66); return mixc(hexc('3a2030'),hexc('7a3a30'),ss(v+.3*n1,.2,.8)),0*v
def mxp(): return limb([(.0105,Y-.004,.040),(.0115,Y-.014,.059),(.0065,Y-.031,.054)],(1,0,0),lambda v:keys(v,[(0,.0045),(.3,.0055),(.5,.0048),(.75,.0048),(.93,.0026),(1,0)]),lambda v:keys(v,[(0,.0045),(.3,.0055),(.5,.0048),(.75,.0048),(.93,.0026),(1,0)]),fil=.25)
def p_mxp(u,v,P,N): n1=fbm(uw(u,v,14,10),1,3,67); c=mixc(hexc('4a3140'),HORN,ss(n1+v,.3,1)); return mixc(c,hexc('7a4a2a'),.6*ss(v,.6,.9)),.0004*n1
def shapes():
    K=Skin('yashigani',1024,rough=.44,nstr=1.,spec=1.)
    K.patch('lobe',(0,0,.52,.38),lobe,p_lobe,wrap=True); K.patch('shield',(.52,0,.48,.26),shield,p_shield,wrap=True); K.patch('abdo',(.52,.26,.36,.22),abdo(),p_abdo,wrap=True); K.patch('eye',(.88,.26,.12,.12),eyef,p_eye,wrap=True); K.patch('mxp',(.88,.38,.12,.10),mxp(),p_mxp,wrap=True)
    H=Hand(BL,W_,TI); K.patch('hand',(.22,.48,.36,.28),H.hand,p_hand,wrap=True); K.patch('dact',(.22,.76,.24,.24),H.dact,p_dact,wrap=True); K.patch('arm',(.58,.48,.36,.30),armf(BL,S0,EL,W_),p_arm,wrap=True); K.patch('leg',(0,.38,.22,.62),legf(0),p_leg,wrap=True)
    K.patch('ant',(.94,.48,.06,.52),ant(),p_ant,wrap=True); K.patch('anu',(.88,.78,.06,.22),anu(),p_anu,wrap=True); return K
C01=lambda n:np.linspace(0,1,n+1)
LV=dict(near=dict(lobe=(18,[0,.05,.15,.32,.52,.68,.82,.93,1]),shield=(12,[0,.2,.36,.52,.70,.80,.88,.94,1]),abdo=(12,[.1,.19,.23,.38,.42,.57,.62,.77,.82,1]),eye=(7,[.2,.55,.66,.78,.92,1]),mxp=(5,[.1,.4,.6,.85,1]),hand=(10,[0,.05,.18,.36,.46,.54,.70,.87,1]),dact=(6,[0,.12,.4,.75,1]),arm=(9,[0,.09,.28,.44,.50,.58,.74,.9,1]),leg=(8,[0,.05,.085,.10,.14,.23,.31,.36,.42,.445,.55,.65,.675,.78,.92,1]),ant=(4,[0,.025,.1,.19,.33,.5,.67,.85,1]),anu=(3,[0,.52,1])),
        mid=dict(lobe=(9,[0,.14,.42,.75,1]),shield=(5,[.1,.5,.78,1]),abdo=(6,[.1,.35,.65,1]),eye=(4,[.2,.66,.84,1]),mxp=None,hand=(5,[0,.2,.44,.56,1]),dact=(3,[0,.4,1]),arm=(6,[0,.13,.44,.56,.75,.93,1]),leg=(5,[0,.17,.345,.55,.68,1]),ant=(4,[0,.19,.33,.5,.67,1]),anu=(3,[0,.5,1])))
NO=(0,Y,0); D=lambda part,leg,root,t:{'_APART':part,'_ALEG':leg,'_AROOT':root,'_AT':t}; VV=lambda u,v:v
def build(o):
    K=shapes(); K.paint(__file__); P=K.P
    for lod,L in LV.items():
        o.shape('whole',lod); rng=np.random.default_rng(4)
        for k in('lobe','shield'): n,vs=L[k]; P[k].mesh(C01(n),vs,data=D(0,-1,NO,0),poles=(k=='lobe',True))
        n,vs=L['abdo']; P['abdo'].mesh(C01(n),vs,data=D(0,-1,(0,Y-.026,0),0),poles=(False,True))
        for sx in S:
            m=sx<0; b=BL if m else BR; eb=(sx*EB[0],EB[1],EB[2]); n,vs=L['eye']; v1=.66
            P['eye'].mesh(C01(n),vs,mirror=m,data=D(lambda u,v:np.where(v>v1,2.,1.),-1,eb,lambda u,v:np.where(v>v1,(v-v1)/(1-v1),v/v1)),poles=(False,True))
            n,vs=L['anu']; P['anu'].mesh(C01(n),vs,mirror=m,data=D(1,-1,(sx*.004,Y+.006,.055),VV),poles=(False,True)); n,vs=L['ant']; P['ant'].mesh(C01(n),vs,mirror=m,data=D(6,-1,(sx*.016,Y+.004,.052),VV),poles=(True,True))
            if L['mxp']: n,vs=L['mxp']; P['mxp'].mesh(C01(n),vs,mirror=m,data=D(0,-1,NO,0),poles=(False,True))
            H=Hand(b,W_,TI)
            for k,f,r in(('arm',armf(b,S0,EL,(W_[0]-.001,W_[1],W_[2]+.002)),(.03,Y-.012,.04)),('hand',H.hand,(.05,Y-.018,.12)),('dact',H.dact,(.028,Y-.026,.15))):
                q=Patch(K,k,P[k].r,f,P[k].paint,wrap=True); n,vs=L[k]; q.mesh(C01(n),vs,name=f'{k}{sx}',mirror=m,data=D(5 if k=='dact' else 3,-1,(sx*r[0],r[1],r[2]),VV),poles=(vs[0]==0,True))
            for i in range(3):
                q=Patch(K,'leg',P['leg'].r,legf(i),p_leg,wrap=True); n,vs=L['leg']; r=(ROOTS[i][0],Y-.008,ROOTS[i][1]); q.mesh(C01(n if i<2 else max(4,n-2)),vs if i<2 else vs[:1]+vs[2:],name=f'leg{sx}{i}',mirror=m,data=D(4,i+(0 if sx>0 else 4),(sx*r[0],r[1],r[2]),VV),poles=(True,True),col=np.ones(3)*rng.uniform(.93,1.06))
                if i==2 and lod=='near': Patch(K,'pinch',P['leg'].r,pinch,p_leg,wrap=True).mesh(C01(3),[.70,.86,1],name=f'pinch{sx}',mirror=m,data=D(4,i+(0 if sx>0 else 4),(sx*r[0],r[1],r[2]),VV),poles=(True,True))
    o.shape('whole','shadow'); q=Patch(K,'sh',P['lobe'].r,lambda u,v:lobe(u,v),None,wrap=True); q.mesh(C01(4),[0,.5,1],data=D(0,-1,NO,0),poles=(True,True)); sheet(K,[[-.019,Y+.016,.01],[.019,Y+.016,.01],[0,Y+.010,.064],[0,Y-.012,.045]],[[0,1,2],[0,2,3],[1,3,2]],0,-1,NO,[0]*4); sheet(K,[[-.03,Y-.004,-.045],[.03,Y-.004,-.045],[0,Y-.016,-.077],[0,Y-.040,-.05]],[[0,1,2],[0,2,3],[1,3,2]],0,-1,(0,Y-.026,0),[0]*4)
    for sx in S:
        for i in range(3):
            A=[np.array(p) for p in legpts(i)]; sgn=np.array([sx,1,1]); d=.0055*[1,1,.65][i]; q=np.array([A[0]+[0,0,d],A[0]-[0,0,d],A[1]+[0,.004,d],A[1]+[0,.004,-d],A[3]])*sgn; sheet(K,q,[[0,1,2],[1,3,2],[2,3,4]],4,i+(0 if sx>0 else 4),np.array([ROOTS[i][0],Y-.008,ROOTS[i][1]])*sgn,[0,0,1/3,1/3,1])
        b=1.1 if sx<0 else .88; h=np.array([[.026,Y-.004,.034],[.026,Y-.020,.036],[.082,Y+.010*b,.080],[.080,Y-.008,.084],[.052,Y-.002*b,.128],[.046,Y-.037*b,.126],[.004,Y-.032,.1655]])*[sx,1,1]; sheet(K,h,[[0,1,2],[1,3,2],[2,3,4],[3,5,4],[4,5,6]],3,-1,(sx*.05,Y-.018,.12),[0,0,.5,.5,0,0,1])
        A=np.array([[.016,Y+.003,.052],[.016,Y+.0065,.052],[.09,Y+.036,.2],[.130,Y+.020,.26]])*[sx,1,1]; sheet(K,A,[[0,1,2],[1,3,2]],6,-1,(sx*.016,Y+.004,.052),[0,0,.667,1])
        e=np.array([[EB[0]-.004,EB[1],EB[2]],[EB[0]+.004,EB[1],EB[2]],[ET[0],ET[1]+.002,ET[2]]])*[sx,1,1]; sheet(K,e,[[0,1,2]],1,-1,(sx*EB[0],EB[1],EB[2]),[0,0,1])
def sheet(K,q,f,part,leg,root,t):
    q=np.asarray(q,float); n=len(q); B=np.stack([q[:,0],-q[:,2],q[:,1]],1); add('cast',B,np.array(f),K.name,uv=np.zeros((n,2)),smooth=0,data={'_APART':np.full(n,float(part)),'_ALEG':np.full(n,float(leg)),'_AROOT':np.tile(np.asarray(root,float),(n,1)),'_AT':np.asarray(t,float)})
