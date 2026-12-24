import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
mats.extra('rawpot',d='tsubo/raw_d.png',n='pot_n.png',rough=.66,nstr=.45,spec=.6,px=512)   # the same tool marks as on the fired pot
# One potter's one pot: coiled, paddled and scraped by hand, so nowhere quite round; a rolled lip. Wet, dry, fired, black from cooking, broken, and small.
FIRE=[1.12,.60,.44]   # what the fire makes of the clay's own brown
OUT=[(0,0),(.068,.0015),(.104,.015),(.142,.050),(.167,.095),(.170,.135),(.163,.180),(.146,.217),(.1295,.238),(.1275,.247),(.1335,.257)]
LIP=[(.1405,.2635),(.1385,.2690),(.1315,.2700),(.1245,.2665)]
INN=[(.1185,.256),(.1165,.243),(.1230,.230),(.1420,.203),(.1540,.165),(.1560,.120),(.1360,.063),(.0900,.028),(.0400,.015),(0,.013)]
def wob(k,q=1.):
    """a hand's unevenness: k size of the pot. The same for every state, or the wet pot would not be the fired one"""
    def f(p,t,s):
        w=p/k; r=np.hypot(w[:,0],w[:,1]); n=NZ(w,5.,2.); m=NZ(w,17.,5.); d=1+q*(.011*np.cos(2*t+.6)+.010*np.cos(3*t+2.)+.026*n*S(r,.02,.10)*(.35+.65*S(.25-w[:,2],0,.05))+.008*m*S(r,.03,.12)*S(.24-w[:,2],0,.03)); w=w*np.stack([d,d,np.ones(len(d))],1); w[:,2]+=q*S(w[:,2],.20,.262)*(.0018*np.cos(2*t+1.)+.0012*np.cos(4*t)); return w*k
    return f
def vessel(o,name,m,l,k=1.,colour=None):
    seg,no,nl,ni={'near':(46,15,4,8),'mid':(20,8,2,4),'far':(9,4,1,1),'shadow':(8,3,1,0)}[l]
    if l in('near','mid'): a=at_heights(OUT,[0,.013,.052,.105,.158,.203,.238,.257]) if l=='mid' else at_heights(OUT,[0,.004,.015,.036,.064,.094,.123,.149,.173,.195,.213,.227,.238,.247,.257]); b=np.array(LIP) if l=='near' else np.array([LIP[0],LIP[2]]); c=along(INN,ni); pr=np.vstack([a,b,c])
    elif l=='far': pr=np.array([(.09,.004),(.168,.095),(.150,.212),(.129,.243),(.137,.270),(0,.238)])
    else: pr=np.array([(.08,.004),(.166,.09),(.150,.212),(.130,.262),(0,.25)])
    shp=wob(k)
    col=lambda p,t,s: colour(p/k,t,s,s>split(pr))*(np.where((s>.99)[:,None],.10,1.) if l=='far' else 1.)   # (far: the mouth is only a dark lid)
    return revolve(name,pr*k,seg,m,shp,col)
def split(pr):
    L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(pr,axis=0),axis=1))]); return (L/L[-1])[min(np.argmax(pr[:,1])+1,len(pr)-1)]
# ---- colours: what the fire, the hand and the pot's days have done to it (multiplies the pictures)
def deep(p,inn): return np.where(inn,.42+.45*S(p[:,2],.10,.26),1.-.45*S(p[:,2],.030,.002))   # the inside lies in its own dark
def lipwear(p): return .16*S(p[:,2],.255,.268)
def green(p,t,s,inn): n=NZ(p,9.); m=NZ(p,28.,4.); return ((.46+.05*n+.04*m+lipwear(p)*.4)*deep(p,inn)*(1-.25*S(p[:,2],.05,.0)))[:,None]*np.array([.86,.90,1.02])
def dry(p,t,s,inn): n=NZ(p,7.); m=NZ(p,26.,4.); pale=S(n+.4*m,-.1,.6); return ((1.02+.16*pale+.05*m+lipwear(p))*deep(p,inn))[:,None]*np.array([1.0,1.06,1.17])
def fired(p,t,s,inn):
    n=NZ(p,6.,3.); m=NZ(p,24.,4.); cloud=S(n+.35*m+.50*np.cos(t+1.2)*S(p[:,2],.26,.05),.10,.50); c=(1.22+.18*n+.08*m+lipwear(p)*1.6)*deep(p,inn); pale=S(NZ(p,4.,11.)+.3*m,.15,.7)[:,None]; c=c[:,None]*np.array([.90,1.0,1.06])*(1+pale*np.array([.10,.26,.34])); return c*np.array(FIRE)*(1-.80*cloud[:,None]*np.array([.86,1.,1.05]))
def cook(p,t,s,inn):
    c=fired(p,t,s,inn); n=NZ(p,8.,3.); m=NZ(p,30.,1.); up=S(p[:,2]+.034*n+.016*m+.016*np.cos(3*t+1),.248,.170); k=np.where(inn,.75*S(p[:,2]+.02*n,.25,.16),up*(1.+.10*m)); ring=.35*np.exp(-((p[:,2]+.006*n-.226)/.008)**2)*(~inn)   # soot to the shoulder; a line where it once boiled over
    burnt=S(p[:,2]+.02*n,.035,.0)*.35; c=soot(p,c,np.clip(k*1.04+ring,0,1)); return c*(1+burnt*4)[:,None]
def pots(o,l):
    for st,m,c in(('green','rawpot',green),('dry','rawpot',dry),('fired','rawpot',fired),('cook','rawpot',cook)): o.shape(st,l); vessel(o,f'{st}_{l}',m,l,1.,c)
    o.shape('oil',l); vessel(o,f'oil_{l}','rawpot',l,.45,lambda p,t,s,inn: fired(p,t+2.4,s,inn)*(1-.35*(S(p[:,2],.225,.25)*(1+NZ(p,14.)))[:,None]*np.array([.5,.8,1.])))   # stained by what ran over the lip
    if l!='shadow':   # the oil, up to the neck; climbs a little at the wall
        seg={'near':28,'mid':12,'far':6}[l]; R=.0545; pr=[(0,.1090),(R*.72,.1090),(R*.93,.1094),(R,.1106)] if l=='near' else [(0,.109),(R,.1098)]; pr=np.array(pr)[::-1]
        P=np.array([[r*math.cos(a),r*math.sin(a),z] for r,z in pr if r>0 for a in np.arange(seg)/seg*2*math.pi]+[[0,0,.109]]); n=len(pr)-1; F=[]
        for i in range(n-1): F+=[(i*seg+j,i*seg+(j+1)%seg,(i+1)*seg+(j+1)%seg) for j in range(seg)]+[(i*seg+j,(i+1)*seg+(j+1)%seg,(i+1)*seg+j) for j in range(seg)]
        F+=[((n-1)*seg+j,(n-1)*seg+(j+1)%seg,n*seg) for j in range(seg)]; r=np.hypot(P[:,0],P[:,1])/R; c=np.array(lin('94651a'))*(.80+.5*r**4)[:,None]; add('oil_top_'+l,P,np.array(F),'dot',uv=P[:,:2]*4,col=c,pbr=(.30,0,.22,0),smooth=180)
# ---- sherds: cut out of the pot's own wall, laid as they fell
def sherd(seed,size,R,th,at,yaw,up,lod,tilt=(0,0),corners=5):
    rng=np.random.default_rng(seed); nr,na={'near':(3,18),'mid':(1,9),'far':(1,5),'shadow':(1,5)}[lod]; ca=np.sort(np.arange(corners)/corners*2*math.pi+rng.uniform(-.38,.38,corners)); cr=rng.uniform(.72,1.,corners)*size; cp=np.stack([np.cos(ca)*cr*1.18,np.sin(ca)*cr*.88],1)
    a=np.arange(na)/na*2*math.pi; ed=[]   # the outline: straight breaks between corners, a little ragged
    for t in a:
        d=np.array([math.cos(t),math.sin(t)]); best=9
        for i in range(corners):
            p,q=cp[i],cp[(i+1)%corners]; M_=np.array([d,p-q]).T; det=np.linalg.det(M_)
            if abs(det)>1e-9: x=np.linalg.solve(M_,p); best=x[0] if x[0]>0 and -1e-6<=x[1]<=1+1e-6 and x[0]<best else best
        ed.append(d*best*(1+.045*nz(math.cos(t)*4+seed,math.sin(t)*4)))
    ed=np.array(ed); sag=lambda q: R-np.sqrt(np.maximum(R*R-(q**2).sum(1),1e-6)); L=[]
    def layer(k,h): q=ed*k; return np.column_stack([q,-sag(q)+h])
    rings=[layer(i/nr*.93,th/2) for i in range(1,nr+1)]+([layer(1.,th*.22),layer(1.,-th*.25)] if lod!='far' and lod!='shadow' else [])+[layer(.93*i/nr,-th/2) for i in range(nr,0,-1)]; P=np.vstack([[[0,0,th/2]]]+rings+[[[0,0,-th/2]]]); m=len(rings); F=[]; j=np.arange(na); k=(j+1)%na
    F.append(np.stack([0*j,1+j,1+k],1))
    for i in range(m-1): A,B=1+i*na,1+(i+1)*na; F+=[np.stack([A+j,B+j,B+k],1),np.stack([A+j,B+k,A+k],1)]
    A=1+(m-1)*na; F.append(np.stack([A+j,0*j+len(P)-1,A+k],1)); F=np.concatenate(F)
    rk=np.concatenate([[0]]+[np.full(na,i) for i in range(m)]+[[m]]); edge=(rk>=nr)&(rk<m-nr) if m>2*nr else 0*rk>1; back=rk>=m-nr; n=NZ(P,60.,seed); c=(1.35+.25*n+.10*NZ(P,160.,seed))[:,None]*np.array([1.05,.62,.48]); c=np.where(back[:,None],c*np.array([.62,.60,.62]),c); c=np.where(edge[:,None],np.array([.80,.55,.46])*(1+.4*n)[:,None],c)
    uv=np.column_stack([P[:,0]/1.07+rng.random(),P[:,1]/.42+.35+.2*rng.random()]); Q=P*[1,1,1]
    if not up: Q=Q*[1,-1,-1]
    Q=turn(Q,*tilt,yaw); Q[:,2]-=Q[:,2].min(); Q+=[*at,0]; add(f'sh{seed}_{lod}',Q,outward(Q-Q.mean(0),F),'rawpot',uv=uv,col=c,smooth=42)
def rimpiece(at,yaw,lod):
    """a piece of the neck with the lip on it, lying on its back"""
    na={'near':13,'mid':6,'far':3,'shadow':3}[lod]; a=np.linspace(-.52,.50,na); pr={'near':np.array([(.150,.205),(.1295,.236),(.1275,.246),(.1335,.257),(.1405,.2635),(.1385,.269),(.1315,.270),(.1245,.2665),(.1185,.256),(.1165,.243),(.1230,.230),(.1405,.203)]),'mid':np.array([(.150,.205),(.1285,.240),(.1405,.2635),(.1315,.270),(.1175,.250),(.1405,.203)])}.get(lod,np.array([(.150,.205),(.139,.268),(.119,.250),(.1405,.203)])); m=len(pr); P=[]
    for i,t in enumerate(a):
        for q,(r,z) in enumerate(pr): low=S(z,.245,.205); P.append((r*math.cos(t)-.132,r*math.sin(t)*1.0+.004*nz(i*.9,z*30),z-.235+low*(.012*nz(t*6,3.)+.012*t)))
    P=np.array(P); F=[]
    for i in range(na-1):
        for q in range(m): q1=(q+1)%m; A,B=i*m,(i+1)*m; F+=[(A+q,B+q,B+q1),(A+q,B+q1,A+q1)]
    e=(na-1)*m; E=len(P); P=np.vstack([P,P[:m],P[e:e+m]]); F+=[(E,E+q,E+q+1) for q in range(1,m-1)]+[(E+m,E+m+q+1,E+m+q) for q in range(1,m-1)]; n=NZ(P,60.); c=(1.40+.25*n)[:,None]*np.array([1.05,.62,.48]); inn=np.tile(np.arange(m)>m*.62,na); c[:E][inn]*=.66; c[E:]=np.array([.80,.55,.46])*(1+.4*n[E:])[:,None]
    Q=turn(P,0,-90,0); Q=turn(Q,0,8,yaw); Q[:,2]-=Q[:,2].min(); add('rim_'+lod,Q+[*at,0],outward(Q,F),'rawpot',uv=np.vstack([np.column_stack([np.repeat(a/6.283,m)+.4,np.tile(np.linspace(.7,1.,m),na)]),P[E:][:,[0,2]]*[.9,.5]]),col=c,smooth=50)
def sherds(o,l):
    o.shape('sherds',l); T=[(1,.058,.17,.0085,(.058,.050),20,1,(0,0),5),(2,.048,.17,.0085,(-.068,.062),100,0,(0,0),5),(3,.052,.16,.0085,(-.072,-.058),200,1,(0,0),4),(4,.036,.15,.008,(.012,-.012),300,0,(0,7),4),(5,.028,.17,.008,(.112,-.005),50,1,(0,0),4),(6,.021,.17,.008,(-.016,.118),130,1,(0,0),5),(7,.017,.17,.008,(.040,-.112),10,0,(0,0),4)]
    for q in (T if l in('near','mid') else T[:4] if l=='far' else T[:3]): sherd(*q[:4],q[4],q[5],q[6],l,q[7],q[8])
    rimpiece((.088,-.082),35,l)
def build(o):
    for l in('near','mid','far','shadow'): pots(o,l); sherds(o,l)
    for s in o.states:
        o.fit(s); 
        if s!='sherds': tuck(o,s)
