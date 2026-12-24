import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
import mats
ASH=mats.extra('ash',d='kamado/ash_d.png',n='kamado/ash_n.png',rough=1.,nstr=.9,spec=.15,px=512,tri=2.6)
T3={'near':1500,'mid':380,'shadow':38}
def stone(o):
    p,F,c=boulder(23,(.168,.166,.150),12,.03,.75,(1.,1.,1.),(.70,.90),0.); p=turn(p,8,-6,30); lo,hi=p.min(0),p.max(0); p=(p-(lo+hi)/2)*np.array([.336,.336,.315])/(hi-lo); p[:,2]+=.288-p[:,2].max()   # chalk-white, pitted by the rain, one side fresh from the hammer
    n,m=NZ(p,13.),NZ(p,38.,3.); fresh=S(NZ(p,2.6,4.)+.2*n,-.05,.2)[:,None]; g=np.clip(c.mean(1),.3,1.2)[:,None]; c=g*(1.18+.07*n+.06*m)[:,None]*(np.array([1.04,1.12,1.25])*fresh+np.array([.72,.76,.82])*(1-fresh)); earth=S(p[:,2]+.02*n,.04,-.01)[:,None]; c=c*(1-.4*earth)+c*[.62,.50,.36]*.4*earth
    put(o,'stone',[(p,F,c)],'rock',{('stone',l):t for l,t in T3.items()},smooth=180)
def ash(o):
    for l,(seg,rn) in dict(near=(40,12),mid=(16,6),shadow=(7,2)).items():
        o.shape('ash',l); s=np.linspace(0,1,rn+1); pr=np.array([(.120*q,.060*(1-q)**1.15*(1+.55*q)-.012*q**8) for q in s])[::-1]
        def shape(p,t,q): r=np.hypot(p[:,0],p[:,1])/.12; Q=np.column_stack([p[:,0],p[:,1],0*r]); a=NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),1.8,2.); b=p.copy(); b[:,:2]*=(1+.09*a*r+.05*NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),5.,1.)*r)[:,None]; b[:,2]+=(1-r)*(.008*NZ(Q,18.)+.0035*NZ(Q,38.,2.))-.007*np.exp(-((p[:,0]-.03)**2+(p[:,1]+.03)**2)/.0008); return b
        def colour(p,t,q): n,m,k=NZ(p,16.),NZ(p,45.,3.),NZ(p,9.,6.); r=np.hypot(p[:,0],p[:,1])/.12; g=1.10+.10*n+.08*m+.18*S(k,.1,.9); g*=1-.30*S(r+.1*n,.75,1.0); return np.clip(g,.3,1.6)[:,None]*np.array([1.02,1.,.97])
        revolve('ash_'+l,pr,seg,ASH,shape if l!='shadow' else None,colour,close=False)
    r=np.random.default_rng(4); L=[]
    for i in range(13):   # charcoal the fire left, half sunk
        a,q=r.uniform(0,6.283),.105*math.sqrt(r.uniform(.03,1)); s=r.uniform(.0020,.0056); p,F,c=pebble(60+i,(s*1.5,s,s*.8),1,facets=8,soft=.01,lump=.05,cut=(.5,.9)); p=turn(p,r.uniform(-25,25),r.uniform(-25,25),r.uniform(0,360))+[q*math.cos(a),q*math.sin(a),.060*(1-q/.12)**1.15*(1+.55*q/.12)-s*.15]; L.append((p,F,np.array([.05,.05,.055])*r.uniform(.7,2.)+np.array([.5,.5,.49])*S(p[:,2]-p[:,2].min(),s*.7,s*.1)[:,None]))
    put(o,'char',L,ASH,{('ash','near'):19,('ash','mid'):4})
def milk(o):
    def wav(p,t,s): b=p.copy(); up=S(p[:,2],.05,.095); q=NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),3.2,3.)*.0030+NZ(np.column_stack([np.cos(t),np.sin(t),0*t]),13.,3.)*.0012; b[:,2]+=up*np.minimum(q,.0012); b[:,:2]*=(1+.012*np.cos(3*t+.4)*S(p[:,2],0,.05))[:,None]; return b
    for l,seg in dict(near=46,mid=22,shadow=7).items():
        o.shape('milk',l); k=8 if l=='near' else 4 if l=='mid' else 2; th=np.linspace(0,math.pi/2,k+1); out=[(.1*math.sin(a),.1-.1*math.cos(a)) for a in th]; out[0]=(0,.0015)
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
