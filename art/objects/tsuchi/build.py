import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../_daily'))
from daily import *
# Clay dug at the pond and thrown down in spadefuls: slumped lumps leaning on each other, wet and dark where they broke, a pale dry skin on top.
import mats
MAT=mats.extra('dugclay',d='tsuchi/clay_d.png',n='tsuchi/clay_n.png',rough=.86,nstr=.9,spec=.5,px=512,tri=2.2)   # the kit's clay has straw in it: that is daub
def tint(p,F,seed,wet=0.):
    """damp in the hollows and low down, drying pale on what sticks out"""
    n,m=NZ(p,6.,seed),NZ(p,22.,seed+3.); u=S(p[:,2]+.03*n,.0,.16); d=np.clip(.55*u+.25*n+.12*m-wet,0,1)[:,None]; return np.array([.66,.68,.70])*(1-d)+np.array([1.34,1.46,1.62])*d
def lump(seed,size,at,rx,ry,rz,sub=3,wet=0.,facets=6):
    p,F,c=pebble(seed,size,sub,facets=facets,soft=.028,lump=.07,fine=.05,pits=0,cut=(.38,.78)); p,F,_=seat(p,F,c,at,rx,ry,rz); return p,F,tint(p,F,seed,wet)*np.clip(c.mean(1),.6,1.2)[:,None]
def heap():
    rng=np.random.default_rng(4); D,F=ico(4); K=D[:,2]>-.35; P=D*[.375,.375,.118]; P*=(1+.14*NZ(D,2.6,3.)+.09*NZ(D,6.,1.))[:,None]; core=open_below(P,F,tint(P,F,1,.30),-.12); L=[core]
    for k,(r,a,z,s) in enumerate([(.06,.3,.095,.125),(.13,2.4,.085,.110),(.15,4.3,.080,.120),(.17,5.6,.062,.105),(.24,.9,.030,.115),(.25,1.9,.022,.100),(.27,3.1,.020,.115),(.26,3.9,.028,.090),(.28,5.0,.012,.110),(.29,6.1,.015,.105),(.34,1.4,-.030,.085),(.35,2.5,-.028,.090),(.34,4.5,-.035,.080),(.36,5.5,-.035,.070),(.33,4.9,-.035,.075),(.35,.4,-.035,.078),(.34,3.4,-.035,.082)]):
        L.append(lump(50+k,(s*1.22,s*.98,s*.80),(r*math.cos(a),r*math.sin(a),z),rng.uniform(-16,16),rng.uniform(5,22),math.degrees(a)+rng.uniform(-40,40),wet=rng.uniform(-.10,.22)))
    for k in range(12): a=k*2.4+.3; r=rng.uniform(.38,.44); s=rng.uniform(.014,.032); L.append(lump(90+k,(s,s*.8,s*.7),(r*math.cos(a)*.98,r*math.sin(a)*.98,-.05+s*.35),0,0,k*50,2,wet=-.15))
    return L
def one():
    """a chunk as the spade cut it: two clean faces, a torn back, the foot settled broad by its own weight"""
    D,F=ico(5); q=np.sign(D)*np.abs(D)**.62; p=q*[.150,.150,.118]; n,m=NZ(D,1.7,4.),NZ(D,5.,9.); tear=S(D[:,1]*.8-D[:,0]*.5+.3*n,-.15,.5); p*=(1+.09*n+(.03+.07*tear)*m+(.02+.045*tear)*NZ(D,12.,2.))[:,None]; w=np.zeros(len(D))
    for nn,d in((V(.55,-.78,.30),.108),(V(-.86,-.42,.28),.112),(V(.15,.1,1.),.106)): nn=unit(nn); c=(p@nn)-d; w=np.maximum(w,S(c,-.004,.003)); p=p-np.outer(np.maximum(c,0)*.95,nn)
    p[:,2]+=.112; low=S(p[:,2],.10,.0); p[:,:2]*=(1+(.17+.14*NZ(D*[1,1,0],2.4,7.))*low**1.4)[:,None]; p[:,2]=np.where(p[:,2]<.02,.02-(.02-p[:,2])*.35,p[:,2])
    lo,hi=p.min(0),p.max(0); p[:,:2]=(p[:,:2]-(lo+hi)[:2]/2)*.44/(hi-lo)[:2]
    c=tint(p,F,2)*(1-.34*w)[:,None]*(1+.10*m)[:,None]; c*=(1-.25*S(np.abs(p[:,2]-.055+.01*n),.012,.0)*(1-w))[:,None]
    for x,y,r in((-.055,.045,.017),(-.018,.060,.018),(.020,.062,.016)): d=np.hypot(p[:,0]-x,p[:,1]-y)+np.where(p[:,2]<.15,.05,0); p[:,2]-=.012*np.exp(-(d/r)**2); c*=(1-.22*np.exp(-(d/r)**2))[:,None]   # where fingers took hold
    return [(p,F,c)]+[lump(70+k,(s,s*.8,s*.7),(x,y,s*.4),0,0,k*70,2,wet=-.1) for k,(x,y,s) in enumerate([(-.185,-.125,.026),(.17,.155,.022),(.200,-.115,.016)])]
def build(o):
    H=heap()
    for l,T in (('near',[150]+[66]*17+[18]*12),('mid',[50]+[20]*17)): put(o,'heap_'+l,H[:len(T)],MAT,{('heap',l):T})
    for l,n,R in(('far',10,[(.44,-.10),(.435,-.02),(.27,.115)]),('shadow',8,[(.41,-.09),(.40,-.02),(.20,.065)])):
        o.shape('heap',l); t=np.arange(n)/n*6.2832; P=np.vstack([np.column_stack([r*np.cos(t)*(1+.05*np.sin(5*t+z*20)),r*np.sin(t)*(1+.05*np.sin(5*t+z*20)),z+.02*np.sin(3*t+z*30)]) for r,z in R]+[[[0,0,.172 if l=='far' else .134]]]); j=np.arange(n); k=(j+1)%n; F=np.concatenate([np.concatenate([np.stack([i*n+j,i*n+k,(i+1)*n+k],1),np.stack([i*n+j,(i+1)*n+k,(i+1)*n+j],1)]) for i in(0,1)]+[np.stack([2*n+j,2*n+k,0*j+3*n],1)]); add('h_'+l,P,F,MAT,uv=P[:,:2],col=tint(P,F,1,.05),smooth=180)
    L=one(); put(o,'lump_n',L,MAT,{('lump','near'):[1370,44,44,30]}); put(o,'lump_m',L[:1],MAT,{('lump','mid'):[340]}); put(o,'lump_f',L[:1],MAT,{('lump','far'):[54]}); put(o,'lump_s',L[:1],MAT,{('lump','shadow'):[38]})
    for s in('heap','lump'): o.fit(s); tuck(o,s,most=.05)
