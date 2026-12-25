# Kamemaru's geometry. Axes as in the game: x his left (+), y up, z the way he looks. Every part is written about its own joint.
import numpy as np, math
A2=2048                                   # texture size
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Piece:
    """points, faces (tri or quad), uv in pixels of the atlas, material name, per-vertex channels the painter reads"""
    def __init__(s,part,name,P,F,uv,mat,ch=None,smooth=40): s.part,s.name,s.P,s.F,s.uv,s.mat,s.smooth=part,name,np.asarray(P,float),[tuple(map(int,f)) for f in F],np.asarray(uv,float),mat,smooth; s.ch=np.zeros((len(s.P),4)) if ch is None else np.asarray(ch,float)
PCS=[]
def add(*a,**k): p=Piece(*a,**k); PCS.append(p); return p
def grid(n,m,wrap=False,flip=False):
    F=[]
    for i in range(n-1):
        for j in range(m if wrap else m-1):
            a,b,c,d=i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j; F.append((a,b,c,d) if not flip else (d,c,b,a))
    return F
def catm(X,Y,x):
    X=np.asarray(X,float);Y=np.asarray(Y,float); m=np.gradient(Y,X); i=np.clip(np.searchsorted(X,x,side='right')-1,0,len(X)-2); h=X[i+1]-X[i]; t=(x-X[i])/h
    return (2*t**3-3*t**2+1)*Y[i]+(t**3-2*t**2+t)*h*m[i]+(-2*t**3+3*t**2)*Y[i+1]+(t**3-t**2)*h*m[i+1]
# ================= the shell =================
CR=[0,.20,.40,.58,.72,.83,.92,.975,1.0,1.03,1.06]            # along the profile from the crown to under the lip
RR=[0,.20,.40,.575,.705,.805,.895,.962,.990,1.000,.985]      # radius
RY=[.300,.2925,.268,.2250,.1720,.1180,.0730,.0500,.0420,.0305,.0215]
def outline(th):
    """half-breadth of the shell seen from above: egg-shaped, broader in front, a shallow bay where the neck comes out"""
    q=np.sin(th); return 1-.035*np.exp(-((th-math.pi/2)/.42)**2)
def shell(p,q,h=0.):
    """(p,q): place on the unit disc, q forward. h: height above the shell's skin"""
    p=np.asarray(p,float); q=np.asarray(q,float)
    def S(p,q):
        r=np.hypot(p,q); th=np.arctan2(q,p); R=catm(CR,RR,r)*(1+(outline(th)-1)*sm(.5,1,r)); y=catm(CR,RY,r); c,s=np.cos(th),np.sin(th)
        y=y+.046*np.exp(-((th-math.pi/2)/.46)**2)*sm(.62,1.,r)+.012*np.exp(-((np.mod(th,2*math.pi)-1.5*math.pi)/.5)**2)*sm(.6,1.,r)   # the edge lifts over the neck, a little over the tail
        return np.stack([.385*R*c*(1+.055*R*s-.05*(R*s)**2),y,.498*R*s-.002],-1)
    P=S(p,q)
    if np.isscalar(h) and h==0: return P
    e=1e-3; n=unit(np.cross(S(p,q+e)-S(p,q-e),S(p+e,q)-S(p-e,q))); return P+n*np.asarray(h)[...,None]
ARC=np.linspace(0,1.06,200); _S=shell(ARC,0*ARC); _L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(_S,axis=0),axis=1))])
_T=shell(0*ARC,-ARC); _M=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(_T,axis=0),axis=1))])
SX=524/_L[-1]; SC=(535,655)
def shell_uv(p,q):
    r=np.hypot(p,q); th=np.arctan2(q,p); a=np.interp(r,ARC,_L)*SX; b=np.interp(r,ARC,_M)*SX; return np.stack([SC[0]+a*np.cos(th),SC[1]-b*np.sin(th)],-1)
def poly_dense(pts,arcs,step=.045,rad=.035):
    """closed outline from corners; edge i runs along the circle when arcs[i]; corners rounded; evenly spaced"""
    L=[]; n=len(pts)
    for i in range(n):
        a,b=np.array(pts[i],float),np.array(pts[(i+1)%n],float)
        k=24
        t=np.linspace(0,1,k,endpoint=False)[:,None]
        if arcs[i]:
            ta,tb=math.atan2(a[1],a[0]),math.atan2(b[1],b[0]); d=(tb-ta+math.pi)%(2*math.pi)-math.pi; ra,rb=np.hypot(*a),np.hypot(*b); th=ta+d*t[:,0]; r=ra+(rb-ra)*t[:,0]; L.append(np.column_stack([r*np.cos(th),r*np.sin(th)]))
        else: L.append(a+(b-a)*t)
    Q=np.concatenate(L); 
    def even(Q,n):
        C=np.vstack([Q,Q[:1]]); l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]); s=np.linspace(0,l[-1],n,endpoint=False); return np.column_stack([np.interp(s,l,C[:,k]) for k in(0,1)]),l[-1]
    Q,l=even(Q,240); w=max(1,int(rad/(l/240))); 
    for _ in range(2): Q=sum(np.roll(Q,j,0) for j in range(-w//2,w//2+1))/(w//2*2+1 if w%2==0 else len(range(-w//2,w//2+1)))
    n=max(16,int(l/step)); return even(Q,n)[0]
def inset(Q,d):
    t=unit(np.roll(Q,-1,0)-np.roll(Q,1,0)); n=np.column_stack([-t[:,1],t[:,0]]); return Q+n*d
def scute(name,pts,arcs,idn,cush,step=.045,gap=.0065,rings=(.80,.55,.28)):
    Q=poly_dense(pts,arcs,step); ar=np.sum(Q[:,0]*np.roll(Q[:,1],-1)-np.roll(Q[:,0],-1)*Q[:,1]); Q=Q if ar>0 else Q[::-1]
    c=Q.mean(0); R=[];H=[];E=[]
    for d,h in((gap,-.0030),(gap+.0010,.0016),(gap+.0055,.0038),(gap+.016,.0048)): R.append(inset(Q,d)); H.append(h); E.append(d-gap)
    b=R[-1]; w=np.linalg.norm(b-c,axis=1).mean()
    for s in rings: R.append(c+(b-c)*s); H.append(.0048+cush*(1-s**2.2)); E.append(.016+(1-s)*w)
    P=np.concatenate(R+[c[None]]); n=len(Q); h=np.concatenate([np.full(n,x) for x in H]+[[.0048+cush]]); e=np.concatenate([np.full(n,x) for x in E]+[[.016+w]])
    X=shell(P[:,0],P[:,1],h); F=grid(len(R),n,True); k=(len(R)-1)*n; F+=[(k+j,k+(j+1)%n,k+n) for j in range(n)]
    d=P-c; ang=np.arctan2(d[:,1],d[:,0]); add('Body',name,X,[f[::-1] for f in F],shell_uv(P[:,0],P[:,1]),'scute',np.column_stack([e*.42,np.full(len(P),idn),d[:,0]*.4,d[:,1]*.5]))
pol=lambda r,q,s=1:(s*math.sqrt(max(r*r-q*q,0)),q); K=.815
V=[[(.346,.738),(-.346,.738),(-.20,.47),(.20,.47)],
   [(.20,.47),(-.20,.47),(-.27,.30),(-.20,.13),(.20,.13),(.27,.30)],[(.20,.13),(-.20,.13),(-.27,-.03),(-.19,-.19),(.19,-.19),(.27,-.03)],
   [(.19,-.19),(-.19,-.19),(-.24,-.34),(-.15,-.49),(.15,-.49),(.24,-.34)],[(.15,-.49),(-.15,-.49),(-.265,-.771),(.265,-.771)]]
VA=[[1,0,0,0],[0]*6,[0]*6,[0]*6,[0,0,1,0]]
CO=[([(.346,.738),(.20,.47),(.27,.30),pol(K,.30)],[0,0,0,1]),([(.27,.30),(.20,.13),(.27,-.03),pol(K,-.04),pol(K,.30)],[0,0,0,1,0]),
    ([(.27,-.03),(.19,-.19),(.24,-.34),pol(K,-.387),pol(K,-.04)],[0,0,0,1,0]),([(.24,-.34),(.15,-.49),(.265,-.771),pol(K,-.387)],[0,0,1,0])]
i=0
for v,a in zip(V,VA): scute(f'vertebral{i+1}',v,a,i,.0085 if i<4 else .006); i+=1
for s in(1,-1):
    for j,(v,a) in enumerate(CO): scute(f'costal{j+1}{"L" if s>0 else "R"}',[(x*s,y) for x,y in v],a,i,.0085); i+=1
# the edge scutes roll over the lip, so they are built along the profile
NM=24
for k in range(NM):
    t0=math.pi/2+(k-.5)*2*math.pi/NM; t1=t0+2*math.pi/NM; m=10; rs=[(.812,.0),(.8155,.0),(.826,.0),(.845,.0),(.90,.0),(.945,.0),(.98,.0),(1.0,.0),(1.02,.0),(1.045,0),(1.052,0)]
    P=[];ch=[];uv=[]
    for a,(r,_) in enumerate(rs):
        for b in range(m+1+2):
            u=(b-1)/m; edge=b in(0,m+2); u=min(max(u,0),1); g=.0075; aa=t0+g+(t1-t0-2*g)*u; et=min(u,1-u)*(t1-t0-2*g)*.42; er=min(r-.812,1.052-r)*.6
            e=min(et,er); h=-.0030 if edge or a in(0,len(rs)-1) else .0012+.0034*sm(0,.010,e)+.0022*sm(0,.05,e)
            bulge=.010*math.sin(math.pi*u)*sm(.9,1.,r)            # each one bows out a touch: a softly scalloped edge
            rr=r; p_,q_=rr*math.cos(aa),rr*math.sin(aa); X=shell(np.array([p_]),np.array([q_]),np.array([h]))[0]; o=np.array([math.cos(aa),0,math.sin(aa)]); P.append(X+o*bulge*.55); uv.append(shell_uv(np.array([p_]),np.array([q_]))[0]); ch.append((max(e,0),20+k,(u-.5)*.1,(r-.84)*.45))
    add('Body',f'marginal{k+1}',P,grid(len(rs),m+3),uv,'marginal',ch,smooth=70)
# what shows between them
n,m=15,56; r=np.linspace(0.02,1.055,n); th=np.linspace(0,2*math.pi,m,endpoint=False); pp=(r[:,None]*np.cos(th)).ravel(); qq=(r[:,None]*np.sin(th)).ravel()
add('Body','undershell',shell(pp,qq,np.full(n*m,-.0022)),grid(n,m,True),np.tile([2040.,2040.],(n*m,1)),'seam')
# the cream band under the lip
def ringband(name,mat,prof,seg,uv0,uvw,uvh,rows,lift=1.,low=None):
    """prof: list of (radius share, y) from top to bottom; follows the shell's outline"""
    th=np.linspace(math.pi/2,math.pi/2+2*math.pi,seg+1); P=[];uv=[];ch=[]; k=len(prof)
    l=np.concatenate([[0],np.cumsum([math.hypot((prof[i+1][0]-prof[i][0])*.43,prof[i+1][1]-prof[i][1]) for i in range(k-1)])]); l/=l[-1]
    base=shell(np.cos(th)*1.03,np.sin(th)*1.03); by=base[:,1]-RY[-2]
    for i,(rr,y) in enumerate(prof):
        for j in range(seg+1): b=base[j]; P.append((b[0]*rr,y+by[j]*(lift if low is None else lift+(low-lift)*l[i]),b[2]*rr)); uv.append((uv0[0]+uvw*(j/seg),uv0[1]+uvh*l[i])); ch.append((l[i],j/seg,0,0))
    add('Body',name,P,grid(k,seg+1),uv,mat,ch,smooth=60)
ringband('rim','cream',[(.955,.027),(.985,.0245),(1.003,.019),(1.012,.0095),(1.010,-.001),(.996,-.009),(.972,-.0135),(.925,-.0145)],96,(24,1398),2000,58,1)
# the skin between rim and belly: one sheet that swells into a shoulder, a hip and a tail root, with folds round each opening
LIMB=[((.336,.222),.086,.044,.040,-.050),((.262,-.362),.058,.033,.026,-.036),((0,-.462),.050,.036,.026,-.034)]      # place, half-width, half-height, how far it swells, middle height
def flank(seg=176):
    tt=np.linspace(math.pi/2,math.pi/2+2*math.pi,2401); b=shell(np.cos(tt)*1.03,np.sin(tt)*1.03); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(b[:,[0,2]],axis=0),axis=1))])
    at=[]; w=np.ones(len(tt))
    for (x,z),hw,hh,am,yc in LIMB:
        for sg in((1,-1) if x else (1,)): k=int(np.argmin(np.hypot(b[:,0]*.95-sg*x,b[:,2]*.95-z))); at.append((L[k],hw,hh,am,yc)); w+=3.2*np.exp(-((L-L[k])/(hw*1.6))**2)
    W=np.concatenate([[0],np.cumsum((w[1:]+w[:-1])/2*np.diff(L))]); W/=W[-1]; js=np.interp(np.linspace(0,1,seg+1),W,L); th=np.interp(js,L,tt); base=shell(np.cos(th)*1.03,np.sin(th)*1.03); by=base[:,1]-RY[-2]
    g=unit(np.gradient(base[:,[0,2]],axis=0)); g[0]=g[-1]=unit((g[1]+g[-2])/2) if False else np.array([-1.,0]); out=np.column_stack([g[:,1],0*js,-g[:,0]]); out*=np.sign((out*base).sum(1))[:,None]
    prof=[(.950,-.004),(.950,-.012),(.948,-.0195),(.944,-.027),(.938,-.0345),(.930,-.042),(.916,-.049),(.897,-.0555),(.872,-.0605),(.84,-.0635)]; k=len(prof); P=[];uv=[];ch=[]
    for i,(rr,y) in enumerate(prof):
        l=i/(k-1)
        for j in range(seg+1):
            push=0; near=9.; Y=y+by[j]*(1-.65*l)
            for l0,hw,hh,am,yc in at:
                e=math.hypot((js[j]-l0)/hw,(y-yc)/hh); push+=am*math.exp(-(e*.80)**2.4)+.0030*math.cos((e-1.02)*2*math.pi/.42)*math.exp(-((e-1.25)/.42)**2); near=min(near,e)
            q=base[j]*np.array([rr,0,rr])+out[j]*push; P.append((q[0],Y-.42*max(push,0)*l,q[2])); half=min(js[j],L[-1]-js[j])/(L[-1]/2); uv.append((24+2000*half,1461+74*l)); ch.append((near,l,0,0))
    add('Body','flank',P,grid(k,seg+1),uv,'skin',ch,smooth=180)
    P=[];uv=[];I=[0,3,5,7,9]                          # a plain sheet just under it, standing still: when a limb pulls the skin along, what opens behind the fold is skin, never a hole
    for i in I:
        rr,y=prof[i]; l=i/(k-1)
        for j in range(0,seg+1,2): q=base[j]*rr*.972; half=min(js[j],L[-1]-js[j])/(L[-1]/2); P.append((q[0],y+by[j]*(1-.65*l)+(.004 if i==9 else 0),q[2])); uv.append((24+2000*half,1461+74*l))
    add('Body','undersheet',P,grid(len(I),seg//2+1),uv,'skin',None,smooth=180)
flank()
# belly plates
n,m=10,64; P=[];uv=[];ch=[]; th=np.linspace(0,2*math.pi,m,endpoint=False)
for i,(r,y) in enumerate([(1.0,-.030),(1.012,-.040),(1.010,-.052),(.985,-.070),(.93,-.086),(.82,-.098),(.65,-.106),(.45,-.110),(.22,-.110),(.02,-.110)]):
    for a in th:
        c,s=math.cos(a),math.sin(a); e=2.35; x=.318*r*np.sign(c)*abs(c)**(2/e)*(1+.05*s); z=.425*r*np.sign(s)*abs(s)**(2/e); P.append((x,y+(.030*max(0,z/.425)**6 if i<5 else 0.03*max(0,z/.425)**6),z-.005)); uv.append((360+(z)*690/.9,1782+x*430/.66)); ch.append((x,z,0,0))
add('Body','plastron',P,grid(n,m,True),uv,'plastron',ch)
# loose skin where the limbs leave the shell, and the stub of a tail
def blob(part,name,c,r,mat,uvr,axis='x',nn=10,mm=18,smooth=180):
    P=[];uv=[]
    for i in range(nn+1):
        a=math.pi*i/nn
        for j in range(mm+1): b=2*math.pi*j/mm; d=np.array([math.cos(a),math.sin(a)*math.sin(b),math.sin(a)*math.cos(b)]) if axis=='x' else np.array([math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)]); P.append(np.array(c)+d*r); uv.append((uvr[0]+uvr[2]*j/mm,uvr[1]+uvr[3]*i/nn))
    return add(part,name,P,grid(nn+1,mm+1,flip=False),uv,mat,smooth=smooth)
def tube(part,name,C,R,mat,uvr,seg=24,squash=None,ch=None,up=(0,1,0),cap=False,fold=0,smooth=60):
    C=np.asarray(C,float); T=unit(np.gradient(C,axis=0)); U=np.array(up,float); P=[];uv=[];cc=[]
    l=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]); l/=l[-1]
    for i in range(len(C)):
        x=unit(np.cross(U,T[i])); y=np.cross(T[i],x); sq=(1,1) if squash is None else squash[i]
        for j in range(seg+1): a=2*math.pi*j/seg-math.pi/2; P.append(C[i]+(x*math.cos(a)*sq[0]+y*math.sin(a)*sq[1])*R[i]); uv.append((uvr[0]+uvr[2]*j/seg,uvr[1]+uvr[3]*l[i])); cc.append((9.+l[i] if name=='tail' else l[i],j/seg,0,0))
    F=grid(len(C),seg+1)
    return add(part,name,P,F,uv,mat,cc,smooth=smooth)
t=np.linspace(0,1,20); rt=np.interp(t,[0,.12,.30,.55,.8,.92,.98,1],[.046,.040,.031,.0235,.0165,.0115,.006,.0012])+.0013*np.sin(t*math.pi*13)*sm(.12,.3,t)*(1-sm(.8,.95,t))
tube('Body','tail',np.column_stack([.010*np.sin(t*2.2),-.037-.046*t**1.5,-.425-.112*t]),rt,'skin',(1360,1290,150,96),18,squash=[(1.12-.15*q,.72+.2*q) for q in t],ch=None,smooth=180)
# ================= neck (about JNeck at 0,.06,.44) =================
NECK=np.array([0,.060,.440]); HEADJ=np.array([0,.080,.158])
P0=[(0,-.050,-.130),(0,-.046,-.070),(0,-.032,-.010),(0,-.002,.045),(0,.030,.095),(0,.052,.140)]; k=34; u=np.linspace(0,5,k); C=np.column_stack([catm(range(6),[p[a] for p in P0],u) for a in range(3)])
w=u/5; R=np.interp(w,[0,.3,.6,1],[.070,.074,.080,.092])+.0042*np.abs(np.sin(w*math.pi*5.0))**.6*np.sin(np.clip(w*1.15,0,1)*math.pi)
tube('Neck','neck',C,R,'neck',(1130,1290+110,1,1) if 0 else (1530,1290,480,96),30,[(1.06,.90)]*k,smooth=180)
# ================= head (about JHead) =================
def g2(d,c,s): c=unit(np.array(c,float)); return np.exp(-np.arccos(np.clip(d@c,-1,1))**2/(2*s*s))
EYE=np.array([.090,.018,.112]); CHK=np.array([.118,-.044,.088])
def head_r(d):
    x,y,z=d[...,0],d[...,1],d[...,2]; c=np.where(z>0,.143,.120); b=np.where(y>0,.130,.137); r=(np.abs(x/.153)**2.25+np.abs(y/b)**2.25+np.abs(z/c)**2.25)**(-1/2.25)
    r=r+.0105*g2(d,(0,-.18,1),.34)                                              # a short blunt snout
    mx=1-sm(.25,.75,np.abs(x)); yy=y/np.maximum(z,.2)
    r=r-.0042*sm(-.30,-.46,yy)*(1-sm(-.55,-1.0,yy))*mx*sm(0,.2,z)   # the upper jaw just overhangs the lower
    for s in(1,-1):
        r=r+.0045*g2(d,(s*.118,-.05,.085),.24)                                 # full cheeks
        r=r-.0040*g2(d,(s*.090,.018,.112),.13)+.0030*g2(d,(s*.085,.052,.106),.15)   # the eye sits in a shallow dish under a quiet brow
    return r
def on_head(d,h=0): d=unit(np.asarray(d,float)); return d*(head_r(d)+h)[...,None]
nr,ns=48,64; A=np.linspace(0,1,nr)**.92*math.radians(177); HC=(1590,470); HR=440
P=[];uv=[];F=[]
D=[np.array([0,0,1.])]; uv=[HC]
for a in A[1:]:
    for j in range(ns): b=2*math.pi*j/ns; D.append(np.array([math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)])); rr=HR*math.sin(a/2)/math.sin(math.radians(88.5)); uv.append((HC[0]+rr*math.cos(b),HC[1]-rr*math.sin(b)))
D=np.array(D); F=[(0,1+j,1+(j+1)%ns) for j in range(ns)]
for i in range(nr-2):
    for j in range(ns): a=1+i*ns; F.append((a+j,a+ns+j,a+ns+(j+1)%ns,a+(j+1)%ns))
add('Head','head',on_head(D),F,uv,'head',np.column_stack([D,np.zeros(len(D))]),smooth=180)
def cap_on(name,part,dirc,rad,prof,mat,uvc,uvr,seg=32,conform=True,ell=(1,1),org=None,smooth=70):
    """a round button standing on the head: prof (share of radius, height), outside to centre. org: pivot when it is its own part"""
    d=unit(np.array(dirc,float)); X=unit(np.cross([0,1,0],d)); Y=np.cross(d,X); c=on_head(d[None])[0]; P=[];uv=[];ch=[]
    n=c/np.linalg.norm(c)
    for f,h in prof:
        for j in range(seg):
            b=2*math.pi*j/seg; v=c+(X*math.cos(b)*ell[0]+Y*math.sin(b)*ell[1])*rad*f
            q=on_head(v[None],0)[0]+unit(v)*h if conform else v+d*h
            P.append(q-(org if org is not None else 0)); uv.append((uvc[0]+uvr*f*math.cos(b),uvc[1]-uvr*f*math.sin(b))); ch.append((f,h,0,0))
    k=len(prof); F=grid(k,seg,True); F.append(tuple((k-1)*seg+j for j in range(seg)))
    add(part,name,P,F,uv,mat,ch,smooth=smooth)
for s,t in((1,'L'),(-1,'R')):
    dc=(s*CHK[0],CHK[1],CHK[2]); cap_on('cheek'+t,'Head',dc,.0320,[(1.02,-.002),(1.0,-.0002),(.965,.0011),(.89,.0022),(.72,.0034),(.45,.0042),(.15,.0045)],'cheek',(1190,1200),70)
    de=unit(np.array([s*EYE[0],EYE[1],EYE[2]])); o=on_head(de[None])[0]
    cap_on('lid'+t,'Head',de,.0182,[(1.0,-.002),(1.0,-.0002),(.93,.0010),(.85,.0014),(.78,.0004),(.76,-.0025)],'lid',(1320,1200),50,24,ell=(1,1.10))
BIG=1.38; EYER,EYED,EYES_Y=.0158*BIG,.0072,1.10      # BIG: eyes to be met from a few steps away on the island, so much larger than they were approved in the studio; rim and lids go with the ball
EYES={t:on_head(unit(np.array([[s*EYE[0],EYE[1],EYE[2]]])),-EYED)[0] for s,t in((1,'L'),(-1,'R'))}
for p in PCS:
    if p.name in('lidL','lidR'): p.P=EYES[p.name[3]]+BIG*(p.P-EYES[p.name[3]])      # (the rim: about the eye's own middle, so it stands off the face a little, and sinks into it as the lids shut)
LIDR,LIDF,LIDN,MEET,SINK,LIDUV=EYER+.0013*BIG,tuple(BIG*x for x in(.0172,.034,.031)),16,-16,.0093,dict(L=(1874,1206),R=(1966,1206))    # over the ball, reach over the face (aside, up, down), columns, where they meet, how far the shut eye goes in
SUNK={t:EYES[t]-SINK*unit(np.array([s*EYE[0],EYE[1],EYE[2]]))*[1,EYES_Y,1] for s,t in((1,'L'),(-1,'R'))}
def eyeball(s,t):
    """about its own middle, looking out along d. Angle a runs round the side-to-side axis: 0 ahead, 90 up, 180 behind; the ball shows to 74 deg, the lids lie over it"""
    d=unit(np.array([s*EYE[0],EYE[1],EYE[2]])); X=unit(np.cross([0,1,0],d)); Y=np.cross(d,X); sy=np.array([1,EYES_Y,1])
    def lune(name,a0,a1,na,nb,r,mat,uvf,ch):
        P=[];uv=[];c=[]
        for i in range(na):
            a=math.radians(a0+(a1-a0)*i/(na-1)); rr=r(i/(na-1))
            for j in range(nb): b=math.radians(-86+172*j/(nb-1)); v=X*math.sin(b)+(d*math.cos(a)+Y*math.sin(a))*math.cos(b); P.append(v*rr); uv.append(uvf(i/(na-1),j/(nb-1))); c.append(ch(i/(na-1),j/(nb-1)))
        add("Eye"+t,name,P,grid(na,nb),uv,mat,c,smooth=180)
    lune('bead'+t,-84,82,15,15,lambda u:EYER,'eye',lambda u,v:(1395+50*v,1175+50*u),lambda u,v:(u,v,0,0))
    # the two lids, drawn shut: one soft mound over ball and rim that runs out into the face, cut where the lids meet (MEET degrees under the middle).
    # Each has a rounded edge with some thickness. ch: direction from the head's middle (to be painted as the face there), share that turns with the lid (the skirt stays with the face)
    b_=BIG; r1=.0085*b_; z0=EYED+SINK; h1=math.sqrt(LIDR**2-r1**2)-z0; w1=r1/(h1+z0)
    def reach(x,y): a=np.arctan2(y,x); return ((np.cos(a)/LIDF[0])**2+(np.sin(a)/np.where(y>0,LIDF[1],LIDF[2]))**2)**-.5
    def up(x,y):
        q=np.hypot(x,y); L=reach(x,y)-r1; dip=b_*(.0004+.0007*(x/np.maximum(q,1e-9))**4); t=np.clip((q-r1)/L,0,1); return np.where(q<r1,np.sqrt(np.maximum(LIDR**2-q*q,0))-z0,(h1+dip)*(1-t)**(w1*L/(h1+dip))-dip)
    def face(x,y):
        """the head's own skin in the eye's frame: z where (x,y) meets it"""
        lo=np.full(x.shape,-.03); hi=np.full(x.shape,.04)
        for _ in range(26):
            z=(lo+hi)/2; p=SUNK[t]+(X*x[...,None]+Y*y[...,None]+d*z[...,None])*sy; k=np.linalg.norm(p,axis=-1)<head_r(unit(p)); lo=np.where(k,z,lo); hi=np.where(k,hi,z)
        return lo
    def mound(x,y): return z0+up(x,y)+sm(.004*b_,.0125*b_,np.hypot(x,y))*(face(x,y)-z0)
    cx=np.linspace(-1,1,LIDN+1); cx=LIDF[0]*(.6*np.sin(cx*math.pi/2)+.4*cx); ym=0*cx
    for _ in range(12): ym=math.tan(math.radians(MEET))*mound(cx,ym)*(1-.5*sm(.010*b_,LIDF[0],np.abs(cx)))
    for nm,g in(('upper',1),('lower',-1)):
        foot=g*(LIDF[1] if g>0 else LIDF[2])*np.sqrt(np.maximum(1-(cx/LIDF[0])**2,0)); span=np.maximum(g*(foot-ym),0); P=[];uv=[];ch=[]
        for back,share,deep in((.0016,0,.00115),(.00045,0,.00085),(.0003,0,.00035),(.0010,0,0),(.0010,.13,0),(.0010,.27,0),(.0010,.42,0),(.0010,.60,0),(.0010,.80,0),(.0010,1,0)):      # inside, the nose of the edge, its top, then out over the ball to the face
            b=b_*back*np.clip(span/(.008*b_),0,1); y=ym+g*(b+(span-b)*share); z=mound(cx,y); e=5e-4; n=np.stack([mound(cx-e,y)-mound(cx+e,y),mound(cx,y-e)-mound(cx,y+e),np.full(len(cx),2*e)],-1); n=unit(n); q=np.stack([cx,y,z],-1)-n*deep*b_
            v=X*q[:,:1]+Y*q[:,1:2]+d*q[:,2:]; D=unit(SUNK[t]+v*sy); w=1-sm(0,1,(np.hypot(cx,y)-.0140*b_)/np.maximum(reach(cx,y)-.0150*b_,.0036*b_)); P+=list(v); ch+=list(np.column_stack([D,w])); uv+=list(np.column_stack([LIDUV[t][0]+1250/b_*q[:,0],LIDUV[t][1]-1250/b_*q[:,1]-g*(4-2e3*deep)]))
        add('Lid'+t,nm,P,grid(10,LIDN+1,flip=g<0),uv,'lidskin',ch,smooth=180)
for s,t in((1,'L'),(-1,'R')): eyeball(s,t)
# the mouth: one straight dark line, level, the width it always had
xs=np.linspace(-.046,.046,25); M=[]
for x in xs:
    z=.12; y_=-.0545-.0016*(x/.046)**2      # bowed a hair downwards, so it still reads as a level line from a standing eye
    for _ in range(30): v=np.array([x,y_,z]); z+= (head_r(unit(v)[None])[0]-np.linalg.norm(v))
    M.append((x,y_,z+.0006))
e=np.clip(1-np.abs(xs/.0462)**6,.05,1)**.5; tube('Head','mouth',M,.0033*e,'mouth',(1500,1180,60,20),8,[(1,.9)]*25,smooth=180)
# ================= flippers =================
FL=np.array([.280,-.036,.220]); BL=np.array([.190,-.034,-.352])
def flipper(part,sx,x,le,te,th,dy,arm,uvt,uvb,W,n,seg):
    """built out from the joint as one piece: a rounded upper arm (up to arm) that flattens into the blade. le, te: leading and trailing edge, th thickness, dy droop"""
    k=len(x); u=np.linspace(0,1,k); U=np.linspace(0,1,n); ip=lambda a:catm(u,np.asarray(a,float),U); X,Lz,Tz,Y=ip(x),ip(le),ip(te),ip(dy); H=np.maximum(ip(th),.0012); P=[];ch=[]
    a=np.linspace(0,2*math.pi,seg,endpoint=False)
    for i in range(n):
        fl=sm(arm[0],arm[1],X[i]); fold=.0017*math.sin((X[i]-.02)*2*math.pi/.0165)*sm(.02,.035,X[i])*(1-sm(arm[0]*.95,arm[1]*.85,X[i])); zc,hz=(Lz[i]+Tz[i])/2,(Lz[i]-Tz[i])/2+fold
        for j in range(seg):
            c,s=math.cos(a[j]),math.sin(a[j]); q=np.sign(c)*abs(c)**(1-.15*fl); f=.5+.5*q; pr=np.sign(s)*abs(s)**(1-.1*fl)*(1+fl*(.62+.55*f-1))*(H[i]+fold)*(1. if s>0 else 1-.28*fl); P.append((sx*X[i],Y[i]+pr,zc+hz*q)); ch.append((U[i],f,1 if s>=0 else -1,X[i]))
    F=grid(n,seg,True); F.append(tuple((n-1)*seg+j for j in range(seg))); F.append(tuple(range(seg-1,-1,-1))); P=np.array(P); ch=np.array(ch)
    top=[f for f in F[:-2] if max(i%seg for i in f)-min(i%seg for i in f)<seg-1 and max(i%seg for i in f)<=seg//2]; ts=set(top); bot=[f for f in F if f not in ts]
    for fs,o,nm in((top,uvt,'top'),(bot,uvb,'bot')):
        ix=sorted({i for f in fs for i in f}); mp={v:i for i,v in enumerate(ix)}; uv=np.column_stack([o[0]+(P[ix][:,0]*sx+.05)*W,o[1]-(P[ix][:,2])*W]); c=ch[ix].copy(); c[:,2]=1 if nm=='top' else -1; add(part,f'{part}_{nm}',P[ix],[[mp[i] for i in (f if sx<0 else f[::-1])] for f in fs],uv,'flipper',c,smooth=180)
for s,t in((1,'L'),(-1,'R')):
    flipper('Front'+t,s,[-.046,-.042,-.028,0,.035,.070,.105,.155,.215,.262,.292,.306],[.008,.022,.034,.041,.041,.043,.054,.055,.030,-.012,-.056,-.092],[-.008,-.022,-.034,-.041,-.042,-.046,-.056,-.063,-.074,-.092,-.112,-.110],[.006,.016,.025,.029,.0275,.0245,.0205,.0170,.0135,.0105,.0080,.003],[0,0,0,0,-.001,-.003,-.004,-.006,-.012,-.018,-.023,-.026],(.072,.125),(725,1625),(725,1866),1330,40,24)
    flipper('Back'+t,s,[-.040,-.036,-.024,0,.030,.058,.085,.112,.134,.148,.155],[.006,.018,.028,.033,.031,.024,.012,-.012,-.046,-.076,-.100],[-.008,-.020,-.030,-.036,-.044,-.062,-.090,-.122,-.144,-.148,-.126],[.005,.014,.021,.0245,.0230,.0200,.0160,.0120,.0092,.0070,.003],[0,0,0,0,-.001,-.002,-.003,-.006,-.010,-.013,-.015],(.055,.095),(1250,1592),(1250,1836),1330,30,20)
# ================= the sprout (about its foot on the crown) =================
SP=np.array([0,.3115,-.018]); t_=np.linspace(0,1,9)
stem=np.column_stack([.0035*np.sin(t_*2.6),-.012+.116*t_,.003*np.sin(t_*3.)]); tube('Sprout','stem',stem,.0056-.0014*t_+.0012*np.exp(-((t_-1)/.12)**2),'stem',(1200,1420,1,1) if 0 else (1640,1180,60,60),10,up=(0,0,1),smooth=180)
def leaf(name,sx,L,W,rise,uvt,uvb):
    n,seg=12,16; u=np.linspace(0,1,n); P=[];ch=[];uv=[]
    for i in range(n):
        s=u[i]; w=W*(math.sin(math.pi*min(s,1)**.80)**.75 if 0<s<1 else .02)*(1 if s<1 else .5)+.0022*(1-s); x=L*s; y=rise*math.sin(s*1.75)-.010*s*s; th=.0042*(math.sin(math.pi*np.clip(s*.92+.06,0,1))**.6)
        for j in range(seg):
            a=2*math.pi*j/seg; c,q=math.cos(a),math.sin(a); f=c; yy=y+.20*abs(f)*w*.55+q*th*(1-.35*abs(f)); P.append((sx*(x+.001),yy,f*w)); ch.append((s,f,1 if q>=0 else -1,0)); uv.append((0,0))
    P=np.array(P)+stem[-1]+np.array([0,-.001,0]); ch=np.array(ch); F=grid(n,seg,True); F=[f if sx<0 else f[::-1] for f in F]
    top=[f for f in F if sum(1 for i in f if (i%seg)<=seg//2)>=len(f) or sum((i%seg) for i in f)/len(f)<seg/2 and max(i%seg for i in f)<=seg//2]; ts=set(top)
    for fs,o,nm in((top,uvt,1),([f for f in F if f not in ts],uvb,-1)):
        ix=sorted({i for f in fs for i in f}); mp={v:i for i,v in enumerate(ix)}; c=ch[ix].copy(); c[:,2]=nm; U=np.column_stack([o[0]+c[:,0]*170,o[1]+c[:,1]*60]); add('Sprout',name+('_top' if nm>0 else '_under'),P[ix],[[mp[i] for i in f] for f in fs],U,'leaf',c,smooth=180)
leaf('leafL',1,.070,.0215,.031,(1130,1060),(1330,1060)); leaf('leafR',-1,.063,.0200,.026,(1130,1060),(1330,1060))
# a pinch of moss it grows from, in a chip between two scutes
rng=np.random.default_rng(4)
for k,(x,z,r) in enumerate(((0,-.018,.017),(.013,-.026,.012),(-.014,-.012,.0125),(-.006,-.033,.011),(.010,-.004,.010))): blob('Body',f'moss{k}',(x,.3115+(-.001 if k else .001),z),(r,.0065+.12*r,r),'moss',(1730,1180,60,60),'x',6,10)
PIV=dict(Body=((0,0,0),None),Neck=(tuple(NECK),'Body'),Head=(tuple(HEADJ),'Neck'),EyeL=(tuple(EYES['L']),'Head'),EyeR=(tuple(EYES['R']),'Head'),LidL=(tuple(SUNK['L']),'Head'),LidR=(tuple(SUNK['R']),'Head'),FrontL=(tuple(FL),'Body'),FrontR=((-FL[0],FL[1],FL[2]),'Body'),BackL=(tuple(BL),'Body'),BackR=((-BL[0],BL[1],BL[2]),'Body'),Sprout=(tuple(SP),'Body'))
def tris(p): return sum(len(f)-2 for f in p.F)
if __name__=='__main__':
    d={}
    for p in PCS: d[p.part]=d.get(p.part,0)+tris(p)
    print(d,sum(d.values())); W=np.concatenate([p.P+(np.array(PIV[p.part][0]) if PIV[p.part][1] in(None,'Body') else np.array(PIV[p.part][0])+(NECK if p.part=='Head' else NECK+HEADJ)) for p in PCS]); print(W.min(0),W.max(0))
