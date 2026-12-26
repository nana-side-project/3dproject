# The five large fish: proportions follow today's outlines (src/ocean/bony.ts, sharkGeometry); fin counts and markings after the published descriptions named in the report.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
from kinds import *
from fishlib import *
import fishlib as fl
K={}; P={}
def kind(i,**k): K[i]=k
BIG=dict(near=dict(rings=44,cols=17,eye=(5,20),fc=1.,rows=5,cav=1,lips=1),mid=dict(rings=18,cols=9,eye=(2,9),fc=.5,rows=2,cav=1),far=dict(rings=7,cols=5,eye=None,fc=.34,rows=1,cav=0))
def teeth(rows,r=.0026):
    """rows: [s, length, -1 hangs from the upper jaw, 1 stands on the lower]"""
    def go(f,m,uvb):
        for sg in (1,-1):
            for s,h,d,*w in rows: y=float(f.gape(s)); x=(w[0] if w else float(f.xof(s,y))*.86)*sg; q=(.985,.96) if w or d>0 else (1.10,1.13); cone(m,uvb,f,'tooth',[[x*(1. if w or d>0 else .88),y-d*(.004 if w or d>0 else .0015),s],[x*q[0],y+d*h*.5,s+.0008],[x*q[1],y+d*h,s+.002]],r,0,[s*.05,d*.01],5,(s,.0,-.2,0 if d<0 else 1))
    return go
def plates(f,m,uvb):
    """a triggerfish's front teeth: a row of four broad ones in each jaw, side by side behind the lips"""
    g=float(f.gape(0)); X=np.linspace(-1,1,17)
    for d in (1,-1):
        e=np.abs(np.sin(X*2*np.pi)); edge=g-.0012+d*(.0003+.0012*(1-e**.6)); root=np.full(17,g+(.0050 if d>0 else -.0075)); s=(.0020 if d>0 else .0036)+.0016*X**2; P=np.concatenate([np.column_stack([X*.0074,root,s+.0006]),np.column_stack([X*.0070,edge,s])]); F=np.array([t for i in range(16) for t in ((i,i+1,i+18),(i,i+18,i+17))]); W=isl(P); nr=normals(W,F)
        if nr[:,2].sum()<0: F=F[:,::-1]; nr=-nr
        nr=unit(nr+np.column_stack([np.tile(np.cos(X*2*np.pi)*np.sign(np.sin(X*2*np.pi))*.35,2),np.zeros((34,2))])); m.add(W,nr,uvb('tooth',np.column_stack([np.tile(X*.004,2),np.repeat([0,.004],17)])),F,0,np.tile([.004,.0,-.2,0 if d>0 else 1],(34,1)))
def spots(s,y,d,size,seed=0,keep=1.,var=.35):
    """irregular round spots, one to a cell of size d: signed distance from the nearest spot's rim (in lengths), its number"""
    best=np.full(s.shape,1.,F32); num=np.zeros(s.shape,F32); a,b=s/d+seed,y/d+seed*1.7
    for di in (-1,0,1):
        for dj in (-1,0,1):
            i,j=np.floor(a)+di,np.floor(b)+dj; h=hsh(i,j); h2=hsh(i+40,j+9); h3=hsh(i+11,j+77); q=np.hypot(a-i-.5-(h-.5)*.8,b-j-.5-(h2-.5)*.8)*d-size*(1+var*(h3-.5)*2)+np.where(hsh(i+5,j+31)>keep,9.,0.); k=q<best; best=np.where(k,q,best); num=np.where(k,h,num)
    return best,num
# ---------- titan triggerfish: 3 spines, D 25, A 24, no pelvic fins but a knobbed spine, a slit for a gill opening
def pelvicspine(f,m,uvb):
    s=.37; y=float(f.at(s)[1]); u,v=f.aru(np.array(s),np.array(-1.3)); 
    cone(m,uvb,f,'body',[[0,y+.012,s-.012],[0,y-.004,s+.018],[0,y-.014,s+.044]],.0085,0,[float(u),float(v)],7,(s,.75,.1,0))
kind('gomamongara',end=.735,full=.90,wide=.48,extras=[plates,pelvicspine],body=[[0,.018,-.019,.015],[.015,.033,-.034,.026],[.05,.066,-.064,.041],[.1,.114,-.103,.054],[.16,.162,-.142,.064],[.22,.196,-.170,.069],[.3,.208,-.188,.069],[.4,.190,-.178,.062],[.5,.150,-.140,.050],[.58,.103,-.097,.036],[.64,.066,-.062,.025],[.69,.050,-.046,.018],[.735,.044,-.041,.006]],
 mouth=dict(s=.030,y=.000,slope=-.05,lip=.011,open=.007,front=1.),eye=dict(s=.206,y=.098,r=.0185,iris=(.70,.62,.30),pupil=.42,rim=(.20,.22,.16),bulge=.42),gill=.250,ll=[.30,.10],
 dorsal=[spiny(3,.272,.350,[(0,.062),(.5,.040),(1,.014)],.75,.10),dict(soft=soft(25,.432,.682,[(0,.050),(.12,.076),(.35,.070),(.7,.044),(1,.020)],[(0,.5),(1,1.0)]))],
 anal=[dict(soft=soft(24,.432,.682,[(0,.046),(.12,.070),(.35,.064),(.7,.040),(1,.018)],[(0,.5),(1,1.0)]))],
 tail=dict(keys=sym([[0,.8635,0],[.45,.858,.050],[.82,.860,.090],[1,.875,.108]]),n=17,rays=12),
 pect=dict(s=.264,y=-.008,fan=[[-58,.040],[-15,.066],[22,.076],[58,.056]],open=40,root=.016,cup=.004))
def gomamongara(p):
    s,y=p['s'],p['y']; part=p['part']; D=A3(.085,.095,.10); O=A3(.80,.62,.27)
    if part!='body':
        o=out_(p); n=fbm(s*20,y*20,3)
        if part=='dorsal0': c=mix(flat(p,(.20,.21,.17)),(.66,.56,.30),S(.45,.6,(o*3.2+p['ray']*.35)%1)*.75); return rays(p,c,1.,.22,edge=D,edgek=.8,edgew=.10,branch=False)
        c=mix(flat(p,O*.92),A3(.88,.74,.38),S(.15,.6,o)*.6); c=mix(c,D*1.7,S(.26,.0,o)*(.75 if part in('dorsal1','anal0') else .3)); c=c*(.90+.2*n)[...,None]; w=dict(tail=.27,pect=.20).get(part,.30)
        return rays(p,c,1.,.20,edge=D,edgek=.94,edgew=w)
    top,bot,_=p['f'].at(s); up=(y-bot)/(top-bot); n=fbm(s*13+5,y*13,4); m=fbm(s*40,y*40+3,3)
    c=flat(p,(.255,.275,.200))*(.80+.45*n)[...,None]; c=mix(c,(.42,.40,.26),S(.55,.10,up)*S(.22,.34,s)*.6); c=mix(c,(.14,.17,.17),S(.72,1.,up)*S(.22,.3,s)*.55); head=1-S(.215,.262,s+.10*(y-.02)); c=mix(c,(.72,.57,.33),head*S(.86,.45,up)*(.88+.1*m)); c=mix(c,(.36,.33,.23),head*S(.70,.92,up))
    bd=abs(s-(.212+.30*np.clip(.085-y,-.05,.13)))-(.022+.05*np.clip(.09-y,0,.12)); c=mix(c,(.095,.115,.115),(1-S(-.006,.012,bd+.006*(n-.5)))*S(-.045,-.01,y)*.93)   # the dark band over the eye to the base of the pectoral fin
    ls=np.hypot(s*1.0,(y)*1.0); ms=np.exp(-((ls-(.062+.03*np.clip(-y,0,.1)))/.0085)**2); c=mix(c,(.10,.13,.15),ms*S(-.075,-.03,y)*(1-S(.045,.075,y))*.95); c=mix(c,(.80,.69,.52),(1-S(.026,.042,ls))*.85)       # dark moustache over pale lips
    for q in (.0,.018,.036): c=c*(1-.18*np.exp(-((y+.052+q+.5*(s-.12))/.0022)**2)*S(.08,.10,s)*(1-S(.17,.19,s)))[...,None]                                     # lines in the cheek
    gr=np.exp(-(((s-.165)/.026)**2+((y-.086-.25*(s-.165))/.006)**2)); c=c*(1-.55*gr)[...,None]
    c,h=skin(p,c,rows=(33,17),scale=.06,edge=.16,rim=(.80,.71,.40),rimk=.62*1.0,head=.0,cover=0,lateral=0,relief=1.2,lips=(.82,.71,.55))
    gs=np.hypot((s-.247+.35*(y-.022))/.0042,(y-.022)/.026); g=np.exp(-gs**4); c=mix(c,(.05,.05,.05),g*.95); h-=.006*np.exp(-gs**2); h+=.003*np.exp(-(np.hypot((s-.262)/.012,(y-.024)/.03))**2)
    pr=S(.60,.62,s)*(1-S(.70,.715,s))*np.exp(-((((y+.002)/.0125)%1-.5)/.16)**2)*np.exp(-(((s/.0165)%1-.5)/.16)**2)*(1-S(.024,.032,abs(y))); c=mix(c,D,pr*.8); h+=.004*pr; return c,h-.004*gr   # small spines on the tail stock
P['gomamongara']=gomamongara
# ---------- leopard coral grouper: VIII,11; A III,8; hollow-cut tail; many small blue spots, each ringed dark
kind('suji-ara',end=.790,full=.90,wide=.42,body=[[0,.004,-.024,.013],[.015,.022,-.039,.029],[.045,.044,-.056,.047],[.09,.071,-.073,.062],[.14,.092,-.087,.070],[.2,.107,-.096,.072],[.3,.115,-.100,.068],[.4,.111,-.094,.060],[.5,.098,-.082,.050],[.6,.077,-.064,.037],[.68,.057,-.048,.025],[.735,.047,-.041,.016],[.79,.044,-.039,.005]],
 mouth=dict(s=.104,y=.004,slope=-.31,lip=.009,open=.008),eye=dict(s=.100,y=.053,r=.0165,iris=(.76,.40,.20),pupil=.46,rim=(.40,.13,.09)),gill=.245,ll=[.50,.05],
 dorsal=[spiny(8,.250,.475,[(0,.024),(.2,.036),(.6,.034),(1,.030)],.5,.14,soft=soft(11,.490,.722,[(0,.040),(.35,.061),(.72,.062),(1,.034)],[(0,.6),(.7,.9),(1,1.0)]))],
 anal=[spiny(3,.558,.588,[(0,.016),(1,.036)],.6,.14,soft=soft(8,.598,.722,[(0,.046),(.4,.060),(.75,.056),(1,.030)],[(0,.7),(1,1.0)]))],
 tail=dict(keys=sym([[0,.922,0],[.4,.928,.042],[.78,.950,.086],[1,.942,.100]]),n=19,rays=15),
 pect=dict(s=.262,y=-.014,fan=[[-50,.080],[-12,.122],[18,.130],[50,.092]],open=34,root=.019),pelvic=dict(s=.272,fan=[[-52,.055],[-36,.098],[-14,.070],[4,.040]],open=16,root=.011))
def sujiara(p):
    s,y=p['s'],p['y']; part=p['part']; R=A3(.80,.235,.165); n=fbm(s*8+2,y*8,4); c=flat(p,R)*(.86+.26*n)[...,None]
    if part=='body':
        top,bot,_=p['f'].at(s); up=(y-bot)/(top-bot); c=mix(c,(.90,.52,.42),S(.42,.02,up)*.75); c=mix(c,(.50,.12,.10),S(.62,1.,up)*.45)
        sd=np.zeros_like(s)
        for a in (.30,.42,.555,.68): sd=np.maximum(sd,np.exp(-((s-a-.12*(up-1)-.02*(n-.5))/.026)**2)*S(.42,.85,up))
        c=mix(c,(.44,.10,.09),sd*.42)
    elif part=='pect': c=mix(flat(p,(.84,.42,.32)),(.93,.66,.55),S(.2,1,out_(p))); return rays(p,c,1.,.18)
    elif part=='pelvic': c=mix(c,(.90,.52,.42),.4)
    d,q=spots(s,y,.0165,.0021 if part=='body' else .0019,3.,.94); on=1.
    if part=='body': on=S(-.72,-.45,(y-(top+bot)/2)/((top-bot)/2))*S(.018,.026,s)
    c=mix(c,(.30,.06,.09),(1-S(.0004,.0026,d))*.70*on); c=mix(c,A3(.36,.66,.97),(1-S(-.0008,.0007,d))*on*.95)
    if part=='body':
        e=np.hypot(s-.100,y-.053)/.0165; c=mix(c,(.36,.62,.95),np.exp(-((e-1.22)/.10)**2)*(.35+.6*S(.4,.7,vn(np.arctan2(y-.053,s-.1)*3+9,e))) ) 
        return skin(p,c,rows=(92,34),scale=.02,edge=.035,lips=(.86,.42,.34),gill=.34,lateral=.10,relief=.45)
    o=out_(p)
    if part=='tail': c=mix(c,(.36,.10,.12),S(.80,.90,o)*.7); return rays(p,c,1.,.16,edge=(.93,.90,.90),edgek=.85,edgew=.05)
    return rays(p,c,1.,.16,edge=(.42,.36,.60),edgek=.45,edgew=.07)
P['suji-ara']=sujiara
# ---------- great barracuda: V, a wide gap, I,9; A II,8; the lower jaw out in front, fangs; bars on the back, inky blotches low on the rear flank, dusky fins with white tips
kind('onikamasu',end=.800,full=.86,wide=.47,extras=[teeth([(.014,.0060,1),(.021,.0100,-1),(.030,.0060,1),(.037,.0080,-1),(.046,.0060,1),(.057,.0070,-1),(.067,.0050,1),(.077,.0055,-1)],.0024)],body=[[0,.002,-.019,.010],[.02,.013,-.029,.019],[.06,.029,-.040,.031],[.12,.047,-.052,.043],[.2,.059,-.061,.050],[.3,.066,-.066,.053],[.42,.064,-.064,.050],[.55,.056,-.056,.042],[.65,.043,-.043,.031],[.73,.031,-.031,.020],[.8,.026,-.026,.006]],
 mouth=dict(s=.100,y=-.002,slope=-.16,lip=.004,open=.007,groove=.0055,line=.0045),eye=dict(s=.120,y=.024,r=.0150,bulge=.36,iris=(.80,.79,.68),pupil=.44,rim=(.34,.36,.36),bar=(.20,.22,.22)),gill=.206,ll=[.12,.02],
 dorsal=[spiny(5,.340,.420,[(0,.052),(.3,.054),(1,.018)],.65,.20),dict(soft=soft(10,.600,.672,[(0,.054),(.18,.046),(.45,.027),(1,.013)],[(0,.75),(1,1.6)]))],
 anal=[dict(soft=soft(10,.618,.690,[(0,.049),(.18,.042),(.45,.025),(1,.012)],[(0,.75),(1,1.6)]))],
 tail=dict(keys=sym([[0,.884,0],[.30,.902,.026],[.55,.912,.056],[.80,.944,.100],[.93,.955,.118],[1,.938,.112]]),n=21,rays=17,curve=.05),
 pect=dict(s=.214,y=-.020,fan=[[-40,.040],[-14,.074],[8,.084],[34,.050]],open=22,root=.011),pelvic=dict(s=.372,fan=[[-44,.03],[-30,.062],[-12,.042],[2,.022]],open=12,root=.007))
def onikamasu(p):
    s,y=p['s'],p['y']; part=p['part']; D=A3(.115,.125,.150)
    if part!='body':
        o=out_(p); c=flat(p,(.36,.40,.42)); 
        if part in('pect','pelvic'): return rays(p,mix(flat(p,(.52,.56,.57)),(.72,.76,.77),o),1.,.18)
        if part=='dorsal0': return rays(p,mix(c,(.55,.58,.58),S(.2,.9,o)*.6),1.,.2,branch=False)
        c=mix(flat(p,(.34,.37,.39)),D,S(.08,.45,o)); tip=S(.90,.985,abs(y)/.118)*S(.72,.92,o) if part=='tail' else S(.80,.95,o)*S(3.2,.5,p['ray']); c=mix(c,(.90,.91,.90),np.clip(tip,0,1)*.92); return rays(p,c,1.,.18)
    f=p['f']; top,bot,_=f.at(s); up=(y-bot)/(top-bot); n=fbm(s*14,y*14,4); m=fbm(s*50,y*30+4,3)
    c=flat(p,(.76,.80,.82))*(.95+.10*n)[...,None]; c=mix(c,(.95,.96,.95),S(.40,.08,up)*.85); c=mix(c,(.36,.43,.45),S(.56,.86,up)*.92); c=mix(c,(.21,.27,.29),S(.84,1.,up)*.7)
    k=(s-.235+.42*(up-.72)*.16)/.0268; q=np.exp(-((k%1-.5)/(.17+.05*(m-.5)))**2)*S(.50,.62,up+.10*(hsh(np.floor(k),np.floor(k)*0)-.5))*S(.225,.25,s)*(1-S(.75,.775,s)); c=mix(c,(.13,.17,.19),q*.62)                                     # some twenty bars over the back
    d,h_=spots(s,y*1.25,.030,.0062,8.,.50,.6); c=mix(c,(.045,.05,.055),(1-S(-.0016,.0016,d+.006*(m-.5)))*S(.38,.50,s+.1*(n-.5))*(1-S(.60,.72,up))*S(.02,.10,up)*.93)
    return skin(p,c,rows=(82,24),scale=.05,edge=.07,rim=(.93,.95,.95),rimk=.20,lips=(.46,.51,.52),gill=.22,lateral=.18,relief=.55)
P['onikamasu']=onikamasu
# ---------- live sharksucker: the first dorsal fin made into a sucking disc of 23 plates on the flat head; long dorsal and anal; a black stripe edged white
def disc(f,m,uvb):
    n,w=17,9; X,Y=np.meshgrid(np.linspace(0,1,n),np.linspace(-1,1,w),indexing='ij'); s=.014+.206*X; hw=.0375*(np.clip(1-abs(2*X-1)**3.2,0,1)**.42); x=hw*Y; q=np.array([[float(f.at(a)[0]) for a in s[:,0]]]).T; r=np.clip(1-abs(Y)**5,0,1)*np.clip(1-abs(2*X-1)**10,0,1)
    hs=np.array([float(f.at(a)[2]) for a in s[:,0]])[:,None]; sy=q*np.sqrt(np.clip(1-(x/np.maximum(hs,1e-3))**2*.8,0.05,1)); y=np.minimum(sy,q)-.006+.0135*r; P_=np.stack([x,y,s],-1).reshape(-1,3); F=[]
    for i in range(n-1):
        for j in range(w-1): a=i*w+j; F+=[(a,a+w,a+1),(a+1,a+w,a+w+1)]
    F=np.array(F); W=isl(P_); nr=normals(W,F)
    if nr[:,1].sum()<0: F=F[:,::-1]; nr=-nr
    fl2=np.stack([s,x],-1).reshape(-1,2); B=np.stack([Y,X],-1).reshape(-1,2)
    if hasattr(uvb,'tri'): uvb.tri('disc',fl2,F,B)
    m.add(W,nr,uvb('disc',fl2),F,0,np.stack([s,0*s+.75,0*s-.1,0*s],-1).reshape(-1,4))
kind('kobanzame',end=.900,full=.72,wide=.50,extras=[disc],body=[[0,.006,-.016,.012],[.02,.021,-.031,.030],[.06,.037,-.042,.045],[.13,.045,-.050,.049],[.22,.050,-.056,.047],[.35,.050,-.058,.042],[.5,.046,-.052,.034],[.65,.036,-.041,.024],[.78,.025,-.028,.014],[.86,.020,-.022,.008],[.90,.019,-.021,.003]],
 mouth=dict(s=.052,y=.002,slope=-.06,lip=.004,open=.003),eye=dict(s=.098,y=.006,r=.0125,iris=(.72,.66,.44),pupil=.50,rim=(.08,.08,.08)),gill=.205,
 dorsal=[dict(soft=dict(soft(38,.425,.855,[(0,.020),(.07,.056),(.25,.040),(.7,.024),(1,.014)],[(0,1.0),(1,1.3)]),cols=22))],
 anal=[dict(soft=dict(soft(36,.430,.855,[(0,.016),(.07,.046),(.25,.034),(.7,.022),(1,.012)],[(0,1.0),(1,1.3)]),cols=20))],
 tail=dict(keys=sym([[0,.986,0],[.5,.996,.032],[.85,1.0156,.058],[1,1.004,.062]]),n=15,rays=15),
 pect=dict(s=.220,y=.010,fan=[[-34,.040],[-8,.080],[14,.112],[38,.052]],open=24,root=.013),pelvic=dict(s=.226,fan=[[-34,.045],[-24,.090],[-10,.05],[2,.03]],open=8,root=.007))
def kobanzame(p):
    s,y=p['s'],p['y']; part=p['part']; G=A3(.40,.415,.42); D=A3(.050,.052,.058); W=A3(.88,.89,.88)
    if part=='disc':
        x=p['ray']; o=p['out']; k=o*23; e=(1-S(.90,.97,abs(x)))*S(.02,.04,o)*(1-S(.955,.975,o)); a=((k+.35*abs(x))%1); sl=S(.0,.25,a)*(1-S(.55,.95,a)); mid_=np.exp(-(x/.05)**2); c=mix(flat(p,(.24,.25,.25)),(.44,.45,.44),sl*e*.8); c=mix(c,(.10,.10,.10),e*(1-S(.02,.16,a))*.85); c=mix(c,(.20,.20,.20),mid_*e*.9); c=mix(c,(.17,.175,.18),(1-e)*.9); return c,(.0052*sl*(1-mid_)+.003*mid_)*e+.004*(1-e)
    if part!='body':
        o=out_(p); c=mix(flat(p,D*1.5),D,S(.1,.5,o))
        if part=='tail': c=mix(c,W,S(.70,.92,abs(y)/.060)*S(.35,.7,o)*.95); return rays(p,c,1.,.15)
        if part in('dorsal0','anal0'): return rays(p,mix(c,W,S(.72,.90,o)*S(9.,1.5,p['ray'])*.9),1.,.14,edge=W*.8,edgek=.5,edgew=.10)
        return rays(p,mix(c,(.5,.51,.5),S(.6,1,o)*.3),1.,.15)
    n=fbm(s*16,y*20,4); c=flat(p,G)*(.88+.25*n)[...,None]; top,bot,_=p['f'].at(s); up=(y-bot)/(top-bot); c=mix(c,(.56,.57,.56),S(.30,.0,up)*.5)
    yc=np.interp(s,[0,.05,.098,.25,.5,.9],[-.004,.002,.006,.006,.002,0]); w=np.interp(s,[0,.06,.12,.3,.6,.9],[.003,.0055,.0085,.0105,.0085,.0085]); d=abs(y-yc)-w; c=mix(c,W,np.exp(-((d-.0055)/.0042)**2)*.88); c=mix(c,D,1-S(-.001,.0015,d))
    return skin(p,c,rows=(110,40),scale=.02,edge=.02,lips=(.34,.34,.34),gill=.22,lateral=.0,relief=.25)
P['kobanzame']=kobanzame
