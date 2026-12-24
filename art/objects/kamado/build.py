import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# A hearth used every evening: nine reef stones shouldered together, black on the side that faces the fire, a bed of grey ash with charcoal in it.
RG=np.random.default_rng(5)
def ring_stones(sub):
    L=[]
    for k in range(9):
        a=-k/9*6.28; c=np.array([math.cos(a)*.45,math.sin(a)*.45]); h=[.108,.084,.112,.092,.076,.110,.088,.102,.082][k]; w=[.148,.170,.135,.160,.156,.140,.170,.136,.164][k]; rx,ry,rz=RG.uniform(-14,14),RG.uniform(-10,8),math.degrees(a)+RG.uniform(-14,14); up=.050+.014*RG.uniform(-1,1)
        p,F,col=pebble(140+k*7,(.100,w,h),sub,facets=11,soft=.06,lump=.15,fine=.035,pits=1.0,cut=(.62,.95)); p=turn(p,rx,ry,rz)+[c[0],c[1],up]
        d=np.hypot(p[:,0],p[:,1]); n=NZ(p,9.); m=NZ(p,26.); inn=S(.490-d+.045*n+.016*m+.30*np.maximum(0,p[:,2]-.12),0,.060)*S(p[:,2]+.02*n,-.01,.03); lick=S(n+.6*m+3.5*(p[:,2]-.09),.0,.5)*S(.52-d,0,.05)*.55; foot=S(p[:,2]+.015*n,.045,-.01)
        col=soot(p,col*(1+.18*m)[:,None],np.maximum(inn*.95,lick))*(1-.30*foot[:,None]); L.append(open_below(p,F,col,-.032))
    return L
def ash(seg,rings,R=.415):
    """the bed: pale soft ash in the middle where the fire sat, grey further out, black grit at the stones' feet"""
    P=[(0,0)]
    for i in range(1,rings+1):
        for j in range(seg): a=(j+.5*(i%2))/seg*2*math.pi; r=R*(i/rings)**.9; P.append((r*math.cos(a),r*math.sin(a)))
    P=np.array(P); d=np.hypot(P[:,0],P[:,1])/R; q=np.column_stack([P,np.zeros(len(P))]); n1,n2,n3=NZ(q,8.),NZ(q,21.,3.),NZ(q,4.,9.); z=.028+(.017*n1+.012*n2)*(1-d**4)+.016*np.exp(-(d/.40)**2)-.036*S(d,.90,1.)
    pale=S(.52-d+.40*n3+.25*n1,-.10,.28)[:,None]; c=np.array([.20,.21,.235])*(1+1.1*n2+.6*n1)[:,None]*(1-pale)+np.array([.74,.82,.96])*(1+.35*n2)[:,None]*pale; e=S(d+.12*n3+.05*n1,.86,1.0)[:,None]; c=c*(1-e)+np.array([1.12,1.05,.92])*e   # sand trodden in at the rim
    f=[(0,1+j,1+(j+1)%seg) for j in range(seg)]
    for i in range(1,rings):
        A,B=1+(i-1)*seg,1+i*seg
        for j in range(seg): j1=(j+1)%seg; f+=[(A+j,B+j,A+j1),(B+j,B+j1,A+j1)] if i%2==0 else [(A+j,B+j,B+j1),(A+j,B+j1,A+j1)]
    return np.column_stack([P,z]),np.array(f),np.clip(c,.05,1.4)
def coals(lod):
    """what is left of last night's sticks: black stubs with a little white ash on them"""
    rng=np.random.default_rng(8)
    for k in range(6 if lod=='near' else 4):
        a=k*2.4+.5; r=[.10,.21,.29,.16,.31,.26,.19,.33,.05][k]; L=rng.uniform(.045,.095); t=rng.uniform(0,3.14); d=np.array([math.cos(t),math.sin(t),rng.uniform(-.12,.16)]); c=np.array([r*math.cos(a),r*math.sin(a),.044-.012*(r/.33)**2]); q=rng.uniform(.010,.017)
        stick(f'coal{k}',[c-d*L/2,c,c+d*L/2],q,seed=k+60,seg=6 if lod=='near' else 4,n=3 if lod=='near' else 2,knots=1,rough=.25,col=(1.5,1.55,1.7),ends=(.9,.9,1.),char=lambda p:np.full(len(p),.93)-.35*S(NZ(p,60.),.1,.5),uv=(.10,.2),slant=.5)
# Pushed in from outside through the gaps between the stones, their burnt ends together in the middle and low: a pot on its three stones (foot at y .14) stands over them.
    if lod=='near':   # crumbs of charcoal, thickest under the heads of the sticks
        b=Bag(); D,F=np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1.]]),np.array([[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]])
        for k in range(27):
            r=.30*rng.random()**.9; a=rng.uniform(0,6.28); s=rng.uniform(.007,.017)*(1.25-r*1.5); p=turn(D*[s*rng.uniform(1,1.8),s,s*.8]*rng.uniform(.45,1.35,(6,1)),rng.uniform(-30,30),rng.uniform(-30,30),rng.uniform(0,360))+[r*math.cos(a),r*math.sin(a),.046-.016*(r/.33)**2]; g=rng.uniform(.10,.24); b.add(p,F,D[:,:2]*.1+rng.random(2),np.full((6,3),g)*np.array([1.5,1.55,1.7]))
        b.out('crumbs','bark',smooth=180)
STICKS=[(.5,.55,.115,.034,.03,1.25),(2.5,.545,.125,.030,.05,1.0),(4.5,.55,.110,.037,.02,1.1),(6.5,.54,.120,.028,.045,1.3),(7.55,.50,.150,.021,.085,.95),(3.35,.47,.155,.019,.10,1.15)]   # gap, reach, height there, radius, height of the head, tone
def sticks(o,l):
    for i,(k,ro,h,r,hh,tone) in enumerate(STICKS):
        a=-k/9*6.28+[.03,-.05,.02,.06,.05,-.04][i]; u=np.array([math.cos(a),math.sin(a),0]); s=np.array([-u[1],u[0],0]); L=.60 if i<4 else .50; off=[.03,-.035,.0,.045,.02,-.05][i]; p0=u*ro+[0,0,h]; p1=u*(ro-L)+s*off+[0,0,hh+r*.6]; w=[-.007,.012,-.010,.009,-.014,.010][i]
        ch=lambda p,a=p0,b=p1: S((p-a)@unit(b-a)/np.linalg.norm(b-a)+.07*NZ(p,16.)+.04*NZ(p,45.),.50,.66)
        g={'near':(11,14),'mid':(6,5),'far':(3,3),'shadow':(3,2)}[l]
        stick(f'st{i}_{l}',[p0,p0+(p1-p0)*.35+s*w,p0+(p1-p0)*.7-s*w*.5,p1],np.array([r*1.05,r,r*.88,r*.62])*(1.3 if l=='far' else 1),seed=i+3,seg=g[0],n=g[1],col=np.array([1.2,1.14,1.03])*tone,char=ch,uv=(.20,.42),tip=.10,rough=.13)
def build(o):
    SR=ring_stones(4); put(o,'stone',SR,'rock',{('ring',l):n for l,n in (('near',312),('mid',88))},weark=dict(edge=.45,dirt=.55,grain=.06))
    for l in ('far','shadow'):
        o.shape('ring',l); [add(f'far{i}',*q[:2],'rock',uv=q[0][:,:2],col=q[2],smooth=180) for i,q in enumerate(coarse(*t,None,1.16 if l=='far' else .95) for t in SR)]
    for l,(s,r) in dict(near=(24,8),mid=(13,5),far=(6,1)).items(): o.shape('ring',l); p,F,c=ash(s,r); add('ash_'+l,p,F,'rock',uv=p[:,:2],col=c,smooth=180); coals(l) if l!='far' else None
    for l in ('near','mid','far','shadow'): o.shape('sticks',l); sticks(o,l)
    o.fit('ring',('near','mid')); [tuck(o,q,most=.03) for q in ('ring','sticks')]
