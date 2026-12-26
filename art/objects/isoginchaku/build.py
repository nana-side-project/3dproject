"""isoginchaku: a magnificent anemone: a smooth folded column in one strong colour, and a crown of blunt, soft tentacles, close together, bending over one another as the water leaves them. (Blender axes: z up)"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../sango-eda')
from reef import *; import mats
mats.extra('tentacle',rough=.42,spec=.6,trans=.22); mats.extra('column',d='sango-eda/hide_d.png',n='sango-eda/hide_n.png',rough=.5,nstr=.5,spec=.4,px=128,trans=.1,mul=(1.5,1.5,1.5))
#           column, root of a tentacle, its middle, its end
COL={'whole':([.56,.10,.30],[.16,.08,.05],[.52,.31,.12],[1.08,.76,.35]),'whole-green':([.38,.28,.46],[.09,.12,.05],[.34,.46,.17],[.92,1.06,.62]),'whole-red':([.58,.15,.09],[.17,.10,.06],[.58,.42,.23],[1.08,.86,.54])}
N_=120
def crown():
    rng=np.random.default_rng(12); T=[]
    for i in range(N_):
        q=(i+.5)/N_; r=.010+.236*math.sqrt(q); a=i*2.39996+rng.normal(0,.10); T.append(dict(q=q,r=r,a=a,L=rng.uniform(.74,1.12),w=rng.uniform(.88,1.15),turn=rng.normal(0,.42),lean=rng.normal(0,.06,2),c=rng.uniform(.88,1.10),k=rng.uniform(.5,1.4),ph=rng.uniform(0,1.6)))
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
    if lod=='far':   # from afar: the column, a dark disc, and a crowd of single blades turned outward and up
        A=np.arange(7)*2*np.pi/7; ring=lambda r,z:np.stack([np.cos(A)*r,np.sin(A)*r,np.full(7,z)],1); g.add(np.concatenate([ring(.215,0),ring(.238,.10)]),[q for i in range(7) for q in((i,(i+1)%7,7+(i+1)%7),(i,7+(i+1)%7,7+i))],np.stack([np.r_[A,A]*.955,np.repeat([0,.6],7)],1),np.concatenate([np.tile(col*.45,(7,1)),np.tile(col*.8,(7,1))]),0.)
        # a dark heart and a crowd of single blades over it, narrow at the root and blunt at the end, as a bunch of tentacles looks from there
        s.add(np.concatenate([ring(.245,.10),[[0,0,.25]]]),[(i,(i+1)%7,7) for i in range(7)],np.zeros((8,2)),root*.45+mid_*.12,.15); rng=np.random.default_rng(6); n=38
        for i in range(n):
            q=math.sqrt((i+.6)/n); a=i*2.39996+rng.normal(0,.1); o_=np.array([math.cos(a),math.sin(a),0]); w_=a+rng.normal(0,.5); s_=np.array([-math.sin(w_),math.cos(w_),0]); p=o_*(.03+.19*q)+[0,0,.10]; z=(.385-.17*q**2.5)*rng.uniform(.90,1.); e=o_*(.05+.37*q**1.2)*rng.uniform(.92,1.)+[0,0,z]; w=.043*rng.uniform(.85,1.15); j=rng.normal(0,.012)
            s.add([p,e+s_*w+[0,0,j],e-s_*w-[0,0,j]],[(0,1,2) if o_[1]<0 else (0,2,1)],np.zeros((3,2)),np.array([root*.8+mid_*.2,mid_*.45+end*.55,mid_*.45+end*.55])*rng.uniform(.82,1.12),[.15,.95,.95])
        return [('tentacle',s),('column',g)]
    # column and disc
    m=dict(near=32,mid=12,far=7,shadow=8)[lod]; a=np.arange(m)*2*np.pi/m; f=1+(.022*np.sin(a*6+1+.8*np.sin(a*2))+.022*np.sin(a*3))*(lod in('near','mid'))
    P=dict(near=[(.236,0,.45),(.226,.022,.62),(.232,.050,.85),(.254,.078,1.0),(.263,.094,1.12),(.250,.108,1.0),(.0,.100,.3)],mid=[(.236,0,.45),(.230,.045,.8),(.263,.094,1.1),(.0,.104,.3)],far=[(.225,0,.5),(.262,.10,.95)],shadow=[(.225,0,1),(.25,.095,1),(0,.095,1)])[lod]
    v=[];c=[];tt=[]
    for j,(r,z,k) in enumerate(P): ff=1+(f-1)*(1.8 if j>=2 else 1); v.append(np.stack([np.cos(a)*r*ff,np.sin(a)*r*ff,np.full(m,z)+(.008*np.sin(a*6+1) if j in(4,5) and lod=='near' else 0)],1)); w=.75 if z>.104 or r==0 else 0; c.append(np.tile(col*k*(1-w)+root*.9*w,(m,1))); tt.append(np.full(m,.05 if r==0 else 0.))
    F=[(j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i) for j in range(len(P)-1) for i in range(m)]; v=np.concatenate(v); g.add(v,F,np.stack([np.arctan2(v[:,1],v[:,0]),v[:,2]*4],1)*[.955,1.6] if lod!='shadow' else np.zeros((len(v),2)),np.concatenate(c),np.concatenate(tt))
    if lod=='near': use=range(N_); sg,n,ro,kw=5,5,2,.98
    elif lod=='mid': use=[i for i in range(N_) if i%2==0]; sg,n,ro,kw=3,3,1,1.48
    elif lod=='far': use=sorted(range(N_),key=lambda i:-K[i]['q']*.6-K[i]['L'])[:15]; sg,n,ro,kw=3,2,1,3.0
    else: use=range(0,N_,7); sg,n,ro,kw=3,2,1,2.
    for i in use:
        p=K[i]; C,t=tent(p,n); R=.0142*p['w']*kw*np.interp(t,[0,.35,.72,.90,1],[1.15,.98,.84,1.06,.86]); sh=.55+.45*p['q']   # deep in the crown it is darker
        cc=np.where(t[:,None]<.5,root*sh*(1-t[:,None]*2)+mid_*(.55+.45*sh)*t[:,None]*2,mid_*(2-t[:,None]*2)+end*np.clip(t[:,None]*2-1,0,1)**1.3+mid_*((t[:,None]*2-1)-np.clip(t[:,None]*2-1,0,1)**1.3))*p['c']
        finger(s,C,R,.15+.85*t*.94,sg,cc,tile=1.,round_=ro,reps=1,spike=lod in('far','shadow'))
    return [('tentacle',s),('column',g)]
def build(o):
    o.anchor('home',[0,.28,0])   # the clownfish's place
    for st in o.states:
        for l in('near','mid','far','shadow'):
            o.shape(st,l); B=anem(st,l); a=[b.all()[0] for _,b in B]; v,k=inbox(np.concatenate(a),o.frozen(st),None); i=0
            for (m,b),q in zip(B,a): b.out(f'{st}_{l}_{m}',m,v=v[i:i+len(q)],**(dict(normals=unit(v[i:i+len(q)]*[1.1,1.1,0]+[0,0,.45])) if l=='far' and m=='tentacle' else {})); i+=len(q)
            if st=='whole': print(st,l,sum(b.tris() for _,b in B),k)
        if st=='whole': report(o,st,'anemone 0')
