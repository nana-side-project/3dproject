import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Clay dug at the pond and thrown down in spadefuls: slumped lumps leaning on each other, wet and dark where they broke, a pale dry skin on top.
import mats
MAT=mats.extra('dugclay',d='tsuchi/clay_d.png',n='tsuchi/clay_n.png',rough=.86,nstr=.9,spec=.5,px=512,tri=2.2)   # the kit's clay has straw in it: that is daub
def tint(p,F,seed,wet=0.):
    """damp in the hollows and low down, drying pale on what sticks out"""
    n,m=NZ(p,6.,seed),NZ(p,22.,seed+3.); u=S(p[:,2]+.03*n,.0,.16); d=np.clip(.55*u+.25*n+.12*m-wet,0,1)[:,None]; return np.array([.50,.53,.56])*(1-d)+np.array([1.12,1.24,1.40])*d
def lump(seed,size,at,rx,ry,rz,sub=3,wet=0.,facets=6):
    p,F,c=pebble(seed,size,sub,facets=facets,soft=.05,lump=.09,fine=.04,pits=0,cut=(.45,.82)); p,F,_=seat(p,F,c,at,rx,ry,rz); return p,F,tint(p,F,seed,wet)*np.clip(c.mean(1),.6,1.2)[:,None]
def heap():
    rng=np.random.default_rng(4); D,F=ico(4); P=D*[.36,.36,.115]; P*=(1+.16*NZ(D,2.6,3.)+.08*NZ(D,6.,1.))[:,None]; L=[(P,F)]
    for k,(r,a,z,s) in enumerate([(.06,.3,.095,.120),(.13,2.4,.085,.105),(.15,4.3,.080,.115),(.17,5.6,.062,.100),(.23,.9,.035,.110),(.24,1.9,.030,.095),(.26,3.1,.025,.110),(.25,3.9,.032,.088),(.27,5.0,.020,.105),(.28,6.1,.020,.100),(.33,1.4,-.005,.075),(.34,2.5,-.005,.080),(.33,4.5,-.008,.072),(.35,5.5,-.008,.062),(.33,4.9,-.005,.066),(.34,.4,-.008,.070),(.33,3.4,-.008,.074)]):
        L.append(lump(50+k,(s*1.15,s*.98,s*.82),(r*math.cos(a),r*math.sin(a),z),rng.uniform(-16,16),rng.uniform(5,22),math.degrees(a)+rng.uniform(-40,40)))
    p,F=fuse(L,.0105,5,-.046); n=NZ(p,11.,4.); m=NZ(p,30.,2.); q=p.copy(); q[:,2]+=(.006*n+.0028*m)*S(p[:,2],-.03,.02); r=np.hypot(q[:,0],q[:,1]); ed=S(q[:,2],.03,-.02); q[:,:2]*=(1+.05*ed*(1+NZ(p,7.,8.)))[:,None]
    # the creases between the spadefuls keep their damp: dark where the skin lies lower than its neighbourhood
    z=around(p,p[:,2],.045); low=S(z-p[:,2],.001,.016); c=tint(q,F,1,.05)*(1-.42*low)[:,None]*(1+.16*S(p[:,2]-z,.002,.014))[:,None]
    L=[(q,F,c)]
    for k in range(12): a=k*2.4+.3; r=rng.uniform(.39,.44); s=rng.uniform(.012,.028); L.append(lump(90+k,(s,s*.8,s*.7),(r*math.cos(a)*.98,r*math.sin(a)*.98,s*.30),0,0,k*50,2,wet=-.15))
    return L
def one():
    """a chunk as the spade cut it: two clean faces, a torn back, the foot settled broad by its own weight"""
    D,F=ico(5); q=np.sign(D)*np.abs(D)**.62; p=q*[.150,.150,.118]; n,m=NZ(D,1.7,4.),NZ(D,5.,9.); tear=S(D[:,1]*.8-D[:,0]*.5+.3*n,-.15,.5); p*=(1+.09*n+(.03+.07*tear)*m+(.02+.045*tear)*NZ(D,12.,2.))[:,None]; w=np.zeros(len(D))
    for nn,d in((V(.55,-.78,.30),.108),(V(-.86,-.42,.28),.112),(V(.15,.1,1.),.106)): nn=unit(nn); c=(p@nn)-d; w=np.maximum(w,S(c,-.010,.008)); p=p-np.outer(np.maximum(c,0)*.95,nn)
    p[:,2]+=.112; low=S(p[:,2],.10,.0); p[:,:2]*=(1+(.10+.07*NZ(D*[1,1,0],2.4,7.))*low**1.4)[:,None]; p[:,2]=np.where(p[:,2]<.02,.02-(.02-p[:,2])*.35,p[:,2])
    lo,hi=p.min(0),p.max(0); p[:,:2]=(p[:,:2]-(lo+hi)[:2]/2)*.44/(hi-lo)[:2]; P0=p.copy()
    p,F2=fuse([(p,F)],.0085,4); p[:,2]-=.022; w=w[nearest(P0,p)]; D=p-p.mean(0); D/=np.linalg.norm(D,axis=1)[:,None]; F=F2; m=NZ(D,5.,9.); n=NZ(D,1.7,4.)
    c=tint(p,F,2)*(1-.34*w)[:,None]*(1+.10*m)[:,None]; c*=(1-.25*S(np.abs(p[:,2]-.055+.01*n),.012,.0)*(1-w))[:,None]
    for x,y,r in((-.055,.045,.017),(-.018,.060,.018),(.020,.062,.016)): d=np.hypot(p[:,0]-x,p[:,1]-y)+np.where(p[:,2]<.15,.05,0); p[:,2]-=.012*np.exp(-(d/r)**2); c*=(1-.22*np.exp(-(d/r)**2))[:,None]   # where fingers took hold
    return [(p,F,c)]+[lump(70+k,(s,s*.8,s*.7),(x,y,s*.4),0,0,k*70,2,wet=-.1) for k,(x,y,s) in enumerate([(-.185,-.125,.026),(.17,.155,.022),(.200,-.115,.016)])]
def build(o):
    H=heap()
    for l,T in (('near',[1270]+[18]*12),('mid',[390])): put(o,'heap_'+l,H[:len(T)],MAT,{('heap',l):T})
    for l,n,R in(('far',10,[(.44,-.10),(.435,-.02),(.27,.115)]),('shadow',8,[(.41,-.09),(.40,-.02),(.20,.065)])):
        o.shape('heap',l); t=np.arange(n)/n*6.2832; P=np.vstack([np.column_stack([r*np.cos(t)*(1+.05*np.sin(5*t+z*20)),r*np.sin(t)*(1+.05*np.sin(5*t+z*20)),z+.02*np.sin(3*t+z*30)]) for r,z in R]+[[[0,0,.172 if l=='far' else .134]]]); j=np.arange(n); k=(j+1)%n; F=np.concatenate([np.concatenate([np.stack([i*n+j,i*n+k,(i+1)*n+k],1),np.stack([i*n+j,(i+1)*n+k,(i+1)*n+j],1)]) for i in(0,1)]+[np.stack([2*n+j,2*n+k,0*j+3*n],1)]); add('h_'+l,P,F,MAT,uv=P[:,:2],col=tint(P,F,1,.05),smooth=180)
    L=one(); put(o,'lump_n',L,MAT,{('lump','near'):[1370,44,44,30]}); put(o,'lump_m',L[:1],MAT,{('lump','mid'):[340]}); put(o,'lump_f',L[:1],MAT,{('lump','far'):[54]}); put(o,'lump_s',L[:1],MAT,{('lump','shadow'):[38]})
    for s in('heap','lump'): o.fit(s); tuck(o,s,most=.05)
