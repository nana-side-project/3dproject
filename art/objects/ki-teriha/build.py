# テリハボク (Calophyllum inophyllum). One short stout trunk with fissured, plated bark; a few heavy limbs rising steeply; a dense, dark, rounded crown of tufts;
# leaves in crosswise pairs, thick, glossy, blunt; loose clusters of white flowers with a yellow heart, round green fruit.
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ki-teriha'))
from grow import *
B=lambda p:np.array([p[0],-p[2],p[1]],float)
V_=dict(
 a=dict(foot=(0,-.0552,0),top=(.0013,.3764,.0034),r=(.0304,.0219),box=(-.506,.489,-.461,.377,1.),seed=11,
   limbs=[(20,.30,40,58,.0165),(95,.27,52,62,.0150),(165,.31,34,56,.0170),(245,.29,45,60,.0155),(310,.25,60,66,.0140)],lead=(200,.34,82,.0165),
   tufts=[((.33,.09,.63),(.17,.16,.12)),((.24,-.20,.70),(.17,.16,.13)),((.05,.24,.70),(.18,.15,.13)),((-.14,.15,.80),(.17,.16,.13)),((-.33,.05,.64),(.18,.17,.13)),((-.22,-.22,.66),(.18,.17,.13)),((.02,-.28,.60),(.16,.15,.11)),((.13,.04,.86),(.19,.18,.14)),((-.06,-.08,.89),(.18,.17,.13)),((.20,.22,.56),(.13,.12,.09))]),
 b=dict(foot=(0,-.0529,0),top=(-.0383,.3502,.0278),r=(.0291,.0209),box=(-.417,.414,-.349,.413,1.),seed=23,
   limbs=[(0,.27,46,60,.0160),(75,.25,50,66,.0145),(140,.26,40,60,.0155),(215,.28,48,58,.0160),(290,.24,58,64,.0140)],lead=(60,.36,84,.0165),
   tufts=[((.25,.02,.64),(.16,.16,.13)),((.15,-.18,.72),(.16,.15,.13)),((.10,.24,.66),(.16,.15,.12)),((-.12,.23,.72),(.16,.15,.13)),((-.27,.06,.62),(.15,.16,.12)),((-.20,-.17,.66),(.17,.15,.13)),((.02,.05,.88),(.18,.17,.13)),((-.10,-.04,.83),(.17,.16,.13)),((.03,-.22,.54),(.13,.11,.09))]))
def _ico():
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=1); r=np.array([v.co[:] for v in b.verts]),np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return r
ICO=_ico()
def blossom(fl,fr,sh,keep,rng,n,m,small=False):
    """flower clusters at shoots on the skin of the crown, and round green fruit hanging a little lower"""
    good=[k for k in keep if sh['dep'][k]>.93 and sh['out'][k][2]>-.35]; K=rng.permutation(good)
    for k in K[:n]:
        o=sh['pos'][k]+sh['axis'][k]*.007; (small or cone(fl,sh['pos'][k]-sh['axis'][k]*.006,sh['pos'][k],o+sh['axis'][k]*.008,.0016,hexv('7f9a48'))); F0=np.array(frame(o,sh['axis'][k]))[:3,:3]
        for i in range(3 if not small else 1):
            a=i*2.1+rng.uniform(0,1); c=o+(F0[:,0]*math.cos(a)+F0[:,1]*math.sin(a))*(.013 if not small else 0)+F0[:,2]*rng.uniform(.004,.016); F=np.array(frame(c,unit(sh['axis'][k]+(c-o)*22)))[:3,:3]; r=.0085 if not small else .014
            for p in range(4): q=p*math.pi/2; e=F[:,0]*math.cos(q)+F[:,1]*math.sin(q); s=np.cross(F[:,2],e); fl.add([c+F[:,2]*.0016,c+e*r*.62-s*r*.36+F[:,2]*.0035,c+e*r+F[:,2]*.0045,c+e*r*.62+s*r*.36+F[:,2]*.0035],[[0,1,2],[0,2,3]],np.zeros((4,2)),[[.95,.62,.08],[.95,.95,.90],[1,1,.97],[.95,.95,.90]])
    for k in K[n:n+m]:
        c=sh['pos'][k]-[0,0,.018]+sh['out'][k]*.012
        for i in range(2): q=c+rng.normal(0,.007,3); fr.add(ICO[0]*.0058+q,ICO[1],np.zeros((12,2)),np.tile(hexv('8fb04e'),(12,1))*rng.uniform(.8,1.05)*(.8+.2*ICO[0][:,2:]))
def build(o):
    for st,S in V_.items():
        ft,tp=B(S['foot']),B(S['top']); ax=unit(tp-ft); r0,r1=S['r']; sd=S['seed']; mid=(ft+tp)/2+[.004,-.003,0]
        az,L,u,r=S['lead']; A=np.array([ft-[0,0,.012],ft+(mid-ft)*.35,mid,tp-(tp-mid)*.25,tp]); C,_=limb(tp,az,L,u,u-6,r,r*.5,.16,sd+9)
        T=[(np.vstack([A,C[1:]]),[r0*1.08,r0,(r0+r1)/2,r1*1.02,r1,*np.linspace(r*1.05,r*.45,len(C)-1)])]
        for i,(az,L,u0,u1,r) in enumerate(S['limbs']): T.append(limb(tp-ax*(.012+.010*(i%3)),az,L,u0,u1,r,r*.52,.13,sd+i))
        sh=crown(S['tufts'],440,sd,deep=.42,lone=.03); sh['pos']=stretch(sh['pos'],[S['box'][0]+.030,S['box'][1]-.030,S['box'][2]+.030,S['box'][3]-.030,.972],.42,tp)
        t=Tree(T,tip=.0021,power=.46,pull=.7,top=tp).join([np.array(c)-[0,0,r[2]*.35] for c,r in S['tufts']],sh); shoot_axis(sh,.45,.16,sd); N=len(sh['pos']); rt=roots(ft,r0,5,sd,2.3,.05,.045,.60)
        skin=lambda g: barkskin(.050 if g==0 else .024,2.3 if g==0 else 1.8)
        Q=leafage(sh,.039,12,sd,'pair',back=1.75,el=(-.05,.90),flat=.7,few=.8,tip=.6)
        def level(l,n,trunk,limb_,bough,cls,big,wood={},**k):
            o.shape(st,l); keep=pick(sh,n); w,b,fl,fr=Bag(),Bag(),Bag(),Bag(); t.wood(w,keep,trunk,limb_,bough,roots=rt,**wood); w.out('wood','bark',smooth=180)
            if l=='near': blossom(fl,fr,sh,keep,np.random.default_rng(sd),22,12); fr.out('fruit','stem',smooth=180)
            if l=='mid': blossom(fl,Bag(),sh,keep,np.random.default_rng(sd),14,0,True)
            fl.out('flowers','petal',smooth=0)
            m=dress(b,Q,o.spec['triangles'][l]-w.tris()-fl.tris()-fr.tris()-4,'calo',.50,cls,big,**{**dict(stalk=.10,tint=(1.10,1.04,.80),dark=(.82,.46),old=.005),**k}); b.out('leaves','calo',smooth=180); print(f'  {l}: {m} of {len(Q["P"])} leaves, wood {w.tris()}')
        level('near',N,(26,20),(8,7),4,((8,.25),(4,.50),(2,.25)),1.,dict(twig=1,disp=skin,ring=.14),cut=(.25,.85,.30))
        level('mid',N*42//100,(12,12),(5,5),3,((2,1.),),1.50,cut=(.2,.5,.3),wood=dict(disp=lambda g: skin(g) if g==0 else None,twig=False,ring=.22,col=(.84,)*3))
        level('far',N*50//100,(4,5),(3,3),3,((1,1.),),2.20,cut=(.1,.3,.3),wood=dict(twig=False,ring=.2,mini=9,weld=0,fat=1.3,col=(.84,)*3),plain=True,old=0)
        o.shape(st,'shadow'); keep=pick(sh,175); w,b=Bag(),Bag(); t.wood(w,keep,(3,4),(2,3),3,twig=False,mini=9,weld=0); dress(b,Q,396-w.tris(),'calo',.95,((1,1.),),2.2,flat_=True); w.add(np.concatenate(b.v),np.concatenate(b.f),np.concatenate(b.uv)); w.out('cast','bark')
        settle(o,st,S['box'],tp[2],ft[2],tp)
