# オオハマボウ, yuuna (Hibiscus tiliaceus). Several crooked stems sprawl from one foot, level boughs arch out and fork again low down; a broad, low, open crown;
# round heart-shaped leaves, nearly as wide as long, dull, hanging on long stalks; yellow flowers with a dark red eye, turning orange before they drop.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
from leaf import petal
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
    """five broad petals, each lying over the next, wound into a wide bell; dark red in the throat, a pale column with its knob"""
    K=rng.permutation([k for k in keep if sh['dep'][k]>.92 and sh['out'][k][2]>-.3])[:n]
    for i,k in enumerate(K):
        old=i%6==5; d=unit(sh['out'][k]*[1,1,.7]+[0,0,.25]+rng.normal(0,.2,3)); c=sh['pos'][k]+d*.024+[0,0,.004]; F=np.array(frame(c,d))[:3,:3]; cone(fl,sh['pos'][k],c,c-F[:,2]*.004,.0016,hexv('6f8a3a'))
        eye,rim=(hexv('4a0d14'),hexv('ffdc32')*1.1) if not old else (hexv('4a0d14'),hexv('e87c34'))
        if small: m=6; t=np.arange(m)*2*np.pi/m; r=np.where(np.arange(m)%2,.019,.0165); q=c+(F[:,0]*np.cos(t)[:,None]+F[:,1]*np.sin(t)[:,None])*r[:,None]+F[:,2]*.012; fl.add(np.vstack([c,q]),[[0,1+j,1+(j+1)%m] for j in range(m)],np.zeros((m+1,2)),np.vstack([eye*2,np.tile(rim,(m,1))])); continue
        a0=rng.uniform(0,6.28); op=rng.uniform(.80,1.05)
        for j in range(5):
            a=a0+j*1.2566; r=F[:,0]*math.cos(a)+F[:,1]*math.sin(a); x=np.cross(F[:,2],r); out=r*math.sin(op)+F[:,2]*math.cos(op); up=unit(F[:,2]*math.sin(op)-r*math.cos(op)+x*.28); petal(fl,c+r*.0012,out,up,.0235,.0225,-.55,eye*.7,rim*rng.uniform(.93,1.05),rows=3,cup=.22,tip=.62)
        cone(fl,c,c+F[:,2]*.008,c+F[:,2]*.017,.0014,hexv('f4e29a'))
TONE=np.array([1.12,1.16,1.22])
def build(o):
    for st,S in V_.items():
        ft,tp=B(S['foot']),B(S['top']); r0,r1=S['r']; sd=S['seed']; mid=(ft+tp)/2+[.008,-.006,.004]; w=(ft-tp)*0
        T=[(np.array([ft-(tp-ft)*.03,ft+(mid-ft)*.4,mid,tp-(tp-mid)*.3,tp,*map(np.array,S['on'])]),[r0*1.06,r0,(r0+r1)/2,r1*1.02,r1,r1*.80,r1*.60,r1*.42])]
        for P in S['stems']: T.append((np.array(P),[.0250,.0225,.0185,.0150,.0112,.0078]))
        for P in S['limbs']: T.append((np.array(P),[.0135,.0115,.0088,.0062]))
        for q,(P,r) in enumerate(T):   # crooked: every joint a little out of line (the frozen first stem only beyond its top)
            rng=np.random.default_rng(sd*10+q); a=5 if q==0 else 1; P[a:]+=rng.normal(0,.013,P[a:].shape)
        b=S['box']; e=.040; sh=crown(S['tufts'],340,sd,deep=.42,low=-.36,lone=.07); sh['pos']=stretch(sh['pos'],[b[0]+e,b[1]-e,b[2]+e,b[3]-e,.968],.30,tp*[0,0,1])
        t=Tree(T,tip=.0021,power=.44,pull=.6,top=tp,stems=(1,2),wander=.04).join([np.array(c)-[0,0,r[2]*.4] for c,r in S['tufts']],sh); shoot_axis(sh,.35,.2,sd); N=len(sh['pos']); rt=roots(ft,r0,5,sd,2.2,.055,.030,.50)+[(ft,ft+[0,0,.08],.027,.014)]
        Q=leafage(sh,.045,9,sd,'turn',back=2.0,el=(-.05,.75),flat=.7,few=.8,tip=.6)
        def level(l,n,trunk,limb_,bough,cls,big,bloom,wood={},curved=None,**k):
            o.shape(st,l); keep=pick(sh,n); w,b,fl=Bag(),Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**{**dict(tile=.62,dark=.62,col=TONE),**wood}); w.out('wood','bark',smooth=180)
            if bloom: flowers(fl,sh,pick(sh,N),np.random.default_rng(sd),bloom,l!='near'); fl.out('flowers','petal',smooth=180 if l=='near' else 0)
            m=dress(b,Q,o.spec['triangles'][l]-w.tris()-fl.tris()-4,'hau',1.,cls,big,curved=curved,foot=.13,**{**dict(bend=(.10,.32),droop=.42,stalk=.45,tint=(1,1,.95),dark=(.66,.50),old=.005),**k}); b.out('leaves','yuuna',smooth=180); print(f'  {l}: {m} of {len(Q["P"])} leaves, wood {w.tris()}')
        level('near',N,(24,14),(11,6),4,((14,.34),(12,.33),(10,.33)),1.,24,curved=(.35,1.0,.30,.05),wood=dict(twig=1,disp=lambda g:barkskin(.018 if g<3 else .010,1.7,.75),ring=.13,weld=.014),petiole=.0011)
        level('mid',N*42//100,(9,7),(5,4),3,((6,.30),(4,.70)),1.24,24,curved=(.3,.8,.25,.0),wood=dict(twig=False,ring=.24,col=TONE*.88))
        level('far',N*45//100,(0,4),(0,3),3,((1,1.),),1.62,0,wood=dict(twig=False,ring=.2,mini=9,weld=0,fat=1.45,col=TONE*.88),plain=True,old=.035)
        o.shape(st,'shadow'); keep=pick(sh,136); w,b=Bag(),Bag(); t.wood(w,keep,(0,3),(2,3),3,twig=False,mini=9,weld=0); dress(b,Q,396-w.tris(),'hau',.95,((1,1.),),2.5,flat_=True); w.add(np.concatenate(b.v),np.concatenate(b.f),np.concatenate(b.uv)); w.out('cast','bark')
        settle(o,st,S['box'],.30,ft[2],tp*[0,0,1])
