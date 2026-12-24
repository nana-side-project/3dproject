import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from wood import *
# Rafters: from the eaves over plate or tie up to the ridge, tied to both. The thatch lies on them, so no rope rises more than a finger above.
TONE=(.68,.82,1.0)
plate=[Pole('house',6+i) for i in range(2)]; tie=[Pole('house',8+i) for i in range(3)]; ridge=[Pole('house',11,k,bend=.004) for k in range(3)]
def build(o):
    for i,s in enumerate(o.states):
        P=Pole('house',16+i,bend=.007); M=inv('house',16+i); tone=np.array(TONE)*(1+.10*nz(i*2.9,2,5)); low=tie[0 if P.a[1]>.1 else 2] if i not in(4,5) else plate[i-4]; at=P.at(P.near([P.a[0]*1.35/1.85,P.a[1]*1.8/2.3 if i not in(4,5) else 0,2.1])); king=ridge[1 if P.b[1]>.1 else 2]
        top=P.at(1-.075/P.L); r=.0085
        for l in('near','mid'):
            o.shape(s,l); hewn(P,M,s+l,*((8,6) if l=='near' else (6,3)),tone,knots=2 if l=='near' else 0,plumb=True,shade=lambda t,p:1-.45*max(0,1-t*P.L/.12))
            if l=='near': same(o,s,P,M)
            cross(s+l+'p',P,low,M,at=at,r=r,seed=i,lod=l,turns=1.6); cross(s+l+'r',P,ridge[0],M,at=top,r=r,seed=i+8,lod=l,turns=1.35,tail=.05)
        o.shape(s,'far'); stub(P,M,s+'f',5,tone); o.shape(s,'shadow'); stub(P,M,s+'s0',5,tone,.9); o.fit(s)
        for q in o.meshes(s,'shadow'): bpy.data.objects.remove(q)
        o.shape(s,'shadow'); stub(P,M,s+'s',5,tone,.9,t0=.14/P.L)   # short of the foot, or it throws a streak on the wall from under the thatch
