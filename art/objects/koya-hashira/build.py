import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# The hut's posts: driftwood trunks peeled by hand, the foot charred, the head dressed flat.
def build(o):
    for i,s in enumerate(o.states):
        P=Pole('hut',i,bend=.006); M=inv('hut',i); tone=np.array([.62,.74,.92])*(1,.90)[i]; char=lambda t,p: 1-.62*max(0,1-t/.13)
        o.shape(s,'near'); hewn(P,M,s,13,11,tone,knots=5,shade=char); same(o,s,P,M)
        o.shape(s,'mid'); hewn(P,M,s+'m',8,5,tone,knots=1,shade=char)
        o.shape(s,'far'); stub(P,M,s+'f',6,tone); o.shape(s,'shadow'); stub(P,M,s+'s',5,tone,.95); o.fit(s); tuck(o,s)
