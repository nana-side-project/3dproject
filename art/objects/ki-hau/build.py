# オオハマボウ, yuuna (Hibiscus tiliaceus). Several crooked stems sprawl from one foot, level boughs arch out and fork again low down; a broad, low, open crown;
# round heart-shaped leaves, nearly as wide as long, dull, hanging on long stalks; yellow flowers with a dark red eye, turning orange before they drop.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
B=lambda p:np.array([p[0],-p[2],p[1]],float)
def path(*P): return [tuple(p) for p in P]
V_=dict(
 a=dict(foot=(0,-.0569,0),top=(-.1249,.3237,-.0987),r=(.0250,.0188),box=(-.706,.737,-.603,.715,1.),seed=5,on=[(-.23,.19,.43),(-.35,.28,.54),(-.44,.38,.66)],
   stems=[path((.012,-.010,-.06),(.095,-.02,.10),(.17,-.075,.24),(.30,-.085,.35),(.41,-.02,.49),(.53,.01,.60)),path((-.004,-.014,-.06),(-.025,-.13,.12),(-.10,-.20,.27),(-.12,-.23,.43),(-.22,-.31,.57),(-.29,-.38,.68))],
   limbs=[path((.17,-.075,.24),(.19,.035,.42),(.12,.07,.60),(.15,.10,.80)),path((-.125,.098,.32),(-.09,.02,.48),(-.10,-.04,.67),(-.16,-.02,.82)),path((.30,-.085,.35),(.36,-.21,.43),(.36,-.32,.52),(.44,-.40,.57)),path((-.21,.17,.41),(-.10,.33,.50),(.05,.42,.58),(.18,.49,.62))],
   tufts=[((-.45,.40,.68),(.21,.20,.12)),((.54,.02,.62),(.19,.20,.12)),((-.31,-.38,.68),(.20,.19,.12)),((.16,.11,.86),(.21,.20,.12)),((-.17,-.02,.87),(.20,.20,.12)),((.42,-.40,.58),(.18,.17,.11)),((.19,.49,.62),(.20,.18,.11)),((-.50,.10,.58),(.18,.18,.10)),((.04,-.30,.74),(.19,.17,.11)),((.38,.24,.72),(.18,.17,.11)),((-.14,.32,.78),(.18,.17,.11)),((-.55,-.16,.50),(.15,.16,.09)),((.62,-.18,.46),(.13,.14,.08))]),
 b=dict(foot=(0,-.0559,0),top=(-.2206,.2891,-.0504),r=(.0246,.0185),box=(-.759,.784,-.131,.590,1.),seed=8,on=[(-.33,.075,.40),(-.45,.06,.50),(-.56,.10,.61)],
   stems=[path((.006,.004,-.06),(.12,.025,.10),(.22,.055,.23),(.35,.04,.34),(.47,.08,.47),(.60,.10,.57)),path((.0,.014,-.06),(.0,.10,.14),(.035,.18,.30),(-.02,.27,.46),(.02,.35,.61),(-.04,.39,.74))],
   limbs=[path((-.33,.075,.40),(-.36,.19,.47),(-.40,.31,.57),(-.46,.39,.64)),path((.035,.18,.30),(.14,.25,.43),(.25,.33,.55),(.36,.39,.64)),path((-.22,.05,.288),(-.17,.10,.44),(-.12,.13,.62),(-.16,.14,.82)),path((.22,.055,.23),(.19,.10,.43),(.23,.13,.61),(.16,.16,.80))],
   tufts=[((-.57,.10,.62),(.19,.17,.12)),((.61,.12,.58),(.18,.17,.11)),((-.04,.39,.77),(.21,.17,.12)),((-.46,.38,.66),(.19,.17,.11)),((.38,.39,.66),(.20,.17,.12)),((-.18,.12,.87),(.21,.17,.12)),((.17,.14,.86),(.21,.17,.12)),((.42,.05,.72),(.17,.14,.10)),((-.36,.03,.76),(.17,.13,.10)),((.0,.02,.70),(.17,.12,.10)),((-.66,.28,.48),(.12,.14,.08)),((.66,.32,.46),(.12,.13,.08))]))
def flowers(fl,sh,keep,rng,n,small=False):
    K=rng.permutation([k for k in keep if sh['dep'][k]>.92 and sh['out'][k][2]>-.3])[:n]
    for i,k in enumerate(K):
        old=i%6==5; d=unit(sh['out'][k]*[1,1,.7]+[0,0,.25]+rng.normal(0,.2,3)); c=sh['pos'][k]+d*.030+[0,0,.006]; F=np.array(frame(c,d))[:3,:3]; cone(fl,sh['pos'][k],c,c-F[:,2]*.004,.0016,hexv('6f8a3a')); r=.0185 if not small else .024; m=10 if not small else 5; t=np.arange(m)*2*np.pi/m
        eye,inn,rim=(hexv('4a0d14'),hexv('efb41c'),hexv('ffe23a')*1.15) if not old else (hexv('4a0d14'),hexv('c4501c'),hexv('ec8436')); w=np.where(np.arange(m)%2==0,1.,.80) if not small else np.ones(m); R=lambda a,z:c+(F[:,0]*np.cos(t)[:,None]+F[:,1]*np.sin(t)[:,None])*np.reshape(a,(-1,1))+F[:,2]*z
        if small: fl.add(np.vstack([c-F[:,2]*.006,R(np.full(m,r),.004)]),[[0,1+j,1+(j+1)%m] for j in range(m)],np.zeros((m+1,2)),np.vstack([eye*2,np.tile(rim,(m,1))])); continue
        q=np.arange(5)*2; v=np.vstack([c-F[:,2]*.006,(R(np.full(m,r*.36),-.001))[q],R(r*w,.003)]); f=[]
        for j in range(5): a,b=1+j,1+(j+1)%5; o0,o1,o2=6+2*j,7+2*j,6+(2*j+2)%10; f+=[[0,a,b],[a,o0,o1],[a,o1,b],[b,o1,o2]]
        fl.add(v,f,np.zeros((16,2)),np.vstack([eye*.6,np.tile(eye*.5+inn*.5,(5,1)),np.where((np.arange(10)%2==0)[:,None],rim,inn*.4+rim*.6)]))
TONE=np.array([1.12,1.16,1.22])
def build(o):
    for st,S in V_.items():
        ft,tp=B(S['foot']),B(S['top']); r0,r1=S['r']; sd=S['seed']; mid=(ft+tp)/2+[.008,-.006,.004]; w=(ft-tp)*0
        T=[(np.array([ft-(tp-ft)*.03,ft+(mid-ft)*.4,mid,tp-(tp-mid)*.3,tp,*map(np.array,S['on'])]),[r0*1.06,r0,(r0+r1)/2,r1*1.02,r1,r1*.80,r1*.60,r1*.42])]
        for P in S['stems']: T.append((np.array(P),[.0250,.0225,.0185,.0150,.0112,.0078]))
        for P in S['limbs']: T.append((np.array(P),[.0135,.0115,.0088,.0062]))
        for q,(P,r) in enumerate(T):   # crooked: every joint a little out of line (the frozen first stem only beyond its top)
            rng=np.random.default_rng(sd*10+q); a=5 if q==0 else 1; P[a:]+=rng.normal(0,.013,P[a:].shape)
        b=S['box']; e=.040; sh=crown(S['tufts'],400,sd,deep=.42,low=-.50,lone=.07); sh['pos']=stretch(sh['pos'],[b[0]+e,b[1]-e,b[2]+e,b[3]-e,.968],.30,tp*[0,0,1])
        t=Tree(T,tip=.0021,power=.44,pull=.6,top=tp,stems=(1,2),wander=.04).join([np.array(c)-[0,0,r[2]*.4] for c,r in S['tufts']],sh); shoot_axis(sh,.35,.2,sd); N=len(sh['pos']); rt=roots(ft,r0,5,sd,2.2,.055,.030,.50)+[(ft,ft+[0,0,.08],.027,.014)]
        def level(l,n,trunk,limb_,bough,leaf,per,det,wood={},**k):
            o.shape(st,l); keep=pick(sh,n); w,b=Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**{**dict(tile=.62,dark=.62,col=TONE),**wood}); w.out('wood','bark',smooth=180); foliage(b,sh,keep,leaf,per,'hau',sd,detail=det,**{**dict(el=(-.05,.75),droop=.42,bend=(.10,.34),fold=(.03,.10),stalk=.24,jit=.3,young=.95,dark=(.78,.30),soft=.9),**k}); b.out('leaves','hau',smooth=180); return keep
        keep=level('near',N,(30,16),(9,7),4,.052,5,(6,6,4),dict(twig=1,disp=lambda g:barkskin(.018 if g<3 else .010,1.7,.75),ring=.09,weld=.014),wide=1.0,size=(1,.62),old=.035,back=.8,heart=(.60,1.35),filler=4,petiole=.0016); fl=Bag(); flowers(fl,sh,keep,np.random.default_rng(sd),26); fl.out('flowers','petal',smooth=180)
        keep=level('mid',N*7//10,(9,7),(5,4),3,.062,3,(4,4,2),dict(twig=False,ring=.20,col=TONE*.88),wide=1.0,size=(1,.8),old=.02,fresh=.10,heart=(1,1.3),filler=2); fl=Bag(); flowers(fl,sh,keep,np.random.default_rng(sd),24,True); fl.out('flowers','petal',smooth=0)
        level('far',N*66//100,(0,4),(0,3),3,.074,3,(1,1,1),dict(twig=False,ring=.2,mini=9,weld=0,fat=1.45,col=TONE*.88),wide=.95,size=(1,.9),old=.07,young=2,heart=(1,1.4),filler=1,dark=(.98,.36),plain=True,fresh=.24,second=.3)
        o.shape(st,'shadow'); keep=pick(sh,136); w,b=Bag(),Bag(); t.wood(w,keep,(0,3),(2,3),3,twig=False,mini=9,weld=0); foliage(b,sh,keep,.125,1,'hau',sd,wide=1.,detail=(2,2,2),el=(.2,.2),old=0,back=.4,heart=(1,1.5),filler=2); w.add(np.concatenate(b.v),np.concatenate(b.f),np.concatenate(b.uv)); w.out('cast','bark')
        settle(o,st,S['box'],.30,ft[2],tp*[0,0,1])
