import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+"/../_house")
from parts import *
# A stake of the hut's fence: pointed with four strokes of an axe and charred, its head bruised by the mallet.
def build(o):
    for i,s in enumerate(o.states): one(o,s,i)
def one(o,s,i_):
    P=Pole('hut',18+i_,bend=.005+.002*i_); M=inv('hut',18+i_); tone=np.array([.64,.77,.95])*(1,.92,1.06)[i_]; T0=.062   # the sand stands at .071
    # (today's stake is thicker at the foot, as if it stood the other way up; the point starts from that thickness)
    def point(name,seg,k=1.):
        rng=np.random.default_rng(4+i_); th=np.arange(seg)/seg*2*math.pi; R=[]
        for t,q in((T0+.002,.915),(T0*.5,.66),(0,.22)):
            a=th; sq=np.maximum(abs(np.cos(a*1.0+.3)),abs(np.sin(a*1.0+.3)))**-1; r=P.rad(t)*k*(q if q>.9 else q*np.minimum(sq,1.25)*.95); R.append(P.at(t)+(P.X*np.cos(a)[:,None]+P.Y*np.sin(a)[:,None])*np.broadcast_to(r,seg)[:,None])
        vs=np.concatenate(R); f=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for i in range(2) for j in range(seg)]+[tuple(range(2*seg,3*seg))]+[tuple(range(seg))[::-1]]; f=[x[::-1] for x in f]; c=np.repeat([.85,.55,.35],seg)[:,None]*tone
        add(name,vs,f,'wood',uv=np.stack([np.repeat([0,.08,.16],seg),np.tile(np.abs(th/math.pi-1)*.3,3)],1),col=c,M=M,smooth=28)
    ch=lambda t,p:1-.25*max(0,1-(t-T0)/.10)
    o.shape(s,'near'); hewn(P,M,'k',12,8,tone,knots=(4,2,3)[i_],t0=T0,shade=ch); point('kp',12)
    o.shape(s,'mid'); hewn(P,M,'km',7,3,tone,knots=0,t0=T0,shade=ch); point('kmp',7)
    o.shape(s,'far'); stub(P,M,'kf',5,tone,t0=T0*.6); 
    o.shape(s,'shadow'); stub(P,M,'ks0',5,tone); o.fit(s)
    for q in o.meshes(s,'shadow'): bpy.data.objects.remove(q)
    o.shape(s,'shadow'); stub(P,M,'ks',5,tone,.93,t0=.01,t1=.985)
