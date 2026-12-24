"""isoginchaku: a magnificent anemone: a smooth folded column in one strong colour, and a crown of blunt, soft tentacles, close together, bending over one another as the water leaves them. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('tentacle',rough=.42,spec=.6,trans=.22); mats.extra('column',rough=.55,spec=.5)
#           column, root of a tentacle, its middle, its end
COL={'whole':([.72,.05,.30],[.20,.11,.05],[.50,.30,.09],[.90,.62,.25]),'whole-green':([.34,.26,.40],[.12,.14,.05],[.36,.45,.17],[.74,.84,.48]),'whole-red':([.66,.10,.06],[.21,.13,.06],[.60,.44,.22],[.96,.84,.58])}
N_=96
def crown():
    rng=np.random.default_rng(12); T=[]
    for i in range(N_):
        q=(i+.5)/N_; r=.012+.220*math.sqrt(q); a=i*2.39996+rng.normal(0,.10); T.append(dict(q=q,r=r,a=a,L=rng.uniform(.80,1.12),w=rng.uniform(.88,1.15),turn=rng.normal(0,.55),lean=rng.normal(0,.06,2),c=rng.uniform(.88,1.10),k=rng.uniform(.5,1.4),ph=rng.uniform(0,1.6)))
    return T
LIM=np.array([.30,.28,.341,.401,.438,.468])*.955; HT=.398
def tent(p,n):
    """the middle line of one tentacle: up and outward, in a slack S, the end nodding over; all lean a little one way, as if a slow swell went through. It bends out only as far as today's crown reaches at that height"""
    a=p['a']; o_=np.array([math.cos(a),math.sin(a),0]); s_=np.array([-math.sin(a),math.cos(a),0]); q=p['q']; b=o_*p['r']+[0,0,.092+.030*(1-q)]; L=(.265+.02*q)*p['L']
    for k in range(40):
        m=13; t=np.linspace(0,1,m); th=(.03+.80*q**1.15)*(1-k*.022)+(.55*p['k']+.35*q)*(1-k*.024)*t**1.8-.30*np.sin(t*5.2+p['ph'])*t*(1-.4*t); w=np.full(m,1/(m-1)); w[0]=0; R=np.cumsum(np.sin(th)*w)*L; Z=np.cumsum(np.cos(th)*w)*L
        C=b+np.outer(R,o_)+np.outer(Z,[0,0,1.])+np.outer(np.sin(t*2.6)*L*.32*p['turn']+t**2*L*.35*p['turn'],s_)+np.outer(t**2*L,np.array([.035,-.03,0])+np.append(p['lean'],0))
        lim=np.interp(C[:,2]/HT*6-.5,np.arange(6),LIM); 
        if (np.hypot(C[:,0],C[:,1]*1.07)+.012<lim).all() and C[:,2].max()<HT-.018: break
        if C[:,2].max()>=HT-.018: L*=.965
    u=np.array({5:[0,.30,.60,.88,1],3:[0,.55,1]}.get(n,np.linspace(0,1,n))); i=u*(m-1); return np.stack([np.interp(i,np.arange(m),C[:,j]) for j in range(3)],1),u
def anem(st,lod):
    col,root,mid_,end=map(np.array,COL[st]); s=Soup(); g=Soup(); K=crown(); V=.0
    if lod=='far':   # from afar the crown is one ragged cup
        A=lambda n,o=0:(np.arange(n)+o)*2*np.pi/n; R=[(7,.225,0,0,col*.5),(7,.240,.080,0,col*.7),(14,.325,.27,.115,mid_*.75),(5,.20,.330,0,mid_*.8)]; V=[];C_=[];at=[];n0=0
        for n,r,z,j,c in R: a=A(n); w=np.where(np.arange(n)%2,1,-.6)*j*np.random.default_rng(3).uniform(.7,1.2,n); V.append(np.stack([np.cos(a)*(r+w),np.sin(a)*(r+w),z+w*.8],1)); C_.append(np.tile(c,(n,1))); at.append(n0); n0+=n
        C_[2][1::2]=end*.95; V.append(np.array([[0,0,.25]])); C_.append(root[None]*1.6); F=[]
        for i in range(3): F+=zip_([(at[i+1]+k,q) for k,q in enumerate(A(R[i+1][0]))],[(at[i]+k,q) for k,q in enumerate(A(R[i][0]))]) if i<2 else zip_([(at[3]+k,q) for k,q in enumerate(A(5))],[(at[2]+k,q) for k,q in enumerate(A(14))])
        F+=[(at[3]+k,at[3]+(k+1)%5,n0) for k in range(5)]; F=np.array(F); V=np.concatenate(V); C_=np.concatenate(C_); T_=np.where(V[:,2]<.11,0,.15+.8*np.clip((V[:,2]-.1)/.28,0,1)); lo=(V[F][:,:,2].max(1)<.12)
        s.add(V,F[~lo],np.zeros((len(V),2)),C_,T_); g.add(V,F[lo],np.zeros((len(V),2)),C_,0.); return [('tentacle',s),('column',g)]
    # column and disc
    m=dict(near=28,mid=14,far=7,shadow=8)[lod]; a=np.arange(m)*2*np.pi/m; f=1+(.035*np.sin(a*7+1)+.03*np.sin(a*3))*(lod in('near','mid'))
    P=dict(near=[(.232,0,.30),(.205,.022,.50),(.222,.060,.80),(.262,.092,1.05),(.250,.106,.7),(.0,.10,.3)],mid=[(.232,0,.35),(.212,.045,.7),(.262,.095,1.05),(.0,.10,.3)],far=[(.225,0,.5),(.262,.10,.95)],shadow=[(.225,0,1),(.25,.095,1),(0,.095,1)])[lod]
    v=[];c=[];tt=[]
    for j,(r,z,k) in enumerate(P): ff=1+(f-1)*(1.8 if j>=2 else 1); v.append(np.stack([np.cos(a)*r*ff,np.sin(a)*r*ff,np.full(m,z)+(.012*np.sin(a*7+1) if j in(3,4) and lod=='near' else 0)],1)); w=.75 if z>.104 or r==0 else 0; c.append(np.tile(col*k*(1-w)+root*.9*w,(m,1))); tt.append(np.full(m,.05 if r==0 else 0.))
    F=[(j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i) for j in range(len(P)-1) for i in range(m)]; v=np.concatenate(v); g.add(v,F,np.zeros((len(v),2)),np.concatenate(c),np.concatenate(tt))
    if lod=='near': use=range(N_); sg,n,ro,kw=5,5,1,1.05
    elif lod=='mid': use=[i for i in range(N_) if i%2==0]; sg,n,ro,kw=3,3,1,1.5
    elif lod=='far': use=sorted(range(N_),key=lambda i:-K[i]['q']*.6-K[i]['L'])[:15]; sg,n,ro,kw=3,2,1,3.0
    else: use=range(0,N_,4); sg,n,ro,kw=3,2,1,2.
    for i in use:
        p=K[i]; C,t=tent(p,n); R=.0142*p['w']*kw*np.interp(t,[0,.35,.72,.90,1],[1.2,1.0,.86,1.02,.74]); sh=.55+.45*p['q']   # deep in the crown it is darker
        cc=np.where(t[:,None]<.5,root*sh*(1-t[:,None]*2)+mid_*t[:,None]*2,mid_*(2-t[:,None]*2)+end*(t[:,None]*2-1))*p['c']
        finger(s,C,R,.15+.85*t*.94,sg,cc,tile=1.,round_=ro,reps=1,spike=lod in('far','shadow'))
    return [('tentacle',s),('column',g)]
def build(o):
    o.anchor('home',[0,.28,0])   # the clownfish's place
    for st in o.states:
        for l in('near','mid','far','shadow'):
            o.shape(st,l); B=anem(st,l); a=[b.all()[0] for _,b in B]; v,k=inbox(np.concatenate(a),o.frozen(st),None); i=0
            for (m,b),q in zip(B,a): b.out(f'{st}_{l}_{m}',m,v=v[i:i+len(q)]); i+=len(q)
            if st=='whole': print(st,l,sum(b.tris() for _,b in B),k)
        if st=='whole': report(o,st,'anemone 0')
