import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# The islanders' first lamp: a saucer pinched out of the same clay as the pots and fired in the open, palm oil in it, a wick of twisted husk fibre propped on a clay knob.
OUT=[(0,.0006),(.0565,.0008),(.0600,.0035),(.0660,.0105),(.0770,.0225),(.0882,.0368)]
LIP=[(.0900,.0386),(.0890,.0400),(.0860,.0397)]
INN=[(.0830,.0370),(.0740,.0258),(.0660,.0185),(0,.0170)]   # (its floor lies under the oil)
OIL=.0243; KN=.0475
def wob(p,t,s): r=np.hypot(p[:,0],p[:,1])/.09; d=1+r*(.012*np.cos(2*t+.9)+.010*np.cos(3*t-.4)+.016*NZ(p,22.,3.)); q=p*np.stack([d,d,np.ones(len(d))],1); q[:,2]+=S(p[:,2],.020,.040)*(.0009*np.cos(2*t+2.)+.0011*NZ(p,30.,8.)); return q
def fire(inn): 
    def f(p,t,s):
        n,m=NZ(p,16.,3.),NZ(p,55.,4.); i=s>inn; c=(1.24+.20*n+.10*m)[:,None]*np.array([.92,1.0,1.04])*(1-.42*S(p[:,2],.012,.0)*~i)[:,None]; cl=S(n+.4*m+.45*np.cos(t-2.6),.40,.75)[:,None]; c=c*(1-.62*cl*np.array([.86,1.,1.05]))
        d=np.hypot(p[:,0]-.066,p[:,1]); c=soot(p,c,S(d+.010*n+.004*m,.034,.010)*.85*S(p[:,2],.020,.034)); wet=S(p[:,2]+.0035*n+.0014*m,.0335,.0285)*i; run=~i*S(np.abs(np.angle(np.exp(1j*(t-.35))))+.10*n,.20,.05)*S(p[:,2]+.006*n,.006,.02)   # oil has soaked in above its level, and once ran down outside
        return c*(1-np.maximum(wet*.45,run*.42)[:,None]*np.array([.75,.95,1.05]))
    return f
def dish(l):
    seg={'near':39,'mid':16,'far':7,'shadow':6}[l]; pr={'near':OUT+LIP+INN,'mid':[(0,0),OUT[2],OUT[4],LIP[0],LIP[2],INN[1],INN[2],(0,.0170)],'far':[(.060,.0005),(.090,.040),(.050,.020),(0,.020)],'shadow':[(.058,.001),(.088,.039),(0,.022)]}[l]
    pr=np.array(pr); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(pr,axis=0),axis=1))]); revolve('dish_'+l,pr,seg,'pot',wob,(lambda f: (lambda p,t,s: f(p,t,s)*(np.where((np.hypot(p[:,0],p[:,1])<.055)&(p[:,2]>.01),.42,1.)[:,None] if l=='far' else 1.)))(fire((L/L[-1])[min(np.argmax(pr[:,1])+1,len(pr)-1)])),vscale=.5)
def oil(l):   # clear and pale, so it takes the colour of the clay under it: gold where it is thin at the wall, deep in the middle
    seg={'near':39,'mid':12}[l]; R=.0738; pr=[(R,OIL+.0016),(R*.975,OIL+.0005),(R*.93,OIL),(R*.42,OIL),(0,OIL)] if l=='near' else [(R,OIL+.0006),(0,OIL)]
    def c(p,t,s): r=np.hypot(p[:,0],p[:,1])/R; n=NZ(p,26.,6.); k=S(r,.62,1.)[:,None]; d=np.hypot(p[:,0]-KN,p[:,1]); return (np.array(lin('80520f'))*(1-k)+np.array(lin('a87a1e'))*k)*(1+.38*n)[:,None]*(1-.30*S(d,.026,.012))[:,None]
    return revolve('oil_'+l,np.array(pr),seg,'dot',None,c,smooth=180,pbr=(.30,0,.22,0))
def cord(name,P,r,n,seg,m='rope',colour=None,dr=None):
    """a twisted cord whose colour and thickness may change along it"""
    v,f,uv,c=tube(P,[r]*len(P),n,seg); h=np.repeat(np.linspace(0,1,n),seg+1); C=np.repeat(catmull(P,n),seg+1,0)
    v=np.where(((h<1e-6)|(h>1-1e-6))[:,None],C,v)   # both ends drawn to a point, so they are closed
    if dr is not None: v=C+(v-C)*dr(h)[:,None]
    L=np.linalg.norm(np.diff(catmull(P,60),axis=0),axis=1).sum(); uv=np.stack([np.tile(np.linspace(0,1,seg+1),n),h*L/(r*7)],1); b=Bag(); b.add(v,f,uv,c if colour is None else colour(v,h)); return b.out(name,m,smooth=180)
def wick(l):
    if l=='near':   # the knob it leans on
        p,F=ico(2); q=p*(1+.13*NZ(p,2.,5.))[:,None]*[.0112,.0125,.0185]; w=1-.030*(q[:,2]/.001)*.55; q[:,:2]*=np.clip(w,.55,1.4)[:,None]; q[:,2]+=.0255-.0030*np.exp(-(q[:,1]/.004)**2)*S(q[:,2],.008,.016); q[:,0]+=KN
        n=NZ(q,70.); c=soot(q,(1.25+.25*n)[:,None]*np.array([1.12,.92,.80]),S(q[:,2]+.003*n,.027,.039)*.95); add('knob',q,F,'pot',uv=np.column_stack([q[:,1]*2.2+.3,q[:,2]*.55+.42]),col=c,smooth=180)
    P=[(-.056,.022,OIL-.0022),(-.040,.040,OIL-.0010),(-.012,.043,OIL-.0002),(.010,.026,OIL-.0004),(.022,.007,OIL+.0004),(.0345,.0005,.0330),(.0435,-.0006,.0440),(.0502,0,.0484),(.0535,.0008,.0545)]
    if l=='near':
        def col(v,h): k=S(h,.80,.90)[:,None]; wet=S(v[:,2],.040,.030)[:,None]; return np.array([1.05,.98,.85])*(1-.50*wet)*(1-k)+np.array([.045,.040,.040])*k
        cord('wick',P,.0033,24,6,colour=col,dr=lambda h:1+.18*S(h,.80,.92)-.75*S(h,.95,1.0))
    else: p=np.array([(.022,.004),(.050,.004),(.0505,.054)]); add('wick_mid',np.array([[.026,-.004,.024],[.026,.004,.024],[.040,0,.030],[.046,-.0045,.040],[.046,.0045,.040],[.056,0,.038],[.0505,0,.054]]),np.array([[0,3,2],[1,2,4],[0,2,1],[3,4,2],[3,6,4],[4,6,5],[5,6,3],[3,5,4]]),'pot',uv=np.full((7,2),.3),col=np.full((7,3),.10),smooth=180)
# ---- the stand: three sticks crossed and lashed, a round of driftwood board on their tops
ZC,K=-.215,.315
def legs():
    r=.0115; a0=.4
    def line(i,d): a=a0+i*2.0944; e=np.array([math.cos(a),math.sin(a),0]); t=np.array([-e[1],e[0],0]); return e*d+[0,0,ZC],t*K+np.array([0,0,1.])
    d=r*1.2
    for _ in range(20):
        (p,u),(q,w)=line(0,d),line(1,d); n=unit(np.cross(u,w)); g=abs((q-p)@n); d*=(2*r*.97/g)**.8
    return [(p+u*(-.812-ZC),p,p+u*(-.012-ZC)) for p,u in (line(i,d) for i in range(3))],r,d
def stand(l):
    L,r,d=legs(); g={'near':(8,8),'mid':(6,5),'far':(3,2),'shadow':(3,2)}[l]
    for i,(a,m,b) in enumerate(L):
        w=unit(np.cross(b-a,[0,0,1]))*[.013,-.012,.015][i]; P=[a,a*.55+m*.45+w,m,b] if l in('near','mid') else [a,b]; ln=np.linalg.norm(b-a)
        stick(f'leg{i}_{l}',P,np.array([1.18,1.06,1.0,.90])*r if len(P)>2 else [r*1.1,r*.95],seed=i+11,seg=g[0],n=g[1],m='drift',end='drift',col=np.array([1.0,.93,.84])*[1.0,.90,1.08][i],ends=(1.1,1.0,.88),knots=3,rough=.17,uv=(.14,.55))
    seg,n={'near':(28,1),'mid':(12,1),'far':(6,1),'shadow':(6,1)}[l]; t=np.arange(seg)/seg*6.2832; R=(.108+.0035*np.cos(3*t+1)+.0025*np.cos(5*t))*(1-.10*np.abs(np.cos(t))**8) ; e=np.stack([np.cos(t),np.sin(t)],1); H=.021   # sawn round, two sides left straight along the grain
    def ring(k,z): q=e*(R*k if k>.5 else R*k)[:,None]; zz=np.full(seg,z)+(.0009*np.array([nz(a*20,b*50,z*9) for a,b in q]) if abs(z+.0004)>1e-3 else 0); return np.column_stack([q,zz])
    rs=[ring(.945,-H),ring(.99,-H+.0025),ring(1.,-H+.009),ring(.985,-.0035),ring(.945,-.0004)] if l=='near' else [ring(.96,-H),ring(1.,-H*.6),ring(.95,-.0004)] if l=='mid' else [ring(.98,-H),ring(.98,-.0004)]
    if l=='near': rs=[ring(.55,-H)]+rs+[ring(.60,-.0004)]
    v,f=loft(rs); P=np.array(v); b=add('board_'+l,P,f,'drift',uv=P[:,:2]*[1.8,2.6]+np.column_stack([P[:,2]*2,P[:,2]*6])+.21,smooth=50)
    n=NZ(P*[3.,14.,3.],4.,2.); rr=np.hypot(P[:,0],P[:,1]); c=(1.02+.16*n)[:,None]*np.array([1.0,.93,.84]); c=c*(1+.18*S(rr,.095,.106)*S(P[:,2],-.012,-.002))[:,None]; q=b.data.attributes['Col']; a=np.empty(len(P)*4,np.float32); q.data.foreach_get('color',a); a=a.reshape(-1,4); a[:,:3]=c; q.data.foreach_set('color',a.ravel())
    if l in('near','mid'):
        turns=3 if l=='near' else 1; n=turns*12 if l=='near' else 6; t=np.linspace(0,turns*6.2832,n); rr=.0034; Rm=d+r*1.02+rr*.6   # round all three where they cross, hugging their outline
        if l=='near':
            P=[]
            for k,x in enumerate(t):
                z=ZC+(x/6.2832-turns/2)*rr*2.1; u=np.array([math.cos(x),math.sin(x)]); s=max((np.array(a)+(np.array(b)-np.array(a))*((z-a[2])/(b[2]-a[2])))[:2]@u for a,m,b in L)+r+rr*.7; P.append([u[0]*s,u[1]*s,z])
            E=np.array(P[-1]); P+=[E+[.002,.010,-.004],E+[.004,.015,-.018],E+[.001,.016,-.034]]; cord('tie',np.array(P),rr,n+4,5)
        else: cord('tie_mid',np.array([[math.cos(x)*Rm,math.sin(x)*Rm,ZC] for x in np.arange(7)/6*6.2832]),rr*3.0,7,3,colour=lambda v,h:np.full((len(v),3),.9))
def up(o):   # built with its top at 0; stands on the ground at 0, its top at .75 where the island has the dish, its feet .06 in the sand
    for l in('near','mid','far','shadow'):
        for q in o.meshes('stand',l):
            for v in q.data.vertices: v.co.z+=.75
def build(o):
    for l in('near','mid','far','shadow'):
        o.shape('whole',l); dish(l)
        if l in('near','mid'): oil(l); wick(l)
        o.shape('stand',l); stand(l)
    up(o)
    o.fit('whole'); o.fit('stand'); tuck(o,'whole'); tuck(o,'stand',most=.02)
