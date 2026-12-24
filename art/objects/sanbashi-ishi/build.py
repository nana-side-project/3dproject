import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Squat broken blocks, set flat; a hollow knocked in the top for the post. The sea has greened the foot and left a pale band above.
def build(o):
    for s,seed,size,k in(('a',41,(.262,.250,.245),11),('b',46,(.250,.262,.240),13)):
        p,F,c=boulder(seed,size,facets=k,tone=(.74,.73,.70),stain=.7)
        r=np.hypot(p[:,0],p[:,1]); up=p[:,2]>.05; top=.190+.018*NZ(p,7.,seed); p[:,2]=np.where(up&(p[:,2]>top),top+.25*(p[:,2]-top),p[:,2]); d=S(r,.110,.070)*up; p[:,2]=p[:,2]*(1-d)+np.minimum(p[:,2],.130+.012*NZ(p,16.))*d
        n,m=NZ(p,9.,seed),NZ(p,26.,2.); z=p[:,2]+.030*n+.012*m; wet=S(z,.05,-.04)[:,None]; band=(S(z,.03,.08)*S(z,.15,.10))[:,None]
        c=c*(1-wet)+c*np.array([.46,.56,.34])*wet; c=c*(1+.25*band)*(1-.35*d)[:,None]
        blocks(o,s,p,F,c); o.fit(s,('near','mid')); tuck(o,s,most=.02)
