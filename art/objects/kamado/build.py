import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
ASH=mats.extra('ash',d='kamado/ash_d.png',n='kamado/ash_n.png',rough=1.,nstr=.9,spec=.15,px=512,tri=2.6)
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
        for j in range(seg): a=(j+.5*(i%2))/seg*2*math.pi; r=R*(i/rings)**.9*(1+(i/rings)**2*(.035*math.sin(3*a+1)+.03*math.sin(5*a+2)+.022*math.sin(9*a))); P.append((r*math.cos(a),r*math.sin(a)))
    P=np.array(P); d=np.minimum(1,np.repeat(np.concatenate([[0],(np.arange(1,rings+1)/rings)**.9]),[1]+[seg]*rings)); q=np.column_stack([P,np.zeros(len(P))]); n1,n2,n3=NZ(q,8.),NZ(q,21.,3.),NZ(q,4.,9.); z=.026+(.007*n1+.007*n2+.004*NZ(q,45.,6.))*(1-d**4)+.014*np.exp(-(d/.45)**2)-.036*S(d,.88,1.)
    pale=S(.60-d+.32*n3+.25*n1,-.15,.30)[:,None]; c=np.array([.34,.34,.35])*(1+.30*n2+.25*n1)[:,None]*(1-pale)+np.array([1.02,1.0,.97])*(1+.10*n2)[:,None]*pale; e=S(d+.12*n3+.05*n1,.86,1.0)[:,None]; c=c*(1-e)+np.array([1.28,1.12,.90])*e   # sand trodden in at the rim
    f=[(0,1+j,1+(j+1)%seg) for j in range(seg)]
    for i in range(1,rings):
        A,B=1+(i-1)*seg,1+i*seg
        for j in range(seg): j1=(j+1)%seg; f+=[(A+j,B+j,A+j1),(B+j,B+j1,A+j1)] if i%2==0 else [(A+j,B+j,B+j1),(A+j,B+j1,A+j1)]
    return np.column_stack([P,z]),np.array(f),np.clip(c,.05,1.4)
def coals(lod):
    """what is left of last night's sticks: black stubs with a little white ash on them"""
    rng=np.random.default_rng(8)
    for k in range(6 if lod=='near' else 4):
        a=k*2.4+.5; r=[.07,.15,.22,.11,.26,.19,.19,.33,.05][k]; L=rng.uniform(.06,.12); t=rng.uniform(0,3.14); d=np.array([math.cos(t),math.sin(t),rng.uniform(-.12,.16)]); c=np.array([r*math.cos(a),r*math.sin(a),0.037-.012*(r/.33)**2]); q=rng.uniform(.013,.021)
        stick(f'coal{k}',[c-d*L/2,c,c+d*L/2],q,m=ASH,end=ASH,seed=k+60,seg=6 if lod=='near' else 4,n=3 if lod=='near' else 2,knots=1,rough=.25,col=(.75,.75,.8),ends=(.5,.5,.55),char=lambda p:np.full(len(p),1.)-.12*S(NZ(p,60.),.1,.5),uv=(.10,.2),slant=.5)
# Pushed in from outside through the gaps between the stones, their burnt ends together in the middle and low: a pot on its three stones (foot at y .14) stands over them.
    if lod=='near':   # crumbs of charcoal, thickest under the heads of the sticks
        L=[]
        for k in range(20):
            r=.24*rng.random()**.8; a=rng.uniform(0,6.28); q=rng.uniform(.009,.019)*(1.15-r); p,F,_=pebble(300+k,(q*1.5,q,q*.8),1,facets=7,soft=.01,lump=.08,cut=(.5,.9)); p=turn(p,rng.uniform(-25,25),rng.uniform(-25,25),rng.uniform(0,360))+[r*math.cos(a),r*math.sin(a),.040-.016*(r/.33)**2+q*.05]; L.append((p,F,np.array([.045,.045,.05])*rng.uniform(.6,1.8)*(1+1.6*S(NZ(p,60.),.2,.7))[:,None]+np.array([.42,.42,.41])*(S(p[:,2]-p[:,2].min(),q*.75,q*.15)*(.6+.4*NZ(p,90.)).clip(0,1))[:,None]))
        for i,(p,F,c) in enumerate(L): add(f'crumb{i}',p,F,ASH,uv=p[:,:2],col=c,smooth=25)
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
    for l,(s,r) in dict(near=(24,8),mid=(13,5),far=(6,1)).items(): o.shape('ring',l); p,F,c=ash(s,r); add('ash_'+l,p,F,ASH,uv=p[:,:2],col=c,smooth=180); coals(l) if l!='far' else None
    for l in ('near','mid','far','shadow'): o.shape('sticks',l); sticks(o,l)
    o.fit('ring',('near','mid')); [tuck(o,q,most=.03) for q in ('ring','sticks')]
