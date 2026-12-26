import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from wood import *
# Corner braces: from the post up to the wall plate, tied to both.
TONE=(.66,.80,1.0)
post=[Pole('house',i,bend=.008) for i in range(6)]; plate=[Pole('house',6+i) for i in range(2)]
def build(o):
    for i,s in enumerate(o.states):
        P=Pole('house',12+i); M=inv('house',12+i); tone=np.array(TONE)*(1+.10*nz(i*2.3,7,1)); p=min(post,key=lambda q:np.linalg.norm(q.a[:2]-P.a[:2])); w=plate[0 if P.a[0]<0 else 1]; up=np.array([0,0,1.]); al=unit((P.b-P.a)*[0,1,0])
        c1=p.at(p.near(P.a+up*.125)); c2=w.at(w.near(P.b-al*.115)); X=dict(near=dict(n=12,seg=3),mid=dict(n=6,seg=3))
        o.shape(s,'near'); hewn(P,M,s,9,6,tone,knots=2); same(o,s,P,M)
        loops(s+'a',c1,up,(p,P),M,r=.010,turns=3.2,seed=i,**X['near']); loops(s+'b',c2,al,(w,P),M,r=.010,turns=3.2,seed=i+5,start=2.,**X['near'])
        o.shape(s,'mid'); hewn(P,M,s+'m',6,3,tone,knots=0); loops(s+'am',c1,up,(p,P),M,r=.013,turns=2,seed=i,tail=0,**X['mid']); loops(s+'bm',c2,al,(w,P),M,r=.013,turns=2,seed=i+5,tail=0,**X['mid'])
        o.shape(s,'far'); stub(P,M,s+'f',4,tone); o.shape(s,'shadow'); stub(P,M,s+'s',4,tone,.93); o.fit(s)
