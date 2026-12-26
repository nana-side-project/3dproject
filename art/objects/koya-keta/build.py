import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# The hut's beams, each tied to the two posts it lies against.
post=[Pole('hut',i) for i in range(4)]
def build(o):
    for i,s in enumerate(o.states):
        P=Pole('hut',4+i,bend=.006); M=inv('hut',4+i); tone=np.array([.66,.80,.98])*(1,.90)[i]; J=[post[0],post[1]] if i==0 else [post[1],post[2]]
        for l in('near','mid'):
            N_=l=='near'; o.shape(s,l); hewn(P,M,s+l,*((9,6) if N_ else (6,3)),tone,knots=2 if N_ else 0)
            if N_: same(o,s,P,M)
            for q,p in enumerate(J): cross(f'{s}{l}t{q}',P,p,M,seed=i*3+q,lod=l,turns=1.7,r=.009,tail=.05)
        o.shape(s,'far'); stub(P,M,s+'f',5,tone); o.shape(s,'shadow'); stub(P,M,s+'s',5,tone,.93); o.fit(s)
