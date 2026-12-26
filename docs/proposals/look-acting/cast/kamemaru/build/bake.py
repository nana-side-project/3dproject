# paints the atlas (colour, normal, roughness + coat) from the geometry, traces each part's own shade, writes ../kamemaru.glb
import sys,os,io,json,struct,math,subprocess,time; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shape import *; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; TMP=HERE+'../tmp/'; RAYS=int(sys.argv[1]) if len(sys.argv)>1 else 96; N=A2; t0=time.time()
ROOT={'Body':np.zeros(3),'Neck':NECK,'Head':NECK+HEADJ}
for k,(o,p) in PIV.items():
    if k not in ROOT: ROOT[k]=ROOT[p]+np.array(o)
# ---------- triangles and normals, part by part
def build(part):
    T=[];UV=[];CH=[];MT=[];K=[];SMO=[]
    for pi,p in enumerate(q for q in PCS if q.part==part):
        for f in p.F:
            for i in range(1,len(f)-1): t=[f[0],f[i],f[i+1]]; T.append(p.P[t]); UV.append(p.uv[t]); CH.append(p.ch[t]); MT.append(p.mat); K.append(p.name.split('_')[0]); SMO.append(p.smooth)
    T=np.array(T); fn=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); ar=np.linalg.norm(fn,axis=1); ok=ar>1e-10; T,UV,CH,fn=T[ok],np.array(UV)[ok],np.array(CH)[ok],fn[ok]; MT=[m for m,o in zip(MT,ok) if o]; K=[m for m,o in zip(K,ok) if o]; SMO=np.array(SMO)[ok]; u=unit(fn)
    ad={}; key=np.round(T*2e5).astype(int)
    for i in range(len(T)):
        for c in range(3): ad.setdefault((K[i],*key[i,c]),[]).append(i)
    Nn=np.zeros_like(T)
    for i in range(len(T)):
        co=math.cos(math.radians(SMO[i]))
        for c in range(3): L=ad[(K[i],*key[i,c])]; g=[j for j in L if u[j]@u[i]>=co] if SMO[i]<180 else L; Nn[i,c]=fn[g].sum(0)
    return dict(T=T,UV=UV,CH=CH,M=MT,N=unit(Nn),n=u)
G={k:build(k) for k in PIV}; print('tris',{k:len(g['T']) for k,g in G.items()},sum(len(g['T']) for g in G.values()))
# outward check: a closed blob's faces should look away from its middle
for k,g in G.items():
    mats=np.array(g['M']); 
    for m in sorted(set(g['M'])): s=mats==m; c=g['T'][s].reshape(-1,3).mean(0); d=((g['T'][s].mean(1)-c)*g['n'][s]).sum(1); print(k,m,'outward',round(float((d>0).mean()),2),end='; ')
print()
# ---------- own shade
B=lambda v:np.stack([v[...,0],-v[...,2],v[...,1]],-1); AX=lambda v:np.stack([v[...,0],v[...,2],-v[...,1]],-1)
for k,g in G.items():
    p=g['T'].reshape(-1,3); n=g['N'].reshape(-1,3); ky=np.column_stack([np.round(p*2e5),np.round(n*50)]).astype(int); _,ix,inv=np.unique(ky,axis=0,return_index=True,return_inverse=True)
    np.concatenate([B(g['T']).reshape(-1,9),np.full((len(g['T']),3),.4),np.zeros((len(g['T']),1))],1).astype('<f4').tofile(TMP+'occ.bin'); np.column_stack([B(p[ix]),B(n[ix]),np.zeros(len(ix))]).astype('<f4').tofile(TMP+'q.bin')
    subprocess.run([HERE+'trace',TMP+'occ.bin',TMP+'q.bin',TMP+'o.bin',str(RAYS),'3'],check=True,stderr=subprocess.DEVNULL); r=np.fromfile(TMP+'o.bin','<f4').reshape(-1,10)
    ao=np.clip(r[:,3]+r[:,4],0,1); b=AX(r[:,:3]); g['AO']=np.column_stack([b*.5+.5,ao])[inv.ravel()].reshape(-1,3,4)
print('shade',round(time.time()-t0,1))
# ---------- raster: which point of the body each texel is
MN=sorted({m for g in G.values() for m in g['M']}); pos=np.zeros((N,N,3),np.float32); nrm=np.zeros((N,N,3),np.float32); chn=np.zeros((N,N,4),np.float32); aom=np.ones((N,N),np.float32); mid=np.full((N,N),-1,np.int16); mpp=np.ones((N,N,2),np.float32)
for k,g in G.items():
    if k in('FrontR','BackR'): continue                       # the right side wears the same picture, mirrored
    R=ROOT[k]
    for T,U,C,m,Nn,ao in zip(g['T'],g['UV'],g['CH'],g['M'],g['N'],g['AO']):
        a,b,c=U; d=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(d)<1e-6 or (m=='skin' and C[0,0]<8.9 and T[:,0].mean()<0): continue      # the flank's right half wears the left half's picture
        lo=np.floor(U.min(0)-1).astype(int); hi=np.ceil(U.max(0)+1).astype(int); X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); px=X+.5; py=Y+.5
        w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))/d; w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))/d; w0=1-w1-w2; e=.35/math.sqrt(abs(d))*1.; s=(w0>=-e)&(w1>=-e)&(w2>=-e)&(X>=0)&(Y>=0)&(X<N)&(Y<N)
        if not s.any(): continue
        W=np.stack([w0[s],w1[s],w2[s]],1); I=(Y[s],X[s]); pos[I]=W@T+R; nrm[I]=W@Nn; chn[I]=W@C; aom[I]=W@ao[:,3]; mid[I]=MN.index(m)
        du=((T[1]-T[0])*(c[1]-a[1])-(T[2]-T[0])*(b[1]-a[1]))/d; dv=((T[2]-T[0])*(b[0]-a[0])-(T[1]-T[0])*(c[0]-a[0]))/d; mpp[I]=(max(np.linalg.norm(du),1e-5),max(np.linalg.norm(dv),1e-5))
print('raster',round(time.time()-t0,1),'filled',round(float((mid>=0).mean()),2))
# ---------- noise
def vn(p,seed=0):
    i=np.floor(p).astype(np.int64); f=p-i; f=f*f*(3-2*f); r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                h=((i[...,0]+a)*374761393+(i[...,1]+b)*668265263+(i[...,2]+c)*2147483647+seed*974711)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; h=(h^(h>>16))&0xffff
                r=r+h/65535.*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r*2-1
def fb(p,s,o=4,seed=0): return sum(vn(p*s*2**k,seed+k)*.5**k for k in range(o))/1.6
def voro(p,S,size=None):
    d1=np.full(len(p),9.);d2=np.full(len(p),9.);i1=np.zeros(len(p),int); sz=np.ones(len(S)) if size is None else size
    for a in range(0,len(p),40000):
        q=p[a:a+40000]; D=np.sqrt(((q[:,None]-S[None])**2).sum(-1))/sz; j=np.argpartition(D,1,axis=1)[:,:2]; v=np.take_along_axis(D,j,1); o=np.argsort(v,1); j=np.take_along_axis(j,o,1); v=np.take_along_axis(v,o,1); d1[a:a+40000],d2[a:a+40000],i1[a:a+40000]=v[:,0],v[:,1],j[:,0]
    return d1,d2,i1
def hx(h): return np.array([int(h[i:i+2],16)/255 for i in(0,2,4)])
def mix(a,b,k): return a+(b-a)*np.asarray(k)[...,None]
def cells(p,seed=0):
    """small jittered scales: distance to the edge between them (0 at the seam), and a number per scale"""
    i=np.floor(p).astype(np.int64); d1=np.full(len(p),9.);d2=d1.copy();w=np.zeros(len(p))
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                g=i+[a,b,c]; h=(g[:,0]*374761393+g[:,1]*668265263+g[:,2]*1440662683+seed*974711)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; h=h^(h>>16); o=np.column_stack([h&255,(h>>8)&255,(h>>16)&255])/255.*.8+.1; d=np.linalg.norm(g+o-p,axis=1); n=d<d1; d2=np.where(n,d1,np.minimum(d2,d)); w=np.where(n,(h&1023)/1023.,w); d1=np.where(n,d,d1)
    return d2-d1,w
def bare(P,Nn,n1,n2,crease):
    """the skin of limbs, flank and tail: small pebbly scales; crease 0..1 where it folds"""
    e,w=cells(P*np.array([115,115,115.]),3); s=1-sm(.03,.22,e); C=np.tile(SKIN,(len(P),1))*(1+.055*n1+.03*n2)[:,None]; under=sm(.25,-.55,Nn[:,1]); C=mix(C,DEEP,(.30+.22*(w-.5))*(1-.6*under)*(1-s)); C=mix(C,hx('93bb9d'),.30*s*(1-under)); C=mix(C,PALE,.62*under); C=mix(C,hx('3f6d58'),.34*crease)
    return C,.00035*sm(0,.35,e)-.0010*crease,.70+.06*n2
rnd=np.random.default_rng(7); H1=rnd.random(400)
col=np.zeros((N,N,3)); hgt=np.zeros((N,N)); rgh=np.full((N,N),.5); coat=np.zeros((N,N))
SKIN,PALE,DEEP=hx('69a287'),hx('cfe0bd'),hx('4d8069')
def scatter(P,r,mask=None):
    """points of P at least r apart (r may vary by point)"""
    idx=rnd.permutation(len(P))[:30000]; S=[];R=[]; idx=idx[np.isfinite(P[idx]).all(1)]
    for i in idx:
        ri=r[i] if hasattr(r,'__len__') else r
        if not S or (np.linalg.norm(np.array(S)-P[i],axis=1)>(np.array(R)+ri)/2).all(): S.append(P[i]);R.append(ri)
        if len(S)>900: break
    return np.array(S),np.array(R)
def scales(P,strength,seeds,size,seamw,seed):
    """polygonal scales: returns tint (-1..1 per scale), seam 0..1, height"""
    d1,d2,i=voro(P,seeds,size); e=(d2-d1)*size[i]; w=P*0; s=1-sm(seamw*.35,seamw,e); return (H1[(i*7+seed)%400]*2-1),s*strength,(sm(0,seamw*2.2,e))*strength
for m in MN:
    I=np.where(mid==MN.index(m)); P=pos[I].astype(float); Nn=unit(nrm[I].astype(float)); c=chn[I].astype(float); ao=aom[I]; TW=P@np.linalg.qr(np.array([[.8,.3,.5],[-.4,.9,.2],[-.3,-.5,.8]]))[0]; n1=fb(TW,9,4,1); n2=fb(TW,45,3,9); n3=fb(P,260,2,17); h=0*n1; r=.5+0*n1; k=0*n1
    if m in('scute','marginal'):
        idn=np.round(c[:,1]).astype(int); e=c[:,0]; L=c[:,2:4]; t=H1[idn+30]*2-1; ang=np.arctan2(L[:,0],L[:,1]+.028); rad=np.hypot(L[:,0],L[:,1]+.028)
        q=np.column_stack([np.cos(ang)*3.2,np.sin(ang)*3.2,rad*9+idn*3.7]); q2=np.column_stack([np.cos(ang)*9,np.sin(ang)*9,rad*14+idn*5.1]); st=vn(q,3)*.6+vn(q2,5)*.5
        if m=='marginal': q=np.column_stack([L[:,0]*70,idn*4.3,L[:,1]*8]); st=vn(q,3)*.7+n1*.4
        C=np.tile(hx('744a30'),(len(P),1)); mot=.75*fb(P,17,4,23)+.45*st*sm(.02,.10,rad); C=mix(C,hx('8f6a4b'),sm(.0,.75,mot)*(.42 if m=='scute' else .30)); C=mix(C,hx('513828'),sm(.0,.75,-mot)*.46)
        C=mix(C,hx('996c46'),.30*sm(.030,.085,e) if m=='scute' else .10*sm(.004,.02,e)); C=C*(1+.05*t)[:,None]*(1+.07*n1)[:,None]
        g=e/(.0082+.05*e)+.10*n1+.04*n2; f=g-np.floor(g); ring=np.exp(-((f-.5)/.13)**2)*sm(.35,1.2,g)*(1-sm(3.2,6.,g))*sm(-.7,.1,n1+.6*n2); ring=ring*(1. if m=='scute' else .35); C=C*(1-.09*ring)[:,None]; h+=-.00034*ring; h+=.00030*n2; C=mix(C,hx('8d8064'),.22*sm(.05,.7,n2+.5*n1))
        fine=vn(np.column_stack([np.cos(ang)*26,np.sin(ang)*26,rad*20+idn]),11)
        C=mix(C,hx('452818'),(1-sm(-.0005,.0022,e))*.8)
        ew=np.exp(-((e-.0032)/.0022)**2)*sm(-.05,.55,n2+.35*n1); C=mix(C,hx('c79d6b'),.55*ew)                                                   # rubbed pale along the raised edges
        r=.74+.07*n1+.08*n2+.08*ew+.06*ring; k=0*n1
        # long fine scratches, all old
        for a,(x0,z0,x1,z1,w) in enumerate(((.10,.12,.235,.02,.0011),(.115,.135,.215,.045,.0008),(-.20,-.17,-.075,-.27,.0012),(-.215,-.145,-.13,-.235,.0007),(-.05,.30,-.17,.24,.0009),(.17,-.24,.10,-.31,.0009),(.27,.10,.31,-.03,.0010))):
            A=np.array([x0,z0]);D=np.array([x1-x0,z1-z0]);q=P[:,[0,2]]-A; tt=np.clip((q@D)/(D@D),0,1); d=np.linalg.norm(q-tt[:,None]*D+(.0016*vn(np.column_stack([tt*9,tt*0+a,tt*0]),2))[:,None],axis=1); s=(1-sm(w*.5,w*1.5,d))*np.sin(np.clip(tt,.02,.98)*math.pi)**.5*sm(-.55,-.1,n2); C=mix(C,hx('caa27a'),.55*s); h-=.0004*s; r+=.2*s; k*=1-.7*s
    elif m=='seam': C=np.tile(hx('3a2317'),(len(P),1)); r[:]=.85
    elif m=='cream':
        C=np.tile(hx('f0e3c0'),(len(P),1))*(1+.035*n1)[:,None]; v=c[:,1]*NM; f=np.abs(v-np.round(v))*2.9/NM; s=np.exp(-(f/.0016)**2)*1.; h-=.0011*np.exp(-(f/.0022)**2); C=mix(C,hx('a88c5f'),.75*s); C=mix(C,hx('b59a6c'),(1-sm(.0,.30,c[:,0]))*.55*sm(-.8,.4,n2+.4)); C=mix(C,hx('cdb98d'),.35*sm(.1,.7,n2)); r=.62+.12*n2+.12*s; k=.05*(1-s); h+=.00008*n3
    elif m=='plastron':
        C=np.tile(hx('e3d09c'),(len(P),1))*(1+.05*n1)[:,None]; x,z=c[:,0],c[:,1]; d=np.minimum(np.abs(x+.004*np.sin(z*30)),1); 
        for z0,b in((.30,.10),(.19,-.25),(.055,-.12),(-.085,.12),(-.20,.25),(-.30,.35)): d=np.minimum(d,np.abs(z-z0-b*np.abs(x)-.004*np.sin(x*40)))
        s=np.exp(-(d/.0016)**2); h-=.0012*np.exp(-(d/.0026)**2); C=mix(C,hx('8f744a'),.75*s); C=mix(C,hx('c3a96f'),.4*sm(0,.8,n2)); C=mix(C,hx('b48f5a'),.25*(1-sm(.0,.03,d))); r=.62+.12*n2; k=.04*(1-s); h+=.0001*n3
    elif m in('head','neck','skin','flipper'):
        C=np.tile(SKIN,(len(P),1))*(1+.055*n1+.03*n2)[:,None]
        if m=='head':
            D=c[:,:3]; y,z=D[:,1],D[:,2]; mk=sm(.30,.62,y+.10*np.abs(D[:,0])-.18*np.maximum(z,0)+.03*n1)*1.; side=sm(.05,.45,-z)*(1-.4*sm(.3,.9,-y)); mk=np.maximum(mk,side)      # scales on the crown and nape; the face stays plain
            Q=unit(D)*.14; ri=np.where(D[:,1]>.45,.040,.024); S,R=scatter(Q,ri); a,s,hh=scales(Q,mk,S,R,.0022,3); C=mix(C,DEEP,mk*(.40+.22*a)*(1-s)); C=mix(C,hx('9cc3a4'),.65*s); h+=.0009*hh
            C=mix(C,PALE,.72*sm(.38,.80,-y+.22*z+.05*n1)); mk2=1-mk                                                         # paler under the chin
            for s_ in(1,-1): d=unit(np.array([[s_*EYE[0],EYE[1],EYE[2]]]))[0]; an=np.arccos(np.clip(D@d,-1,1)); C=mix(C,DEEP,.22*np.exp(-(an/.19)**2))
            for s_ in(1,-1):      # two soft creases under each eye: he is old
                d=unit(np.array([[s_*EYE[0],EYE[1],EYE[2]]]))[0]; an=np.arccos(np.clip(D@d,-1,1)); dx=(D[:,0]-d[0])*s_; dy=D[:,1]-d[1]; lw=sm(.35,.9,-dy/np.maximum(an,1e-3))
                for q_,w_,a_ in((.158,.0075,1.),(.198,.0075,.6)): cr=np.exp(-((an-q_-.018*dx/.1)/w_)**2)*lw*a_; h-=.0008*cr; C=mix(C,DEEP,.38*cr)
            v=np.array([0,-.0545]); x=np.abs(P[:,0]); yy=P[:,1]-ROOT['Head'][1]+.0545+.0016*np.minimum(x/.046,1.3)**2; near=np.exp(-(yy/.0045)**2)*(1-sm(.040,.052,x))*(z>.5); h-=.0012*near; C=mix(C,DEEP,.45*near)
            for s_ in(1,-1): cr=np.exp(-(((x-.0505)/.0040)**2+((yy+.0005)/.0055)**2))*(z>.3); C=mix(C,DEEP,.35*cr)
            e,w=cells(P*np.array([125,125,125.]),8); pb=(1-.75*mk)*(1-.6*sm(.38,.8,-y)); sp=(1-sm(.03,.24,e))*pb; h+=.00009*sm(0,.5,e)*pb; C=mix(C,DEEP,(.10+.14*(w-.5))*pb*(1-sp)); C=mix(C,hx('86b598'),.14*sp); C=mix(C,DEEP,.16*sm(.05,.7,fb(P,26,3,41))*(1-sm(.38,.8,-y)))
            r=.68+.06*n2+.04*mk-.04*sp; k=0*n1
        elif m=='neck':
            u=c[:,0]; f=np.abs(np.sin(u*math.pi*5)); C=mix(C,DEEP,.55*np.exp(-(f/.22)**2)); under=sm(-.1,-.75,Nn[:,1]); C=mix(C,PALE,.75*under); S,R=scatter(P,.017); a,s,hh=scales(P,.55*(1-under),S,R,.0016,5); C=mix(C,DEEP,.55*(1-under)*(.3+.2*a)*(1-s)); C=mix(C,hx('9cc3a4'),.45*s); h+=.0005*hh; r=.70+.06*n2; k=0*n1
        elif m=='skin':
            e=c[:,0]; tl=e>=8.99; cr=np.where(tl,0,np.exp(-((((e+.05*n2-.81)/.42+.5)%1-.5)/.14)**2)*sm(.6,.8,e)*(1-sm(1.5,2.2,e))); T=(e-9)*6.5; cr=np.where(tl,np.exp(-(((T+.75+.5)%1-.5)/.12)**2)*sm(9.1,9.25,e)*(1-sm(9.8,9.95,e))*.6,cr); lo=np.exp(-((((c[:,1]*3+.35*n1)+.5)%1-.5)/.10)**2)*(~tl)*sm(1.6,2.4,e)*.45
            C,h2,r=bare(P,Nn,n1,n2,np.clip(cr+lo,0,1)); h+=h2; k=0*n1
        else:
            u,f,sd=c[:,0],c[:,1],c[:,2]; top=sd>0; C2=C.copy(); Q=P-ROOT['FrontL']; back=P[:,2]<-.1; 
            for bk in(False,True):
                for tp in(True,False):
                    j=(back==bk)&(top==tp)
                    if not j.any(): continue
                    q=P[j]*np.array([1,0,1]); lead=f[j]; ri=np.where(lead>.80,.030,np.where(lead>.55,.021,np.where(lead<.12,.020,.0155)))*(1 if not bk else .85); S,R=scatter(q,ri); a,s,hh=scales(q,1. if tp else .5,S,R,.0020,9+2*bk+tp); mk=(.42+.24*a)*(1.-.35*sm(.12,.5,lead)*(1-sm(.5,.8,lead)))
                    CC=C[j]; 
                    if tp: CC=mix(CC,DEEP,mk*(1-s)); CC=mix(CC,hx('a5cbae'),.70*s); CC=mix(CC,PALE,.45*np.exp(-(lead/.05)**2))
                    else: CC=mix(CC,PALE,.80); CC=mix(CC,hx('b3cba6'),.5*s+.12*a)
                    CC=mix(CC,hx('d9d6b4'),.35*sm(.93,1.,lead)*sm(-.3,.4,n2[j])); CC=mix(CC,PALE,.35*sm(.90,1.,u[j])); C2[j]=CC; h[j]+=.0009*hh+.0002*n2[j]
            C=C2; X=c[:,3]; arm=np.where(back,1-sm(.050,.088,X+.010*n1+.006*n2),1-sm(.068,.122,X+.014*n1+.008*n2)); cr=np.exp(-((((X-.0244+.0025*n1)/.0165+.5)%1-.5)/.17)**2)*sm(.02,.035,X)*(1-sm(.06,.10,X)); Cb,hb,rb=bare(P,Nn,n1,n2,cr); C=mix(C,Cb,arm); h=h*(1-arm)+hb*arm; r=.62+.07*n2+.08*arm; k=.03*(1-arm)
    elif m=='cheek': C=np.tile(hx('c94a3e'),(len(P),1))*(1+.05*n2)[:,None]; C=mix(C,hx('a8443a'),.6*sm(.86,1.,c[:,0])); C=mix(C,hx('d2675a'),.30*sm(.5,.0,c[:,0])); r=.80+.06*n2; k=0*n1; h+=.00012*n3;
    elif m=='lid': C=mix(np.tile(hx('5a9079'),(len(P),1)),hx('33574a'),1-sm(.76,.86,c[:,0])); r=.66+0*n1; k=0*n1
    elif m=='eyelid': e,w=cells(P*np.array([230,230,230.]),6); C=mix(np.tile(hx('5f9880'),(len(P),1)),DEEP,.25*w); ln=np.exp(-((c[:,0]-.355+.05*(2*c[:,1]-1)**2)/.027)**4)*(1-sm(.40,.47,np.abs(c[:,1]-.5))); C=mix(C,hx('1c211c'),.95*ln); h+=.00014*sm(0,.3,e)-.0006*ln; r=.7+0*n1
    elif m=='eye': C=np.tile(hx('140f0d'),(len(P),1)); r=.16+0*n1; k=.8+0*n1
    elif m=='mouth': C=np.tile(hx('241812'),(len(P),1)); r=.5+0*n1
    elif m=='claw': C=mix(np.tile(hx('6a5838'),(len(P),1)),hx('d8c79c'),c[:,0]); r=.4+0*n1; k=.3+0*n1
    elif m=='stem': C=mix(np.tile(hx('86b254'),(len(P),1)),hx('b98f63'),(1-sm(.0,.35,c[:,0]))*.6); r=.5+0*n1; k=.15+0*n1
    elif m=='leaf':
        u,f,tp=c[:,0],c[:,1],c[:,2]; C=np.tile(hx('5fa03c'),(len(P),1)); C=np.where((tp<0)[:,None],hx('8fbd68')*np.ones((len(P),3)),C); C=mix(C,hx('3f7f2c'),.35*sm(-.2,.8,n1+.5*n2)); mid_=np.exp(-(f*(1.2-.6*u)/.06)**2); v=np.abs(((u*7-np.abs(f)*1.6)%1)-.5); vein=np.exp(-((.5-v)/.07)**2)*.5*(np.abs(f)<.88); C=mix(C,hx('b5d98a'),.75*mid_+.40*vein*(1-mid_)); C=mix(C,hx('b9cf7a'),.5*sm(.90,1.,np.abs(f))); h-=.0005*mid_+.00022*vein; r=.44+.08*n2; k=.22+0*n1
    elif m=='moss': C=mix(np.tile(hx('55692c'),(len(P),1)),hx('93a552'),sm(-.4,.6,fb(P,300,2,3))); h+=.0016*fb(P,380,2,5); r=.95+0*n1
    else: raise SystemExit(m)
    cav=sm(1.,.45,ao); C=C*(1-.30*cav)[:,None]+hx('6b5a3c')*(.05*cav)[:,None]
    col[I]=np.clip(C,0,1); hgt[I]=h; print(m,'bad',int((~np.isfinite(C)).sum()),int((~np.isfinite(c)).sum()),int((~np.isfinite(P)).sum()),end=' '); rgh[I]=np.clip(r+.12*cav,.05,1); coat[I]=np.clip(k,0,1)
print('paint',round(time.time()-t0,1))
# ---------- relief to normals; colours run past the edge of each picture
def grad(ax):
    ok=mid; a=np.roll(hgt,1,ax);b=np.roll(hgt,-1,ax); sa=np.roll(ok,1,ax)==ok; sb=np.roll(ok,-1,ax)==ok; a=np.where(sa,a,hgt); b=np.where(sb,b,hgt); return (b-a)/np.maximum(sa.astype(int)+sb,1)
gx=grad(1)/mpp[...,0]; gy=grad(0)/mpp[...,1]; nm=np.stack([-gx,gy,np.ones_like(gx)],-1); nm=np.where((mid>=0)[...,None],unit(nm),[0,0,1.])
f=mid>=0; L=[col,nm,rgh[...,None],coat[...,None]]
for _ in range(8):
    s=[0*x for x in L]; w=np.zeros((N,N))
    for dy,dx in((0,1),(0,-1),(1,0),(-1,0)):
        g=np.roll(f,(dy,dx),(0,1)); w+=g
        for i,x in enumerate(L): s[i]+=np.roll(x,(dy,dx),(0,1))*g[...,None]
    q=(~f)&(w>0)
    for i in range(4): L[i][q]=s[i][q]/w[q][:,None]
    f=f|q
col,nm=L[0],unit(L[1]); mean=col[f].mean(0); col[~f]=mean; col[2028:,2028:]=hx('38241a'); L[2][2028:,2028:]=.85; L[3][2028:,2028:]=0
u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1')
ims=dict(kame_colour=u8(col),kame_normal=u8(nm*.5+.5),kame_coat_rough=np.stack([u8(L[3][...,0]),u8(L[2][...,0]),np.zeros((N,N),'u1')],-1))
for k,a in ims.items(): Image.fromarray(a).save(TMP+k+'.png')
# ---------- glb
J=dict(asset=dict(version='2.0',generator='kamemaru bake.py',copyright='Modelled and painted for this project; no outside assets'),scene=0,scenes=[dict(nodes=[0])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=33071,wrapT=33071,magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp','KHR_materials_clearcoat'],extensionsRequired=['EXT_texture_webp']); buf=bytearray()
def view(b,**k):
    while len(buf)%4: buf.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**k)); buf.extend(b); return len(J['bufferViews'])-1
def acc(a,ct,ty,norm=False,target=34962,mm=False):
    a=np.ascontiguousarray(a); d=dict(bufferView=view(a.tobytes(),target=target,**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 else {})),componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
for i,(k,a) in enumerate(ims.items()):
    b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',quality=90 if i else 88,method=4); J['images'].append(dict(bufferView=view(b.getvalue()),mimeType='image/webp',name=k)); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i)))); print(k,len(b.getvalue())//1024,'KB')
J['materials'].append(dict(name='kame',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=2),metallicFactor=0,roughnessFactor=1),normalTexture=dict(index=1),extensions=dict(KHR_materials_clearcoat=dict(clearcoatFactor=1,clearcoatRoughnessFactor=.14,clearcoatTexture=dict(index=2)))))
J['nodes'].append(dict(name='Kamemaru',children=[])); ID={}; ell=[]
for k,(o,p) in PIV.items(): J['nodes'].append(dict(name='J'+k,translation=[float(x) for x in o],children=[])); ID[k]=len(J['nodes'])-1; J['nodes'][ID[p] if p else 0]['children'].append(ID[k])
tot=0
for k,g in G.items():
    p=g['T'].reshape(-1,3); n=g['N'].reshape(-1,3); uv=g['UV'].reshape(-1,2)/N; ao=g['AO'].reshape(-1,4); ky=np.column_stack([np.round(p*2e5),np.round(n*100),np.round(uv*16384)]).astype(int); _,ix,inv=np.unique(ky,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); t=inv.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    n4=np.zeros((len(ix),4),'<i2'); n4[:,:3]=np.round(n[ix]*32767)
    at=dict(POSITION=acc(p[ix].astype('<f4'),5126,'VEC3',mm=True),NORMAL=acc(n4,5122,'VEC3',True),TEXCOORD_0=acc(uv[ix].astype('<f4'),5126,'VEC2'),_AO=acc(u8(ao[ix]),5121,'VEC4',True))
    J['meshes'].append(dict(name=k,primitives=[dict(attributes=at,indices=acc(t.ravel().astype('<u2'),5123,'SCALAR',target=34963),material=0)])); J['nodes'].append(dict(name=k,mesh=len(J['meshes'])-1)); k[:3]=='Eye' and J['nodes'][ID[k]].update(scale=[1,EYES_Y,1]); J['nodes'][ID[k]]['children'].append(len(J['nodes'])-1); tot+=len(t)
    lo,hi=p.min(0),p.max(0); 
    if k[:3]!='Eye' and k!='Sprout': ell.append(dict(part=k,c=((lo+hi)/2).tolist(),r=((hi-lo)/2).tolist()))
    print(k,'v',len(ix),'t',len(t))
J['nodes'].append(dict(name='JEye',translation=[float(x) for x in (on_head(unit(np.array([[EYE[0],EYE[1],EYE[2]]])))[0]*[0,1,1])])); J['nodes'][ID['Head']]['children'].append(len(J['nodes'])-1)   # between his eyes: Robot.eye
J['nodes'][0]['extras']=dict(ell=ell)
for nd in J['nodes']:
    if nd.get('children')==[]: del nd['children']
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(HERE+'../kamemaru.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf)); print('triangles',tot,'glb MB',round((len(buf)+len(js))/1e6,2),round(time.time()-t0,1),'s')
