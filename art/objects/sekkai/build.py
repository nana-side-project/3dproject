import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
ASH=mats.extra('ash',d='hatake/soil_d.png',n='hatake/soil_n.png',rough=1.,nstr=.8,spec=.2,px=256,tri=4.5)
T3={'near':1500,'mid':380,'shadow':38}
def stone(o):
    p,F,c=pebble(17,(.172,.166,.160),4,facets=17,soft=.004,lump=.035,fine=.02,cut=(.50,.80)); p=turn(p,12,-8,30); p[:,2]*=1.03
    n,m=NZ(p,14.),NZ(p,34.,3.); u=unit(p) if False else p/np.linalg.norm(p,axis=1)[:,None]; pit=S(NZ(p,26.,7.),.55,1.0)*S(NZ(p,6.,2.),-.3,.5); p=p-u*(pit*.013)[:,None]+u*(.0022*m)[:,None]; p[:,2]+=.112
    earth=S(p[:,2]+.02*n,.045,-.01)[:,None]; c=c.mean(1)[:,None]*np.array([1.22,1.25,1.24])*(1+.16*n+.12*m)[:,None]*(1-.62*pit)[:,None]; w=S(NZ(p,3.2,8.)+.35*n+.5*S(p[:,2],.05,.25),.25,.75)[:,None]; c=c*(1-w)+c*np.array([.60,.62,.60])*w; c=c*(1-.45*earth)+c*[.62,.50,.36]*.45*earth
    put(o,'stone',[(p,F,c)],'rock',{('stone',l):t for l,t in T3.items()},smooth=34)
def ash(o):
    for l,(seg,rn) in dict(near=(40,12),mid=(16,6),shadow=(7,2)).items():
        o.shape('ash',l); s=np.linspace(0,1,rn+1); pr=np.array([(.120*q,.060*(1-q)**1.15*(1+.55*q)-.012*q**8) for q in s])[::-1]
        def shape(p,t,q): r=np.hypot(p[:,0],p[:,1])/.12; Q=np.column_stack([p[:,0],p[:,1],0*r]); a=NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),1.8,2.); b=p.copy(); b[:,:2]*=(1+.09*a*r+.055*NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),6.,1.)*r)[:,None]; b[:,2]+=(1-r)*(.006*NZ(Q,14.)+.0035*NZ(Q,38.,2.))-.007*np.exp(-((p[:,0]-.03)**2+(p[:,1]+.03)**2)/.0008); return b
        def colour(p,t,q): n,m,k=NZ(p,16.),NZ(p,45.,3.),NZ(p,9.,6.); r=np.hypot(p[:,0],p[:,1])/.12; g=.86+.26*n+.20*m-.42*S(k,.2,1.2)+.35*S(-k,.8,1.6); g*=1-.25*S(r,.75,1.05); return np.clip(g,.3,3)[:,None]*np.array([1.0,1.72,2.85])
        revolve('ash_'+l,pr,seg,ASH,shape if l!='shadow' else None,colour,close=False)
    r=np.random.default_rng(4); L=[]
    for i in range(26):   # charcoal the fire left, half sunk
        a,q=r.normal(4.6,1.5),.105*math.sqrt(r.uniform(.03,1)); s=r.uniform(.0028,.0085); p,F,c=pebble(60+i,(s*1.5,s,s*.8),1,facets=8,soft=.01,lump=.05,cut=(.5,.9)); p=turn(p,r.uniform(-25,25),r.uniform(-25,25),r.uniform(0,360))+[q*math.cos(a),q*math.sin(a),.060*(1-q/.12)**1.15*(1+.55*q/.12)+s*.0]; L.append((p,F,np.full((len(p),3),1.)*r.uniform(.06,.17)*np.array([1,1.7,2.7]) if i%5 else np.full((len(p),3),1.5)*np.array([1.05,1.6,2.3])))
    put(o,'char',L,ASH,{('ash','near'):19,('ash','mid'):4})
def milk(o):
    def wav(p,t,s): b=p.copy(); up=S(p[:,2],.05,.095); q=NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),3.2,3.)*.0030+NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),13.,3.)*.0012; b[:,2]+=up*np.minimum(q,.0012); b[:,:2]*=(1+.012*np.cos(3*t+.4)*S(p[:,2],0,.05))[:,None]; return b
    for l,seg in dict(near=44,mid=16,shadow=7).items():
        o.shape('milk',l); k=9 if l=='near' else 4 if l=='mid' else 2; th=np.linspace(0,math.pi/2,k+1); out=[(.1*math.sin(a),.1-.1*math.cos(a)) for a in th]; out[0]=(0,.0015)
        if l=='shadow': revolve('m_s',np.array(out+[(0,.097)]),seg,'husk',None,lambda p,t,s:np.full((len(p),3),.5)); continue
        def sh(p,t,s): n,m=NZ(p*[1,1,.35],26.,2.),NZ(p,50.,5.); return np.clip(.40+.13*n+.09*m,.12,1)[:,None]*np.array([1.,.86,.76])*(.75+.4*S(p[:,2],0,.09))[:,None]
        revolve('shell_'+l,np.array(out+[(.0962,.1002)]),seg,'husk',wav,sh,vscale=1.5)   # the hard shell and its broken rim
        fl=[(.0963,.1000),(.0935,.0995),(.0885,.0965),(.0865,.090)] if l=='near' else [(.0963,.100),(.0865,.091)]
        revolve('flesh_'+l,np.array(fl),seg,'dot',wav,lambda p,t,s:np.array([.90,.88,.82])[None]*(1+.05*NZ(p,40.))[:,None]*np.where(p[:,2]>.0998,.80,1.)[:,None],close=False,pbr=(.55,0,.15,0))
        pr=[(.0905,.0956),(.0868,.0948),(.05,.0946),(0,.0946)] if l=='near' else [(.0905,.0950),(0,.0946)]
        revolve('milk_'+l,np.array(pr),seg,'dot',None,lambda p,t,s:np.array([.90,.865,.79])[None]*np.where(np.hypot(p[:,0],p[:,1])>.088,.90,1.)[:,None],smooth=180,close=False,pbr=(.20,0,.55,0))
def build(o):
    stone(o); ash(o); milk(o)
    for s in('stone','ash','milk'): o.fit(s,('near','mid')); tuck(o,s,most=.02)
