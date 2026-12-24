# ガジュマル (Ficus microcarpa). A short trunk fused out of many strands, fluted and buttressed; heavy limbs that run out level and wide; from them hang beards of
# rusty aerial roots, and those that reached the ground have grown into pillars; a very broad, dense, dark umbrella of small, glossy, blunt leaves; tiny figs.
# The fused trunk: the strands are not drawn as tubes (they would lie in the trunk's own skin and flicker) but given as caps, so that the one trunk skin swells over them.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
V_=dict(
 a=dict(foot=-.05984,box=(-.74945,.75989,-.87579,.73443,1.),seed=3,top=(.012,-.010,.335),lead=(75,.40,62,46,.021),
   limbs=[(8,.58,30,16,.0225),(62,.50,40,20,.0190),(128,.55,28,18,.0215),(186,.56,34,14,.0225),(243,.52,38,20,.0200),(290,.62,26,18,.0225)],
   pillars=[(0,.62,.02,.03,.0110),(2,.50,-.03,.0,.0085),(3,.66,.03,-.02,.0120),(5,.58,.0,.03,.0105),(5,.80,.03,.0,.0070),(1,.66,.0,.02,.0065)],
   tufts=[((.56,.06,.60),(.20,.19,.10)),((.42,.38,.64),(.19,.18,.10)),((.08,.54,.63),(.20,.18,.10)),((-.32,.46,.61),(.19,.18,.10)),((-.56,.12,.63),(.19,.20,.10)),((-.52,-.24,.60),(.19,.18,.10)),((-.26,-.56,.63),(.19,.19,.10)),((.13,-.68,.60),(.20,.19,.10)),((.47,-.36,.63),(.20,.19,.10)),
     ((.28,.10,.80),(.21,.20,.11)),((.0,.32,.79),(.20,.18,.11)),((-.29,.04,.81),(.20,.20,.11)),((-.10,-.32,.80),(.21,.20,.11)),((.22,-.26,.79),(.19,.19,.11)),((.02,.0,.90),(.22,.21,.11))]),
 b=dict(foot=-.06476,box=(-.86724,.76065,-.8971,.78924,1.),seed=14,top=(-.014,.008,.318),lead=(300,.40,58,48,.021),
   limbs=[(30,.56,34,16,.0215),(88,.55,28,20,.0205),(150,.60,26,16,.0225),(200,.62,34,14,.0225),(262,.58,30,18,.0220),(335,.52,38,18,.0195)],
   pillars=[(2,.56,.02,.0,.0120),(3,.72,.0,-.03,.0105),(3,.48,-.02,.02,.0075),(4,.64,.03,.0,.0115),(0,.60,.0,.03,.0095),(1,.70,.02,.0,.0070)],
   tufts=[((.54,.18,.62),(.20,.19,.10)),((.30,.50,.60),(.19,.18,.10)),((-.10,.58,.64),(.20,.18,.10)),((-.48,.42,.60),(.19,.18,.10)),((-.66,.04,.62),(.19,.20,.10)),((-.58,-.32,.59),(.19,.18,.10)),((-.22,-.66,.62),(.20,.19,.10)),((.20,-.62,.61),(.20,.19,.10)),((.52,-.24,.60),(.19,.19,.10)),
     ((.24,.22,.79),(.20,.20,.11)),((-.14,.30,.80),(.20,.19,.11)),((-.38,-.04,.79),(.21,.20,.11)),((-.20,-.34,.80),(.20,.20,.11)),((.18,-.22,.81),(.21,.20,.11)),((-.06,.0,.90),(.22,.21,.11))]))
def strands(base,top,n,seed,r,off0,off1,flare,foot):
    """caps: n strands winding up the trunk from a spread foot; group numbers keep each strand whole and let them weld to one another"""
    rng=np.random.default_rng(seed); out=[]
    for i in range(n):
        a=i/n*6.283+rng.uniform(-.25,.25); tw=rng.uniform(.25,.8)*(1 if i%4 else -1); q=r*rng.uniform(.8,1.25); fl=flare*rng.uniform(.7,1.25); P=[]
        for t in np.linspace(0,1,9): o=off1+(off0-off1)*(1-t)**1.4+fl*max(0,1-t/.22)**2; an=a+tw*t; c=base+(top-base)*t; P.append([c[0]+math.cos(an)*o,c[1]+math.sin(an)*o,c[2]])
        for j in range(8): out.append((np.array(P[j]),np.array(P[j+1]),q*(1.15-.03*j),q*(1.12-.03*j),i))
    return out
def flute(w,n,sg):
    """the furrows between the strands are darker than their backs"""
    v=w.v[0].reshape(n,sg+1,3); r=np.linalg.norm(v-v[:,:-1].mean(1,keepdims=True),axis=2); q=r/r.mean(1,keepdims=True); w.c[0]=w.c[0]*np.clip(1+(q-1)*2.6,.42,1.14).reshape(-1,1)
def beards(bag,T,rng,n,per,col,tris=True,wide=1.):
    """free ends: bunches of thin roots under the limbs, of uneven length, longest in the middle of a bunch"""
    for i in range(n):
        P,r=T[1+int(rng.integers(0,6))]; C=catmull(P,40); k=int(rng.uniform(.18,.80)*39); c=C[k]; d=unit(C[k+1]-C[k])
        L0=rng.uniform(.07,.21)
        for j in range(per):
            s=(j-(per-1)/2)/max(1,per); a=c+d*s*.075+[0,0,-.007]+rng.normal(0,.0035,3); L=L0*(1-1.1*abs(s))*rng.uniform(.65,1.1); b=a+[rng.normal(0,.010),rng.normal(0,.010),-L]; cone(bag,a,(a+b)/2+rng.normal(0,.006,3)*[1,1,0],b,.0021*rng.uniform(.8,1.3)*wide,np.asarray(col)*rng.uniform(.8,1.1),bend=tris and j%2==0)
OCT=(np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],float),np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]]))
def figs(fr,sh,keep,rng,n):
    K=rng.permutation([k for k in keep if sh['dep'][k]>.92])[:n]
    for k in K:
        for i in range(2): c=sh['pos'][k]-sh['axis'][k]*.010+rng.normal(0,.010,3); col=hexv(rng.choice(['b8463c','d8a24a','c9803f'])); fr.add(OCT[0]*.0052+c,OCT[1],np.zeros((6,2)),col*(.85+.15*OCT[0][:,2:]))
GREY=np.array([1.00,1.23,1.56]); RUST=np.array([1.15,1.02,.92])
def build(o):
    for st,S in V_.items():
        sd=S['seed']; rng=np.random.default_rng(sd); ft=np.array([0,0,S['foot']]); tp=np.array(S['top']); az,L,u0,u1,r=S['lead']
        C,_=limb(tp,az,L,u0,u1,r,r*.4,.14,sd+9); mid=(ft+tp)/2; T=[(np.vstack([ft-[0,0,.012],ft+(mid-ft)*.4,mid,tp-(tp-mid)*.45,tp,C[1:]]),[.042,.034,.029,.028,.028,*np.linspace(r,r*.4,len(C)-1)])]
        for i,(az,L,u0,u1,r) in enumerate(S['limbs']): a=tp-[0,0,.012+.016*(i%3)]; T.append(limb(a,az,L,u0,u1,r,r*.26,.15,sd+i,7))
        nl=len(T)
        for i,t,dx,dy,r in S['pillars']:   # a pillar leaves the limb's under side, comes down nearly plumb, a little swollen at the foot
            a=catmull(T[1+i][0],41)[int(t*40)]; w=rng.normal(0,.007,(2,2)); T.append((np.array([a+[0,0,.002],[a[0]+dx*.3+w[0,0],a[1]+dy*.3+w[0,1],a[2]*.68],[a[0]+dx*.7+w[1,0],a[1]+dy*.7+w[1,1],a[2]*.32],[a[0]+dx,a[1]+dy,.02],[a[0]+dx*1.1,a[1]+dy*1.1,-.11]]),[r*.80,r*.72,r*.80,r*1.15,r*1.7]))
        for i in range(3):   # roots that run down beside the trunk, not yet grown in
            q,P=[(0,.13),(2,.15),(4,.12)][i]; a=catmull(T[1+q][0],41)[int(P*40)+3]; h=unit(np.array([a[0],a[1],0])-[tp[0],tp[1],0]); f=h*rng.uniform(.105,.125); T.append((np.array([a,[*(a[:2]*.95),a[2]*.6],[*f[:2]*.95,.10],[*f[:2]*1.1,-.11]]),[.0068,.0058,.0066,.0110]))
        b=S['box']; e=.034; sh=crown(S['tufts'],445,sd,deep=.35,low=-.30,cover=.82,lone=.03); sh['pos']=stretch(sh['pos'],[b[0]+e,b[1]-e,b[2]+e,b[3]-e,.972],.42,tp)
        t=Tree(T,tip=.0019,power=.45,pull=.55,top=tp,closed=range(nl,len(T)),wander=.03).join([np.array(c)-[0,0,r[2]*.5] for c,r in S['tufts']],sh); shoot_axis(sh,.55,.2,sd); N=len(sh['pos']); rt=strands(ft,tp-[0,0,.02],6,sd,.0175,.045,.030,.060,ft)
        def level(l,n,trunk,limb_,bough,leaf,per,det,hang,wood={},**k):
            o.shape(st,l); keep=pick(sh,n); w,b=Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**{**dict(dark=.60,col=GREY,weld=.003),**wood}); flute(w,*trunk) if l in('near','mid') else None; beards(w,T[:nl],np.random.default_rng(sd+50),*hang[:2],RUST*hang[2],*hang[3:]); w.out('wood','bark',smooth=180)
            foliage(b,sh,keep,leaf,per,'fig',sd,detail=det,**{**dict(el=(-.05,1.0),droop=.10,bend=(.04,.18),fold=(.05,.12),stalk=.14,jit=.35,young=.9,dark=(.74,.34),tint=(.92,1.0,.98),second=.35,soft=1.5,lean=.34),**k}); b.out('leaves','calo',smooth=180); return keep
        keep=level('near',N,(30,28),(9,6),4,.053,7,(4,3,3),(16,7,.85),dict(twig=1,disp=lambda g:barkskin(.012 if g==0 else .008,1.5,.38),ring=.115),plain='fine',wide=.62,size=(1,.62),old=.012,back=.9,heart=(.55,1.5),filler=3); fr=Bag(); figs(fr,sh,keep,np.random.default_rng(sd),13); fr.out('figs','petal',smooth=180)
        level('mid',N*66//100,(8,12),(5,5),3,.068,4,(2,2,2),(16,4,.75,False,1.5),dict(twig=False,ring=.2,col=GREY*.88),wide=.66,plain='fine',size=(1,.7),old=.008,fresh=.08,heart=(.8,1.4))
        level('far',N*56//100,(3,6),(3,3),3,.082,3,(1,1,1),(6,2,.7,False,2.6),dict(twig=False,ring=.2,mini=9,weld=0,fat=1.9,col=GREY*.88),wide=.76,size=(1,.9),old=0,young=2,el=(.0,.5),heart=(1,1.4),filler=1,back=.4,dark=(.92,.36),plain=True,fresh=.14)
        o.shape(st,'shadow'); keep=pick(sh,140); w,b=Bag(),Bag(); t.wood(w,keep,(3,3),(2,3),3,twig=False,mini=9,weld=0); foliage(b,sh,keep,.150,1,'fig',sd,wide=.9,detail=(2,2,2),el=(.2,.2),old=0,back=.4,heart=(1,1.2),filler=2); w.add(np.concatenate(b.v),np.concatenate(b.f),np.concatenate(b.uv)); w.out('cast','bark')
        settle(o,st,S['box'],.40,ft[2],tp)
