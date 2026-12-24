import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Cut a few days ago and tied: green still at the nodes of some, straw on others; thick end and thin end laid by turns.
COL=[(.72,.92,.52),(.95,.98,.70),(.62,.84,.44),(1.02,1.0,.78),(.80,.95,.56),(.90,.96,.62)]
LAY=dict(yard=(1.1,[(-.079,.0405),(.000,.0390),(.079,.0405),(-.076,.1095),(.003,.1085),(.077,.1100)],(-.62,.66)),store=(.8,[(-.080,.0400),(-.031,.1000),(.020,.0400),(.069,.0995)],(-.47,.44)))   # half length, (y, z) of each pole, where it is tied
def bundle(o,st,l):
    H,L,T=LAY[st]; rng=np.random.default_rng(len(L)); o.shape(st,l); seg,nd={'near':(9 if st=='yard' else 12,2),'mid':(6,1),'far':(3,0),'shadow':(3,0)}[l]
    for i,(y,z) in enumerate(L):
        a,b=[H-q for q in rng.uniform(.0,.075,2)]; a,b=(H,b) if i==1 else (a,H) if i==2 else (a,b); d=1 if i%2 else -1; bow=rng.uniform(-.006,.006,2)*(.6 if z<.06 else 1.); m=V(0,y+bow[0],z+abs(bow[1])*(z>.06)); big,sml=.0355,.0305
        P=[V(-d*a,y,z),m,V(d*b,y+.3*bow[0],z)] if l in('near','mid') else [V(-d*a,y,z),V(d*b,y,z)]; bam(f'p{i}_{l}',P,big*(1.12 if seg==3 else 1),seed=i*3+len(L),seg=seg+(2 if st=='yard' and z>.06 and l=='near' else 0),gap=.47 if st=='yard' else .36,nodes=nd if l!='near' or st!='yard' or z>.06 else 1,col=COL[i],r1=sml*(1.12 if seg==3 else 1),cut='open' if l=='near' else 'flat')
    if l in('near','mid'):
        for q,x in enumerate(T): tieround(f'tie{q}_{l}',L,.034,(0,1,0),(0,0,1),(x,0,0),r=.0048 if l=='near' else .008,turns=2 if l=='near' else 1,per=10 if l=='near' else 8,seg=4 if l=='near' else 3,seed=q+1)
def build(o):
    for l in('near','mid','far','shadow'):
        for st in LAY: bundle(o,st,l)
    for st in LAY: o.fit(st,('near','mid')); tuck(o,st,most=.01)
