# Young trees, one of each kind, .9 to 3.2 m tall. Each is its grown kind when small: same leaf, same way of branching, but a thin stem, few boughs and
# leaves that are large for the tree. Drawn in the undergrowth by the dozen, so 2000 triangles near, 150 far.
#   teriha      an upright leader, short boughs in pairs, thick blunt leaves in crosswise pairs
#   hau         one stem that arches over to one side and throws up shoots along its back; heart leaves; a flower or two
#   hasunoha    a straight pole, hardly branched, with rosettes of very large leaves in storeys
#   gajumaru    a short stem of a few strands parting low into wide level boughs; small dense leaves; the first hanging roots
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
A_=np.array
def teriha():
    T=[(A_([[0,0,-.07],[.004,.0,.10],[-.004,.006,.26],[.004,.0,.44],[.0,-.004,.62],[.008,.0,.80]]),[.0195,.0170,.0150,.0120,.0090,.0050])]
    for i,(z,az,L,u) in enumerate([(.24,15,.36,30),(.26,195,.40,28),(.38,100,.32,38),(.40,285,.32,36),(.53,35,.26,46),(.55,215,.26,46)]): T.append(limb([0,0,z],az,L,u,u+14,.0085-.0005*i,.004,.10,40+i))
    return dict(T=T,z0=.20,tufts=[((.34,.09,.47),(.15,.14,.09)),((-.37,-.10,.48),(.15,.14,.09)),((-.06,.29,.60),(.14,.14,.09)),((.08,-.28,.60),(.14,.13,.09)),((.20,.13,.76),(.14,.13,.10)),((-.18,-.12,.77),(.14,.13,.10)),((.0,.0,.92),(.14,.14,.10))],
        n=62,low=-.35,shape='calo',mat='calo',leaf=(.130,.165,.185),per=(6,4,6),wide=(.50,.56,.74),fol=dict(pairs=True,back=.55,el=(-.10,1.05),droop=.14,dark=(.98,.26)),col=[1,1,1],up=.7)
def hau():
    T=[(A_([[0,0,-.07],[.05,.03,.09],[.13,.09,.24],[.24,.16,.36],[.36,.24,.46],[.49,.30,.53],[.60,.36,.57]]),[.0225,.0200,.0175,.0150,.0120,.0090,.0055]),
       (A_([[.13,.09,.24],[.13,.15,.42],[.18,.18,.60],[.17,.22,.80]]),[.0115,.0100,.0080,.0050]),(A_([[.24,.16,.36],[.31,.07,.48],[.40,.02,.62],[.46,.0,.74]]),[.0105,.0090,.0070,.0045]),(A_([[.24,.16,.36],[.26,.29,.47],[.25,.42,.56],[.30,.50,.62]]),[.0095,.0085,.0065,.0045])]
    return dict(T=T,z0=.26,tufts=[((.62,.36,.60),(.15,.15,.10)),((.48,.02,.74),(.16,.14,.11)),((.17,.21,.86),(.15,.15,.11)),((.29,.50,.63),(.15,.14,.10)),((.38,.24,.78),(.15,.14,.10)),((.13,-.02,.60),(.12,.12,.09)),((.56,.20,.48),(.13,.13,.08))],
        n=62,low=-.45,shape='hau',mat='hau',leaf=(.120,.138,.150),per=(5,3,3),wide=(1.,1.,.95),fol=dict(back=.55,el=(-.05,.75),droop=.40,bend=(.10,.34),stalk=.24,dark=(.80,.28),soft=.9),col=[1.12,1.16,1.22],up=.35)
def hasunoha():
    T=[(A_([[0,0,-.06],[.004,.002,.12],[.0,-.004,.32],[.010,.002,.54],[.006,.006,.70],[.012,.0,.85]]),[.0170,.0145,.0128,.0112,.0085,.0050])]
    for i,(z,az,L,u) in enumerate([(.50,20,.24,24),(.52,145,.24,22),(.54,265,.22,26),(.68,85,.17,36),(.70,210,.16,36)]): T.append(limb([.006,0,z],az,L,u,u+30,.0080,.0045,.08,60+i))
    return dict(T=T,z0=.27,tufts=[((.28,.09,.585),(.10,.10,.025)),((-.20,.17,.575),(.10,.10,.025)),((-.03,-.22,.60),(.11,.09,.025)),((.06,.17,.76),(.09,.08,.022)),((-.15,-.05,.775),(.09,.09,.022)),((.13,-.10,.75),(.09,.08,.022)),((.01,.0,.95),(.08,.08,.03))],
        n=31,low=-.05,shape='hern',mat='hau',leaf=(.168,.182,.180),per=(9,7,5),wide=(.80,.84,.92),fol=dict(back=.35,el=(-.05,.72),droop=.10,bend=(.04,.20),stalk=.30,jit=.18,dark=(.86,.32),tint=(.97,1.06,.85),second=.15,soft=1.2,lean=.35),col=[1.20,1.55,2.04],up=.75)
def gajumaru():
    T=[(A_([[0,0,-.07],[.006,.0,.06],[-.004,.004,.16],[.006,.0,.27],[.03,.02,.42],[.02,.0,.58],[.03,.02,.74]]),[.0230,.0195,.0175,.0165,.0110,.0085,.0050])]
    for i,(z,az,L,u) in enumerate([(.25,12,.60,34),(.23,85,.54,38),(.26,150,.50,35),(.24,215,.54,37),(.25,285,.58,34)]): T.append(limb([.004,0,z],az,L,u,u-18,.0120,.0045,.14,80+i))
    c=catmull(T[1][0],41)[24]; d=catmull(T[5][0],41)[22]
    T+=[(A_([c,[c[0]+.01,c[1],.18],[c[0]+.006,c[1]+.01,-.08]]),[.0050,.0045,.0070]),(A_([d,[d[0],d[1]-.01,.17],[d[0]+.01,d[1]-.012,-.08]]),[.0045,.0040,.0065])]
    return dict(T=T,z0=.30,closed=(6,7),strand=True,beard=True,tufts=[((.56,.12,.55),(.18,.16,.08)),((.06,.50,.57),(.17,.17,.08)),((-.42,.28,.56),(.17,.17,.08)),((-.42,-.32,.57),(.17,.17,.08)),((.14,-.58,.55),(.18,.17,.08)),((.30,-.24,.72),(.17,.16,.09)),((.26,.26,.78),(.17,.16,.10)),((-.16,.04,.80),(.18,.17,.10)),((.05,-.08,.92),(.17,.17,.10))],
        n=74,low=-.30,shape='fig',mat='calo',leaf=(.128,.172,.205),per=(5,3,5),wide=(.62,.70,.80),fol=dict(back=.6,el=(-.05,1.0),droop=.10,bend=(.04,.18),stalk=.14,jit=.35,dark=(.74,.34),tint=(.92,1.0,.98),soft=1.5,lean=.34),col=[1.00,1.23,1.56],up=.5)
BOX=dict(teriha=(-.53578,.46803,-.40574,.43241,1.,-.05732),hau=(-.0242,.78996,-.17113,.65334,1.,-.06989),hasunoha=(-.33968,.40628,-.27129,.3108,1.,-.05173),gajumaru=(-.5962,.77037,-.79384,.70569,1.,-.06214))
def build(o):
    for g,(st,mk) in enumerate(dict(teriha=teriha,hau=hau,hasunoha=hasunoha,gajumaru=gajumaru).items()):
        S=mk(); b=BOX[st]; sd=31+g; T=S['T']; z0=S['z0']; at=A_([0,0,z0]); e=S['leaf'][0]*(.55 if st!='hasunoha' else .80); col=A_(S['col'])
        sh=crown(S['tufts'],S['n'],sd,deep=.35,low=S['low'],cover=.85); sh['pos']=stretch(sh['pos'],[b[0]+min(e,.05 if st=='hau' else e),b[1]-e,b[2]+e,b[3]-e,.955],z0,at)
        t=Tree(T,tip=.0034,power=.40,pull=.55,top=A_(T[0][0][3]),closed=S.get('closed',()),wander=.03).join([A_(c)-[0,0,r[2]*.4] for c,r in S['tufts']],sh); shoot_axis(sh,S['up'],.18,sd); N=len(sh['pos'])
        ft=A_([0,0,b[5]]); r0=T[0][1][0]; rt=roots(ft,r0,4,sd,2.0,.05,.04,.55)
        if S.get('strand'): rt=[(A_([math.cos(a)*.030,math.sin(a)*.030,-.07]),A_([math.cos(a+.6)*.014,math.sin(a+.6)*.014,.20]),.0125,.0095) for a in (0.3,1.9,3.3,4.9)]
        def level(l,q,n,trunk,limb_,bough,det,wood={},**k):
            o.shape(st,l); keep=pick(sh,n); w,bg=Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**{**dict(tile=.40,dark=.68,col=col,weld=.006),**wood})
            if S.get('beard') and l!='shadow':
                rng=np.random.default_rng(5)
                for i in range({'near':8,'mid':8,'far':0}[l]): P=T[1+i%5][0]; c=catmull(P,30)[int(rng.uniform(7,22))]+[0,0,-.004]; d=c-[*rng.normal(0,.008,2),rng.uniform(.06,.17)]; cone(w,c,(c+d)/2,d,.0034 if l=='near' else .0048,[1.0,.88,.78],bend=False)
            w.out('wood','bark',smooth=180); foliage(bg,sh,keep,S['leaf'][q],S['per'][q],S['shape'],sd,detail=det,wide=S['wide'][q],**{**S['fol'],**k}); bg.out('leaves',S['mat'],smooth=180); return keep
        keep=level('near',0,N,(11,8) if st!='gajumaru' else (11,10),(5,4) if st!='gajumaru' else (4,4),4,dict(hau=(6,4,3),hasunoha=(6,4,4),gajumaru=(4,4,2)).get(st,(6,4,2)),dict(twig=1,disp=lambda g:barkskin(.010,1.5,.7),ring=.16),size=(1,.62),old=.03,heart=(.45,1.4),filler=3,**(dict(petiole=.003) if st in('hau','hasunoha') else dict(plain='fine') if st=='gajumaru' else {}))
        if st in('hau','hasunoha'):
            rng=np.random.default_rng(9); fl=Bag(); K=[k for k in keep if sh['dep'][k]>.85 and sh['out'][k][2]>-.1][:3]
            for k in K:
                c=sh['pos'][k]+sh['out'][k]*.055; F=np.array(frame(c,unit(sh['out'][k]+[0,-.4,.2])))[:3,:3]; m=5; a=np.arange(m)*2*np.pi/m
                if st=='hau': fl.add(np.vstack([c-F[:,2]*.012,c+(F[:,0]*np.cos(a)[:,None]+F[:,1]*np.sin(a)[:,None])*.034]),[[0,1+j,1+(j+1)%m] for j in range(m)],np.zeros((m+1,2)),np.vstack([hexv('4a0d14')*2,np.tile(hexv('ffe23a')*1.1,(m,1))]))
            fl.out('flowers','petal',smooth=0)
        level('mid',1,int(N*dict(teriha=.75,hau=.9,hasunoha=.78,gajumaru=.6)[st]),(5,5),(3,3),3,(2,2,2),dict(twig=False,ring=.5,mini=.0065,col=col*.9),size=(1,.75),old=.0,plain='fine' if st=='gajumaru' else False,fresh=.08,heart=(1,1.2),filler=2)
        level('far',2,dict(teriha=17,hau=32,hasunoha=20,gajumaru=20)[st],(0 if st=='hau' else 3,3),(2,3),3,(1,1,1),dict(twig=False,mini=9,first=6,weld=0,col=col*.9),size=(1,.85),old=0,young=2,heart=(1,1.2),filler=1,plain=True,fresh=.24,dark=(1.08,.36))
        o.shape(st,'shadow'); keep=pick(sh,31 if st!='hau' else 22); w,bg=Bag(),Bag(); t.wood(w,keep,(0,3) if st=='hau' else (3,3),(2,3),3,twig=False,mini=9,weld=0,first=4); foliage(bg,sh,keep,dict(teriha=.24,hau=.207,hasunoha=.249,gajumaru=.29)[st],1,S['shape'],sd,wide=.95,detail=(2,2,2),el=(.2,.2),old=0,back=.4,heart=(1,1.2),filler=2); w.add(np.concatenate(bg.v),np.concatenate(bg.f),np.concatenate(bg.uv)); w.out('cast','bark')
        settle(o,st,b[:5],z0,b[5],at,again=3)
