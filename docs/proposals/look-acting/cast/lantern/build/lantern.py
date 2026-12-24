# Lantern, modelled part by part (each part in the frame of its own joint), and written out as lantern.glb.
# usage: python lantern.py [rays]        Blender axes: x right, front -y, up z.  glTF axes: x right, up y, front +z.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *; import json,struct,io,subprocess,time
from PIL import Image
RAYS=int(sys.argv[1]) if len(sys.argv)>1 else 64; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ROOT=HERE+'../'; TMP=ROOT+'tmp/'
bpy.ops.wm.read_factory_settings(use_empty=True)
MT=Matrix.Translation; R_=lambda ax:(lambda a:Matrix.Rotation(math.radians(a),4,ax)); RX,RY,RZ=R_('X'),R_('Y'),R_('Z'); I=Matrix(); AX=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
# paint: colour, roughness, metal, coat, share of the wear texture  (the sample Dot's own values)
PAINT=dict(shell=('efebe1',.95,0,.35,1),orange=('ee8a2a',1,0,.3,1),teal=('35a89c',1,0,.3,1),joint=('23282c',1.15,0,0,1),rubber=('1b1d1f',.8,0,0,0),steel=('a9adb0',.8,1,0,1),bezel=('0a0c0e',.22,0,.6,0),finger=('6d777c',1,0,0,1),lens=('d9d2bf',.35,0,.8,0),tick=('8f9a9c',.6,0,0,0))
OTHER=('solar','glass','glow','warm')
for m in (*PAINT,*OTHER): mat(m)
# ---- joints. A,B: thigh and shin; H: ankle above the sole; the hips are where they always were
A,B,H,HIP,OUT_=.23,.385,.042,.48,.22*math.sin(1.15)+.4*math.sin(.2)
def ik(out,up):
    q=(-out,-up); D=min(A+B-1e-3,math.hypot(*q)); b=math.acos((D*D-A*A-B*B)/(2*A*B)); return math.atan2(*q)-math.atan2(B*math.sin(b),A+B*math.cos(b)),b
al,be=ik(OUT_,H-HIP); print('rest angles',al,be,'knee y',HIP-A*math.cos(al),'out',-A*math.sin(al))
rad=math.radians; Rm=lambda a,x:Matrix.Rotation(a,4,x)
REST={'Body':I,'Top':MT((0,0,HIP)),'Slate':MT((0,-.238,.374))}
REST['Hip']=MT((.2,-.2,HIP))@Rm(rad(45),'Z'); REST['Thigh']=REST['Hip']@Rm(al,'X'); REST['Shin']=REST['Thigh']@MT((0,0,-A))@Rm(be,'X'); REST['Foot']=REST['Shin']@MT((0,0,-B))@Rm(-al-be,'X')
OBS={k:[] for k in REST}; CNT=0
def P(part,vfc,m,M=I,uvs=2.2,smooth=38,dust=True,uv=None,node=None,wear=None):
    """add one piece to a part; dust gathers low down, as on Dot"""
    global CNT; v,f=vfc[0],vfc[1]; c=vfc[2] if len(vfc)>2 else np.ones((len(v),3)); v=np.asarray(v,float); W=np.array(REST[part]@M); w=v@W[:3,:3].T+W[:3,3]
    if dust and part!='Slate':
        z=w[:,2]; n=np.array([mn.noise(Vector(p*14)) for p in w]); k=np.clip((.13-z)/.13+n*.35,0,1)*.62+np.clip((.34-z)/.3,0,1)*np.clip(.2+n*.6,0,1)*.35; k=np.clip(k,0,.75)[:,None]; c=c*(1-k)+np.array([[.80,.70,.55]])*k
    CNT+=1; o=add(f'{part}_{CNT}',v,f,m,uv=boxuv(v,f,uvs) if uv is None else uv,col=c,M=M,smooth=smooth,group=part); OBS[part].append((o,m,node)); return o
def ball(r,seg=16,k=8): return lathe([(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(.12,math.pi-.12,k)],seg)
def bolt(r,h=.006,seg=12): return lathe([(r,0),(r*.98,h*.62),(r*.84,h),(r*.5,h,.9),(r*.44,h*.45,.35),(.0005,h*.45,.35)],seg,False)
def ringf(prof,at,d=.003,w=.0035):
    """cut a dark seam into a profile of (r,z)"""
    z=[q[1] for q in prof]; r=np.interp(at,z,[q[0] for q in prof]); o=[q for q in prof if abs(q[1]-at)>w]+[(r,at-w),(r-d,at-w*.6,.25),(r-d,at+w*.6,.25),(r,at+w)]; return sorted(o,key=lambda q:q[1])
SC=lambda n: n if n>40 else max(8,round(n*.74))
def lathe(prof,seg=28,c0=True):   # as lib.lathe, but a point is a point, and a hidden bottom can be left open
    seg=SC(seg); apex=None
    if prof[0][0]<=.0006: q=lathe([(p[0],-p[1],*p[2:]) for p in prof[::-1]],seg/.74 if seg<=40 else seg,c0=True); return q[0]*[1,1,-1],[t[::-1] for t in q[1]],q[2]
    if prof[-1][0]<=.0006: apex=prof[-1]; prof=prof[:-1]
    t=np.linspace(0,2*np.pi,seg,endpoint=False); rs=[np.column_stack([p[0]*np.cos(t),p[0]*np.sin(t),np.full(seg,p[1])]) for p in prof]; cs=np.repeat([p[2] if len(p)>2 else 1. for p in prof],seg)
    v,f=loft(rs,cap0=c0,cap1=apex is None)
    if apex: n=len(v); f+=[(n-seg+j,n-seg+(j+1)%seg,n) for j in range(seg)]; v=np.vstack([v,[0,0,apex[1]]]); cs=np.append(cs,apex[2] if len(apex)>2 else 1.)
    return v,f,cs[:,None]*np.ones((1,3))
_rb=rbox
def rbox(w,d,h,r,R=None,k=2,ck=2): return _rb(w,d,h,r,R,k,ck)
X_=lambda x: frame((x,0,0),(1,0,0))
def closed(prof,seg,M=None):   # a lathed ring: profile goes round and meets itself
    seg=SC(seg); t=np.linspace(0,2*np.pi,seg,endpoint=False); n=len(prof); v=np.concatenate([np.column_stack([p[0]*np.cos(t),p[0]*np.sin(t),np.full(seg,p[1])]) for p in prof]); c=np.repeat([p[2] if len(p)>2 else 1. for p in prof],seg)[:,None]*np.ones((1,3))
    f=[(i*seg+j,i*seg+(j+1)%seg,((i+1)%n)*seg+(j+1)%seg,((i+1)%n)*seg+j) for i in range(n) for j in range(seg)]; return v,f,c
def rod(pts,rs,seg=12,n=12):
    seg=SC(seg); v,f,uv,c=tube(pts,rs,n,seg); N=seg+1; f=[tuple(q) for q in f]; keep=[i*N+j for i in range(n) for j in range(seg)]; mp={k:i for i,k in enumerate(keep)}; g=lambda k: mp[k] if k in mp else mp[k-seg]
    f=[tuple(g(k) for k in q) for q in f]; f.append(tuple(range(seg-1,-1,-1))); f.append(tuple(range((n-1)*seg,n*seg))); return v[keep],f

# ================= Top: the box that turns and tips; its pivot is level with the hips
EX=4.2; N_=64; ZA=[-.05,-.02,.02,.10,.18,.235]; AA=[.206,.2085,.210,.2105,.209,.206]; a=lambda z:float(np.interp(z,ZA,AA))
def lv(z,i=0,sh=1.): return z3(sq(a(z)-i,a(z)-i,EX,N_),z),sh
R=[(z3(sq(.150,.150,3.2,N_),-.0530),1.),(z3(sq(.166,.166,3.6,N_),-.0525),1.)]
for t in np.linspace(.12,1,5): R.append(lv(-.052+.034*math.sin(t*math.pi/2) if 0 else -.052+.034*(1-math.cos(t*math.pi/2)),.034*(1-math.sin(t*math.pi/2))))
def seam(z): return [lv(z-.0030,.0004),lv(z-.0018,.0046,.25),lv(z+.0018,.0046,.25),lv(z+.0030,.0004)]
R+=seam(-.004)+[lv(z) for z in(.04,.10,.16)]+seam(.214)
for t in np.linspace(0,1,4): R.append(lv(.228+.018*math.sin(t*math.pi/2),.018*(1-math.cos(t*math.pi/2))))
R.append((z3(sq(.170,.170,4,N_),.2465),1.)); v,f=loft([r[0] for r in R]); P('Top',(v,f,np.repeat([r[1] for r in R],N_)[:,None]*np.ones((1,3))),'shell')
_q=sq(a(.1),a(.1),EX,N_); _q=_q[_q[:,1]>0]; _q=_q[np.argsort(_q[:,0])]; side=lambda x: float(np.interp(x,_q[:,0],_q[:,1]))
def rr2(w,h,r,k):   # a rounded rectangle whose long edges have points enough to follow the bulge of the wall
    q=rrect(w,h,r,k); o=[]
    for i in range(len(q)): u,v=q[i],q[(i+1)%len(q)]; n=max(1,math.ceil(abs(v[0]-u[0])/.06)); o+=[u+(v-u)*t/n for t in range(n)]
    return np.array(o)
def patch(face,x0,z0,w,h,r,off,m,bev=.0022,k=5,sh=1.,mid=None):
    """a plate bent to the side of the box; face: 0 front, 90 right (+x), 180 back, -90 left"""
    st=[(0,-.004),(0,off-bev),(bev*.3,off-bev*.3),(bev,off)]; n0=len(rr2(w,h,r,k)); q=[rr2(w-2*i,h-2*i,max(r-i,1e-4),k) for i,_ in st]; q=q if all(len(x)==n0 for x in q) else [q[0]*[1-2*i/w,1-2*i/h] for i,_ in st]; q+=[rr2(w,h,r,k)*s for s in((.66,.33) if w>.1 and h>.02 else ())]; vs=[]
    for e,o in zip(q,[o for _,o in st]+[off,off][:len(q)-4]): x=e[:,0]+x0; vs.append(np.column_stack([x,[-side(t)-o for t in x],e[:,1]+z0]))
    v,f=loft(vs,cap0=False); P('Top',(v,f,np.full((len(v),3),sh)),m,RZ(face))
def on(face,x,z,off=0): return RZ(face)@frame((x,-side(x)-off,z),(0,-1,0))
# neck of the cap: a dark throat with an orange gasket, the roof standing clear of the box as on a lamp
P('Top',loft([z3(sq(.176,.176,4,56),z) for z in(.244,.266)]),'joint'); 
g=[z3(sq(.194-i,.194-i,4.2,64),z) for z,i in((.2465,.004),(.2475,0),(.2525,0),(.2540,.003))]; P('Top',loft(g),'orange')
# roof: a low hipped cap, 0.46 square as before, its flat crown at the old height
rr=lambda i,z,k=5: z3(rrect(.46-2*i,.46-2*i,max(.050-i*.45,.012),k),z)
v,f=loft([rr(.050,.2640),rr(.012,.2600),rr(.004,.2605),rr(.0005,.2630),rr(0,.2660),rr(0,.2700),rr(.0012,.2726),rr(.0045,.2745),rr(.0775,.3035),rr(.0805,.3055),rr(.0850,.3065)]); P('Top',(v,f),'shell')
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
F0=frame((0,-.2020,.110),(0,-1,0),(1,0,0)); F=F0@Matrix.Diagonal((.962,.962,1,1))
P('Top',closed([(.158,-.014),(.158,.0215),(.1565,.0232),(.150,.0232)],64),'rubber',F)
P('Top',closed([(.1535,.020),(.1535,.0290),(.1515,.0325),(.1485,.0332),(.1420,.0332),(.1392,.0320),(.1385,.0290)],64),'shell',F)
P('Top',closed([(.1388,.010),(.1388,.0305),(.1372,.0318),(.1355,.0312),(.1338,.0195),(.1338,.010)],64),'bezel',F,dust=False)
P('Top',lathe([(.1345,.008),(.1345,.0170),(.1240,.0172),(.1230,.0155),(.0960,.0155),(.0950,.0172),(.0900,.0172),(.0890,.0140),(.0640,.0125),(.0630,.0142),(.0600,.0142),(.0590,.0112),(.0005,.0106)],48,False),'bezel',F,dust=False)
tv=[];tf=[]
for i in range(48):
    L=.0062 if i%4==0 else .0032; th=2*math.pi*i/48; r1=.1322; w=.0011 if i%4==0 else .0007; n=len(tv)
    for r,s in((r1-L,-w),(r1,-w),(r1,w),(r1-L,w)): tv.append((r*math.cos(th)-s*math.sin(th),r*math.sin(th)+s*math.cos(th),.0177))
    tf.append((n,n+1,n+2,n+3))
P('Top',(np.array(tv),np.array(tf)),'tick',F,dust=False,smooth=0)
for i in range(8): t=2*math.pi*(i+.5)/8; P('Top',bolt(.0040,.0020,10),'steel',F@MT((.1457*math.cos(t),.1457*math.sin(t),.0325)))
# the ring of light and the point of its eye: pivots at their own centres, so they can breathe and glance
hot,rim=np.array(lin('c9fbff')),np.array(lin('2fb4cc'))
pr=[(.0995,.0),(.0998,.0036),(.1030,.0062),(.1070,.0070),(.1110,.0062),(.1142,.0036),(.1145,.0)]; v,f,c=closed(pr,54); k=np.clip(np.abs(np.hypot(v[:,0],v[:,1])-.107)/.0075,0,1)[:,None]**2
RING=F0@MT((0,0,.0172)); P('Top',(v,f,hot*(1-k)+rim*k),'glow',dust=False,node='LightRing'); 
v,f,c=lathe([(.0185,-.0020),(.0185,.0010),(.0165,.0052),(.0120,.0078),(.006,.0092),(.0005,.0096)],28); k=np.clip(np.hypot(v[:,0],v[:,1])/.0185,0,1)[:,None]**2.5; EYE=F0@MT((0,0,.0140)); P('Top',(v,f,hot*(1-k)+rim*k),'glow',dust=False,node='EyeDot')
rs=[(.1362,.0300),(.130,.0322),(.115,.0355),(.09,.0390),(.06,.0415),(.03,.0428),(.006,.0432)]; t=np.linspace(0,2*np.pi,40,endpoint=False); v,f=loft([np.column_stack([r*np.cos(t),r*np.sin(t),np.full(40,z)]) for r,z in rs],cap0=False); P('Top',(v,f),'glass',F,dust=False,smooth=180)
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
hp=[(-hx,.200,hz),(-hx,.226,hz),(-hx+.013,.243,hz),(-hx+.034,.2475,hz),(0,.2475,hz),(hx-.034,.2475,hz),(hx-.013,.243,hz),(hx,.226,hz),(hx,.200,hz)]; P('Top',rod(hp,[.0088]*9,12,17),'orange'); P('Top',rod([(-.040,.2475,hz),(-.0398,.2475,hz),(0,.2475,hz),(.0398,.2475,hz),(.040,.2475,hz)],[.0085,.0106,.0108,.0106,.0085],14,9),'rubber')
# under the box: a ball that turns in the ring of the cradle, with the lamp in it and a wire guard over the lamp
Rb=.170; pr=[(math.sqrt(Rb*Rb-z*z),z) for z in np.linspace(-.146,-.050,8)]; P('Top',lathe([(.080,-.146)]+pr,44),'joint')
P('Top',lathe([(.074,-.157),(.082,-.157),(.0885,-.154),(.0895,-.150),(.0885,-.146),(.084,-.1435)],44),'steel')
def lamp(o): return lathe([(.0005,-.1700-o),(.020,-.1694-o),(.040,-.1672-o),(.058,-.1632-o),(.069,-.1585-o),(.0735,-.1545)],36)
P('Top',lamp(0),'lens'); v,f,c=lamp(.0006); k=np.clip(np.hypot(v[:,0],v[:,1])/.074,0,1)[:,None]**2; P('Top',(v,f,np.array(lin('fff0cf'))*(1-k)+np.array(lin('ffb95e'))*k),'warm',dust=False,node='LampGlow')
for q in range(2): P('Top',rod([(.0815,0,-.152),(.078,0,-.162),(.058,0,-.1712),(.030,0,-.1765),(0,0,-.1780),(-.030,0,-.1765),(-.058,0,-.1712),(-.078,0,-.162),(-.0815,0,-.152)],[.0026]*9,7,18),'steel',RZ(45+90*q))
P('Top',closed([(.0455+.0026*math.cos(t),-.1738+.0026*math.sin(t)) for t in np.linspace(0,2*math.pi,7)[:-1]],32),'steel')

# ================= Body: the cradle. A ring that holds the ball, four arms out to the hips, and the hinge of the slate
z0=HIP
P('Body',closed(ringf([(.1475,-.093),(.1475,-.0935)],9) and [(.1450,-.0945),(.1480,-.0925),(.1570,-.0925),(.1610,-.0955),(.1610,-.1005),(.1585,-.1015,.3),(.1585,-.1040,.3),(.1610,-.1050),(.1610,-.1120),(.1570,-.1160),(.1330,-.1160),(.1300,-.1135)],46),'joint',MT((0,0,z0)))
P('Body',closed([(.1560,-.1005),(.1628,-.1008),(.1634,-.1028),(.1628,-.1048),(.1560,-.1050)],46),'teal',MT((0,0,z0)))
for q in range(4):
    M=RZ(45+90*q)
    v,f=rod([(0,-.146,.3745),(0,-.180,.3690),(0,-.222,.3690),(0,-.262,.3840),(0,-.2830,.4120),(0,-.2835,.4260)],[.0165,.0150,.0140,.0145,.0165,.0180],15,9); P('Body',(v*[1.12,1,1],f),'shell',M)
    P('Body',lathe([(.0150,.3700),(.0215,.3712),(.0225,.3740),(.0225,.3860),(.0205,.3880)],20) if 0 else lathe([(.0170,.4120),(.0235,.4135),(.0250,.4165),(.0250,.4200),(.0236,.4210,.4),(.0236,.4230,.4),(.0250,.4240),(.0250,.4430),(.0236,.4445),(.0180,.4450)],24),'joint',M@MT((0,-.2828,0)))
    P('Body',bolt(.0125,.0050),'steel',M@MT((0,-.2828,.4125))@RX(180)); v,f=rbox(.040,.030,.030,.005,.010); P('Body',(v,f),'joint',M@MT((0,-.160,.3735)))
    for s in(-1,1): P('Body',bolt(.0042,.0022,10),'steel',M@frame((s*.0198,-.160,.3735),(s,0,0)))
for s in(-1,1):
    v,f=rbox(.020,.098,.012,.003,.006); P('Body',(v,f),'joint',MT((s*.100,-.176,.3700))); P('Body',closed([(.0062,-.011),(.0135,-.011),(.0145,-.010),(.0145,.010),(.0135,.011),(.0062,.011)],18),'joint',MT((s*.100,-.238,.374))@X_(0))
P('Body',lathe([(.0045,-.118),(.0060,-.1165),(.0060,.1165),(.0045,.118)],12),'steel',MT((0,-.238,.374))@X_(0))

# ================= Slate: a tray that folds out in front, for drawing on and for carrying
v,f=rbox(.290,.258,.012,.0035,.018,2,4); P('Slate',(v,f),'shell',MT((0,-.147,-.001)))
def lip(): 
    q=lambda w,d,z:z3(rrect(w,d,.016,4),z)+[0,-.147,0]; return [q(.290,.258,.004),q(.290,.258,.0108),q(.2885,.2565,.0122),q(.2795,.2475,.0122),q(.278,.246,.0108),q(.278,.246,.004)]
r=lip(); n=len(r[0]); v=np.concatenate(r); f=[(i*n+j,i*n+(j+1)%n,((i+1)%6)*n+(j+1)%n,((i+1)%6)*n+j) for i in range(6) for j in range(n)]; P('Slate',(v,f),'joint')
q=rrect(.279,.247,.014,4); P('Slate',(np.column_stack([q[:,0],q[:,1]-.147,np.full(len(q),.0066)]),np.array([list(range(len(q)))])),'bezel',dust=False,smooth=0)
for s in(-1,1): v,f=rbox(.030,.026,.010,.003,.006); P('Slate',(v,f),'joint',MT((s*.060,-.013,0))); P('Slate',closed([(.0065,-.014),(.0115,-.014),(.0115,.014),(.0065,.014)],16),'joint',MT((s*.060,0,0))@X_(0))
for s in(-1,1):
    for y in(-.034,-.260): P('Slate',bolt(.0036,.0018,10),'steel',MT((s*.130,y,-.0072))@RX(180))
v,f=rbox(.120,.030,.006,.002,.008); P('Slate',(v,f),'orange',MT((0,-.254,-.0088)))   # finger grip under the front edge

# ================= one leg; all four share it
P('Hip',lathe([(.0170,-.0350),(.0245,-.0346),(.0262,-.0325),(.0262,-.0275),(.0240,-.0255),(.0170,-.0250)],24),'shell')
for s in(-1,1):
    P('Hip',lathe([(.0246,-.0035),(.0262,-.0022),(.0262,.0022),(.0246,.0035)],24),'joint',X_(s*.0232)); v,f=rbox(.0070,.040,.030,.0018,.004); P('Hip',(v,f),'joint',MT((s*.0232,0,-.018))); P('Hip',bolt(.0150,.0050,16),'steel',X_(s*.0262)@(I if s>0 else RY(180)))
P('Thigh',lathe([(.0190,-.019),(.0225,-.0170),(.0225,-.006),(.0208,-.0050,.5),(.0208,.0050,.5),(.0225,.006),(.0225,.0170),(.0190,.019)],24),'joint',X_(0))
D=lambda p:[(q[0],-A*q[1],*q[2:]) for q in p][::-1]
P('Thigh',lathe(D([(.0150,.06),(.0165,.13),(.0150,.80),(.0130,.93)]),12),'joint')
v,f,c=lathe(D([(.0150,.150),(.0215,.160),(.0238,.185),(.0250,.26),(.0252,.405),(.0225,.410,.3),(.0225,.430,.3),(.0250,.435),(.0245,.55),(.0225,.68),(.0205,.735),(.0175,.75)]),26); P('Thigh',(v*[1.02,1.12,1],f,c),'joint')
P('Thigh',lathe(D([(.0165,.752),(.0212,.756),(.0220,.768),(.0220,.796),(.0212,.808),(.0165,.812)]),24),'orange')
# a white guard along the top of the thigh, and the damper slung beneath it
g=[]; 
for t in np.linspace(0,1,8):
    e=math.sin(max(.10,min(1,min(t,1-t)*4.2))*math.pi/2); w=.92*e; rO=.0305; q=[(rO*math.sin(s*w),-rO*math.cos(s*w)*1.02) for s in np.linspace(-1,1,7)]; q+=[((rO-.0045)*math.sin(s*w*.96),-(rO-.0045)*math.cos(s*w*.96)*1.02) for s in np.linspace(1,-1,5)]; g.append(np.array([(x,y,-A*(.175+.545*t)) for x,y in q]))
P('Thigh',loft(g),'shell'); P('Thigh',bolt(.0050,.0022),'steel',frame((0,-.0308,-A*.27),(0,-1,0))); P('Thigh',bolt(.0050,.0022),'steel',frame((0,-.0308,-A*.62),(0,-1,0)))
yb=.0345; P('Thigh',lathe([(.0028,-A*.80),(.0040,-A*.795),(.0040,-A*.50)],10),'steel',MT((0,yb-.006,0))); P('Thigh',lathe([(.0045,-A*.56),(.0078,-A*.553),(.0082,-A*.53),(.0082,-A*.24),(.0070,-A*.22),(.0045,-A*.215)],14),'finger',MT((0,yb-.006,0)))
for z in(.225,.79): v,f=rbox(.012,.024,.012,.003,.004); P('Thigh',(v,f),'joint',MT((0,.0205,-A*z)))
# knee: the thigh ends in a fork, the shin's knuckle turns in it
for s in(-1,1):
    P('Thigh',lathe([(.0232,-.0032),(.0248,-.0020),(.0248,.0020),(.0232,.0032)],24),'joint',MT((0,0,-A))@X_(s*.0205)); v,f=rbox(.0064,.034,.034,.0018,.005); P('Thigh',(v,f),'joint',MT((s*.0205,0,-A+.022))); P('Thigh',bolt(.0140,.0046,16),'steel',MT((0,0,-A))@X_(s*.0232)@(I if s>0 else RY(180)))
v,f=rbox(.046,.034,.012,.003,.007); P('Thigh',(v,f),'joint',MT((0,0,-A+.040)))
P('Shin',lathe([(.017,-.0165),(.0215,-.0155),(.0215,-.0050),(.0198,-.0042,.5),(.0198,.0042,.5),(.0215,.0050),(.0215,.0155),(.017,.0165)],24),'joint',X_(0))
E=lambda p:[(q[0],-B*q[1],*q[2:]) for q in p][::-1]
P('Shin',lathe(E([(.0125,.60),(.0125,.97)]),11),'joint')
v,f,c=lathe(E([(.0130,.068),(.0215,.072),(.0245,.084),(.0262,.115),(.0272,.18),(.0270,.247),(.0244,.2505,.25),(.0244,.2595,.25),(.0268,.263),(.0252,.40),(.0212,.665),(.0200,.675),(.0130,.677)]),30); P('Shin',(v,f,c),'shell')
P('Shin',lathe(E([(.0150,.684),(.0208,.686),(.0214,.694),(.0214,.716),(.0205,.724),(.0150,.726)]),26),'joint')
be_=[]
for i in range(6): z=.735+i*.031; be_+=[(.0135,z,.6),(.0184-.0006*i,z+.0105),(.0184-.0006*i,z+.0205)]
P('Shin',lathe(E(be_),16),'rubber'); P('Shin',bolt(.0046,.0022),'steel',frame((0,-.0262,-B*.135),(0,-1,0)))
P('Shin',lathe(E([(.0120,.925),(.0172,.928),(.0178,.940),(.0170,.955),(.0120,.965)]),20),'steel')
P('Foot',ball(.0185,16,5),'joint')
P('Foot',lathe([(.0445,-.0420),(.0480,-.0390),(.0480,-.0335),(.0465,-.0315)],32),'rubber')
P('Foot',lathe([(.0440,-.0325,.4),(.0452,-.0300),(.0458,-.0270),(.0445,-.0215),(.0405,-.0150),(.0340,-.0090),(.0260,-.0048),(.0225,-.0058,.5)],32),'orange')
for s in(-1,1): P('Foot',bolt(.0050,.0024),'steel',frame((s*.0425,0,-.0205),(s*.80,0,.60)))
print('TRIS',TRIS,{k:len(v) for k,v in OBS.items()})

# ================= light data and glb
def arr(o):
    me=o.data; me.calc_loop_triangles(); nl,nv=len(me.loops),len(me.vertices); q=lambda n,t=np.float32: np.empty(n,t)
    co=q(nv*3); me.vertices.foreach_get('co',co); li=q(nl,np.int32); me.loops.foreach_get('vertex_index',li); nr=q(nl*3); me.corner_normals.foreach_get('vector',nr); u=q(nl*2); me.uv_layers[0].data.foreach_get('uv',u); c=q(nv*4); me.attributes['Col'].data.foreach_get('color',c); lt=q(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',lt)
    W=np.array(o.matrix_world); co=co.reshape(-1,3)@W[:3,:3].T+W[:3,3]; nr=nr.reshape(-1,3)@np.linalg.inv(W[:3,:3]); return co,li,nr/np.maximum(np.linalg.norm(nr,axis=1,keepdims=True),1e-9),u.reshape(-1,2),c.reshape(-1,4),lt.reshape(-1,3)
bpy.context.view_layer.update(); DAT={p:[(arr(o),m,n) for o,m,n in L] for p,L in OBS.items()}
def occl(p):
    r=[]
    for (co,li,nr,uv,c,lt),m,n in DAT[p]:
        if m in('glass','glow','warm'): continue
        v=li[lt]; r.append(np.concatenate([co[v[:,0]],co[v[:,1]],co[v[:,2]],c[v].mean(1)[:,:3]*np.array(lin(PAINT[m][0]) if m in PAINT else (.02,.04,.1)),np.zeros((len(v),1))],1).astype('<f4'))
    return np.concatenate(r)
G={}
for p in DAT:
    occl(p).tofile(TMP+'occ.bin')
    for (co,li,nr,uv,c,lt),m,node in DAT[p]:
        col=c[li][:,:3]*(np.array(lin(PAINT[m][0])) if m in PAINT else .62 if m=='solar' else 1); key=np.column_stack([li,np.round(nr*200).astype(int),np.round(uv*8192).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
        ao=np.tile([.5,1,.5,1.],(len(ix),1))
        if m not in('glass','glow','warm'):
            np.column_stack([co[li][ix],nr[ix],np.zeros(len(ix))]).astype('<f4').tofile(TMP+'q.bin'); subprocess.run([HERE+'trace',TMP+'occ.bin',TMP+'q.bin',TMP+'o.bin',str(RAYS),'4'],check=True,stdout=subprocess.DEVNULL); d=np.fromfile(TMP+'o.bin','<f4').reshape(-1,10)
            ao=np.column_stack([d[:,:3]/np.maximum(np.linalg.norm(d[:,:3],axis=1,keepdims=True),1e-6)@AX.T*.5+.5,np.clip(d[:,3]+d[:,4],0,1)])
        t=inv[lt]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; pv=co[li][ix]; org={'LightRing':RING,'EyeDot':EYE}.get(node); nn=nr[ix]
        # ring and eye were modelled flat, facing +z: turn them to face forward about their own centres
        if org is not None: q=np.array(org)[:3,:3]; pv=pv@q.T; nn=nn@q.T
        k=node or {'solar':'Cells','glass':'Glass'}.get(m,'Shell'); name=p+'_'+k if not node else node
        mt=m if m in OTHER else 'dot'; r,me_,co_,tw=PAINT[m][1:] if m in PAINT else (1,0,0,0)
        g=G.setdefault(name,dict(part=p,m=mt,org=org,L=[])); g['L'].append(dict(p=pv@AX.T,n=nn@AX.T,uv=uv[ix],c=col[ix],ao=ao,pb=np.tile([r/1.25,me_,co_,tw],(len(ix),1)),i=t))
J=dict(asset=dict(version='2.0',generator='lantern.py'),scene=0,scenes=[dict(nodes=[0])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp','KHR_materials_clearcoat','KHR_materials_unlit'],extensionsRequired=['EXT_texture_webp']); buf=bytearray()
def view(b,**k):
    while len(buf)%4: buf.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**k)); buf.extend(b); return len(J['bufferViews'])-1
def acc(a,ct,ty,norm=False,target=34962,mm=False):
    v=view(a.tobytes(),target=target,**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 else {})); d=dict(bufferView=v,componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
def texture(fn):
    b=io.BytesIO(); Image.open(T+fn).convert('RGB').save(b,'WEBP',quality=88,method=5); J['images'].append(dict(bufferView=view(b.getvalue()),mimeType='image/webp',name=fn[:-4])); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); return len(J['textures'])-1
M_=J['materials']; t0,t1,t2=texture('dot_d.png'),texture('dot_r.png'),texture('solar_d.png')
M_+= [dict(name='dot',pbrMetallicRoughness=dict(baseColorTexture=dict(index=t0),metallicRoughnessTexture=dict(index=t1),metallicFactor=0,roughnessFactor=1)),dict(name='solar',pbrMetallicRoughness=dict(baseColorTexture=dict(index=t2),metallicFactor=0,roughnessFactor=.22),extensions=dict(KHR_materials_clearcoat=dict(clearcoatFactor=1,clearcoatRoughnessFactor=.06))),
  dict(name='glass',alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorFactor=[.02,.03,.03,.10],metallicFactor=0,roughnessFactor=.04)),dict(name='glow',extensions=dict(KHR_materials_unlit={}),pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1)),dict(name='warm',extensions=dict(KHR_materials_unlit={}),pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1))]
MI={m['name']:i for i,m in enumerate(M_)}; MESH={}; EL={}
u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1'); sz={}
for k,g in G.items():
    n=0; I_=[]
    for q in g['L']: I_.append(q['i']+n); n+=len(q['p'])
    r={x:np.concatenate([q[x] for q in g['L']]) for x in('p','n','uv','c','ao','pb')}; i=np.concatenate(I_).ravel(); uv=r['uv'].astype('<f4'); uv[:,1]=1-uv[:,1]; n4=np.zeros((n,4),'<i2'); n4[:,:3]=np.round(r['n']*32767)
    at=dict(POSITION=acc(r['p'].astype('<f4'),5126,'VEC3',mm=True),NORMAL=acc(r['n'].astype('<f4'),5126,'VEC3'))
    if g['m']!='glass': at['COLOR_0']=acc(np.column_stack([(np.clip(r['c'],0,1)*65535+.5),np.full(n,65535)]).astype('<u2'),5123,'VEC4',True)
    if g['m'] in('dot','solar'): at['TEXCOORD_0']=acc(uv,5126,'VEC2'); at['_AO']=acc(u8(r['ao']),5121,'VEC4',True)
    if g['m']=='dot': at['_PBR']=acc(u8(r['pb']),5121,'VEC4',True)
    J['meshes'].append(dict(name=k,primitives=[dict(attributes=at,indices=acc(i.astype('<u2' if n<65536 else '<u4'),5123 if n<65536 else 5125,'SCALAR',target=34963),material=MI[g['m']])])); MESH.setdefault(g['part'],[]).append((k,len(J['meshes'])-1,g['org'])); sz[k]=len(i)//3
    if k.endswith('Shell'): lo,hi=r['p'].min(0),r['p'].max(0); EL[g['part']]=[((lo+hi)/2).tolist(),((hi-lo)/2).tolist()]
def node(**k): J['nodes'].append(k); return len(J['nodes'])-1
def joint(name,part,at,rx=0,ry=0,extra=()):
    ch=[]
    for k,mi,org in MESH[part]:
        d=dict(name=k if name==part else name+k[len(part):],mesh=mi)
        if org is not None: d['translation']=(AX@np.array(org.translation)).tolist()
        ch.append(node(**d))
    q=(Matrix.Rotation(ry,3,'Y')@Matrix.Rotation(rx,3,'X')).to_quaternion(); return node(name='J'+name,translation=list(map(float,at)),rotation=[q.x,q.y,q.z,q.w],children=ch+list(extra),extras=dict(part=part))
node(name='Lantern',children=[]); mk=lambda n,at:node(name=n,translation=list(at))
top=joint('Top','Top',(0,HIP,0),extra=[mk('Eye',(0,.11,.222))]); sl=joint('Slate','Slate',(0,.374,.238),extra=[mk('Hand',(0,.012,.147))]); legs=[]
for nm,sx,sz_ in(('FL',-1,1),('FR',1,1),('HL',-1,-1),('HR',1,-1)):
    ft=joint('Foot'+nm,'Foot',(0,-B,0),rx=-al-be); sh=joint('Shin'+nm,'Shin',(0,-A,0),rx=be,extra=[ft]); th=joint('Thigh'+nm,'Thigh',(0,0,0),rx=al,extra=[sh]); legs.append(joint('Hip'+nm,'Hip',(sx*.2,HIP,sz_*.2),ry=math.atan2(sx,sz_),extra=[th]))
J['nodes'][0]['children']=[joint('Body','Body',(0,0,0),extra=[top,sl]+legs)]; J['scenes'][0]['extras']=dict(boxes=EL,A=A,B=B,ankle=H,hip=HIP,out=OUT_)
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(ROOT+'glb/lantern.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
leg=sum(sz[k+'_Shell'] for k in('Hip','Thigh','Shin','Foot')); tot=sum(sz.values())+3*leg; print({p:sorted([(sum(len(q.vertices)-2 for q in o.data.polygons),i) for i,(o,m,n) in enumerate(L)])[-7:] for p,L in OBS.items()}); print(sz,'leg',leg,'TOTAL',tot,'without slate',tot-sz['Slate_Shell'],'MB',len(buf)/1e6)
