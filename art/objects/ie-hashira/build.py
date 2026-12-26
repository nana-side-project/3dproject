import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from wood import *
# Peeled logs set in the ground: the buried foot charred black, damp and sand-stained just above it, the head rubbed round. No two alike.
TONE=(.50,.64,.90)
def look(P):
    def f(t,q):
        h=q[2]; k=np.clip((.05+.05*nz(q[0]*9,q[1]*9,P.seed)-h)/.09,0,1); d=np.clip((.55-h)/.55,0,1); return (np.array([1,1,1])*(1-.30*d**2))*(1-k)+np.array([.10,.09,.085])*k
    return f
def build(o):
    for i,s in enumerate(o.states):
        P=Pole('house',i,bend=.008); M=inv('house',i); tone=np.array(TONE)*(1+.07*nz(i*3.1,1,1))
        o.shape(s,'near'); hewn(P,M,s,14,13,tone,knots=3,shade=look(P)); same(o,s,P,M)
        o.shape(s,'mid'); hewn(P,M,s+'m',8,6,tone,knots=0,shade=look(P)); o.shape(s,'far'); stub(P,M,s+'f',5,tone,n=3); o.shape(s,'shadow'); stub(P,M,s+'s',5,tone,.93); o.fit(s)
