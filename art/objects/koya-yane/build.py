import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# A roof board of the hut: driftwood split and bleached, notched near both ends for the rope that ties it down over a short cleat. The cleat is what it stands on: the island leaves a gap of up to 4 cm over the beam.
XB=.9
def tie(name,x,seed,near):
    y,z=.0725+.007,.0200+.006; bot=-.056; P=[]; T_=2 if near else 1
    for k in range(T_):
        h=x+(k-(T_-1)/2)*.016
        P+=[(h,-y,.0),(h+.002,-y*.93,z),(h+.004,0,z+.001),(h+.006,y*.93,z),(h+.008,y,0),(h+.008,y*.80,-.040),(h+.010,.03,bot),(h+.012,-.03,bot),(h+.014,-y*.80,-.040)]
    P.append((P[-1][0]+.002,-y,.0))
    if near: P+=[(P[-1][0]+.004,-y*.9,z+.004),(P[-1][0]+.02,-y*.55,z+.006),(P[-1][0]+.045,-y*.35,z+.003)]
    rope(name,P,.0075 if near else .010,n=20 if near else 9,seg=3,col=(.88,.92,.98))
def build(o):
    for i,s in enumerate(o.states):
        tone=np.array([.92,.90,.86])*(1,.84)[i]; ct=np.array([.62,.55,.47])
        for l in('near','mid'):
            N_=l=='near'; o.shape(s,l); plank(s+l,2.1,.17,.040,9 if N_ else 3,'drift',tone,Matrix(),11+i*5,live=.11,notch=((-XB,.0125),(XB,.0125)) if N_ else (),k=2 if N_ else 1,uvs=(.8,1.3),r=.013)
            for q in(-1,1):
                tie(f'{s}{l}t{q}',q*XB,q+i,N_); R=Rod(V(q*XB,-.070,-.037),V(q*XB,.070,-.037),.0165,.015,seed=70+q+i*2)
                hewn(R,I4,f'{s}c{q}',6,2,ct,knots=0,m='drift') if N_ else stub(R,I4,f'{s}mc{q}',4,ct,m='drift')
        for l,k in(('far',1.),('shadow',.93)):
            o.shape(s,l); box(s+l,[-1.05,-.083*k,-.02*k],[1.05,.083*k,.0195*k],'drift',tone*.95,uvs=(.8,1.3))
        o.fit(s,('near','mid','far'))
