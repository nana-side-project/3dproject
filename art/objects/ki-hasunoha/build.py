# ハスノハギリ (Hernandia nymphaeifolia). A tall, clean, pale trunk; few limbs high up, turning upwards; a high open crown in storeys;
# big, broad, bright leaves in spirals at the shoot tips, held out flat on long stalks that join the blade inside its edge (as a lotus leaf's does);
# fruit in a round, waxy, cream to coral red cup with a hole.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
B=lambda p:np.array([p[0],-p[2],p[1]],float)
V_=dict(
 a=dict(foot=(0,-.0461,0),top=(.0077,.521,.0257),r=(.0213,.0142),box=(-.374,.388,-.380,.252,1.),seed=4,lead=(30,.36,84,.0115),
   limbs=[(-15,.27,18,52,.0100,.0),(100,.22,22,55,.0095,.02),(195,.27,16,50,.0100,.01),(262,.26,24,52,.0098,.035),(60,.17,30,60,.0075,-.10),(225,.17,30,60,.0075,-.14)],
   tufts=[((.28,-.05,.66),(.12,.11,.050)),((-.27,-.09,.64),(.11,.12,.050)),((-.05,.18,.67),(.12,.10,.050)),((-.02,-.28,.67),(.12,.11,.050)),((.17,.10,.80),(.11,.10,.048)),((-.14,-.10,.81),(.11,.11,.048)),((.03,-.02,.945),(.12,.11,.050)),((.14,-.19,.84),(.09,.09,.045)),((-.19,.09,.77),(.09,.08,.042)),((.10,.03,.70),(.08,.08,.04))]),
 b=dict(foot=(0,-.0448,0),top=(-.0204,.5273,.0387),r=(.0207,.0138),box=(-.275,.291,-.3135,.321,1.),seed=12,lead=(150,.36,83,.0112),
   limbs=[(20,.23,24,54,.0095,.01),(90,.25,18,52,.0100,.03),(170,.21,22,55,.0092,.0),(265,.24,20,54,.0098,.02),(320,.16,32,60,.0075,-.11),(135,.15,32,60,.0075,-.15)],
   tufts=[((.18,.06,.69),(.11,.11,.050)),((-.03,.22,.66),(.11,.10,.050)),((-.18,-.02,.68),(.10,.11,.050)),((-.05,-.22,.67),(.11,.10,.050)),((.12,-.12,.81),(.10,.10,.048)),((-.12,.10,.83),(.10,.10,.048)),((-.01,-.01,.945),(.11,.12,.050)),((.08,.16,.78),(.09,.08,.042))]))
def _ico():
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=1); r=np.array([v.co[:] for v in b.verts]),np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return r
ICO=_ico()
def cups(fr,sh,keep,rng,n):
    """fruit: a waxy cup, closed but for a dark hole at its lower end, two or three on a stalk"""
    K=rng.permutation([k for k in keep if sh['dep'][k]>.90 and sh['out'][k][2]>-.4])[:n]
    for k in K:
        c=sh['pos'][k]+sh['axis'][k]*.020+sh['out'][k]*.014
        for i in range(3): q=c+rng.normal(0,.010,3); col=hexv(rng.choice(['e8674a','ef8a5c','f3dfb0'])); r=.0082*rng.uniform(.85,1.1); v=ICO[0]; fr.add(v*r*[1,1,1.05]+q,ICO[1],np.zeros((12,2)),np.where((v[:,2]<-.75)[:,None],col*.12,col*(.85+.15*v[:,2:])))
PALE=np.array([1.20,1.55,2.04])
def build(o):
    for st,S in V_.items():
        ft,tp=B(S['foot']),B(S['top']); ax=unit(tp-ft); r0,r1=S['r']; sd=S['seed']; mid=(ft+tp)/2+[-.004,.003,0]; az,L,u,r=S['lead']
        A=np.array([ft-ax*.01,ft+(mid-ft)*.12,ft+(mid-ft)*.5,mid,tp-(tp-mid)*.4,tp]); C,_=limb(tp,az,L,u,u-4,r,r*.4,.10,sd+9); T=[(np.vstack([A,C[1:]]),[r0*1.05,r0,r0*.9+r1*.1,(r0+r1)/2,r1*1.05,r1,*np.linspace(r*1.02,r*.45,len(C)-1)])]
        for i,(az,L,u0,u1,r,down) in enumerate(S['limbs']):
            P0=tp-ax*down if down>=0 else catmull(np.vstack([tp,C[1:]]),60)[np.argmin(np.abs(catmull(np.vstack([tp,C[1:]]),60)[:,2]-tp[2]+down))]; T.append(limb(P0,az,L,u0,u1,r,r*.5,.09,sd+i))
        b=S['box']; e=.050; sh=crown(S['tufts'],180,sd,deep=.35,low=-.25,cover=.85,lone=.03); sh['pos']=stretch(sh['pos'],[b[0]+e,b[1]-e,b[2]+e,b[3]-e,.965],.55,tp)
        t=Tree(T,tip=.0026,power=.42,pull=.6,top=tp).join([np.array(c)-[0,0,r[2]*.6] for c,r in S['tufts']],sh); shoot_axis(sh,.75,.14,sd); N=len(sh['pos']); rt=roots(ft,r0,5,sd,2.1,.05,.035,.55)
        def level(l,n,trunk,limb_,bough,leaf,per,det,wood={},**k):
            o.shape(st,l); keep=pick(sh,n); w,b=Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**{**dict(dark=.62,col=PALE),**wood}); w.out('wood','bark',smooth=180); foliage(b,sh,keep,leaf,per,'hern',sd,detail=det,**{**dict(el=(-.12,.80),droop=.20,bend=(.04,.20),fold=(.04,.10),stalk=.30,jit=.18,young=.93,dark=(.86,.34),tint=(.97,1.06,.85),second=.15,soft=1.2,lean=.35),**k}); b.out('leaves','hau',smooth=180); return keep
        keep=level('near',N,(40,18),(11,9),5,.074,8,(8,8,6),dict(twig=1,disp=lambda g:barkskin(.010,1.4,.38),ring=.08),wide=.80,size=(1,.62),old=.007,back=.42,heart=(.9,1.15),filler=4,petiole=.0017,into=.24); fr=Bag(); cups(fr,sh,keep,np.random.default_rng(sd),10); fr.out('fruit','petal',smooth=180)
        level('mid',N*8//10,(15,8),(5,5),3,.085,6,(3,3,2),dict(twig=False,ring=.14,col=PALE*.9),wide=.84,size=(1,.72),old=.01,back=.42,fresh=.06,heart=(1,1.1),filler=3); fr=Bag(); cups(fr,sh,pick(sh,N),np.random.default_rng(sd),10); fr.out('fruit','petal',smooth=180)
        level('far',N*88//100,(0,4),(3,3),3,.086,5,(1,1,1),dict(twig=False,ring=.2,mini=9,weld=0,col=PALE*.9),wide=.90,size=(1,.9),old=0,young=2,back=.3,heart=(1,1.2),filler=1,dark=(.95,.38),plain=True,fresh=.18,droop=.04,el=(.0,.85),bend=(.02,.12))
        o.shape(st,'shadow'); keep=pick(sh,110); w,b=Bag(),Bag(); t.wood(w,keep,(0,3),(2,3),3,twig=False,mini=9,weld=0); foliage(b,sh,keep,.15,1,'hern',sd,wide=1.,detail=(2,2,2),el=(.1,.1),old=0,back=.4,heart=(1,1.2),filler=2); w.add(np.concatenate(b.v),np.concatenate(b.f),np.concatenate(b.uv)); w.out('cast','bark')
        settle(o,st,S['box'],tp[2],ft[2],tp)
