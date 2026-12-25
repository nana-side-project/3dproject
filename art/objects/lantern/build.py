# Lantern: the approved body (docs/proposals/look-acting/cast/lantern), part by part, each in the frame of its own joint. Written out with its joints by rig.py.
# Blender axes: x = the body's LEFT, front -y, up z. Island axes: x left, y up, z front.
# Against the approved shape: longer thigh and shin (+20, +10 mm: it can stand 12 cm taller), a seat 12 mm lower and slimmer (the box tips .30 any way without cutting it),
# front feet that open, a ring to sit on, a tray of three leaves in place of the hinged slate, a handle that swings.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import rig
# paint: colour, roughness, metal, coat, share of the wear texture  (the sample Dot's own values)
PAINT=dict(shell=('efebe1',.95,0,.35,1),orange=('ee8a2a',1,0,.3,1),teal=('35a89c',1,0,.3,1),joint=('23282c',1.15,0,0,1),rubber=('1b1d1f',.8,0,0,0),steel=('a9adb0',.8,1,0,1),bezel=('0a0c0e',.22,0,.6,0),finger=('6d777c',1,0,0,1),lens=('d9d2bf',.35,0,.8,0),tick=('8f9a9c',.6,0,0,0))
MT=Matrix.Translation; R_=lambda ax:(lambda a:Matrix.Rotation(math.radians(a),4,ax)); RX,RY,RZ=R_('X'),R_('Y'),R_('Z'); I=Matrix(); rad=math.radians; Rm=lambda a,x:Matrix.Rotation(a,4,x)
# ---- joints. A,B: thigh and shin; H: ankle above the sole; the hips and the standing feet are where they always were
A,B,H,HIP,OUT_=.25,.395,.042,.48,.22*math.sin(1.15)+.4*math.sin(.2)
def ik(out,up):
    q=(-out,-up); D=min(A+B-1e-3,math.hypot(*q)); b=math.acos((D*D-A*A-B*B)/(2*A*B)); return math.atan2(*q)-math.atan2(B*math.sin(b),A+B*math.cos(b)),b
HIPX=.215; HR=HIPX*math.sqrt(2); al,be=ik(OUT_-(HR-.2*math.sqrt(2)),H-HIP)   # (the hips 15 mm further out than on the approved body, so that the turned box clears them; the feet stay)
FACE=(0,-.2160,.110); PET=(0,-.0210,-.0115); STOW=(0,-.1825,.316)   # middle of the face, hinge of a petal, middle of the top leaf when stowed
REST={'Body':MT((0,0,HIP)),'Top':MT((0,0,HIP))}; REST['Dot']=REST['Top']@MT(FACE); REST['HandleBack']=REST['Top']@MT((0,.200,.166)); REST['Tray']=MT((0,-.238,.374))
for k in range(3): REST['Leaf'+'ABC'[k]]=MT((0,STOW[1],STOW[2]-.0068*k))
REST['Hip']=MT((HIPX,-HIPX,HIP))@Rm(rad(45),'Z'); REST['Thigh']=REST['Hip']@Rm(al,'X'); REST['Turn']=REST['Thigh']; REST['Shin']=REST['Thigh']@MT((0,0,-A))@Rm(be,'X'); REST['Foot']=REST['Shin']@MT((0,0,-B))@Rm(-al-be,'X')
for k in range(3): REST['Toe'+'ABC'[k]]=REST['Foot']@RZ(120*k)@MT(PET)   # A to the front of the leg, B to its left, C to its right
PIECES=[]; TOL=float(os.environ.get('TOL',.0012)); SMALL=0
def P(part,vfc,m,M=I,uvs=2.2,smooth=38,dust=True,uv=None,ring=0,disc=False,dustm=None):
    """add one piece to a part; dust gathers low down, as on Dot"""
    v,f=vfc[0],vfc[1]; c=vfc[2] if len(vfc)>2 else np.ones((len(v),3)); v=np.asarray(v,float); c=np.array(c,float)*np.ones((len(v),3))
    if part=='Body' and M is not None: M=MT((0,0,-HIP))@M
    W=np.array(REST[part]@M); w=v@W[:3,:3].T+W[:3,3]
    if SMALL and np.ptp(w,axis=0).max()<SMALL: return
    if dust and part[:4] not in('Tray','Leaf'):
        z=w[:,2]; n=np.array([mn.noise(Vector(p*14)) for p in w]); k=np.clip((.13-z)/.13+n*.35,0,1)*.62+np.clip((.34-z)/.3,0,1)*np.clip(.2+n*.6,0,1)*.35; k=np.clip(k,0,.75)[:,None]; c=c*(1-k)+np.array([[.80,.70,.55]])*k
    if TOL and smooth==38: smooth=50   # (eight sides still read as round)
    a=PAINT.get(m); mat_='dot' if a else m; c=c*(np.array(lin(a[0])) if a else .62 if m=='solar' else 1); al_=np.ones(len(v)); data=None
    if disc: k=np.clip((.104-np.hypot(v[:,0],v[:,1]))/.012,0,1); al_=1-k*k*(3-2*k)        # what may glow of the dial: 1 less the vertex's alpha
    if m=='glow': x,y=v[:,0],v[:,1]; data={'_RING':np.column_stack([np.arctan2(x,y)/math.pi,y/.107,np.hypot(x,y)/.107,np.full(len(v),float(ring))]) if ring==1 else np.tile([0,0,0,float(ring)],(len(v),1))}
    o=add(f'{part}_{len(PIECES)}',v,f,mat_,uv=boxuv(v,f,uvs) if uv is None else uv,col=np.column_stack([c,al_]),M=M,smooth=smooth,pbr=(a[1]/1.25,a[2],a[3],a[4]) if a else None,data=data); PIECES.append((part,o)); return o
def ball(r,seg=16,k=8): return lathe([(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(.12,math.pi-.12,k)],seg)
def bolt(r,h=.006,seg=12):
    if TOL: return lathe([(r,0),(r*.96,h*.8),(r*.5,h,.9),(r*.42,h*.5,.35),(.0005,h*.5,.35)][:5 if r>.0045 else 2]+([] if r>.0045 else [(.0005,h)]),-8 if r<.010 else -10,False)
    return lathe([(r,0),(r*.98,h*.62),(r*.84,h),(r*.5,h,.9),(r*.44,h*.45,.35),(.0005,h*.45,.35)],seg,False)
def SC(n,r=None):   # how many sides: as many as keep a turned part within TOL of round, never more than asked for
    n=n if n>40 else max(8,round(n*.74)); return n if r is None or not TOL else max(6 if r<.012 else 8,min(n,math.ceil(math.pi*math.sqrt(max(r,1e-4)/(2*TOL)))))
def slim(p,loop=False):   # the points of a profile that show: the others lie within a share of TOL of the line between their neighbours
    p=list(p)
    while TOL and len(p)>3:
        best=None
        for i in range(0 if loop else 1,len(p) if loop else len(p)-1):
            a,b,c=p[i-1],p[i],p[(i+1)%len(p)]; sh=[q[2] if len(q)>2 else 1. for q in(a,b,c)]; A_,B_,C_=(np.array(q[:2],float) for q in(a,b,c)); d=C_-A_; L=np.hypot(*d) or 1e-9; t=float(np.clip(np.dot(B_-A_,d)/L/L,0,1)); e=float(np.hypot(*(B_-A_-d*t)))+.004*abs(sh[1]-(sh[0]*(1-t)+sh[2]*t))
            if e<TOL*1.35 and (best is None or e<best[0]): best=(e,i)
        if best is None: break
        p.pop(best[1])
    return p
_lathe=lathe; _rb=rbox
def lathe(prof,seg=28,c0=True):   # as lib.lathe, but a point is a point, and a hidden bottom can be left open
    n=SC(seg,max(p[0] for p in prof)) if seg>0 else -seg; apex=None; prof=slim(prof) if seg>0 else prof
    if prof[0][0]<=.0006: q=lathe([(p[0],-p[1],*p[2:]) for p in prof[::-1]],-n,c0=True); return q[0]*[1,1,-1],[t[::-1] for t in q[1]],q[2]
    if prof[-1][0]<=.0006: apex=prof[-1]; prof=prof[:-1]
    seg=n; t=np.linspace(0,2*np.pi,seg,endpoint=False); rs=[np.column_stack([p[0]*np.cos(t),p[0]*np.sin(t),np.full(seg,p[1])]) for p in prof]; cs=np.repeat([p[2] if len(p)>2 else 1. for p in prof],seg)
    v,f=loft(rs,cap0=c0,cap1=apex is None)
    if apex: n=len(v); f+=[(n-seg+j,n-seg+(j+1)%seg,n) for j in range(seg)]; v=np.vstack([v,[0,0,apex[1]]]); cs=np.append(cs,apex[2] if len(apex)>2 else 1.)
    return v,f,cs[:,None]*np.ones((1,3))
def rbox(w,d,h,r,R=None,k=2,ck=2):
    if TOL: k=1; ck=1 if (R or r)<.0075 else 2
    return _rb(w,d,h,r,R,k,ck)
X_=lambda x: frame((x,0,0),(1,0,0))
def closed(prof,seg):   # a lathed ring: profile goes round and meets itself
    prof=slim(prof,True) if seg>0 else prof; seg=SC(seg,max(p[0] for p in prof)) if seg>0 else -seg; t=np.linspace(0,2*np.pi,seg,endpoint=False); n=len(prof); v=np.concatenate([np.column_stack([p[0]*np.cos(t),p[0]*np.sin(t),np.full(seg,p[1])]) for p in prof]); c=np.repeat([p[2] if len(p)>2 else 1. for p in prof],seg)[:,None]*np.ones((1,3))
    f=[(i*seg+j,i*seg+(j+1)%seg,((i+1)%n)*seg+(j+1)%seg,((i+1)%n)*seg+j) for i in range(n) for j in range(seg)]; return v,f,c
def rod(pts,rs,seg=12,n=12):
    seg=SC(seg,max(rs)); n=max(3,round(n*(.7 if TOL else 1))); v,f,uv,c=tube(pts,rs,n,seg); N=seg+1; f=[tuple(q) for q in f]; keep=[i*N+j for i in range(n) for j in range(seg)]; mp={k:i for i,k in enumerate(keep)}; g=lambda k: mp[k] if k in mp else mp[k-seg]
    f=[tuple(g(k) for k in q) for q in f]; f.append(tuple(range(seg-1,-1,-1))); f.append(tuple(range((n-1)*seg,n*seg))); return v[keep],f

def shapes():
    global TOL
    z0=HIP
    # ================= Top: the box that turns and tips; its pivot is level with the hips
    EX=4.2; N_=44 if TOL else 64; ZA=[-.05,-.02,.02,.10,.18,.235]; AA=[.206,.2085,.210,.2105,.209,.206]; a=lambda z:float(np.interp(z,ZA,AA))
    def lv(z,i=0,sh=1.): return z3(sq(a(z)-i,a(z)-i,EX,N_),z),sh
    R=[(z3(sq(.150,.150,3.2,N_),-.0530),1.),(z3(sq(.166,.166,3.6,N_),-.0525),1.)]
    for t in np.linspace(.12,1,3 if TOL else 5): R.append(lv(-.052+.034*math.sin(t*math.pi/2) if 0 else -.052+.034*(1-math.cos(t*math.pi/2)),.034*(1-math.sin(t*math.pi/2))))
    def seam(z): return [lv(z-.0030,.0004),lv(z,.0050,.2),lv(z+.0030,.0004)] if TOL else [lv(z-.0030,.0004),lv(z-.0018,.0046,.25),lv(z+.0018,.0046,.25),lv(z+.0030,.0004)]
    R+=seam(-.004)+[lv(z) for z in((.10,) if TOL else (.04,.10,.16))]+seam(.214)
    for t in np.linspace(0,1,4): R.append(lv(.228+.018*math.sin(t*math.pi/2),.018*(1-math.cos(t*math.pi/2))))
    R.append((z3(sq(.170,.170,4,N_),.2465),1.)); v,f=loft([r[0] for r in R]); P('Top',(v,f,np.repeat([r[1] for r in R],N_)[:,None]*np.ones((1,3))),'shell')
    _q=sq(a(.1),a(.1),EX,N_); _q=_q[_q[:,1]>0]; _q=_q[np.argsort(_q[:,0])]; side=lambda x: float(np.interp(x,_q[:,0],_q[:,1]))
    def rr2(w,h,r,k):   # a rounded rectangle whose long edges have points enough to follow the bulge of the wall
        q=rrect(w,h,r,k); o=[]
        for i in range(len(q)): u,v=q[i],q[(i+1)%len(q)]; n=max(1,math.ceil(abs(v[0]-u[0])/.06)); o+=[u+(v-u)*t/n for t in range(n)]
        return np.array(o)
    def patch(face,x0,z0,w,h,r,off,m,bev=.0022,k=5,sh=1.,mid=None):
        if TOL: k=3 if min(w,h)>.05 else 2 if min(w,h)>.02 else 1
        """a plate bent to the side of the box; face: 0 front, 90 right (+x), 180 back, -90 left"""
        st=[(0,-.004),(0,off-bev),(bev,off)] if TOL else [(0,-.004),(0,off-bev),(bev*.3,off-bev*.3),(bev,off)]; n0=len(rr2(w,h,r,k)); q=[rr2(w-2*i,h-2*i,max(r-i,1e-4),k) for i,_ in st]; q=q if all(len(x)==n0 for x in q) else [q[0]*[1-2*i/w,1-2*i/h] for i,_ in st]; q+=[rr2(w,h,r,k)*s for s in((.66,.33) if w>.1 and h>.02 else ())]; vs=[]
        for e,o in zip(q,[o for _,o in st]+[off,off][:len(q)-len(st)]): x=e[:,0]+x0; vs.append(np.column_stack([x,[-side(t)-o for t in x],e[:,1]+z0]))
        v,f=loft(vs,cap0=False); P('Top',(v,f,np.full((len(v),3),sh)),m,RZ(face))
    def on(face,x,z,off=0): return RZ(face)@frame((x,-side(x)-off,z),(0,-1,0))
    # neck of the cap: a dark throat with an orange gasket, the roof standing clear of the box as on a lamp
    P('Top',loft([z3(sq(.176,.176,4,24 if TOL else 56),z) for z in(.244,.266)]),'joint'); 
    g=[z3(sq(.194-i,.194-i,4.2,36 if TOL else 64),z) for z,i in(((.2470,0),(.2535,0)) if TOL else ((.2465,.004),(.2475,0),(.2525,0),(.2540,.003)))]; P('Top',loft(g),'orange')
    # roof: a low hipped cap, 0.46 square as before, its flat crown at the old height
    rr=lambda i,z,k=5: z3(rrect(.46-2*i,.46-2*i,max(.050-i*.45,.012),k),z)
    v,f=loft([rr(.050,.2640,3),rr(.010,.2600,3),rr(.0008,.2625,3),rr(0,.2700,3),rr(.0045,.2745,3),rr(.0775,.3035,3),rr(.0830,.3065,3)] if TOL else [rr(.050,.2640),rr(.012,.2600),rr(.004,.2605),rr(.0005,.2630),rr(0,.2660),rr(0,.2700),rr(.0012,.2726),rr(.0045,.2745),rr(.0775,.3035),rr(.0805,.3055),rr(.0850,.3065)]); P('Top',(v,f),'shell')
    def slab(c,m,t,uv=None,**k):   # a thin plate over four corners given counter-clockwise from outside
        c=np.array(c,float); n=unit(np.cross(c[1]-c[0],c[2]-c[0])); mid=c.mean(0); e=.0010; top=c+n*t+(mid-c)/np.linalg.norm(mid-c,axis=1)[:,None]*e
        if m=='solar': P('Top',(top,np.array([[0,1,2,3]])),m,smooth=0,uv=uv,dust=False,**k)
        else: P('Top',(np.concatenate([c-n*.002,c+n*(t-e*.6),top]),[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,9,8),(5,6,10,9),(6,7,11,10),(7,4,8,11),(8,9,10,11)]),m,**k)
    for q in range(4):
        zz=lambda i:.2745+(i-.0045)/.073*.029; pt=lambda x,i,M=RZ(90*q): tuple(M@Vector((x,-(.23-i),zz(i))))
        slab([pt(-.186,.0100),pt(.186,.0100),pt(.133,.0720),pt(-.133,.0720)],'joint',.0010); c=[pt(-.176,.0135),pt(.176,.0135),pt(.1295,.0685),pt(-.1295,.0685)]; slab(c,'solar',.0018,uv=V((.0,.0),(1,.0),(.868,1/3),(.132,1/3)))
    slab([(-.1395,-.1395,.3065),(.1395,-.1395,.3065),(.1395,.1395,.3065),(-.1395,.1395,.3065)],'joint',.0018); s=.1335; slab([(-s,-s,.3065),(s,-s,.3065),(s,s,.3065),(-s,s,.3065)],'solar',.0028,uv=V((0,0),(1,0),(1,1),(0,1)))
    nv=Vector((0,-math.sin(math.atan2(.029,.073)),math.cos(math.atan2(.029,.073))))
    for q in range(4):   # a screw at the foot of each hip of the roof
        M=RZ(90*q+45); o=Vector((0,-(.230*math.sqrt(2)-.052),.2830)); P('Top',bolt(.0062,.0030),'steel',M@frame(o,(0,-.31,.95)))
    # face: a round porthole, screwed on, with an instrument's marks round the light
    FR_=frame((0,0,0),(0,-1,0),(1,0,0)); F0=frame((0,-.2020,.110),(0,-1,0),(1,0,0)); F=F0@Matrix.Diagonal((.962,.962,1,1))
    P('Top',closed([(.158,-.014),(.158,.0215),(.1565,.0232),(.150,.0232)],64),'rubber',F)
    P('Top',closed([(.1535,.020),(.1535,.0290),(.1515,.0325),(.1485,.0332),(.1420,.0332),(.1392,.0320),(.1385,.0290)],64),'shell',F)
    P('Top',closed([(.1388,.010),(.1388,.0305),(.1372,.0318),(.1355,.0312),(.1338,.0195),(.1338,.010)],64),'bezel',F,dust=False)
    P('Top',lathe([(.1345,.008),(.1345,.0170),(.1240,.0172),(.1230,.0155),(.0960,.0155),(.0950,.0172),(.0900,.0172),(.0890,.0140),(.0640,.0125),(.0630,.0142),(.0600,.0142),(.0590,.0112),(.0005,.0106)],48,False),'bezel',F,dust=False,disc=True)
    tv=[];tf=[]
    for i in range(48):
        L=.0062 if i%4==0 else .0032; th=2*math.pi*i/48; r1=.1322; w=.0011 if i%4==0 else .0007; n=len(tv)
        for r,s in((r1-L,-w),(r1,-w),(r1,w),(r1-L,w)): tv.append((r*math.cos(th)-s*math.sin(th),r*math.sin(th)+s*math.cos(th),.0177))
        tf.append((n,n+1,n+2,n+3))
    P('Top',(np.array(tv),np.array(tf)),'tick',F,dust=False,smooth=0)
    for i in range(8): t=2*math.pi*(i+.5)/8; P('Top',bolt(.0040,.0020,10),'steel',F@MT((.1457*math.cos(t),.1457*math.sin(t),.0325)))
    # the ring of light and the point of its eye: pivots at their own centres, so they can breathe and glance
    hot,rim=np.array(lin('c9fbff')),np.array(lin('2fb4cc'))
    pr=[(.0995,.0),(.0998,.0036),(.1030,.0062),(.1070,.0070),(.1110,.0062),(.1142,.0036),(.1145,.0)]; v,f,c=closed(pr[::2] if 0 else [pr[0],pr[2],pr[3],pr[4],pr[6]] if TOL else pr,-48 if TOL else 54); k=np.clip(np.abs(np.hypot(v[:,0],v[:,1])-.107)/.0075,0,1)[:,None]**2
    RING=F0@MT((0,0,.0172)); P('Top',(v,f,hot*(1-k)+rim*k),'glow',RING,dust=False,ring=1)
    v,f,c=lathe([(.0185,-.0020),(.0185,.0010),(.0165,.0052),(.0120,.0078),(.006,.0092),(.0005,.0096)],-20 if TOL else 28); k=np.clip(np.hypot(v[:,0],v[:,1])/.0185,0,1)[:,None]**2.5; P('Dot',(v,f,hot*(1-k)+rim*k),'glow',FR_,dust=False,ring=2)
    NG=26 if TOL else 40; rs=[(.1362,.0300),(.115,.0355),(.075,.0405),(.02,.0430)] if TOL else [(.1362,.0300),(.130,.0322),(.115,.0355),(.09,.0390),(.06,.0415),(.03,.0428),(.006,.0432)]; t=np.linspace(0,2*np.pi,NG,endpoint=False); v,f=loft([np.column_stack([r*np.cos(t),r*np.sin(t),np.full(NG,z)]) for r,z in rs],cap0=False); P('Top',(v,f),'glass',F,dust=False,smooth=180)
    # right side: louvred panel. left side: charging port and a latch panel. back: panel, badge, grab handle
    patch(90,0,.108,.232,.150,.030,.0010,'joint',bev=.0006); patch(90,0,.108,.224,.142,.026,.0035,'shell')
    for i in range(5): patch(90,0,.070+i*.019,.150,.0075,.0036,.0042,'joint',bev=.0005,k=2)
    for x in(-.097,.097):
        for z in(.052,.164): P('Top',bolt(.0044,.0022),'steel',on(90,x,z,.0028))
    patch(-90,.030,.108,.172,.150,.030,.0010,'joint',bev=.0006); patch(-90,.030,.108,.164,.142,.026,.0035,'shell'); patch(-90,.030,.158,.060,.014,.0065,.0052,'joint',bev=.001); patch(-90,.030,.158,.026,.009,.004,.0075,'finger',bev=.001)
    for x in(-.037,.097): P('Top',bolt(.0044,.0022),'steel',on(-90,x,.052,.0028))
    F2=on(-90,-.108,.108,-.006); P('Top',closed([(.030,.0),(.030,.010),(.0285,.0118),(.024,.0118),(.0225,.010),(.0225,.0)],32),'orange',F2); P('Top',lathe([(.0235,.0),(.0235,.0078),(.0210,.0085),(.0205,.0045,.5),(.0005,.0045,.5)],24),'joint',F2)
    for i in range(3): t=2*math.pi*i/3+math.pi/2; P('Top',lathe([(.0036,.004),(.0036,.0085),(.0028,.0092),(.0005,.0092)],10),'steel',F2@MT((.0105*math.cos(t),.0105*math.sin(t),0)))
    patch(180,0,.075,.250,.090,.022,.0010,'joint',bev=.0006); patch(180,0,.075,.242,.082,.018,.0035,'shell'); patch(180,-.078,.075,.030,.030,.0148,.0052,'teal',bev=.0012); patch(180,-.078,.075,.013,.013,.0063,.0068,'shell',bev=.001)
    for i in range(4): patch(180,.060,.054+i*.014,.078,.0055,.0026,.0042,'joint',bev=.0005,k=2)
    for x in(-.110,.110):
        for z in(.044,.106): P('Top',bolt(.0040,.0022,10),'steel',on(180,x,z,.0028))
    hx,hz=.082,.166
    for s in(-1,1): P('Top',lathe([(.0155,-.004),(.0155,.0050),(.0140,.0068),(.0005,.0068)],20),'joint',on(180,s*hx,hz))
    hp=[(-hx,.0,0),(-hx,.026,0),(-hx+.013,.043,0),(-hx+.034,.0475,0),(0,.0475,0),(hx-.034,.0475,0),(hx-.013,.043,0),(hx,.026,0),(hx,.0,0)]; P('HandleBack',rod(hp,[.0088]*9,12,17),'orange'); P('HandleBack',rod([(-.040,.0475,0),(-.0398,.0475,0),(0,.0475,0),(.0398,.0475,0),(.040,.0475,0)],[.0085,.0106,.0108,.0106,.0085],14,9),'rubber')

    # under the box: a ball that turns in the ring of the cradle, with the lamp in it and a wire guard over the lamp
    Rb=.170; pr=[(math.sqrt(Rb*Rb-z*z),z) for z in np.linspace(-.146,-.050,8)]; P('Top',lathe([(.080,-.146)]+pr,44),'joint')
    P('Top',lathe([(.074,-.157),(.082,-.157),(.0885,-.154),(.0895,-.150),(.0885,-.146),(.084,-.1435)],44),'steel')
    def lamp(o): return lathe([(.0005,-.1700-o),(.020,-.1694-o),(.040,-.1672-o),(.058,-.1632-o),(.069,-.1585-o),(.0735,-.1545)],36)
    P('Top',lamp(0),'lens'); v,f,c=lamp(.0006); k=np.clip(np.hypot(v[:,0],v[:,1])/.074,0,1)[:,None]**2; P('Top',(v,f,np.array(lin('fff0cf'))*(1-k)+np.array(lin('ffb95e'))*k),'warm',dust=False)
    for q in range(2): P('Top',rod([(.0815,0,-.152),(.078,0,-.162),(.058,0,-.1712),(.030,0,-.1765),(0,0,-.1780),(-.030,0,-.1765),(-.058,0,-.1712),(-.078,0,-.162),(-.0815,0,-.152)],[.0026]*9,7,18),'steel',RZ(45+90*q))
    P('Top',closed([(.0455+.0026*math.cos(t),-.1738+.0026*math.sin(t)) for t in np.linspace(0,2*math.pi,7)[:-1]],32),'steel')

    # ================= Body: the cradle. A ring that holds the ball, four arms out to the hips, and the hinge of the slate
    z0=HIP
    P('Body',closed([(.1360,-.1040),(.1480,-.1035),(.1570,-.1050),(.1610,-.1080),(.1610,-.1122),(.1585,-.1132,.3),(.1585,-.1155,.3),(.1610,-.1165),(.1610,-.1215),(.1570,-.1250),(.1420,-.1250),(.1390,-.1225)],46),'joint',MT((0,0,z0)))
    P('Body',closed([(.1560,-.1122),(.1628,-.1125),(.1634,-.1144),(.1628,-.1163),(.1560,-.1165)],46),'teal',MT((0,0,z0)))
    for q in range(4):
        M=RZ(45+90*q)
        v,f=rod([(0,-.146,.3600),(0,-.180,.3440),(0,-.224,.3375),(0,-.276,.3540),(0,-HR,.3960),(0,-HR,.4260)],[.0165,.0150,.0140,.0145,.0165,.0180],15,9); P('Body',(v*[1.12,1,1],f),'shell',M)
        P('Body',lathe([(.0150,.3700),(.0215,.3712),(.0225,.3740),(.0225,.3860),(.0205,.3880)],20) if 0 else lathe([(.0170,.4120),(.0235,.4135),(.0250,.4165),(.0250,.4200),(.0236,.4210,.4),(.0236,.4230,.4),(.0250,.4240),(.0250,.4430),(.0236,.4445),(.0180,.4450)],24),'joint',M@MT((0,-HR,0)))
        v,f=rbox(.040,.028,.024,.005,.010); P('Body',(v,f),'joint',M@MT((0,-.158,.3555)))
        for s in(-1,1): P('Body',bolt(.0042,.0022,10),'steel',M@frame((s*.0198,-.158,.3555),(s,0,0)))
    for s in(-1,1):
        P('Body',rod([(s*.100,-.122,.3560),(s*.100,-.172,.3530),(s*.100,-.212,.3630),(s*.100,-.234,.3740)],[.0085,.0085,.0078,.0070],9,10),'joint'); P('Body',closed([(.0062,-.011),(.0135,-.011),(.0145,-.010),(.0145,.010),(.0135,.011),(.0062,.011)],18),'joint',MT((s*.100,-.238,.374))@X_(0))
    P('Body',lathe([(.0045,-.1335),(.0060,-.1320),(.0060,.1320),(.0045,.1335)],12),'steel',MT((0,-.238,.374))@X_(0))

    # ================= Tray: three leaves of one table, lying on each other under the cradle; they slide out one after another and come level
    for s in(-1,1):   # a hanger at either end of the rod, and a rail for the leaves
        P('Tray',closed([(.0062,-.004),(.0112,-.004),(.0118,-.003),(.0118,.003),(.0112,.004),(.0062,.004)],16),'joint',MT((s*.1262,0,0))@X_(0)); v,f=rbox(.0060,.0185,.058,.0018,.004); P('Tray',(v,f),'joint',MT((s*.1262,0,-.036)))
        v,f=rbox(.0060,.121,.0215,.0018,.004); P('Tray',(v,f),'joint',MT((s*.1262,.0555,-.0690)))
    LW,LD,LT=.236,.118,.0062
    for k,part in enumerate(('LeafA','LeafB','LeafC')):
        v,f=rbox(LW,LD,LT,.0016,.006,2,3); P(part,(v,f),'shell',MT((0,0,-LT/2)))
        w=.0085; q=[(-LW/2+w,-LD/2+(w if k==0 else 0)),(LW/2-w,-LD/2+(w if k==0 else 0)),(LW/2-w,LD/2-(w if k==2 else 0)),(-LW/2+w,LD/2-(w if k==2 else 0))]; P(part,(np.array([(x,y,.0003) for x,y in q]),np.array([[0,1,2,3]])),'bezel',dust=False,smooth=0)
        for s in(-1,1): v,f=rbox(.0060,LD-.002,.0022,.0007,.0012); P(part,(v,f),'joint',MT((s*(LW/2-.0055),0,.0006)))
    v,f=rbox(LW-.006,.0060,.0022,.0007,.0012); P('LeafA',(v,f),'joint',MT((0,-LD/2+.0055,.0006))); P('LeafC',(v,f),'joint',MT((0,LD/2-.0055,.0006)))
    for s in(-1,1): v,f=rbox(.024,.078,.0044,.0014,.006); P('LeafA',(v,f),'rubber',MT((s*.050,.002,.0022)))   # what lies on the tray lies on these
    v,f=rbox(.120,.012,.0110,.0030,.004); P('LeafA',(v,f),'orange',MT((0,-LD/2-.0045,-.0045)))   # the grip on the front edge

    # ================= Seat: a ring under the lamp's cage, to sit on when both front feet are wanted
    P('Body',closed([(.120+.0065*math.cos(t),.284+.0065*math.sin(t)) for t in np.linspace(0,2*math.pi,7 if TOL else 9)[:-1]],-32 if TOL else 48),'rubber')
    for q in range(4): P('Body',rod([(0,-.153,.356),(0,-.152,.330),(0,-.140,.303),(0,-.1215,.286)],[.0058,.0055,.0055,.0050],9,10),'joint',RZ(45+90*q))

    # ================= one leg; all four share it (drawn four times: a little plainer)
    TOL*=1.5
    P('Hip',lathe([(.0170,-.0350),(.0245,-.0346),(.0262,-.0325),(.0262,-.0275),(.0240,-.0255),(.0170,-.0250)],24),'shell')
    for s in(-1,1):
        P('Hip',lathe([(.0246,-.0035),(.0262,-.0022),(.0262,.0022),(.0246,.0035)],24),'joint',X_(s*.0232)); v,f=rbox(.0070,.040,.030,.0018,.004); P('Hip',(v,f),'joint',MT((s*.0232,0,-.018))); P('Hip',bolt(.0150,.0050,16),'steel',X_(s*.0262)@(I if s>0 else RY(180)))
    P('Thigh',lathe([(.0190,-.019),(.0225,-.0170),(.0214,0,.7),(.0225,.0170),(.0190,.019)],-10) if TOL else lathe([(.0190,-.019),(.0225,-.0170),(.0225,-.006),(.0208,-.0050,.5),(.0208,.0050,.5),(.0225,.006),(.0225,.0170),(.0190,.019)],24),'joint',X_(0))
    D=lambda p:[(q[0],-A*q[1],*q[2:]) for q in p][::-1]
    P('Thigh',lathe(D([(.0150,.06),(.0165,.13),(.0150,.775)]),12),'joint'); P('Turn',lathe(D([(.0150,.76),(.0150,.80),(.0130,.93)]),12),'joint',MT((0,0,0)))
    v,f,c=lathe(D([(.0150,.150),(.0215,.160),(.0238,.185),(.0250,.26),(.0252,.405),(.0225,.410,.3),(.0225,.430,.3),(.0250,.435),(.0245,.55),(.0225,.68),(.0205,.735),(.0175,.75)]),26); P('Thigh',(v*[1.02,1.12,1],f,c),'joint')
    P('Turn',lathe(D([(.0165,.752),(.0212,.756),(.0220,.768),(.0220,.796),(.0212,.808),(.0165,.812)]),24),'orange')
    # a white guard along the top of the thigh, and the damper slung beneath it
    g=[]; 
    for t in np.linspace(0,1,6 if TOL else 8):
        e=math.sin(max(.10,min(1,min(t,1-t)*4.2))*math.pi/2); w=.92*e; rO=.0305; q=[(rO*math.sin(s*w),-rO*math.cos(s*w)*1.02) for s in np.linspace(-1,1,5 if TOL else 7)]; q+=[((rO-.0045)*math.sin(s*w*.96),-(rO-.0045)*math.cos(s*w*.96)*1.02) for s in np.linspace(1,-1,3 if TOL else 5)]; g.append(np.array([(x,y,-A*(.175+.545*t)) for x,y in q]))
    P('Thigh',loft(g),'shell'); P('Thigh',bolt(.0050,.0022),'steel',frame((0,-.0308,-A*.27),(0,-1,0))); P('Thigh',bolt(.0050,.0022),'steel',frame((0,-.0308,-A*.62),(0,-1,0)))
    yb=.0345; P('Thigh',lathe([(.0028,-A*.73),(.0040,-A*.725),(.0040,-A*.50)],10),'steel',MT((0,yb-.006,0))); P('Thigh',lathe([(.0045,-A*.56),(.0078,-A*.553),(.0082,-A*.53),(.0082,-A*.24),(.0070,-A*.22),(.0045,-A*.215)],14),'finger',MT((0,yb-.006,0)))
    for z in(.225,.72): v,f=rbox(.012,.024,.012,.003,.004); P('Thigh',(v,f),'joint',MT((0,.0205,-A*z)))
    # knee: the thigh ends in a fork, the shin's knuckle turns in it
    for s in(-1,1):
        P('Turn',lathe([(.0232,-.0032),(.0248,-.0020),(.0248,.0020),(.0232,.0032)],24),'joint',MT((0,0,-A))@X_(s*.0205)); v,f=rbox(.0064,.034,.034,.0018,.005); P('Turn',(v,f),'joint',MT((s*.0205,0,-A+.022))); P('Turn',bolt(.0140,.0046,16),'steel',MT((0,0,-A))@X_(s*.0232)@(I if s>0 else RY(180)))
    v,f=rbox(.046,.034,.012,.003,.007); P('Turn',(v,f),'joint',MT((0,0,-A+.040)))
    P('Shin',lathe([(.017,-.0165),(.0215,-.0155),(.0204,0,.7),(.0215,.0155),(.017,.0165)],-10) if TOL else lathe([(.017,-.0165),(.0215,-.0155),(.0215,-.0050),(.0198,-.0042,.5),(.0198,.0042,.5),(.0215,.0050),(.0215,.0155),(.017,.0165)],24),'joint',X_(0))
    E=lambda p:[(q[0],-B*q[1],*q[2:]) for q in p][::-1]
    P('Shin',lathe(E([(.0125,.60),(.0125,.97)]),11),'joint')
    v,f,c=lathe(E([(.0130,.068),(.0215,.072),(.0245,.084),(.0262,.115),(.0272,.18),(.0270,.247),(.0244,.2505,.25),(.0244,.2595,.25),(.0268,.263),(.0252,.40),(.0212,.665),(.0200,.675),(.0130,.677)]),30); P('Shin',(v,f,c),'shell')
    P('Shin',lathe(E([(.0150,.684),(.0208,.686),(.0214,.694),(.0214,.716),(.0205,.724),(.0150,.726)]),26),'joint')
    be_=[]
    for i in range(5 if TOL else 6): z=.735+i*(.0372 if TOL else .031); be_+=[(.0135,z,.6),(.0186-.0006*i,z+.0186)] if TOL else [(.0135,z,.6),(.0184-.0006*i,z+.0105),(.0184-.0006*i,z+.0205)]
    P('Shin',lathe(E(be_),-8 if TOL else 16),'rubber'); P('Shin',bolt(.0046,.0022),'steel',frame((0,-.0262,-B*.135),(0,-1,0)))
    P('Shin',lathe(E([(.0120,.925),(.0172,.928),(.0178,.940),(.0170,.955),(.0120,.965)]),20),'steel')
    TOL/=2
    P('Foot',ball(.0185,-8 if TOL else 16,4 if TOL else 5),'joint')
    P('Foot',lathe([(.0120,-.0175),(.0215,-.0135),(.0240,-.0085),(.0222,-.0045),(.0225,-.0058,.5)],30),'orange'); P('Foot',lathe([(.0005,-.0275),(.0100,-.0270),(.0135,-.0250),(.0145,-.0130)],16),'steel')
    def sector(prof,half,n):
        """a slice of a turned ring, closed at both ends, its middle towards the front"""
        t=np.linspace(-half,half,n+1); m=len(prof); v=np.array([(p[0]*math.sin(a),-p[0]*math.cos(a),p[1]) for a in t for p in prof]); c=np.array([p[2] if len(p)>2 else 1. for a in t for p in prof])[:,None]*np.ones((1,3))
        f=[(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(n) for j in range(m)]; f+=[tuple(range(m)),tuple(range(n*m+m-1,n*m-1,-1))]; return v,f,c
    HALF=rad(59.75)
    for k,part in enumerate(('ToeA','ToeB','ToeC')):   # the sole: closed, it is the cup it always was; open, three petals
        M=MT(tuple(-x for x in PET)); n=6 if TOL else 12
        P(part,sector(slim([(.0262,-.0062),(.0340,-.0090),(.0405,-.0150),(.0445,-.0215),(.0458,-.0270),(.0452,-.0300),(.0440,-.0326,.4),(.0360,-.0300,.6),(.0300,-.0205,.6),(.0238,-.0130,.6)],True),HALF,n),'orange',M,dustm=REST['Foot'])
        P(part,sector(slim([(.0465,-.0315),(.0480,-.0335),(.0480,-.0390),(.0445,-.0420),(.0070,-.0420),(.0045,-.0400),(.0045,-.0372),(.0330,-.0322),(.0435,-.0317)],True),HALF,n),'rubber',M)
        # a toe on each petal: flat on the ground it is a little more foot; shut on a thing, three of them reach down round it
        T=[(.0385,-.0245,-.0405,.0115),(.0580,-.0265,-.0412,.0105),(.0730,-.0318,-.0418,.0082),(.0810,-.0392,-.0420,.0046)]; v=[(x*w_,-r_,z_) for r_,hi,lo,w_ in T for x,z_ in((-1,lo),(1,lo),(.72,hi),(-.72,hi))]; f=[(i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j) for i in range(3) for j in range(4)]+[(3,2,1,0),(12,13,14,15)]
        P(part,(v,f),'joint',M,smooth=30)
        if k: P(part,bolt(.0050,.0024),'steel',M@RZ(-120*k if k==1 else 120)@frame(((1 if k==1 else -1)*.0425,0,-.0205),((1 if k==1 else -1)*.80,0,.60)))


def build(o):
    global PIECES,TOL,SMALL
    o.shape('whole','near'); shapes(); rig.write(o,PIECES,REST,dict(A=A,B=B,ankle=H,hip=HIP,hipx=HIPX,out=OUT_))
