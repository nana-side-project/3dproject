# The eagle ray's skin, painted in lengths of the half span. The back's chart is the view from above; the sides of the head are folded out beside it.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import numpy as np
from PIL import Image
from fishlib import S
from fishpaint import vn,fbm,mix,bump
PX=2048; F32=np.float32; ZL,ZH=-.515,.575
LEAD=lambda a:.3-.6*np.power(a,1.05)+.05*np.sin(a*np.pi)*(1-a)-.035*S(.8,1,a)*a
TRAIL=lambda a:-.5+.2*a+.15*np.sin(np.clip(a,0,1)*np.pi)*np.power(np.clip(1-a,0,1),.4)-.035*S(.8,1,a)*a
CH=dict(back=(0,0,2048,1066),belly=(0,1066,1040,980),tail=(1050,1066,990,130),pelvic=(1050,1206,420,240),dorsal=(1480,1206,260,240),eye=(1750,1206,240,240),mound=(1050,1456,300,300),spine=(1360,1456,300,60))
def uv(c,u,v,pad=4): x,y,w,h=CH[c]; return np.stack([(x+pad+np.clip(u,0,1)*(w-2*pad))/PX,(y+pad+np.clip(v,0,1)*(h-2*pad))/PX],-1)
flat=lambda c,x,z:uv(c,(x+1)/2 if c=='back' else np.abs(x),(z-ZL)/(ZH-ZL))
def field(c): x,y,w,h=CH[c]; return np.meshgrid(np.clip((np.arange(w)+.5-4)/(w-8),0,1),np.clip((np.arange(h)+.5-4)/(h-8),0,1))
DARK=np.array([.088,.104,.135]); WHITE=np.array([.86,.885,.90]); BELLY=np.array([.90,.90,.875])
def slits(x,z):
    a=np.abs(x); g=0*x; l=0*x
    for k in range(5): zc=.166-.033*k-.10*(a-.085)*.35; sp=S(.060+.002*k,.068+.002*k,a)*(1-S(.102+.003*k,.112+.003*k,a)); d=z-zc; g=np.maximum(g,np.exp(-(d/.0032)**2)*sp); l=np.maximum(l,np.exp(-((d-.0085)/.006)**2)*sp)
    return g,l
MZ=lambda x:.325-1.2*np.abs(x)**2
def paint(o):
    import multiprocessing as mp
    C=np.full((PX,PX,3),.3,F32); H=np.zeros((PX,PX),F32)
    with mp.get_context('fork').Pool(3) as q:
        for R in q.map(some,(0,1,2)):
            for c,col,h in R: x,y,w,hh=CH[c]; C[y:y+hh,x:x+w]=col; H[y:y+hh,x:x+w]=h
    K=bump(H,1000.,1.); Image.fromarray((C[::-1]*255+.5).astype('u1')).save(o.dir+'madara_d.png'); Image.fromarray(((K[::-1]*.5+.5).clip(0,1)*255+.5).astype('u1')).save(o.dir+'madara_n.png')
def some(part):
    R=[]; put=lambda c,col,h=0.: R.append((c,np.clip(col,0,1).astype(F32),h)); one=lambda u:np.ones_like(u)[...,None]
    if part==0:
        u,v=field('back'); x=u*2-1; z=ZL+v*(ZH-ZL); a=np.abs(x); n=fbm(x*6+3,z*6,5); m=fbm(x*24,z*24+8,4); c=one(x)*DARK*(.78+.45*n+.14*(m-.5))[...,None]; c=mix(c,(.125,.112,.110),S(.45,.70,fbm(x*4+20,z*4,3))*.5); c=mix(c,DARK*1.35,S(.5,1.,a)*.5)
        r=np.random.default_rng(5); P=[]; s=np.zeros_like(x); q=np.zeros_like(x)
        for i in range(26000):   # spots thrown down one by one, none too near another
            cx,cz=r.uniform(-1,1),r.uniform(-.47,.56); aa=abs(cx); hd=cz>.19 and aa<.24
            if not hd and (aa>.985 or cz>LEAD(aa)-.006 or cz<TRAIL(aa)+.012): continue
            t=np.clip((LEAD(aa)-cz)/max(LEAD(aa)-TRAIL(aa),.02),0,1); rad=r.uniform(.0050,.0092) if hd else r.uniform(.0085,.0165)*(1-.45*aa)*(.72+.42*t); gap=(2.55 if hd else 2.75-.35*t)*rad
            if any((cx-p[0])**2+(cz-p[1])**2<(gap+p[2]*1.1)**2 for p in P): continue
            P.append((cx,cz,rad,r.random(),r.uniform(0,3.1),r.uniform(.74,1.),hd))
        for cx,cz,rad,ro,th,e,hd in P:
            i=np.searchsorted(x[0],[cx-rad*2.4,cx+rad*2.4]); j=np.searchsorted(z[:,0],[cz-rad*2.4,cz+rad*2.4]); k=(slice(*j),slice(*i)); dx,dz=x[k]-cx,z[k]-cz; p=dx*np.cos(th)+dz*np.sin(th); w=(-dx*np.sin(th)+dz*np.cos(th))/e; rr=np.hypot(p,w)/rad*(1+.30*(vn(x[k]*90+cx*50,z[k]*90)-.5)); ring=ro<(.24 if not hd else .0) and rad>.0095
            t=1-S(.84,1.10,rr); s[k]=np.maximum(s[k],t*(1-.93*(1-S(.44,.60,rr)) if ring else 1.)); q[k]=np.maximum(q[k],np.exp(-((rr-1.28)/.22)**2))
        c=c*(1-.28*q*(1-s))[...,None]; c=mix(c,WHITE*(.92+.12*(m[...,None]-.5)),s*.93)
        sp=np.hypot((a-.108)/.012,(z-.212)/.027); c=mix(c,(.02,.024,.032),1-S(.75,1.05,sp)); h=.0008*(fbm(x*220,z*220,3)-.5)+.0010*(fbm(x*55,z*55,3)-.5)-.006*np.exp(-sp**2)+.003*np.exp(-((sp-1.25)/.25)**2)
        ed=np.clip((LEAD(a)-z)/np.maximum(LEAD(a)-TRAIL(a),1e-3),0,1); c=mix(c,DARK*.7,S(.93,1.,ed)*S(.12,.2,a)*.7); h+=.0011*np.sin(a*110-z*30+3*n)*S(.3,.55,a)*(.3+.7*m); put('back',c,h)
    if part==1:
        u,v=field('belly'); x=u; z=ZL+v*(ZH-ZL); a=x; n=fbm(x*6+9,z*6,5); m=fbm(x*24,z*24+3,4); c=one(x)*BELLY*(.93+.09*n+.05*(m-.5))[...,None]; ed=np.clip((LEAD(a)-z)/np.maximum(LEAD(a)-TRAIL(a),1e-3),0,1)
        q=np.maximum(S(.80,.985,a+.05*(n-.5)),S(.82,.985,ed+.07*(n-.5))*S(.16,.45,a)); q=np.maximum(q,.6*S(.09,.0,ed)*S(.22,.5,a)); c=mix(c,DARK*2.2,q*.84); c=mix(c,(.80,.72,.68),.22*S(.55,.8,fbm(x*5+31,z*5,3)))
        g,l=slits(x,z); c=c*(1-.07*np.exp(-((a-.085)/.04)**2)*S(-.01,.03,z)*(1-S(.17,.20,z)))[...,None]; c=c*(1+.05*l)[...,None]; c=mix(c,(.30,.22,.21),g*.9); h=-.0045*g+.003*l
        dm=(z-MZ(x)); inn=1-S(.066,.076,a); mo=np.exp(-(dm/(.0034+.0012*n))**2)*inn; tp=(1-S(.0,.010,abs(dm)-.004))*inn; c=mix(c,(.75,.60,.56),tp*.55); c=mix(c,(.26,.16,.15),mo*.90); c=c*(1-.20*np.exp(-((dm+.002)/.011)**2)*inn)[...,None]; h+=-.010*mo+.003*np.exp(-((dm+.013)/.007)**2)*inn     # the mouth, a straight-lipped slot
        cu=z-(.338-.7*a**2+.0011*np.abs(np.sin(a*330+n*2))+.0012*n); fl_=1-S(.050,.066,a); cur=np.exp(-(np.minimum(cu,0)/.0050)**2)*(cu<0)*fl_; c=c*(1-.42*cur)[...,None]; c=mix(c,(.93,.88,.84),np.exp(-((cu-.004)/.005)**2)*(cu>0)*fl_*.5); h+=.0075*S(-.0016,.0010,cu)*(1-S(.008,.026,cu))*fl_                                                    # fringed flap of the nostrils
        no=np.hypot((a-.056+.35*(z-.352))/.0095,(z-.352)/.0060); c=mix(c,(.10,.07,.07),(1-S(.7,1.05,no))*.95); h-=.004*np.exp(-no**2)
        gr=z-(.432-1.4*a**2); G=np.exp(-(gr/np.where(gr<0,.013,.004))**2)*(1-S(.070,.105,a)); c=c*(1-.24*G)[...,None]; h+=.008*S(-.004,.003,gr)*(1-S(.01,.05,gr))*(1-S(.070,.105,a)); c=mix(c,(.42,.42,.44),S(.475,.55,z+.4*a*a)*.55); c=c*(1-.09*np.exp(-((z+.40+a*.2)/.012)**2)*(1-S(.05,.1,a)))[...,None]
        c=mix(c,(.36,.30,.29),np.exp(-(np.hypot(x,(z+.425)/1.9)/.011)**2)*.75); put('belly',c,h+.0007*(fbm(x*220,z*220,3)-.5)+.0009*(fbm(x*55,z*55,3)-.5))
    if part==2:
        u,v=field('tail'); n=fbm(u*50,v*5,3); up=S(.62,.45,v); c=one(u)*mix(one(u)*DARK*mix(.75,1.05,1-S(.0,.10,u)),(.30,.31,.33),S(.15,1.,u)*.5)*(.78+.42*n)[...,None]; c=mix(c,BELLY*.8,S(.68,.75,v)*S(.95,.88,v)*(1-S(.10,.30,u))); ri=.5+.5*np.cos(u*2*np.pi*70); c=c*(1-.10*ri*S(.1,.2,u))[...,None]; put('tail',c,.0008*(fbm(u*240,v*16,3)-.5)+.0005*ri*S(.1,.2,u))
        u,v=field('pelvic'); n=fbm(u*6,v*5,4); un=u>.5; w=np.where(un,u-.5,u)*2; c0=one(u)*DARK*(.85+.4*n)[...,None]
        for cx,cz,r_ in ((.35,.35,.075),(.62,.62,.07),(.30,.72,.06),(.68,.28,.065),(.50,.90,.04)): c0=mix(c0,WHITE,(1-S(.8,1.1,np.hypot(w-cx,(v-cz)*1.1)/r_))*(~un)*.9)
        c0=mix(c0,mix(one(u)*BELLY*.95,DARK*1.8,S(.72,.98,v)*.8),un*1.); put('pelvic',c0,.0008*np.sin(w*48)*S(.15,.6,v))
        u,v=field('dorsal'); n=fbm(u*5,v*5,4); put('dorsal',mix(one(u)*DARK*(.85+.4*n)[...,None],(.42,.44,.46),S(.8,1,v)*.35),.0008*np.sin(u*40+v*4)*S(.1,.4,v))
        u,v=field('eye'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); n=vn(np.arctan2(Y,X)*7+30,r*3); c=one(u)*np.array([.36,.31,.17])*(.7+.55*n)[...,None]; c=mix(c,(.05,.05,.055),S(.72,.95,r)); pu=1-S(.44,.51,np.hypot(X,Y+.20*(1-X*X))); c=mix(c,(.012,.014,.018),pu); put('eye',c)
        u,v=field('mound'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); n=fbm(u*7,v*5,4); c=one(u)*DARK*(.85+.35*n)[...,None]
        pass
        c=mix(c,(.36,.37,.38),.6*np.exp(-((r-.56)/.045)**2)); c=c*(1-.65*(1-S(.44,.52,r)))[...,None]; put('mound',c,.0015*np.exp(-((r-.57)/.06)**2))
        u,v=field('spine'); put('spine',one(u)*np.array([.74,.70,.60])*(.8+.3*fbm(u*8,v*4,3))[...,None],.001*np.abs(((u*24)%1)-.5)*2)
    return R
