import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Nine billets stood round the pot, their heads together; thinner branches and dry fronds stuffed between them. It has been burning a while: black below, brown above, white ash where the fire has eaten.
def logs():
    r=np.random.default_rng(14); L=[]
    for k in range(9):
        a=-k/9*6.283+r.uniform(-.06,.06); u=V(math.cos(a),math.sin(a),0); s=V(-u[1],u[0],0); foot=.315+r.uniform(-.012,.012); head=[.072,.112,.080,.118,.070,.106,.076,.114,.084][k]; top=[.575,.50,.585,.46,.56,.52,.590,.47,.54][k]; tw=r.uniform(-.055,.055)
        L.append((u*foot+[0,0,-.02],u*head+s*tw+[0,0,top],[.046,.039,.048,.036,.043,.040,.047,.037,.044][k],a))
    return L
def room(P):
    """keeps the middle free: a pot stands there"""
    d=np.hypot(P[:,0],P[:,1]); k=np.maximum(1,.199/np.maximum(d,1e-6)); k=np.where(P[:,2]<.35,k,1); return P*np.column_stack([k,k,np.ones(len(P))])
def burnt(p):
    n,m=NZ(p,9.),NZ(p,30.,4.); d=np.hypot(p[:,0],p[:,1]); return S(p[:,2]+.10*n+.035*m+.55*np.maximum(0,d-.23),.40,.16)
def ashen(ob):
    """a skin of white ash on the burnt parts, in flakes"""
    q=ob.data.attributes['Col']; N=len(ob.data.vertices); c=np.empty(N*4,np.float32); q.data.foreach_get('color',c); c=c.reshape(-1,4); p=np.array([v.co[:] for v in ob.data.vertices]); k=(burnt(p)*S(NZ(p,24.,8.)+.5*NZ(p,60.,2.)+.5*S(p[:,2],.2,.0),.25,.6)*.8)[:,None]; c[:,:3]=c[:,:3]*(1-k)+np.array([.95,1.0,1.12])*k; q.data.foreach_set('color',c.ravel())
def build(o):
    for l in('near','mid','far','shadow'):
        o.shape('heap',l); g={'near':(9,9),'mid':(5,4),'far':(3,2),'shadow':(3,2)}[l]
        for i,(a,b,r,th) in enumerate(logs()):
            m=(a+b)/2+V(-math.sin(th),math.cos(th),0)*[.010,-.012,.008][i%3]+V(math.cos(th),math.sin(th),0)*.032; ob=stick(f'log{i}_{l}',[a,m,b] if g[1]>2 else [a,b],np.array([1.08,1.,.94] if g[1]>2 else [1.08,.94])*r*(1.12 if l=='far' else 1),seed=i+70,seg=g[0],n=g[1],m='bark',col=np.array([.88,.82,.74])*[1,.85,1.12,.95][i%4],ends=(1.0,.92,.82),knots=2,rough=.13,uv=(.20,.42),char=burnt,slant=.22)
            for q in ob: ashen(q)
        if l=='far': t=np.arange(6)/6*6.283; P=np.vstack([np.column_stack([.20*np.cos(t),.20*np.sin(t),0*t]),[[0,0,.43]]]); add('dark_far',P,np.array([(j,(j+1)%6,6) for j in range(6)]),'bark',uv=P[:,:2],col=np.full((7,3),.07),smooth=180)   # the dark between them
        if l in('far','shadow'): continue
        r=np.random.default_rng(3)
        for i in range(11 if l=='near' else 5):   # branches between the billets
            a=-(i+.5)/ (11 if l=='near' else 5)*6.283+r.uniform(-.1,.1); u=V(math.cos(a),math.sin(a),0); s=V(-u[1],u[0],0); t=r.uniform(-.16,.16); h=r.uniform(.34,.60); p0=u*r.uniform(.30,.345)+[0,0,.0]; p1=u*.155*r.uniform(.7,1.3)+s*t*.6+[0,0,h]; q=r.uniform(.009,.017)
            ob=stick(f'br{i}_{l}',[p0,(p0+p1)/2+s*r.uniform(-.03,.03)+u*.030,p1],[q,q*.9,q*.55],seed=i+90,seg=5 if l=='near' else 4,n=5 if l=='near' else 2,m='bark',col=np.array([1.3,1.2,1.05])*r.uniform(.8,1.15),knots=1,rough=.15,uv=(.10,.3),char=burnt)
        b=Bag(); n=66 if l=='near' else 14
        for i in range(n):   # dry fronds pushed in for the quick flame, the last of them unburnt
            a=r.uniform(0,6.283); u=V(math.cos(a),math.sin(a),0); s=V(-u[1],u[0],0); L_=r.uniform(.16,.30); w=r.uniform(.006,.012)*(1 if l=='near' else 1.8); p0=u*r.uniform(.22,.30)+[0,0,r.uniform(.0,.15)]; p0*=[1-.55*p0[2],1-.55*p0[2],1]; d=unit(-u*r.uniform(-.15,.5)+s*r.uniform(-1.,1.)+[0,0,r.uniform(.25,1.0)]); e=unit(np.cross(d,u)); P=room(np.array([p0-e*w,p0+e*w,p0+d*L_*.55-e*w*.9+[0,0,.004],p0+d*L_*.55+e*w*.9+[0,0,.004],p0+d*L_+u*.012+[0,0,-.008]])); c=np.array([1.05,.92,.66])*r.uniform(.7,1.15)*(1-.8*burnt(P)[:,None]); v=r.random(2); b.add(P,np.array([(0,1,3),(0,3,2),(2,3,4)]),np.array([[0,0],[.03,0],[0,.55],[.03,.55],[.015,1]])*[1,L_*1.4]+v,c)
        b.out('frond_'+l,'thatch',smooth=60)
    o.fit('heap',('near','mid')); tuck(o,'heap',most=.03)
