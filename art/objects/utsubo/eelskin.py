# Skins of the moray, the two kraits and the hole. Along a body the picture gives the head more room than the rest: LONG(s) says where.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import numpy as np
from PIL import Image
from fishlib import S,pchip
from fishpaint import vn,fbm,mix,bump,hsh
PX=2048; F32=np.float32
LONG=lambda s:np.where(s<.12,s/.12*.30,.30+(s-.12)/.88*.70)
BACKL=lambda u:np.where(u<.30,u/.30*.12,.12+(u-.30)/.70*.88)
# keys: s -> top, belly, half width
MORAY=np.array([[0,.0010,-.0100,.0050],[.004,.0085,-.0140,.0088],[.014,.0150,-.0185,.0128],[.03,.0210,-.0235,.0160],[.048,.0285,-.0290,.0188],[.068,.0365,-.0355,.0218],[.09,.0430,-.0415,.0248],[.115,.0465,-.0450,.0262],[.16,.0455,-.0440,.0245],[.25,.0425,-.0415,.0232],[.45,.0420,-.0410,.0220],[.6,.0380,-.0365,.0190],[.75,.0300,-.0285,.0135],[.9,.0170,-.0160,.0062],[1,.0020,-.0020,.0010]])*[1,1,1,1.24]
def kr(th): return np.array([[0,.0012,-.0036,.0040],[.0025,.0048,-.0058,.0068],[.008,.0078,-.0074,.0092],[.018,.0096,-.0086,.0112],[.030,.0104,-.0092,.0114],[.045,.0098,-.0090,.0100],[.08,.0112,-.0104,.0106],[.2,.0148*th,-.0140*th,.0142*th],[.45,.0172*th,-.0165*th,.0166*th],[.7,.0152*th,-.0146*th,.0142*th],[.84,.0125,-.0120,.0104],[.885,.0165,-.0160,.0062],[.93,.0238,-.0232,.0042],[.965,.0235,-.0228,.0032],[.988,.0180,-.0175,.0022],[1,.0070,-.0070,.0008]])
KEYS=dict(moray=MORAY,krait=kr(1.),krait2=kr(1.06))
PR={k:pchip(np.sqrt(v[:,0]),v[:,1:]) for k,v in KEYS.items()}
def sect(k,s,t):
    r=PR[k](np.sqrt(np.clip(s,0,1))); top,bot,h=r[...,0],r[...,1],r[...,2]; m=(top+bot)/2; st,ct=np.sin(t),np.cos(t); e=.88 if k=='moray' else .94
    return np.sign(ct)*np.abs(ct)**e*h,m+(top-bot)/2*st
LINE=lambda s:-.004+.08*s                    # the gape: where the island's shader parts the jaws
CH=dict(moray=(0,0,2048,760),krait=(0,760,2048,300),krait2=(0,1060,2048,300),fin=(0,1360,2048,90),hole=(0,1452,590,590),mouth=(600,1456,400,240),eyeM=(1010,1456,160,160),eyeK=(1180,1456,160,160),tooth=(1350,1456,60,60),tube=(1420,1456,60,60))
def uv(c,u,v,pad=3): x,y,w,h=CH[c]; return np.stack([(x+pad+np.clip(u,0,1)*(w-2*pad))/PX,(y+pad+np.clip(v,0,1)*(h-2*pad))/PX],-1)
def field(c): x,y,w,h=CH[c]; return np.meshgrid(np.clip((np.arange(w)+.5-3)/(w-6),0,1),np.clip((np.arange(h)+.5-3)/(h-6),0,1))
def paint(o):
    import multiprocessing as mp
    C=np.full((PX,PX,3),.3,F32); H=np.zeros((PX,PX),F32)
    with mp.get_context('fork').Pool(4) as q:
        for R in q.map(some,(0,1,2,3)):
            for c,col,h,k in R: x,y,w,hh=CH[c]; C[y:y+hh,x:x+w]=col; H[y:y+hh,x:x+w]=np.asarray(h)*k
    K=bump(H,1.,1.); Image.fromarray((C[::-1]*255+.5).astype('u1')).save(o.dir+'utsubo_d.png'); Image.fromarray(((K[::-1]*.5+.5).clip(0,1)*255+.5).astype('u1')).save(o.dir+'utsubo_n.png')
def spotmap(X,Y,Z,s,t,k,n,seed,rad,gap,sr=(0,1)):
    r=np.random.default_rng(seed); d=np.full(s.shape,9.,F32); P=np.zeros((0,4)); ss=s[0]
    for i in range(n):
        cs=BACKL(np.array(r.uniform(*sr))); ct=r.uniform(-np.pi/2,1.5*np.pi); x,y=sect(k,cs,ct); q=rad(cs)*r.uniform(.72,1.28); c=np.array([float(x),float(y),float(cs),q])
        if len(P) and (((P[:,:3]-c[:3])**2).sum(1)<(gap*(q+P[:,3]))**2).any(): continue
        P=np.vstack([P,c]); i0,i1=np.searchsorted(ss,[cs-q*2.4,cs+q*2.4]); w=slice(i0,i1); e=r.uniform(.75,1.15); d[:,w]=np.minimum(d[:,w],np.sqrt((X[:,w]-c[0])**2+(Y[:,w]-c[1])**2+((Z[:,w]-c[2])*e)**2)/q)
    return d
def some(part):
    R=[]; put=lambda c,col,h=0.,k=1.: R.append((c,np.clip(col,0,1).astype(F32),h,k)); one=lambda u:np.ones_like(u)[...,None]
    if part==0:   # whitemouth moray: brown, thick with white spots edged dark, finer on the head; a black patch round the gill opening; white mouth
        u,v=field('moray'); s=BACKL(u); t=-np.pi/2+v*2*np.pi; x,y=sect('moray',s,t); up=np.sin(t); n=fbm(s*26,v*7,4); m=fbm(s*120+3,v*30,4); B=np.array([.300,.185,.095]); c=one(u)*B*(.72+.55*n+.18*(m-.5))[...,None]; c=mix(c,B*.55,S(.3,1.,up)*.45); c=mix(c,(.46,.33,.19),S(-.35,-1.,up)*.5)
        d=spotmap(x,y,s,s,t,'moray',5200,4,lambda q:.0021+.0030*float(S(.03,.22,q)),1.30); jit=.28*(m-.5); W=np.array([.92,.89,.80]); c=mix(c,B*.42,np.exp(-((d+jit-1.12)/.20)**2)*.62); c=mix(c,W,(1-S(.72,1.0,d+jit))*.95); c=mix(c,W*.92,(1-S(.5,.95,abs(vn(s*330,v*120)-.5)*4+.35))*.0)
        gy=LINE(s); mk=(s<.0865); lp=np.exp(-((y-gy)/.0030)**2)*(1-S(.078,.090,s)); c=mix(c,(.86,.80,.68),lp*.60); c=mix(c,(.10,.06,.05),np.exp(-((y-gy)/.0011)**2)*(1-S(.082,.087,s))*.8); c=mix(c,B*.45,np.exp(-(np.hypot((s-.090)/.006,(y-gy+.001)/.004))**2)*.75)
        c=mix(c,W,S(.976,.990,s)*.9); g=np.hypot((s-.128)/.0085,(y+.006)/.0062); c=mix(c,(.045,.030,.025),1-S(.80,1.45,g+.2*(m-.5))); sl=np.hypot((s-.128)/.0050,(y+.006)/.0024)
        pores=0*s
        for q in (.006,.013,.022,.032): pores=np.maximum(pores,np.exp(-(np.hypot(s-q,y-gy-.0045)/.0007)**2)); pores=np.maximum(pores,np.exp(-(np.hypot(s-q-.004,y-gy+.0042)/.0007)**2))
        c=mix(c,(.05,.03,.03),pores*.8); no=np.hypot(s-.036,(y-.0205))/.0016; c=mix(c,(.04,.03,.03),np.exp(-no**4)*.9); er=np.hypot(s-.044,y-.0145)/.0066; c=c*(1-.35*np.exp(-((er-1.05)/.18)**2))[...,None]
        fo=np.exp(-((((s*60+.10*np.cos(t))%1)-.5)/.10)**2)*S(.07,.12,s)*(1-S(.17,.24,s)); c=c*(1-.13*fo)[...,None]; h=.0010*(m-.5)+.00035*(fbm(s*420,v*110,3)-.5)-.0011*fo+.0004*np.exp(-d**2)-.0022*np.exp(-sl**2)+.0010*np.exp(-((er-1.2)/.2)**2); put('moray',c,h,1900.)
        u,v=field('mouth'); d=2*np.abs(u-.5); c=mix(one(u)*np.array([.70,.655,.60]),(.62,.44,.41),np.maximum(S(.30,.80,v),S(.55,.05,d)*.55)*.85); c=mix(c,(.22,.10,.09),S(.55,.92,v)*.95); c=c*(1-.10*np.exp(-((u-.5)/.05)**2))[...,None]; put('mouth',c,.8*np.sin(v*70)*S(.2,.6,1-d))
        u,v=field('tooth'); put('tooth',one(u)*np.array([.97,.96,.92])); u,v=field('tube'); put('tube',mix(mix(one(u)*np.array([.46,.31,.18]),(.80,.72,.56),S(.4,.8,v)),(.05,.03,.03),S(.90,.96,v)))
        u,v=field('fin'); s=u; n=fbm(s*40,v*3,4); c=one(u)*B*(.95+.6*n)[...,None]; q=spotfin(s,v); c=mix(c,W,q*.9); c=mix(c,(.80,.76,.62),S(.80,.96,v)*.75*(1-S(.94,1,s)*.0)); ry=np.exp(-((((s*190)%1)-.5)/.16)**2); c=c*(1-.13*ry)[...,None]; c=mix(c,W,S(.972,.988,s)*.9); put('fin',c,1.0*ry)
    for i,k in ((1,'krait'),(2,'krait2')):
        if part!=i: continue
        u,v=field(k); s=BACKL(u); t=-np.pi/2+v*2*np.pi; x,y=sect(k,s,t); up=np.sin(t); n=fbm(s*30,v*5,4); m=fbm(s*160,v*30,3); D=np.array([.040,.040,.052])
        a_,b_=s*205,v*22.; E1=np.full(s.shape,9.); E2=E1.copy(); id_=0*s   # six-sided scales in slanting rows
        for dj in (-1,0,1):
            rw=np.floor(b_)+dj; o_=.5*np.mod(rw,2)
            for di in (-1,0,1): ci=np.floor(a_-o_)+di; q_=np.hypot(a_-o_-ci-.5,(b_-rw-.5)*.87); nr=q_<E1; id_=np.where(nr,hsh(ci,np.mod(rw,22)),id_); E2=np.where(nr,E1,np.minimum(E2,q_)); E1=np.where(nr,q_,E1)
        sc=S(.02,.20,E2-E1); on=S(.035,.05,s)
        if i==1:
            G=np.array([.50,.585,.695]); Y=np.array([.91,.79,.30]); c=one(u)*G*(.86+.26*n)[...,None]; c=mix(c,np.array([.89,.84,.52]),S(.05,-.65,up)*.85); nb=36; ph=(s-.052)*nb/.948; w=.27+.03*(hsh(np.floor(ph),ph*0)-.5)*2-.055*S(.1,-.9,up); bd=1-S(w-.025,w+.025,abs(ph%1-.5)); bd=bd*S(.045,.055,s)
        else:
            G=np.array([.43,.50,.555]); Y=np.array([.50,.47,.40]); c=one(u)*G*(.84+.28*n)[...,None]; c=mix(c,np.array([.76,.73,.55]),S(.05,-.65,up)*.85); nb=39; ph=(s-.050)*nb/.95; w=.33+.03*(hsh(np.floor(ph),ph*0)-.5)*2-.19*S(.55,-.75,up); bd=1-S(w-.03,w+.03,abs(ph%1-.5)); bd=bd*S(.043,.052,s)
        c=mix(c,D*(1.2 if i==1 else 1.6),bd*.96); gy=-.0012-.030*s
        hd=1-S(.040,.050,s+.006*np.cos(t)**2)
        if i==1:   # black head, yellow snout and upper lip, the yellow running back over each eye
            c=mix(c,D*1.2,hd); yl=np.maximum(1-S(.0078,.0105,s+.003*np.clip(up,0,1)),np.exp(-((up-.80)/.13)**2)*(1-S(.017,.024,s))); yl=np.maximum(yl,S(-.02,.06,(y-gy)/.004)*(1-S(.40,.62,(y-gy)/.0065))*(1-S(.022,.028,s))); yl=np.maximum(yl,S(-.30,-.62,up)*(1-S(.020,.034,s))*.75); c=mix(c,Y,np.clip(yl,0,1)*.94)
        else: c=mix(c,D*2.2,hd*S(-.75,-.35,up)); c=mix(c,np.array([.42,.40,.36]),(1-S(.010,.022,s))*.75); c=mix(c,Y*1.2,np.maximum(S(0,.05,(y-gy)/.004)*(1-S(.35,.6,(y-gy)/.0065)),S(-.35,-.65,up))*hd*.65)
        c=c*(1+on*(.13*(id_-.5)-.22*(1-sc)))[...,None]; h=.00042*sc*on
        # shields of the head: a few straight seams
        se=np.maximum(np.exp(-((abs(x)-.0)/.00035)**2)*(up>0)*S(.0045,.006,s)*(1-S(.012,.0125,s)),0*s)
        for q,b in ((.0052,.0),(.0112,.12),(.0205,-.1),(.0310,.15)): se=np.maximum(se,np.exp(-((s-q-b*abs(x))/.00040)**2)*S(.0,.3,up))
        for q in np.arange(.003,.028,.0036): se=np.maximum(se,np.exp(-((s-q)/.00035)**2)*(abs((y-gy))<.0026)*.8)
        c=c*(1-.38*se*(1-on))[...,None]; h=h-.0003*se*(1-on); ml=np.exp(-((y-gy+.0002*np.sin(s*420))/.00042)**2)*(1-S(.026,.029,s))*S(.0,.002,s); c=mix(c,(.02,.018,.018),ml*.9); h=h-.0006*ml
        no=np.hypot(s-.0042,y-.0022)/.0007; c=mix(c,(.02,.02,.02),np.exp(-no**4)*.95); er=np.hypot(s-.0128,y-.0030)/.0021; c=mix(c,(.02,.02,.02),1-S(.95,1.2,er))
        c=mix(c,c*.82,S(.90,.96,s)*S(.4,.9,vn(s*200,v*3))*.35); put(k,c,h,3000.)
    if part==3:
        u,v=field('eyeM'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); a=vn(np.arctan2(Y,X)*7+30,r*3); c=one(u)*np.array([.90,.84,.66])*(.72+.5*a)[...,None]; c=mix(c,(.72,.42,.16),np.exp(-((r-.50)/.07)**2)*.7); c=mix(c,(.12,.08,.06),S(.76,.96,r)); c=mix(c,(.012,.014,.018),1-S(.38,.44,r)); put('eyeM',c)
        u,v=field('eyeK'); X,Y=u*2-1,v*2-1; r=np.hypot(X,Y); c=mix(one(u)*np.array([.10,.09,.075]),(.03,.03,.03),S(.7,.95,r)); c=mix(c,(.006,.007,.010),1-S(.48,.56,r)); put('eyeK',c)
        # the hole: seen straight on; dark inside, worn rock and pink crust round it
        u,v=field('hole'); x,y=(u*2-1)*1.92,(v*2-1)*1.62; r=np.hypot(x/1.2,y); a=np.arctan2(y,x/1.2); wob=.10*(fbm(np.cos(a)*2.2+9,np.sin(a)*2.2,4)-.5)*2+.07*(fbm(x*4,y*4,3)-.5)*2; n=fbm(x*2.2+4,y*2.2,5); m=fbm(x*9,y*9+7,5); f=fbm(x*30,y*30,3); c=one(u)*np.array([.47,.42,.35])*(.62+.55*n+.35*(m-.5)+.18*(f-.5))[...,None]
        c=mix(c,(.56,.34,.40),S(.52,.66,fbm(x*3.1+31,y*3.1,4))*.65); c=mix(c,(.32,.34,.20),S(.55,.70,fbm(x*3.7+61,y*3.7,4))*.55); c=mix(c,(.72,.66,.56),S(.66,.80,m)*.5); c=c*(1-.55*S(.62,.80,vn(x*13,y*13))*S(.4,.7,n))[...,None]
        q=r+wob*.8; c=c*(1-.60*(1-S(.50,.92,q)))[...,None]; c=mix(c,(.012,.013,.014),1-S(.36,.66,q)); put('hole',c,.040*(m-.5)*S(.5,.8,q)+.016*(f-.5)*S(.5,.8,q)+.02*n,300.)
    return R
def spotfin(s,v):
    a,b=s*105,v*2.0; i,j=np.floor(a),np.floor(b); d=9.
    for di in (-1,0,1):
        for dj in (-1,0,1): p,q=i+di,j+dj; d=np.minimum(d,np.hypot(a-p-.5-.5*(hsh(p,q)-.5),b-q-.5-.4*(hsh(p+9,q+3)-.5))/(.30+.12*hsh(p+3,q+8)))
    return 1-S(.75,1.05,d)
