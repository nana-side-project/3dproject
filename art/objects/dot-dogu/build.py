from helpers import *
from mats import PAINT
# Everything is made in the island's axes (handle along +z, y up) and stood over to Blender's by ISL. Dark oiled wood, forged steel rubbed bright where it works.
ISL=RX(90); ALONG_Y=ISL@RX(-90)
STEEL=np.array(lin('a9adb0')); DARK=np.array(lin('2b2f33')); BRIGHT=np.array(lin('d9dcde')); WOOD=np.array([.215,.150,.140])
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def bar(name,rows,m,M,seg,uvs=(1.6,.26),smooth=40,caps=(True,True),pbr=None,seed=0.,turn=0.,rough=0.):
    """rows: (place along, half x, half y, squareness, colour, centre x, centre y); wood grain runs along"""
    R=[];C=[];U=[]
    for r in rows:
        z,a,b,n,c=r[:5]; cx,cy=(r[5:7] if len(r)>5 else (0,0)); p=sq(a,b,n,seg); t=np.arctan2(p[:,1],p[:,0]); g=np.array([nz(math.cos(q)*1.3+seed,math.sin(q)*1.3,z*22) for q in t]); p=p*(1+rough*g)[:,None]
        R.append(z3(p+[cx,cy],z)); C.append(np.asarray(c)*(1+.16*g)[:,None]); U.append(np.stack([np.full(seg,z*uvs[0]),t/6.283*uvs[1]+seed],1))
    v,f=loft(R,*caps); fl=[]; uv=np.concatenate(U); k=len(rows)
    for q in f:   # the seam of the grain picture: corners past it wrap round
        w=uv[list(q)].copy()
        if len(q)==4 and np.ptp(w[:,1])>uvs[1]*.5: w[:,1]+=np.where(w[:,1]<w[:,1].max()-uvs[1]*.5,uvs[1],0)
        fl.append(w)
    return add(name,v,f,m,uv=np.concatenate(fl) if m=='wood' else uv,col=np.concatenate(C),M=M,smooth=smooth,pbr=pbr)
def endcut(name,z,a,b,n,col,M,seg,face=1):
    p=sq(a,b,n,seg); add(name,np.vstack([z3(p,z),[[0,0,z+.0006*face]]]),[(i,(i+1)%seg,seg) if face>0 else ((i+1)%seg,i,seg) for i in range(seg)],'end',uv=np.vstack([p/max(a,b)*.42+.5,[.5,.5]]),col=np.tile(col,(seg+1,1)),M=M,smooth=60)
def handle(st,L,seg,n,head,plug=True):
    """head: half sizes where it goes into the head; a swelling at the butt that stops it slipping out of the hand"""
    z0,z1=.35*L-L/2,.35*L+L/2; rows=[]; t=np.linspace(0,1,n); t=np.concatenate([[0,.006],t[1:-1]*.985+.008,[1]]) if n>4 else t
    for q in t:
        k=S01(q,.0,.10)*(1-S01(q,.10,.30)); w=.86+.14*(1-S01(q,.02,.16))-.05*math.exp(-((q-.32)/.12)**2); a,b=.0118*w*.92,.0120*w; h=S01(q,.60,.83); a=a*(1-h)+head[0]*h; b=b*(1-h)+head[1]*h
        if n<=2: a,b=a*1.42,b*1.42
        if q==0 and n>2: a,b=a*.84,b*.84
        rub=math.exp(-(((z0+q*L)-.0)/.035)**2); grime=1-.16*rub+.35*math.exp(-((q-.62)/.16)**2); rows.append((z0+q*L,a,b,2.35,WOOD*grime*(1 if q>.01 else 1.25)))
    bar(st+'_handle',rows,'wood',ISL,seg,seed=L*3,rough=.02,caps=(True,True))
    if n>4: r=rows[0]; endcut(st+'_butt',r[0],r[1],r[2],2.35,WOOD*1.5,ISL,seg,-1)
def steel(name,rows,M,seg,**k): return bar(name,rows,'dot',M,seg,pbr=k.pop('pbr',PAINT['steel'][1]),rough=k.pop('rough',.012),**k)
FORGED=(.80,1,0,1)   # black from the fire, metal all the same
def mallet(l,st='hammer'):
    seg,n={'near':(24,14),'mid':(10,6),'far':(6,2),'shadow':(5,2)}[l]; z0,z1=.12,.22; low=l in('far','shadow'); handle(st,.2,14 if l=='near' else 7 if l=='mid' else 4,n,(.0098,.0098),plug=True)
    if low: bar(st+'_head',[(z0,.0235,.0235,2,WOOD*1.1),(z1,.0235,.0235,2,WOOD*1.1)],'wood',ISL,seg,smooth=60); return
    prof=[(z0-.004,.0105),(z0+.002,.0155),(z0+.005,.0205),(z0+.010,.0232),(z0+.022,.0240),(z0+.034,.0241),(.170,.0238),(z1-.034,.0241),(z1-.022,.0240),(z1-.008,.0236),(z1-.003,.0222),(z1,.0198)]
    if l=='mid': prof=[prof[i] for i in(0,2,3,6,9,11)]
    rows=[(z,r,r,2,WOOD*(1.30+.25*S01(z,z1-.009,z1)+.20*(1-S01(z,z0,z0+.008))),0,.0012*math.exp(-((z-.17)/.02)**2)) for z,r in prof]   # beaten a little hollow on the side that strikes
    bar(st+'_head',rows,'wood',ISL,seg,uvs=(1.5,.55),caps=(False,False),seed=.3,rough=.022); r=rows[-1]; endcut(st+'_face',r[0],r[1],r[2],2,WOOD*1.75,ISL,seg)
    for i,z in enumerate((z0+.017,z1-.017)):   # two iron bands with a nail each
        w=.0055; q=[(z-w,.0238,DARK*2),(z-w+.0008,.0250,STEEL),(z+w-.0008,.0250,STEEL),(z+w,.0238,DARK*2)]
        steel(f'{st}_band{i}',[(a,r,r,2,c*.8) for a,r,c in(q if l=='near' else [(z-w,.0249,STEEL*.8),(z+w,.0249,STEEL*.8)])],ISL,seg,caps=(False,False),smooth=35)
        if l=='near': v,f,c=lathe([(.0022,0),(.0019,.0008),(0,.0011)],8); add(f'{st}_nail{i}',v,f,'dot',uv=v[:,:2]*9,col=c*DARK*2.5,M=ISL@MT((0,.0248,z))@RX(-90),pbr=FORGED,smooth=60)
def axe(l,st='axe'):
    zc=.119+.21; handle(st,.4106,*{'near':(16,18),'mid':(8,7),'far':(4,2),'shadow':(4,2)}[l],(.0066,.0084))
    # (y, half thickness, reach towards the hand, reach away, colour): block with the eye, then the cheek thinning and spreading to a curved edge
    S=[(-.0100,.0070,.0150,.0170,DARK*1.6),(-.0088,.0090,.0170,.0190,STEEL*.55),(-.004,.0098,.0178,.0198,DARK*1.9),(.010,.0100,.0180,.0200,DARK*1.7),(.022,.0085,.0185,.0205,DARK*1.6),(.036,.0062,.0215,.0230,DARK*1.6),(.052,.0044,.0270,.0275,DARK*1.8),(.066,.0033,.0330,.0330,DARK*2.2),(.0755,.0026,.0375,.0368,STEEL*.9),(.0765,.0024,.0380,.0372,BRIGHT),(.090,.0004,.0400,.0400,BRIGHT*1.05)]
    if l=='mid': S=[S[i] for i in(0,2,4,7,9,10)]
    if l in('far','shadow'): S=[S[i] for i in(1,4,10)]
    k={'near':20,'mid':8,'far':4,'shadow':4}[l]; R=[];C=[]
    for y,h,a,b,c in S:
        z=np.concatenate([np.linspace(-1,1,k//2),np.linspace(1,-1,k//2)]); sd=np.repeat([1,-1],k//2); e=np.abs(z); x=h*sd*(1-e**6*.62); zz=np.where(z<0,z*a,z*b); bow=S01(y,.05,.09)*(-.0125*e**2.2)   # the edge is a bow: its corners stand back
        R.append(np.stack([x,np.full(k,y)+bow,zc+zz],1)); g=np.array([nz(q[0]*200+4,q[1]*45,q[2]*45) for q in R[-1]]); C.append(np.asarray(c)*(1+.35*g)[:,None])
    v,f=loft(R); add(st+'_head',v,f,'dot',uv=v[:,1:]*6,col=np.concatenate(C),M=ISL,pbr=PAINT['steel'][1],smooth=50)
    if l=='near':
        bar(st+'_wedge',[(.3485,.0014,.0066,4,STEEL*.7),(.3502,.0012,.0062,4,STEEL)],'dot',ISL,8,pbr=PAINT['steel'][1]); endcut(st+'_top',.3488,.0066,.0084,2.35,WOOD*1.6,ISL,16)
def hoe(l,st='hoe'):
    zc=.175+.39; near=l=='near'; handle(st,.6765,*{'near':(16,22),'mid':(8,8),'far':(4,2),'shadow':(3,2)}[l],(.0090,.0090) if l in('near','mid') else (.0100,.0100)); nx={'near':17,'mid':7,'far':3,'shadow':2}[l]; nzz={'near':9,'mid':4,'far':2,'shadow':2}[l]
    # the blade: a plate bowed a little across, corners round, its lip ground bright, earth still on it
    T=[];B=[];Ct=[];Cb=[]
    for i in range(nzz):
        q=i/(nzz-1); z=zc-.035+.07*q; w=.060*(.86+.14*S01(q,.0,.45))*(1-.05*S01(q,.8,1.)); th=.0034*(1-.80*S01(q,.55,1.))+.0003
        for j in range(nx):
            u=-1+2*j/(nx-1); x=u*w; r=.012*abs(u)**8; zz=z+(r if q<.5 else -r*(.9))*(abs(2*q-1)**3); y=-.0338+.0052*u*u+.0022*math.sin(q*math.pi)*0+.0005*nz(u*3,q*3,1.); T.append((x,y+th/2,zz)); B.append((x,y-th/2,zz)); g=nz(u*2.2,q*2.4,5.); wear_=S01(q+.10*g,.70,.86); soil=S01(g+.35*nz(u*7,q*6,2.),.05,.35)*(1-wear_)
            c=(DARK*2.0*(1-wear_)+BRIGHT*wear_)*(1+.2*g)*(1-soil)+np.array([.20,.12,.065])*soil; Ct.append(c); Cb.append(c)
    v=np.array(T+B); K=len(T); f=[]
    for i in range(nzz-1):
        for j in range(nx-1): a=i*nx+j; f+=[(a,a+nx,a+nx+1,a+1),(K+a,K+a+1,K+a+nx+1,K+a+nx)]
    ed=[j for j in range(nx)]+[i*nx+nx-1 for i in range(1,nzz)]+[(nzz-1)*nx+j for j in range(nx-2,-1,-1)]+[i*nx for i in range(nzz-2,0,-1)]
    f+=[(ed[i],ed[(i+1)%len(ed)],K+ed[(i+1)%len(ed)],K+ed[i]) for i in range(len(ed))]
    add(st+'_blade',v,f,'dot',uv=v[:,[0,2]]*6,col=np.array(Ct+Cb),M=ISL,pbr=(.70,1,0,1),smooth=50)
    if l in('far','shadow'): return
    # socket over the end of the handle, and the neck that drops from it to a riveted tongue on the plate
    s=14 if near else 7; so=[(.352,.0101,.0101,2,DARK*2),(.3528,.0114,.0114,2,STEEL*.7),(.362,.0116,.0116,2,DARK*2.2),(.395,.0114,.0114,2,DARK*2),(.415,.0111,.0111,2,DARK*2),(.4245,.0106,.0106,2,DARK*2.4),(.4258,.0088,.0088,2,DARK*2.2)]
    steel(st+'_socket',so if near else [so[1],so[4],so[6]],ISL,s,pbr=FORGED,caps=(False,True))
    N=[(.372,.0062,.0040,-.0085),(.382,.0070,.0042,-.0135),(.391,.0082,.0036,-.0205),(.400,.0100,.0028,-.0268),(.409,.0120,.0020,-.0302),(.424,.0130,.0016,-.0308),(.436,.0100,.0013,-.0312)]
    steel(st+'_neck',[(z,a,b,3,DARK*2.1,0,y) for z,a,b,y in(N if near else N[::3])],ISL,10 if near else 6,pbr=FORGED,smooth=60)
    if near:
        for q,(x,z) in enumerate(((-.0065,.414),(.0065,.414),(0,.427))): v,f,c=lathe([(.0026,0),(.0023,.0011),(.0012,.0018),(0,.0020)],8); add(f'{st}_rivet{q}',v,f,'dot',uv=v[:,:2]*9,col=c*STEEL*.8,M=ISL@MT((x,-.0296,z))@RX(-90),pbr=FORGED,smooth=70)
def cross(l,st='hammer-cross'):
    handle(st,.2,*{'near':(16,14),'mid':(8,6),'far':(4,2),'shadow':(4,2)}[l],(.0080,.0110))
    H=[(-.0500,.0150,.0150,2,DARK*.55),(-.0496,.0182,.0182,2,DARK*.55),(-.0480,.0198,.0198,2,DARK*.8),(-.0465,.0202,.0202,2,BRIGHT*.9),(-.0370,.0202,.0202,2,STEEL),(-.0345,.0190,.0190,2,STEEL),(-.0300,.0150,.0150,2.1,STEEL*.8),(-.0230,.0142,.0142,2.3,STEEL*.8),(-.0150,.0158,.0168,3.2,STEEL),(-.0125,.0164,.0180,3.4,STEEL),(.0125,.0164,.0180,3.4,STEEL),(.0165,.0156,.0168,3.,STEEL),(.0260,.0145,.0140,2.6,STEEL),(.0380,.0125,.0085,2.6,STEEL),(.0465,.0105,.0042,2.6,BRIGHT*.9),(.0500,.0085,.0016,2.6,BRIGHT)]
    if l=='mid': H=[H[i] for i in(0,2,3,5,7,9,10,13,15)]
    if l in('far','shadow'): H=[H[i] for i in(1,10,15)]
    k={'near':28,'mid':10,'far':5,'shadow':5}[l]; steel(st+'_head',[(y,a,b,n,c,0,-.17) for y,a,b,n,c in H],ALONG_Y,k,smooth=32 if l=='near' else 45)
    if l=='near': endcut(st+'_top',.1702+.0182,.0074,.0104,2.35,WOOD*1.5,ISL,16); bar(st+'_plug',[(.165,.0078,.0108,2.35,WOOD),(.1884,.0074,.0104,2.35,WOOD*.7)],'wood',ISL,16,caps=(False,False)); bar(st+'_wedge',[(.187,.0012,.0074,4,STEEL*.7),(.1896,.0010,.0070,4,STEEL)],'dot',ISL,8,pbr=PAINT['steel'][1])
K=lambda l,a,b,c=4: {'near':a,'mid':b}.get(l,c)
def dotp(name,vfc,paint,M=None,smooth=38,shade=1.):
    v,f=vfc[0],vfc[1]; c=vfc[2] if len(vfc)>2 else np.ones((len(v),3)); h,pb=PAINT[paint]; return add(name,v,f,'dot',uv=v[:,[0,2]]*5+v[:,[1,1]]*2,col=c*np.array(lin(h))*shade,M=ISL@(M or Matrix()),smooth=smooth,pbr=pb)
def box_(l,w,h,d,r): return rbox(w,h,d,r,k=K(l,2,1,1),ck=K(l,3,1,1))   # x, y, z sizes
def plane(l,st='plane'):
    """a small wooden plane, sole down, going along +z; the iron leans back out of its mouth"""
    B=[(-.100,.0235,.0165,.0185),(-.097,.0265,.0195,.0195),(-.060,.0270,.0215,.0215),(-.010,.0270,.0215,.0215),(.020,.0270,.0210,.0210),(.060,.0270,.0195,.0195),(.092,.0262,.0180,.0180),(.100,.0225,.0150,.0170)]
    if l!='near': B=B[1::3] if l=='mid' else [B[1],B[-2]]
    bar(st+'_body',[(z,a,b,5.5,WOOD*(1.5+.2*math.sin(z*60)),0,c) for z,a,b,c in B],'wood',ISL,K(l,24,10),uvs=(1.6,.5),seed=.7,rough=.006)
    if l in('near','mid'):
        T=MT((0,.040,-.004))@RX(-42); dotp(st+'_iron',box_(l,.034,.0045,.070,.0012),'steel',T,shade=.9); bar(st+'_wedge',[(-.026,.0150,.0030,4,WOOD*1.9,0,.0060),(.030,.0155,.0075,4,WOOD*2.2,0,.0085)],'wood',ISL@T,K(l,12,6),seed=.2)
        n=K(l,14,7); dotp(st+'_mouth',box_(l,.036,.0012,.014,.0005),'rubber',MT((0,.0435,.012)))
def sickle(l,st='sickle'):
    handle(st,.17,*{'near':(16,14),'mid':(8,6)}.get(l,(4,2)),(.0075,.0085)); n=K(l,18,8,4); R=[];C=[]
    for i in range(n):   # a crescent from the end of the handle, its belly away, the edge on the inside
        t=i/(n-1); a=math.radians(-28+158*t); r=.078; c=np.array([0,-.066*0+.0,.0]); y=-(r*math.sin(a))-.026; z=.150+r*.98-r*math.cos(a); w=.0125*(1-t**2.6)+.0012; q=np.array([-math.sin(a),math.cos(a)])   # q: towards the outside (z,y mixed below)
        out=np.array([0,-math.cos(a)*0-math.sin(a),-math.cos(a)]); h=.0013; mid=np.array([0,y,z]); x=np.array([1,0,0.])
        R.append(np.array([mid+out*w*.5+x*h,mid-out*w*.1+x*h,mid-out*w*.55,mid-out*w*.1-x*h,mid+out*w*.5-x*h])); C.append(np.array([DARK*2,STEEL*.8,BRIGHT*1.05,STEEL*.8,DARK*2]))
    v,f=loft(R); add(st+'_blade',v,f,'dot',uv=v[:,1:]*6,col=np.concatenate(C),M=ISL,pbr=PAINT['steel'][1],smooth=50)
    if l in('near','mid'): steel(st+'_collar',[(.120,.0088,.0098,2.2,DARK*2),(.1206,.0100,.0110,2.2,STEEL),(.146,.0096,.0106,2.2,STEEL),(.1468,.0082,.0090,2.2,DARK*2)],ISL,K(l,16,8))
def knife(l,st='blade'):
    handle(st,.10,*{'near':(14,10),'mid':(8,5)}.get(l,(4,2)),(.0060,.0095)); S=[(.078,.0016,.0085,.0),(.086,.0016,.0100,0),(.110,.0015,.0105,0),(.128,.0014,.0098,.001),(.142,.0011,.0065,.0035),(.150,.0004,.0012,.008)]; S=S if l=='near' else S[1::2]
    R=[np.array([[h,y+w,z],[0,y+w*1.03,z],[-h,y+w,z],[-h*.8,y-w*.35,z],[0,y-w,z],[h*.8,y-w*.35,z]]) for z,h,w,y in S]; v,f=loft(R); add(st+'_iron',v,f,'dot',uv=v[:,1:]*8,col=np.tile(np.array([DARK*2,DARK*2,DARK*2,STEEL,BRIGHT,STEEL]),(len(S),1)),M=ISL,pbr=PAINT['steel'][1],smooth=40)
def fork(o,l,st='fork'):
    """four tubes, one in the other, .52 long, all starting at z 0 when closed; on the last a wide padded fork. The page slides p2 p3 p4 out along +z"""
    n=K(l,16,8,4); Rr=(.0135,.0110,.0088,.0068); Lp=.52
    for i,r in enumerate(Rr):
        o.shape(st,l,part=f'p{i+1}'); z0=.004*i; prof=[(r*.86,z0),(r,z0+.003),(r,Lp-.022),(r+.0022,Lp-.020),(r+.0022,Lp-.003),(r*.9,Lp)] if l=='near' else [(r*.9,z0),(r,z0+.003),(r+.001,Lp-.003),(r*.9,Lp)]
        dotp(f'{st}_t{i}',lathe(prof,n),'steel' if i%2 else 'joint',shade=1.4 if i%2==0 else 1.)
        if l in('near','mid'): dotp(f'{st}_c{i}',lathe([(r+.0010,Lp-.020),(r+.0032,Lp-.018),(r+.0032,Lp-.006),(r+.0010,Lp-.004)],n),'orange')
        if i==0 and l in('near','mid'): dotp(st+'_foot',lathe([(.006,-.008),(.0150,-.007),(.0160,-.002),(.0160,.016),(.0140,.018)],n),'rubber')
        if i==3:
            P=lambda s: [(0,0,Lp-.004),(s*.030,0,Lp+.006),(s*.066,0,Lp+.018),(s*.082,0,Lp+.042),(s*.086,0,Lp+.078)]
            for s in(-1,1): v,f,uv,c=tube(P(s),[.0075,.0080,.0080,.0078,.0075],K(l,14,6,3),K(l,12,6,3)); dotp(f'{st}_u{s}',(v,f,c),'rubber',smooth=60); dotp(f'{st}_e{s}',lathe([(.0072,-.004),(.0112,.000),(.0115,.012),(.0085,.018),(.0005,.0195)],K(l,12,6,3)),'orange',MT((s*.086,0,Lp+.072)))
def nawa(o,l):
    n=K(l,1,1); o.shape('rope',l); rope('rope_line',[(0,0,0),(0,-.5,0),(0,-1,0)],.0065,n={'near':40,'mid':12}.get(l,2),seg=K(l,8,5,3))
    o.shape('coil',l); t=np.linspace(0,1,{'near':150,'mid':60}.get(l,24)); k=6 if l=='near' else 4; a=t*k*2*np.pi; r=.070+.012*np.sin(a*.37+1); P=np.stack([r*np.cos(a),r*np.sin(a)*1.15,(t-.5)*.040+.006*np.sin(a*1.7)],1); rope('coil_turns',P@np.array(ISL.to_3x3()).T,.0065,n=len(t),seg=K(l,7,4,3))
    if l in('near','mid'): b=[(.0100*0+.082+.017*math.cos(q),.0+.0,.030*math.sin(q)) for q in np.linspace(0,6.283*2.6,K(l,34,14))]; rope('coil_tie',np.array([(x,y+.006*i/6,z) for i,(x,y,z) in enumerate(b)])@np.array(ISL.to_3x3()).T,.0055,n=len(b),seg=K(l,6,4))
def turn(x,y,z):
    """the kit's three angles for a frame with these axes"""
    R=np.stack([x,y,z],1).astype(float); a=math.asin(-max(-1,min(1,R[1,2]))); b=math.atan2(R[0,2],R[2,2]); c=math.atan2(R[1,0],R[1,1]); return [math.degrees(q) for q in(a,b,c)]
def build(o):
    X,Y,Z=np.eye(3); g=lambda n,at,strike,along: o.anchor(n,at,turn(strike,along,np.cross(strike,along)))
    def grips(st,l,strike,along=Z,r=None,work=None,wturn=None):
        """grip_l is where the +x hand holds it (x: the way it strikes, y: towards the thumb, z: out of the palm), grip_r the other hand"""
        g(st+'_grip_l',l,strike,along)
        if r is not None: g(st+'_grip_r',r,-strike,along)
        if work is not None: g(st+'_work',work,strike,along)
    for l in('near','mid','far','shadow'):
        for st,fn in(('hammer',cross),('mallet',mallet),('axe',axe),('hoe',hoe),('plane',plane),('sickle',sickle),('blade',knife)): o.shape(st,l); fn(l,st)
        fork(o,l); nawa(o,l)
    grips('hammer',(0,0,0),-Y,work=(0,-.050,.17)); grips('mallet',(0,0,0),-Y,work=(0,-.024,.17)); grips('axe',(0,0,0),Y,r=(0,0,.115),work=(0,.090,.329)); grips('hoe',(0,0,-.02),-Y,r=(0,0,.17),work=(0,-.036,.60))
    g('plane_grip_l',(0,.044,-.050),Z,-X); g('plane_grip_r',(0,.040,.065),-Z,X); g('plane_work',(0,0,.012),Z,-X)
    grips('sickle',(0,0,.01),-Y,work=(0,-.09,.215)); grips('blade',(0,0,.0),-Y,work=(0,-.010,.11))
    g('fork_grip_l',(0,0,.34),Y,Z); g('fork_grip_r',(0,0,.12),-Y,Z); g('fork_work',(0,0,.545),Y,Z); g('coil_grip_l',(0,.082,0),Y,Z); g('coil_grip_r',(0,-.082,0),-Y,Z)
    for st in('mallet','axe','hoe'): o.fit(st)
    for st in('hammer','mallet','axe','hoe','plane'): tuck(o,st)
