# The body two seabirds share, span 1, head at +z, wings spread flat: the forms (planform, joints, body line) are those of src/ocean/seabird.ts, whose shader bends it,
# reached by the same numbers: _APART (0 body, 1 wing, 3 bill, 4 tail, 5 feet), _AK (what it means hangs on the part), _AFOLD (the wing's place laid along the flank).
from skin import *
T2=2*np.pi; S10=[0,.12,.24,.35,.47,.58,.70,.82,.92,1]; ST_=.6; VB=.42; HAND=.53
FORMS=dict(
 booby=dict(body=.31,w=.04,h=.038,neck=.62,head=1.,bill=.078,bw=.016,bh=.019,droop=.002,tail=.15,tailW=.028,shape='wedge',le=[0,.008,.014,.018,.022,.024,.008,-.016,-.04,-.066],ch=[.13,.126,.12,.115,.108,.098,.083,.064,.042,.01],fold=.3,feet=.05,eye=.14),
 tern=dict(body=.23,w=.03,h=.029,neck=.66,head=1.12,bill=.058,bw=.0075,bh=.009,droop=.003,tail=.14,tailW=.03,shape='fork',le=[0,.006,.012,.016,.022,.026,.006,-.024,-.054,-.088],ch=[.12,.116,.11,.104,.098,.088,.07,.05,.032,.008],fold=.29,feet=.022,eye=.17))
PROF=np.array([[0,.42,.36,.22],[.12,.76,.70,.10],[.3,.97,.95,0],[.47,1,1,0],[.6,.93,.97,.04],[.72,.70,.75,.16],[.8,.60,.62,.30],[.88,.66,.68,.36],[.95,.58,.58,.32],[1,.38,.40,.24]])
class Bird:
    def __init__(s,kind): s.f=FORMS[kind]; f=s.f; s.kind=kind; s.xs=.5*f['w']; s.ys=.38*f['h']; s.zs=.018; s.hip=s.prof(.3); e=s.prof(.93); s.eye=np.array([np.cos(.6)*e[0]*.98,e[2]+np.sin(.6)*e[1]*.98,s.z(.935)]); s.er=f['h']*f['eye']; s.bb=(s.prof(1.)[2],s.z(1.)); s.neckz=s.z(.76); s.chest=s.z(.62); s.tb=s.prof(.03)
    def z(s,t): return (np.asarray(t,float)-ST_)*s.f['body']
    def prof(s,t):
        """half width, half height, middle's height at t (0 tail .. 1 bill): today's keys, drawn smooth"""
        f=s.f; t=np.asarray(t,float); k=keys(np.clip(t,0,1),[(r[0],tuple(r[1:])) for r in PROF]); nk=1+(f['neck']/.62-1)*ss(t,.64,.70)*ss(t,.88,.82); hd=1+(f['head']-1)*ss(t,.81,.88); w=k[...,0]*f['w']*nk*hd; h=k[...,1]*f['h']*nk*hd; q=ss(t,.90,1.)**2; w=w+(f['bw']*.97-w)*q; h=h+(f['bh']*.99-h)*q; return w,h,k[...,2]*f['h']-.10*f['bh']*q
    # ---- body; v: .04 of it closes the tail end
    def tv(s,v): return (np.asarray(v,float)-.04)/.93   # .04 closes the tail end, the last .03 the brow under the bill's root
    def body(s,u,v):
        v=np.asarray(v,float); t=s.tv(v); w,h,y=s.prof(np.clip(t,0,1)); a=np.asarray(u,float)*T2; c,n=np.cos(a),np.sin(a); e=np.clip(v/.04,0,1); r=np.sqrt(np.clip(1-(1-e)**2,0,1)); keel=1+.05*bump(t,.5,.16)
        yy=np.where(n>0,np.abs(n)**.92*h,-np.abs(n)**1.02*h*keel); fc=np.clip((v-.97)/.03,0,1); lw,lh=(.755,.83) if s.kind=='tern' else (.95,.98); k1=np.clip(fc*2,0,1); k2=np.where(fc<.5,1,(1-fc)*2); w=w*(1-(1-lw)*k1)*k2; h=h*(1-(1-lh)*k1)*k2; y=y-.03*s.f['bh']*k1;   # (its last ring stands a hair outside the bill all round: closer, and the bill's corners come through)
        br=1-.06*bump(t,.89,.06)*np.where(n<0,1,0)*np.abs(n); return np.stack([c*w*r*br,y+yy*r,s.z(np.clip(t,0,1))-(1-e)*s.f['w']*.35+np.minimum(fc*2,1)*s.f['bh']*.50-np.maximum(fc-.5,0)*s.f['bh']*.4],-1)
    # ---- wing, the right one; v runs from the hind edge below (0) round the front (VB) to the hind edge above (1)
    def sec(s,v): v=np.asarray(v,float); return np.where(v<VB,-(VB-v)/VB,(v-VB)/(1-VB))
    def feath(s,st):   # which feather's tip stands at st (0..1 along the wing): secondaries 0..18, primaries 18..28
        st=np.asarray(st,float); k=np.clip((st-HAND)/(1-HAND),0,1); return np.where(st<HAND,18*st/HAND,18+10*(1-(1-k)**(1/1.25)) if False else 18+10*(1-(1-k)**(1/.80)))
    def tipof(s,S,w):   # the feather through (S,w) ends at st: its foot lies nearer the body, the more so the further out it grows
        lo=np.array(S,float)*1.; hi=np.ones_like(lo); sl=lambda x:.36*np.clip((x-.12)/.88,0,1)**2.1
        for _ in range(16): m=(lo+hi)/2; g=m-sl(m)*(1-w)<S; lo=np.where(g,m,lo); hi=np.where(g,hi,m)
        return (lo+hi)/2
    def tipat(s,n): k=(np.asarray(n,float)-18)/10; return HAND+(1-HAND)*(1-(1-k)**.80)
    def chord(s,S):
        f=s.f; S=np.asarray(S,float); le=keys(S,list(zip(S10,f['le']))); c=keys(S,list(zip(S10,f['ch']))); fr=s.feath(S)%1; d=(.02+.03*ss(S,.45,.6)+.045*ss(S,.6,.95))*ss(S,1.,.985)*np.abs(2*fr-1)**1.6; return le,c*(1-d*ss(S,.02,.08))
    def wing(s,S,v):
        q=s.sec(v); S=np.clip(np.asarray(S,float),0,1); u=np.abs(q)**1.5; le,c=s.chord(S); thk=.15-.1*S; th=c*thk*2.6*np.sqrt(np.maximum(u,1e-12))*(1-u); cam=c*.045*np.sin(np.pi*np.clip(u,0,1)); k=.5+.12*np.tanh(6*q); y=s.ys+cam+np.tanh(14*q)*th*k+np.sign(q)*.0004*ss(u,.3,.7)*(1-.0*u); return np.stack([s.xs+S*(.5-s.xs),y,s.zs+.034+le-u*c],-1)
    def folded(s,S,v,sg):
        f=s.f; q=s.sec(v); u=np.abs(q)**1.5; side=np.where(q>=0,1.,-1.); al=S*.82+u*.18; zf=s.zs+.02-al*f['fold']; yf=s.ys+.25*f['h']-.20*f['h']*ss(al,.16,0)-u*f['h']*(.95-.55*S)*(.35+.65*ss(S+.10*u,.02,.26))*(1-.4*al)-np.maximum(0,al-.6)*f['h']*.25
        t=np.clip(zf/f['body']+ST_,0,1); w,h,y=s.prof(t); e=np.minimum(1,np.abs((yf-y)/h)); half=w*np.sqrt(1-e*e); xf=np.maximum(half,f['w']*(.36-.25*al))+side*.0012*ss(u,0,.2)-.003+.0065*ss(u,.0,.22); return np.stack([sg*xf,yf,zf],-1)
    # ---- bill, tail, foot, eye
    def bill(s,u,v):
        f=s.f; v=np.asarray(v,float)*1.06-.06; a=np.asarray(u,float)*T2; c,n=np.cos(a),np.sin(a); k=np.clip(v,0,1); sl=s.kind=='tern'; w=f['bw']*((.58*(1-k)**.8+.42*np.exp(-k*9)*(1-k)) if sl else (1-k)**.75*.9+.1*(1-k))+.0005*(1-k**6); h=f['bh']*((.66*(1-k)**.75+.34*np.exp(-k*8)*(1-k)) if sl else (1-k)**.7*.85+.15*(1-k))+.0007*(1-k**6); gon=.10*f['bh']*bump(v,.42,.16)*np.where(n<0,1,0); y=s.bb[0]-.03*f['bh']-f['droop']*k*k
        tk=(1-.36*ss(v,.06,-.06))*(1-(.30 if sl else .16)*np.exp(-k*13)); return np.stack([c*np.abs(c)**.15*w*tk,y+n*(h+gon)*tk,s.bb[1]+v*f['bill']+.002*ss(v,.9,1.)],-1)
    def tlen(s,u): f=s.f; a=np.abs(u); return f['tail']*((1-.5*a**1.2) if f['shape']=='wedge' else (.48+.52*a**2.2))
    def tailf(s,side):
        f=s.f; w0=s.tb[0]; z0=s.z(.03)+.004; y0=s.tb[2]+s.tb[1]*.25
        def g(u,v):
            v=np.asarray(v,float); q=2*np.asarray(u,float)-1; k=np.abs(2*(((q+1)*6)%1)-1); L=s.tlen(q)*(1-(.05 if f['shape']=='wedge' else .03)*k**1.5*v*ss(np.abs(q),1.,.93)*ss(np.abs(q),.02,.12)); wide=w0*.8+(f['tailW']-w0*.8)*v*(1-(.35*v*np.abs(q) if f['shape']=='fork' else 0)); return np.stack([q*wide,y0+side*.0012*(1-v)+.004*(1-q*q)*v+side*.0002,z0-v*L],-1)
        return g
    def foot(s,side):
        L=s.f['feet']; hx=(.32 if s.kind=='tern' else .20)*s.f['w']; hy=s.hip[2]-1.0*s.hip[1]; hz=s.z(.3)
        def g(u,v):
            v=np.asarray(v,float); q=2*np.asarray(u,float)-1; k=ss(v,.28,1.); toe=np.abs(np.sin(q*np.pi)); l=np.where(v<.3,v,.3+(v-.3)*(1-.16*toe*k)); wd=.075-.02*bump(v,.15,.1)+(.29 if s.kind=='tern' else .12)*np.clip((v-.3)/.7,0,1)**.9; return np.stack([hx+q*wd*L,hy+.32*s.hip[1]*np.clip(1-v/.30,0,1)**1.5+side*L*(.045*(1-k)+.018*(1-toe)*(1-v))*np.sqrt(np.clip(1-q*q,0,1))+side*.0002+(0 if s.kind=='tern' else .20*l*L),hz-l*L],-1)
        return g
    def eyef(s,u,v):
        r=s.er*1.0; a=np.asarray(u,float)*T2; v=np.asarray(v,float); o=unit(np.array([.68,.46,.56] if s.kind=='tern' else [.75,.51,.42])); X=unit(np.cross([0,1.,0],o)); Yy=np.cross(o,X); rr=r*np.sin((1-v)*np.pi*.5); hh=r*.60*np.cos((1-v)*np.pi*.5); c=s.eye-o*r*.38; return c+X*(np.cos(a)*rr)[...,None]+Yy*(np.sin(a)*rr)[...,None]+o*hh[...,None]
    # ---- the feathers of a wing: number, place across it, base..tip, coverts or not
    def plume(s,S,q):
        f=s.f; c0=keys(S,list(zip(S10,f['ch']))); u=np.abs(q)**1.5*s.chord(S)[1]/c0; u0=.46-.46*ss(S,.56,.86); w=np.clip((u-u0)/(1-u0),0,1); st=s.tipof(S,w); n=s.feath(np.clip(st,0,.9999)); return dict(u=u,u0=u0,w=w,st=st,n=np.floor(n),fr=n%1,cov=ss(u-u0,.012,-.012))
    def vane(s,p,S):
        """relief and shade of the flight feathers and of the rows of coverts over them"""
        fr=p['fr']; e=np.minimum(fr,1-fr); edge=np.exp(-(e/.075)**2); shaft=np.exp(-((fr-.34)/.035)**2); barb=noise(uvp(p['st']*420+p['w']*60*np.where(fr<.34,-1,1),p['w']*14),1,3); fl=1-p['cov']
        n1=34; jx=fbm(uvp(S*14,p['u']*5),1,3,21); h1,l1,r1=scales(S+.010*jx,p['u']*1.+.020*noise(uvp(S*40,p['u']*9),1,5),n1,12,7,arc=.5,thin=.12); l1=l1*(.6+.4*ss(jx,-.5,.6)); h2,l2,r2=scales(S+.01,np.clip((p['u']-(p['u0']-.17))/.17,0,1),26,1,9,arc=.35,thin=.10); big=ss(p['u']-p['u0'],-.175,-.165)*p['cov']; small=p['cov']*(1-big)
        return dict(edge=edge*fl,shaft=shaft*fl,barb=barb,big=big,small=small,lip=l1*small+l2*big,h=(.00028*(ss(fr,0,.3)*.4+.6*ss(1-fr,0,.12))+.00010*shaft)*fl+.00030*h2*big+.00022*h1*small+.00002*barb,fl=fl)
def settle(K):   # which way each sheet looks
    for k,p in K.P.items():
        t={'tailT':(.5,.5,1,1),'tailB':(.5,.5,1,-1),'footT':(.5,.5,1,1),'footB':(.5,.5,1,-1),'wing':(.3,.8,1,1),'eye':(.3,.9,0,1)}.get(k if k in('tailT','tailB') else k.rstrip('R'))
        if t: p.sg*=1 if p.n(np.array([t[0]]),np.array([t[1]]))[0,t[2]]*t[3]>0 else -1
def assemble(o,B,P,states):
    """P: patches by name; states: {state: {patch: which}}"""
    prim=B.tipat(np.arange(18,28.01,.5)); arm=[0,.04,.10,.18,.26,.32,.38,.45]
    LV=dict(near=dict(body=(14,[0,.018,.04,.10,.18,.28,.38,.48,.56,.63,.69,.74,.79,.83,.87,.91,.945,.97,.985,1]),wing=(np.concatenate([arm,prim]),[0,.10,.22,.33,VB,.49,.60,.74,.88,1]),tail=(np.linspace(0,1,13),[0,.35,.7,.9,1]),bill=(8,[0,.12,.3,.5,.72,.9,1]),foot=(np.array([0,.25,.5,.75,1]),[0,.28,.6,1]),eye=(12,[0,.35,.7,1])),
            mid=dict(body=(7,[0,.05,.2,.42,.60,.74,.83,.92,.97,.985,1]),wing=(np.array([0,.17,.34,.52,.66,.80,.91,1]),[0,.24,VB,.60,.80,1]),tail=(np.linspace(0,1,7),[0,.6,1]),bill=(4,[0,.4,1]),foot=(np.array([0,.5,1]),[0,.3,1]),eye=(6,[0,1])),
            far=dict(body=(4,[0,.25,.6,.80,.97,1]),wing=(np.array([0,.40,.72,1]),[0,.33,VB+.07,1]),tail=(np.array([0,.25,.5,.75,1]),[0,1]),bill=(3,[.06,1]),foot=None,eye=None))
    def D(part,k,fold=None): return {'_APART':part,'_AK':k,**({'_AFOLD':fold} if fold else {})}
    def put(p,us,vs,part,k,mirror=False,poles=(False,False),fold=None,name=None):
        ob=p.mesh(us,vs,name=name,mirror=mirror,data=D(part,k,fold),poles=poles)
        if fold is None:   # everything but a wing folds to where it is
            me=ob.data; n=len(me.vertices); c=np.empty(n*3); me.vertices.foreach_get('co',c); c=c.reshape(-1,3); q=np.stack([c[:,0],c[:,2],-c[:,1]],1)
            for j in range(3): me.attributes.new(f'_AFOLD.{j}','FLOAT','POINT').data.foreach_set('value',q[:,j].astype(np.float32))
    st4=lambda *a:np.stack(np.broadcast_arrays(*[np.asarray(x,float) for x in a]),-1)
    if B.kind=='tern': LV['mid']['eye']=None   # (black in the black of the cap)
    for st,W in states.items():
        g=lambda k:P[W.get(k,k)]
        for lod,L in LV.items():
            o.shape(st,lod); n,vs=L['body']; put(g('body'),np.linspace(0,1,n+1),vs,0,lambda u,v:st4(np.clip(B.tv(v),0,1),0,0,0),poles=(True,True)); n,vs=L['bill']; put(g('bill'),np.linspace(0,1,n+1),vs,3,lambda u,v:st4(np.clip(v*1.06-.06,0,1),0,0,0),poles=(False,True))
            us,vs=L['tail']
            for k,sd in(('tailT',1),('tailB',-1)): put(g(k),us,vs,4,lambda u,v,sd=sd:st4(2*u-1,v,sd,0))
            for sg in(1,-1):
                us,vs=L['wing']; put(g('wing'),us,vs,1,lambda u,v,sg=sg:st4(u,np.abs(B.sec(v))**1.5,np.where(B.sec(v)>=0,1,-1),sg),mirror=sg<0,fold=lambda u,v,sg=sg:B.folded(u,v,sg),name=f'wing{sg}')
                if L['foot']:
                    us,vs=L['foot']
                    for k,sd in(('footT',1),('footB',-1)): put(g(k),us,vs,5,lambda u,v,sg=sg:st4(sg,v,2*u-1,0),mirror=sg<0,name=f'{k}{sg}')
                if L['eye']: n,vs=L['eye']; put(g('eye'),np.linspace(0,1,n+1),vs,0,st4(.935,0,0,0),mirror=sg<0,poles=(False,True),name=f'eye{sg}')
        o.shape(st,'shadow'); q=lambda name,f,wrap=False:Patch(P['body'].k,name,P['body'].r,f,None,wrap=wrap,flip=1)
        put(q('sb',lambda u,v:B.body(u,v)*[.96,.96,.99],True),np.linspace(0,1,5),[0,.3,.62,.8,.97,1],0,lambda u,v:st4(np.clip(B.tv(v),0,1),0,0,0),poles=(True,True)); put(q('sk',B.bill,True),np.linspace(0,1,4),[.06,1],3,lambda u,v:st4(np.clip(v*1.06-.06,0,1),0,0,0),poles=(False,True)); put(q('st',B.tailf(0)),np.array([0,.25,.5,.75,1]),[0,1],4,lambda u,v:st4(2*u-1,v,1,0))
        for sg in(1,-1): put(q('sw',lambda S,c:B.wing(S,VB+(1-VB)*c)-[0,.0006,0]),np.array([0,.36,.58,.82,1]),[0,1],1,lambda u,v,sg=sg:st4(u,v**1.5,1,sg),mirror=sg<0,fold=lambda u,v,sg=sg:B.folded(u,VB+(1-VB)*v,sg),name=f'sw{sg}')
