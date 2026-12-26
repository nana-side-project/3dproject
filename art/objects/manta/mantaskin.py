# The manta's skin: back, belly, cephalic fins, mouth, eye, painted in lengths of the half span
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import numpy as np
from PIL import Image
from fishlib import S
from fishpaint import vn,fbm,mix,bump
PX=2048; F32=np.float32
FRONT=lambda x:(lambda a:.325-.06*S(0,.2,a)-.46*np.maximum(0,(a-.2)/.8)**1.28)(np.abs(x))
BACK=lambda x:-.405+.21*np.abs(x)**.62
gape=lambda x:np.sqrt(np.maximum(0,1-(np.abs(x)/.14)**4))
def slits(x,z):
    """the five pairs of gill slits, where today's skin has them: how deep in one (0..1), the raised lip in front of it"""
    a=np.abs(x); g=0*x; l=0*x
    for k in range(5):
        x0,x1=.075+k*.002,.176+k*.005; sp=S(x0,x0+.014,a)*(1-S(x1-.012,x1,a)); dy=z-(.142-k*.037-.025*((a-.12)/.10)**2); g=np.maximum(g,(1-S(.0014,.0046,abs(dy)))*sp); l=np.maximum(l,np.exp(-((dy-.0085)/.006)**2)*sp)
    return g,l
# ---- the picture: back, belly, and small charts in the strip above them. (x0, y0, w, h) in pixels, row 0 at the bottom (v 0)
CH=dict(back=(0,0,2048,770),belly=(0,770,2048,770),cephA=(0,1546,330,500),cephB=(336,1546,330,500),oral=(672,1546,420,300),tail=(1100,1546,940,120),dorsal=(1100,1672,300,300),pelvic=(1410,1672,300,300),eye=(1720,1672,200,200),mound=(1720,1880,300,160),rim=(672,1852,420,60))
def uv(c,u,v,pad=4): x,y,w,h=CH[c]; return np.stack([(x+pad+np.clip(u,0,1)*(w-2*pad))/PX,(y+pad+np.clip(v,0,1)*(h-2*pad))/PX],-1)
ZL,ZH=-.44,.335
flat=lambda c,x,z:uv(c,(x+1)/2,(z-ZL)/(ZH-ZL))
# ---- the skin
DARK=np.array([.098,.112,.128]); PALE=np.array([.87,.885,.87])
def field(c):
    x,y,w,h=CH[c]; U=np.clip((np.arange(w)+.5-4)/(w-8),0,1); V=np.clip((np.arange(h)+.5-4)/(h-8),0,1); return np.meshgrid(U,V)
def win(x,z,cx,cz,r): i=np.searchsorted(x[0],[cx-r,cx+r]); j=np.searchsorted(z[:,0],[cz-r,cz+r]); return slice(*j),slice(*i)
def paint(o):
    import multiprocessing as mp
    C=np.full((PX,PX,3),.3,F32); H=np.zeros((PX,PX),F32)
    with mp.get_context('fork').Pool(3) as q:
        for R in q.map(some,(0,1,2)):
            for c,col,h in R: x,y,w,hh=CH[c]; C[y:y+hh,x:x+w]=col; H[y:y+hh,x:x+w]=h
    K=bump(H,1020.,1.); D=o.dir; Image.fromarray((C[::-1]*255+.5).astype('u1')).save(D+'manta_d.png'); Image.fromarray(((K[::-1]*.5+.5).clip(0,1)*255+.5).astype('u1')).save(D+'manta_n.png')
def some(part):
    R=[]; put=lambda c,col,h=0.: R.append((c,np.clip(col,0,1).astype(F32),h))
    def skinh(x,z): return .0009*(fbm(x*230,z*230,3)-.5)+.0011*(fbm(x*60+4,z*60,3)-.5)
    def scratch(x,z,n,seed,L=(.02,.12)):
        r=np.random.default_rng(seed); s=np.zeros_like(x)
        for i in range(n):
            cx,cz=r.uniform(-.85,.85),r.uniform(-.33,.22); a=r.uniform(-.7,.7)+(np.pi/2 if r.random()<.5 else 0); l=r.uniform(*L); w=r.uniform(.0007,.0018); k=win(x,z,cx,cz,l*.5)
            dx,dz=x[k]-cx,z[k]-cz; p=dx*np.cos(a)+dz*np.sin(a); q=-dx*np.sin(a)+dz*np.cos(a)+r.uniform(-3,3)*p*p; s[k]=np.maximum(s[k],np.exp(-(q/w)**2)*(1-S(l*.3,l*.5,abs(p)))*r.uniform(.3,1))
        return s
    if part==0: return back(put,skinh,scratch) or R
    if part==1: return belly(put,skinh,scratch) or R
    # cephalic fins: outer face dark, inner pale with a dusky rim
    for q in ('cephA','cephB'):
        u,v=field(q); n=fbm(u*3,v*4+3,4); f=fbm(u*22,v*26,3); c0=np.ones_like(u)[...,None]*DARK*(.80+.35*n+.12*(f-.5))[...,None]
        if q=='cephA': c0=mix(c0,PALE*np.array([.70,.72,.72]),(1-S(.10,.40,abs(u-.5)+.10*(n-.5)))*S(-.05,.25,v)*(1-S(.70,.97,v))*.62)
        else: c0=mix(c0,PALE*.62,.30*np.exp(-((v-.16)/.13)**2)*S(.3,.7,n))
        put(q,c0,.0009*(fbm(u*40,v*60,3)-.5)+.0006*np.sin(u*60)*S(.1,.4,v))
    # mouth: pale lips inside, the gill plates' filter ribs, dark at the back
    u,v=field('oral'); d=1-np.abs(v-.5)*2; rib=(.5+.5*np.cos(u*150+np.sign(v-.5)*4))**3*S(.22,.42,d)*(1-S(.75,1,d)); c=mix(np.ones_like(u)[...,None]*np.array([.42,.40,.40]),(.055,.05,.055),S(.02,.62,d)); c=mix(c,(.40,.38,.35),rib*.45*(1-S(.5,.9,d))); put('oral',c,.004*rib)
    u,v=field('rim'); put('rim',mix(np.ones_like(u)[...,None]*DARK*1.5,PALE*.60,1-S(.42,.58,v)))
    u,v=field('tail'); n=fbm(u*30,v*5,3); put('tail',np.ones_like(u)[...,None]*DARK*(.75+.4*n)[...,None],.0010*(fbm(u*160,v*18,3)-.5))
    for q in ('dorsal','pelvic'): u,v=field(q); n=fbm(u*6,v*6,4); un=S(.49,.51,u)*(q=='pelvic'); c0=np.ones_like(u)[...,None]*DARK*(.85+.35*n)[...,None]; c0=mix(c0,DARK*1.8,S(.82,1,v)*.5) if q=='dorsal' else mix(c0,mix(np.ones_like(u)[...,None]*PALE*.88,DARK*1.6,S(.45,.95,v)*.8),un); put(q,c0,.0010*np.sin(u*46+v*3)*S(.1,.5,v))
    u,v=field('mound'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); n=fbm(u*7,v*5,4); c0=np.ones_like(u)[...,None]*DARK*(.85+.3*n)[...,None]; c0=mix(c0,PALE*.70,S(-.15,-.6,Y)*.7); c0=mix(c0,PALE*.42,.7*np.exp(-((r-.47)/.05)**2)); c0=c0*(1-.6*(1-S(.34,.42,r)))[...,None]; put('mound',c0,.0022*np.exp(-((r-.50)/.07)**2)+.0010*np.exp(-((r-.70)/.05)**2))
    u,v=field('eye'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); n=vn(np.arctan2(Y,X)*7+30,r*3); c0=np.ones_like(u)[...,None]*np.array([.31,.28,.22])*(.75+.5*n)[...,None]; c0=mix(c0,(.05,.05,.055),S(.70,.95,r)); pu=1-S(.44,.52,np.hypot(X,Y*(1+.35*(Y>0)))); c0=mix(c0,(.012,.014,.018),pu); put('eye',c0)
    return R
def back(put,skinh,scratch):
    u,v=field('back'); x=u*2-1; z=ZL+v*(ZH-ZL); a=np.abs(x); xw=x+.012*(fbm(x*9,z*9)-.5); aw=np.abs(xw)
    n=fbm(x*7+3,z*7,5); m=fbm(x*26,z*26+8,4); c=np.ones_like(x)[...,None]*DARK*(.72+.52*n+.16*(m-.5))[...,None]
    c=mix(c,DARK*np.array([.80,.82,.86]),np.exp(-(x/.07)**2)*S(-.45,-.1,z)*.6)             # darker along the keel and over the head
    sw=.20-(aw-.13)*.62; wob=(fbm(x*11+40,z*11,3)-.5)*.075; d=z-sw-wob                         # shoulder patches: a soft-edged Y, brightest at the front, fading out backward (today's place and width)
    k=(1-S(.020,.105,np.maximum(d,0)*1.25))*np.exp(-(np.maximum(-d,0)/.085)**1.5)*S(.100,.225,aw)*(1-S(.34,.70,aw)); k*=.58+.42*fbm(x*6,z*6+70,4)+.22*(m-.5); c=mix(c,PALE*np.array([.80,.825,.835]),np.clip(k,0,.92))
    k=np.exp(-((z-FRONT(x)*1.0+.012)/.020)**2)*(1-S(.13,.17,a)); c=mix(c,PALE*.62,k*.35)      # a paler lip
    ed=np.clip((FRONT(x)-z)/np.maximum(FRONT(x)-BACK(x),1e-3),0,1); c=mix(c,PALE*.75,S(.86,.98,a)*S(.35,.75,ed)*.45); c=mix(c,DARK*1.55,S(.80,1.,ed)*S(.25,.5,a)*.5)
    sp=np.hypot(a-.150,z-.205)/.0075; c=c*(1-.7*np.exp(-sp**4))[...,None]                       # spiracle
    fl=S(.86,.95,vn(x*170,z*170))*S(.55,.8,vn(x*9+7,z*9)); c=mix(c,PALE*.5,fl*.14); sc=scratch(x,z,46,3); c=mix(c,PALE*.6,sc*.30)
    put('back',c,skinh(x,z)-.0007*sc-.0025*np.exp(-sp**2)+.0009*np.sin(a*120-z*40+3*n)*S(.35,.6,a)*(.3+.7*m))
def belly(put,skinh,scratch):
    u,v=field('belly'); x=u*2-1; z=ZL+v*(ZH-ZL); a=np.abs(x); n=fbm(x*6+9,z*6,5); m=fbm(x*24,z*24+3,4); c=np.ones_like(x)[...,None]*PALE*(.93+.09*n+.05*(m-.5))[...,None]
    ed=np.clip((FRONT(x)-z)/np.maximum(FRONT(x)-BACK(x),1e-3),0,1); q=np.maximum(S(.80,.985,a+.05*(n-.5)),S(.70,.96,ed+.12*(n-.5))*S(.26,.62,a)); q=np.maximum(q,.55*S(.16,.02,ed)*S(.45,.8,a)); c=mix(c,DARK*2.0,q*.86); c=mix(c,PALE*np.array([.80,.80,.78]),S(.30,.22,a)*S(.15,.32,z)*.35)
    g,l=slits(x,z); between=np.exp(-((a-.125)/.075)**2)*S(-.07,.0,z)*(1-S(.14,.19,z)); c=mix(c,PALE*np.array([.80,.79,.76]),between*.35); c=c*(1+.05*l)[...,None]; c=mix(c,(.10,.115,.125),g*.94)
    r=np.random.default_rng(11); s=np.zeros_like(x)                                                  # spots: belly behind the gills, some between them: the mark of this kind
    for i in range(74):
        if i<44: cx,cz=r.normal(0,.115),r.normal(-.15,.065)
        elif i<62: cx,cz=r.choice([-1,1])*r.uniform(.10,.165),.142-.037*(r.integers(0,4)+.5)+r.normal(0,.003)
        else: cx,cz=r.normal(0,.05),r.uniform(-.02,.13)
        if abs(cx)>.30: continue
        R=r.uniform(.0035,.0125)*(1 if i<44 else .60); th=r.uniform(0,3.1); e=r.uniform(.65,1.); k=win(x,z,cx,cz,R*2.2); dx,dz=x[k]-cx,z[k]-cz; p=dx*np.cos(th)+dz*np.sin(th); w=(-dx*np.sin(th)+dz*np.cos(th))/e; rr=np.hypot(p,w)/R*(1+.35*(vn(x[k]*140,z[k]*140)-.5)); s[k]=np.maximum(s[k],(1-S(.70,1.15,rr))*r.uniform(.75,1))
    c=mix(c,DARK*1.05,s*.93*(1-g)); sc=scratch(x,z,20,8); c=mix(c,PALE*.72,sc*.3); c=mix(c,DARK*1.3,np.exp(-(np.hypot(x,(z+.325)/1.8)/.012)**2)*.6)
    put('belly',c,skinh(x,z)-.0042*g+.0030*l-.0005*sc)
