import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from wood import *
# Wall plates, ties and the ridge. The posts' heads go through the plates; ties lie across plates and posts; rope goes round each crossing.
TONE=(.60,.74,1.0)
post=[Pole('house',i,bend=.008) for i in range(6)]; plate=[Pole('house',6+i) for i in range(2)]; tie=[Pole('house',8+i) for i in range(3)]
def build(o):
    for i,s in enumerate(o.states[:5]):
        P=(plate+tie)[i]; M=inv('house',6+i); tone=np.array(TONE)*(1+.08*nz(i*2.7,4,1)); j=[post[i*3+q] for q in range(3)] if i<2 else [plate[0],plate[1]]
        o.shape(s,'near'); hewn(P,M,s,10,9,tone,knots=3); same(o,s,P,M)
        for q,p in enumerate(j): cross(f'{s}t{q}',P,p,M,seed=i*5+q,turns=1.6)
        o.shape(s,'mid'); hewn(P,M,s+'m',7,4,tone,knots=0); [cross(f'{s}tm{q}',P,p,M,seed=i*5+q,lod='mid') for q,p in enumerate(j)]
        o.shape(s,'far'); stub(P,M,s+'f',5,tone)   # no rope: from there it cannot be seen, and it would darken the pole's only points
        o.shape(s,'shadow'); stub(P,M,s+'s',5,tone,.93); o.fit(s)
    s='ridge'; R=[Pole('house',11,k,bend=.004) for k in range(3)]; M=inv('house',11)
    B=Pole('house',11,0,bend=.004); B.a,B.b=V(0,.494,2.238),V(0,-.4896,2.238); B.L=float(np.linalg.norm(B.b-B.a)); B.ax=unit(B.b-B.a); B.ra,B.rb=.044,.041; B.seed=91; F_=np.array(frame((0,0,0),B.ax))[:3,:3]; B.X,B.Y=F_[:,0],F_[:,1]   # the short beam the king posts stand on
    A=R+[B]; tone=np.array(TONE)
    o.shape(s,'near')
    for k,P in enumerate(A): hewn(P,M,f'r{k}',7,4,tone*(1,.86,.9,.94)[k],knots=0)
    for k in(1,2): cross(f'rt{k}',R[0],R[k],M,seed=k,turns=1.4,at=R[k].b-[0,0,.0]); cross(f'rb{k}',B,R[k],M,seed=k+4,turns=1.4)
    cross('rm',B,tie[1],M,seed=9,turns=1.4)
    o.shape(s,'mid')
    for k,P in enumerate(A): stub(P,M,f'rm{k}',6,tone*(1,.86,.9,.94)[k])
    for k in(1,2): cross(f'rtm{k}',R[0],R[k],M,seed=k,lod='mid',at=R[k].b-[0,0,.0])
    cross('rmm',B,tie[1],M,seed=9,lod='mid')
    o.shape(s,'far'); [stub(P,M,f'rf{k}',4,tone) for k,P in enumerate(A)]; o.shape(s,'shadow'); [stub(P,M,f'rs{k}',3,tone,.9) for k,P in enumerate(A)]; o.fit(s)
