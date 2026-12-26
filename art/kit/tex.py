# Every texture that is not a photograph, drawn by formula into art/.cache/tex. `python tex.py` draws them all (about a minute);
# the first part is the sample's own and comes out byte for byte as it did there.
import numpy as np
from PIL import Image, ImageFilter
from paths import TEX as T
R=np.random.default_rng(7)
def noise(h,w,fmin=2,beta=1.6,ax=1,ay=1,fmax=1e9,seed=None):
    r=np.random.default_rng(seed) if seed is not None else R
    fy=np.fft.fftfreq(h,1/h)[:,None]*ay; fx=np.fft.rfftfreq(w,1/w)[None]*ax
    f=np.hypot(fx,fy); a=np.where((f>=fmin)&(f<=fmax),1/np.maximum(f,1)**beta,0)
    n=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(f.shape)),s=(h,w)); n-=n.mean(); return n/n.std()
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lerp(a,b,t): return np.asarray(a)*(1-t[...,None])+np.asarray(b)*t[...,None]
def save(n,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(T+n)
def nrm(n,h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s   # row down = -v
    v=np.stack([-dx,dy,np.ones_like(h)],-1); v/=np.linalg.norm(v,axis=-1,keepdims=True); save(n,v*.5+.5)
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
# ---- leaves: atlas of 4 columns, v=0 at bottom
def leaves(name,cols,vein,nv,ang,amp,mid):
    H,Wc=1024,256; al=[];hs=[]
    for k,(c0,c1,edge) in enumerate(cols):
        y,x=np.mgrid[0:H,0:Wc]; v=1-(y+.5)/H; u=(x+.5)/Wc*2-1
        n=noise(H,Wc,2,1.8); fine=noise(H,Wc,20,1.0)
        c=lerp(hexc(c0),hexc(c1),np.clip(.5+.28*n+.25*(v-.5),0,1))
        ph=(v*nv-np.abs(u)*ang+.03*n); w=np.abs((ph%1)-.5)*2    # lateral veins
        vv=ss(.72,1,w)*(1-.4*np.abs(u))
        m=np.exp(-(u/(mid*(1.25-v)))**2)
        c=lerp(c,hexc(vein),np.clip(vv*amp+m*.75,0,1))
        c=lerp(c,hexc(edge),ss(.7,1.05,np.abs(u)+.12*n)*.45)
        c*=(1+.035*fine)[...,None]
        al.append(c); hs.append(-vv*.5*amp*2+m*1.6*np.sign(-1)+.04*fine)
    save(name+'_d.png',np.concatenate(al,1)); nrm(name+'_n.png',np.concatenate(hs,1),2.2)
leaves('calo',[('1d4a1c','2f6a26','4b7a2c'),('163c1a','24581f','2f5a22'),('34701f','5a9430','86ac45'),('8a7a28','b58a35','8a5a28')],'93b45c',46,2.6,.20,.05)
leaves('scae',[('4f8f2c','74b23c','9cc65a'),('447f28','62a034','86b04a'),('7cb840','a4d058','c4dc80'),('b0a83c','cabb52','a88a3c')],'c2dc8a',7,2.4,.32,.05)
leaves('vine',[('3b7f30','569c3c','84b050'),('2f6e2a','4a8c35','6a9c44'),('5c9c38','80b848','a8c868'),('9a9238','b8a448','98783a')],'b9d68a',7,3.2,.38,.04)
# ---- sand 1.2 m tile
N=2048; g=noise(N,N,120,.35,seed=1); g2=noise(N,N,300,0,seed=2); lo=noise(N,N,2,1.7,seed=3)
c=lerp(hexc('dfceb2'),hexc('f3e8d6'),np.clip(.5+.22*lo+.10*g,0,1))
c=lerp(c,hexc('e6b9a2'),(g2>2.75)*.75); c=lerp(c,hexc('8f7a66'),(noise(N,N,260,0,seed=4)>3.0)*.55); c=lerp(c,hexc('ffffff'),(noise(N,N,260,0,seed=5)>2.6)*.7)
for f0,th,cc,al in((70,2.9,'f3c3ac',.7),(70,2.9,'fffaf0',.9),(90,3.0,'8c7a69',.55),(110,2.7,'cbb79c',.6)): c=lerp(c,hexc(cc),(noise(N,N,f0,.3,fmax=f0*4,seed=int(th*10)+f0+len(cc)+int(al*10))>th)*al)
save('sand_d.png',np.asarray(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8)))/255.)
pit=noise(N,N,14,1.1,seed=6); nrm('sand_n.png',.75*g+.35*noise(N,N,60,.9,seed=8)+1.0*pit*.9+1.6*noise(N,N,24,.8,fmax=140,seed=9),1.0)
# ---- wood, grain along u
N=1024
def wood(name,a,b,dark,s,ck):
    w=noise(N,N*2,1,1.7,ax=9,ay=1,seed=s); st=noise(N,N*2,6,1.0,ax=38,ay=1,seed=s+1); y=np.linspace(0,1,N,endpoint=False)[:,None]
    ring=.5+.5*np.sin(2*np.pi*(y*9)+w*2.2); ring=ring**2.2
    c=lerp(hexc(a),hexc(b),np.clip(ring*.65+.17*st+.15,0,1))
    cr=ss(1.9,2.6,noise(N,N*2,5,1.1,ax=26,ay=1,seed=s+3))*ck
    c=lerp(c,hexc(dark),np.clip(cr*.85,0,1)); save(name+'_d.png',c); nrm(name+'_n.png',.35*st+ring*.5-cr*3,2.2)
wood('wood','c79a62','9b6a3c','4a2f1c',21,1); wood('drift','cfc4b2','a2968a','5a4e46',31,1.3)
y,x=np.mgrid[0:N,0:N]/N*2-1; r=np.hypot(x,y); th=np.arctan2(y,x); q=noise(N,N,2,1.8,seed=41)
rr=r*13*(1+.03*np.sin(3*th))+q*.13; ring=(rr%1)**2; ray=noise(N,N,30,.8,seed=42)
crk=np.zeros_like(r)
for a,l in((.4,.95),(2.3,.7),(4.1,.85),(5.2,.5),(1.3,.4),(3.2,.45)):
    d=np.abs(np.angle(np.exp(1j*(th-a-.06*q)))); crk=np.maximum(crk,(d*r<.013*(1.0)*r/.6)*(r<l)*(r>.08)*1.)
crk=np.asarray(Image.fromarray((crk*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)))/255.
c=lerp(hexc('dbb27c'),hexc('a9773f'),np.clip(ring*.75+.06*ray,0,1)); c=lerp(c,hexc('8a5b30'),ss(.7,1,r)*.6); c=lerp(c,hexc('3d2716'),crk*.9)
save('end_d.png',c); nrm('end_n.png',-ring*.7-crk*4+.1*ray,1.6)
# ---- limestone
a=noise(N,N,2,1.7,seed=51); p=ss(1.1,2.3,noise(N,N,14,.9,seed=52)); f=noise(N,N,40,.6,seed=53)
c=lerp(hexc('9d978b'),hexc('d2cabb'),np.clip(.5+.28*a+.06*f,0,1)); c=lerp(c,hexc('5d5850'),p*.7); c=lerp(c,hexc('8d9468'),ss(.9,2.2,noise(N,N,3,1.5,seed=54))*.35)
save('rock_d.png',c); nrm('rock_n.png',a*1.5-p*2.2+f*.35,2.2)
# ---- husk
st=noise(N,N,4,1.0,ax=1,ay=14,seed=61); l=noise(N,N,2,1.7,seed=62)
save('husk_d.png',lerp(hexc('6f4a2b'),hexc('b98a57'),np.clip(.5+.2*st+.2*l,0,1))); nrm('husk_n.png',st*.7,2.)
# ---- water normal
nrm('water_n.png',noise(N,N,3,2.0,ay=2.0,fmax=60,seed=71)*7,1.0)
# ---- dot: smudge/roughness and faint paint variation
s=noise(N,N,3,1.5,seed=81); f=noise(N,N,60,.4,seed=82); scr=np.zeros((N,N))
im=Image.new('L',(N,N),0); from PIL import ImageDraw; d=ImageDraw.Draw(im)
for i in range(260):
    x0,y0=R.random(2)*N; an=R.normal(.5,.5); L=R.exponential(40)+8; d.line((x0,y0,x0+L*np.cos(an),y0+L*np.sin(an)),fill=int(R.integers(60,200)),width=1)
scr=np.asarray(im)/255.
ro=np.clip(.40+.055*s+.02*f+scr*.25,.05,1); save('dot_r.png',np.repeat(ro[...,None],3,2))
save('dot_d.png',np.repeat(np.clip(.955+.016*s-.03*ss(1.2,2.4,noise(N,N,4,1.3,seed=83))-.05*scr,0,1)[...,None],3,2))
# ---- solar cells
H,W=512,512; y,x=np.mgrid[0:H,0:W]; c=lerp(hexc('0e1c3c'),hexc('1d3a6c'),np.clip(.5+.25*noise(H,W,3,.9,seed=91),0,1))
gx,gy=x%128,y%170; c[(gx<4)|(gy<4)]=hexc('c9cfd6'); c[(gy%14)==7]*=1.25; c[((gx>40)&(gx<44))|((gx>86)&(gx<90))]=hexc('aab4c0'); save('solar_d.png',c)
# ---- face: deep display with vignette, pixel grid and the light the eyes throw
H,W=640,1024; y,x=np.mgrid[0:H,0:W]; X=(x/W-.5)*.36; Y=-(y/H-.5)*.225
c=np.zeros((H,W,3))+hexc('050d11'); c+= (np.exp(-((X/.13)**2+(Y/.08)**2))*.055)[...,None]*hexc('4fb8b4')
for sx in(-1,1): c+=(np.exp(-np.hypot(X-sx*.075,Y-.012)/.022)*.35)[...,None]*hexc('4fd8cf')
c+=(np.exp(-np.hypot(np.maximum(np.abs(X)-.028,0),Y+.052)/.010)*.16)[...,None]*hexc('4fd8cf')
c*=(.86+.14*((x%8<6)&(y%8<6)))[...,None]; save('face_d.png',c)

# ======== materials the sample did not have ========
def blur(a,s): return np.asarray(Image.fromarray(a.astype(np.float32),'F').filter(ImageFilter.GaussianBlur(s)),float)
def wblur(a,s): p=int(s*4)+1; return blur(np.pad(a,p,mode='wrap'),s)[p:-p,p:-p]
N=1024; y,x=np.mgrid[0:N,0:N]/N
# ---- strands laid over each other: h(v along, u across). Each strand has its own height, tone, taper and slight lean, so ends and overlaps show
def strands(n,w0,w1,l0,l1,lean,seed,N=N,curve=.0):
    r=np.random.default_rng(seed); H=np.full((N,N),-1.); C=np.zeros((N,N)); K=np.zeros((N,N))
    for i in range(n):
        L=r.uniform(l0,l1)*N; w=r.uniform(w0,w1)*N; x0,y0=r.random(2)*N; le=r.normal(0,lean); cv=r.normal(0,curve)*N; z=r.random()+i/n*.6; t=r.random()
        ys=np.arange(int(L)); s=ys/L; ww=w*(1-np.abs(s*2-1)**6)*.5+.35; cx=x0+le*ys+cv*np.sin(s*np.pi); k=int(np.ceil(w/2))+1
        for d in range(-k,k+1):
            px=np.floor(cx).astype(int)+d; q=(px+.5-cx)/ww; ok=np.abs(q)<1; X=px[ok]%N; Y=(int(y0)+ys[ok])%N; h=z+.35*np.sqrt(1-q[ok]**2); m=h>H[Y,X]; H[Y[m],X[m]]=h[m]; C[Y[m],X[m]]=t; K[Y[m],X[m]]=s[ok][m]
    return H,C,K
# ---- thatch: dry grass or pandanus, strands along v
H,C,K=strands(2300,.008,.021,.25,.7,.035,101,curve=.008); f=noise(N,N,8,.9,ax=1,ay=30,seed=102); lo=noise(N,N,2,1.8,seed=103)
c=lerp(hexc('a98b52'),hexc('e3cd92'),np.clip(C*.8+.12*f+.10*lo+.1,0,1)); c=lerp(c,hexc('8a7c66'),(C>.90)*.35); c=lerp(c,hexc('4c3a20'),ss(.95,.35,H)*.85)*(1+.05*f)[...,None]
save('thatch_d.png',c); nrm('thatch_n.png',H*4.2+.12*f,2.0)
# ---- rope: three strands laid right-handed, u once round, v along; fibres run with the twist, a few stand off
tw=(x*3+y*3)%1; r_=np.sqrt(np.clip(1-(tw*2-1)**2,0,1)); fu=noise(N,N,30,.6,ax=1,ay=1,seed=111)
fib=np.zeros((N,N)); q=noise(N,N*1,6,.9,ax=1,ay=22,seed=112); yy=((y*N+x*N*.55)%N).astype(int); xx=(x*N).astype(int); fib=q[yy,xx]
c=lerp(hexc('6e5230'),hexc('cda871'),np.clip(.25+.62*r_+.15*fib,0,1)); c=lerp(c,hexc('2c1e10'),ss(.45,.0,r_)*.85); c=lerp(c,hexc('ecd6a8'),(fib>1.9)*r_*.6)
save('rope_d.png',c); nrm('rope_n.png',r_*9+fib*.55+.15*fu,1.6)
# ---- bamboo: culm skin, grain along v; nodes are geometry (helpers.culm). Neutral straw-green so vertex colour can turn it green, straw or grey
st=noise(N,N,10,.8,ax=1,ay=40,seed=121); lo=noise(N,N,2,1.8,ax=2,ay=.6,seed=122); sp=ss(2.3,3.1,noise(N,N,26,.8,seed=123)); sc=ss(1.7,2.6,noise(N,N,5,1.0,ax=1,ay=30,seed=124))
c=lerp(hexc('c3ad6e'),hexc('e6d79f'),np.clip(.5+.20*st+.26*lo,0,1)); c=lerp(c,hexc('a98a50'),ss(-.2,3.,lo)*.45); c=lerp(c,hexc('5a4526'),np.clip(sp*.6+sc*.35,0,1))
save('bamboo_d.png',c); nrm('bamboo_n.png',st*.28-sc*1.0-sp*.5+lo*.15,1.6)
# ---- split bamboo or palm strip, cane: pale flesh with dark vascular dots drawn out, along v
v_=noise(N,N,20,.5,ax=1,ay=60,seed=126); c=lerp(hexc('d9c48c'),hexc('f0e2b8'),np.clip(.5+.2*v_+.15*lo,0,1)); c=lerp(c,hexc('8d6c3a'),ss(1.4,2.6,v_)*.5); save('cane_d.png',c); nrm('cane_n.png',v_*.35,1.6)
# ---- soil: crumbs of many sizes with dark gaps
def crumbs(cells,seed,jit=.9):
    r=np.random.default_rng(seed); P=(np.stack(np.meshgrid(np.arange(cells),np.arange(cells),indexing='ij'),-1)+.5+(r.random((cells,cells,2))-.5)*jit); S=r.uniform(.55,1.,(cells,cells)); T_=r.random((cells,cells)); g=np.stack([y,x],-1)*cells; b=np.floor(g).astype(int); D=np.full((N,N),9.); D2=D.copy(); I=np.zeros((N,N)); A=np.zeros((N,N))
    for a in(-1,0,1):
        for e in(-1,0,1):
            q=b+[a,e]; w=q%cells; d=np.linalg.norm(g-(P[w[...,0],w[...,1]]+(q-w)),axis=-1)/S[w[...,0],w[...,1]]; m=d<D; D2=np.where(m,D,np.minimum(D2,d)); I=np.where(m,T_[w[...,0],w[...,1]],I); D=np.minimum(d,D)
    return D,D2,I
h=np.zeros((N,N)); tone=np.zeros((N,N))
for cells,amp,sd in((14,1.,1),(34,.62,2),(80,.34,3)):
    D,D2,I=crumbs(cells,130+sd); wv=.12*noise(N,N,cells*1.2,1.2,seed=134+sd); k=np.clip(1-(D+wv)/.62,0,1); lump=np.sqrt(k)*(I>.25 if cells<80 else 1); h=np.maximum(h,lump*amp) if cells>14 else lump*amp; tone=np.where(lump*amp>=h-1e-9,I,tone)
g=noise(N,N,90,.4,seed=138); lo=noise(N,N,2,1.8,seed=139)
c=lerp(hexc('4f3522'),hexc('a07850'),np.clip(.15+.75*h+.25*(tone-.5)+.08*g+.08*lo,0,1)); c=lerp(c,hexc('c9b490'),(noise(N,N,120,.2,seed=140)>2.7)*.7); c=lerp(c,hexc('2a1a10'),ss(.18,.0,h)*.7)
save('soil_d.png',c); nrm('soil_n.png',h*7+.4*g,2.0)
# ---- clay: hand-smeared daub, soft ridges one way, pressed dents, hairline cracks, a little chopped straw
sm=noise(N,N,3,1.25,ax=7,ay=1.3,seed=141); dn=noise(N,N,5,1.7,fmax=16,seed=142); g=noise(N,N,70,.5,seed=143); D,D2,I=crumbs(9,144); wv=noise(N,N,6,1.4,seed=145)*.05; ck=ss(.055,.0,np.abs(D2-D)+wv*.4)*ss(.2,1.4,noise(N,N,2,1.6,seed=146))
Hs,Cs,Ks=strands(90,.0025,.006,.02,.08,1.3,147,curve=.006); Hs2=np.rot90(strands(90,.0025,.006,.02,.08,1.3,148,curve=.006)[0]); stw=np.maximum(Hs,Hs2)>0
c=lerp(hexc('a27c56'),hexc('cfaa80'),np.clip(.5+.17*sm+.16*dn+.07*g,0,1)); c=lerp(c,hexc('e3cd98'),stw*.55); c=lerp(c,hexc('5e432b'),ck*.8)
save('clay_d.png',c); nrm('clay_n.png',sm*.75+dn*1.5+.15*g-ck*4+stw*1.1,1.8)
# ---- open-fired pot: u round, v up; burnished bands, coil ridges, grit, smoke clouds
cl=noise(N,N,2,1.9,ax=1,ay=.8,seed=151); band=noise(N,N,4,1.1,ax=.6,ay=1,seed=152); bur=noise(N,N,14,.7,ax=26,ay=1,seed=153); g=ss(2.2,3.2,noise(N,N,60,.4,seed=154)); coil=np.sin(y*2*np.pi*11+noise(N,N,2,1.8,seed=155)*.35)
c=lerp(hexc('a4532f'),hexc('d08a5a'),np.clip(.5+.22*band+.10*bur,0,1)); c=lerp(c,hexc('e0ae7c'),ss(-.3,2.6,-cl)*.6); c=lerp(c,hexc('33231c'),ss(.35,2.5,cl+.12*band)*.92); c=lerp(c,hexc('e8d8bc'),g*.6)
save('pot_d.png',c); nrm('pot_n.png',coil*1.1+bur*.28+band*.5-g*1.2,1.6)
# ---- fur: short overlapping locks, tips light, roots dark; lies along v (tip = up)
H,C,K=strands(9000,.0022,.006,.05,.12,.12,161,curve=.004); cl=noise(N,N,7,1.2,ax=2,ay=1,seed=162); H2=H+.25*cl
c=lerp(hexc('9a8f86'),hexc('ffffff'),np.clip(.25+.5*K+.25*(C-.5)+.10*cl+.2*ss(.6,1.6,H),0,1)); c=lerp(c,hexc('5d534b'),ss(.7,.0,H)*.6)
save('fur_d.png',c); nrm('fur_n.png',H2*2.2,1.7)
# ---- shell and horn: growth lines across v, fine rays along v, mottling; for sea shells, turtle scutes, crab backs, claws
q=np.convolve(np.tile(np.random.default_rng(171).random(N),3),np.ones(5)/5,'same')[N:2*N]; q=(q-q.mean())/q.std(); gl=np.interp((y*N+6*noise(N,N,2,1.8,seed=172))%N,np.arange(N),q); ray=noise(N,N,14,.7,ax=1,ay=40,seed=173); mo=noise(N,N,4,1.5,seed=174)
c=lerp(hexc('c9b8a2'),hexc('ffffff'),np.clip(.62+.14*gl+.08*ray+.16*mo,0,1)); c=lerp(c,hexc('8d7459'),ss(-.2,2.8,mo)*.5)
save('shell_d.png',c); nrm('shell_n.png',gl*.9+ray*.25+mo*.2,1.5)
# ---- further leaves, same four columns (fresh, dark, young, old)
def blade(name,cols,nl,seed):   # long blades with parallel veins (pandanus, grass, reed): keel in the middle, v along
    H,Wc=1024,256; al=[];hs=[]
    for k,(c0,c1,edge) in enumerate(cols):
        yy,xx=np.mgrid[0:H,0:Wc]; v=1-(yy+.5)/H; u=(xx+.5)/Wc*2-1; n=noise(H,Wc,2,1.7,seed=seed+k); st=noise(H,Wc,10,.7,ax=1,ay=24,seed=seed+20+k); vv=np.cos(u*np.pi*nl)*.5+.5
        c=lerp(hexc(c0),hexc(c1),np.clip(.45+.22*n+.14*st+.25*vv,0,1)); m=np.exp(-(u/.07)**2); c=lerp(c,hexc(c1)*1.08,m*.6); c=lerp(c,hexc(edge),ss(.82,1.,np.abs(u))*.7+ss(.80,1,v+.05*n)*.5*(1-ss(.82,1.,np.abs(u))*.7))
        if k==3: c=lerp(c,hexc(edge),ss(.6,1.8,noise(H,Wc,5,1.2,ax=1,ay=5,seed=seed+40))*.6)
        al.append(c); hs.append(vv*.8+st*.25-m*2.2)
    save(name+'_d.png',np.concatenate(al,1)); nrm(name+'_n.png',np.concatenate(hs,1),2.)
blade('pand',[('3f6f35','6f9a4a','c3b777'),('2f5a2c','527f3c','a89c5c'),('7fae4c','b0cc72','dfd694'),('8a6a3c','c2a066','6a4a2a')],7,181)
R=np.random.default_rng(191)
leaves('helio',[('7d9474','a3b596','c3cdb4'),('647d60','8aa080','a8b59a'),('a9bd98','cbd8ba','e0e6cf'),('b59a5a','ccb67c','a08048')],'d9e2ca',9,2.0,.22,.05)
leaves('hau',[('3f7a30','639a3e','90b552'),('316828','4c8534','729c44'),('7aac42','a6cc62','c8dc88'),('c29a34','dcbc58','b0692c')],'c8da8c',6,3.4,.34,.045)
# ---- yuuna (sea hibiscus): a heart whose nine ribs all start at the foot, bent towards the tip, with side veins between them and a fine net. Same four columns; the foot stands .13/1.13 up the picture (leaf.py FOOT)
def soft(a,s): r=int(s*3); k=np.exp(-(np.arange(-r,r+1)/s)**2/2); k/=k.sum(); f=lambda x: np.convolve(np.pad(x,r,mode='edge'),k,'valid'); return np.apply_along_axis(f,1,np.apply_along_axis(f,0,a))
def palmate(name,cols,vein,seed):
    H,Wc=1024,256; yy,xx=np.mgrid[0:H,0:Wc]; v=((1-(yy+.5)/H)-.01)/.98*1.13-.13; u=((xx+.5)/Wc-.5)/.92; P=np.stack([u,v],-1)
    def line(p,w0,w1):   # how much of a pixel lies on a vein that thins from w0 to w1
        o=np.zeros((H,Wc)); n=len(p)-1
        for i in range(n): a,d=p[i],p[i+1]-p[i]; t=np.clip(((P-a)@d)/max(d@d,1e-9),0,1); q=np.linalg.norm(P-a-t[...,None]*d,axis=-1); w=w0+(w1-w0)*(i+t)/n; o=np.maximum(o,np.exp(-(q/w)**2))
        return o
    def bow(a,th,L,turn,n=9): s=np.linspace(0,1,n); ang=th-turn*s; st=np.stack([np.sin(ang),np.cos(ang)],1)*L/(n-1); return a+np.concatenate([[[0,0]],np.cumsum(st[1:],0)])
    big=line(np.array([[0,0],[0,.5],[0,1.]]),.0105,.0025); side=np.zeros((H,Wc)); rr=np.random.default_rng(seed)
    for th,L in((26,.78),(56,.66),(92,.53),(138,.30)):
        for g in(1,-1):
            p=bow(np.zeros(2),math.radians(th),L,math.radians(th*.42)); p[:,0]*=g; big=np.maximum(big,line(p,.0075,.0016)*.85)
            for k in(2,3,4,5,6,7):
                d=p[min(k+1,8)]-p[k]; a=math.atan2(d[0]*g,d[1])
                for h,l in((.75,.15),(-.70,.13)):
                    if th==138 and h>0: continue
                    q=bow(np.array([p[k][0]*g,p[k][1]]),a+h,l*(1.1-.06*k),h*.45,5); q[:,0]*=g; side=np.maximum(side,line(q,.0036,.0014))
    for k in range(7):
        for g in(1,-1): q=bow(np.array([0,.24+.095*k+.012*g]),.80,.25*(1.06-.13*k),.45,6); q[:,0]*=g; side=np.maximum(side,line(q,.0045,.0015))
    g=40; J=rr.random((g+8,g+8,2)); c=np.stack([(v+.2)*g*.8,(u+.6)*g*.8],-1); b=np.floor(c).astype(int); D=np.full((H,Wc),9.); D2=D.copy()   # the net: walls of small cells
    for a in(-1,0,1):
        for e in(-1,0,1): q=b+[a,e]; d=np.linalg.norm(c-(q+J[q[...,0]%(g+8),q[...,1]%(g+8)]),axis=-1); D2=np.where(d<D,D,np.minimum(D2,d)); D=np.minimum(D,d)
    net=ss(.13,.0,D2-D); al=[];hs=[]
    for k,(c0,c1,edge) in enumerate(cols):
        n=noise(H,Wc,2,1.8,ax=2.5,seed=seed+k); f=noise(H,Wc,20,1.,ax=3,seed=seed+9+k); c_=lerp(hexc(c0),hexc(c1),np.clip(.42+.24*n+.25*(v-.4),0,1)); near=soft(np.maximum(big,side*.7),5)
        c_=lerp(c_,hexc(c1),np.clip(near*.9,0,.6)); c_=lerp(c_,hexc(vein),np.clip(big*.80+side*.34+net*.07,0,1)); c_=lerp(c_,hexc(edge),ss(.40,.56,np.hypot(u,np.maximum(0,(v-.35)*.62))+.02*n)*.30); c_*=(1+.03*f)[...,None]
        al.append(c_); hs.append(-(big*2.2+soft(big,4)*2.2)-side*1.3-net*.22+.03*f)
    save(name+'_d.png',np.concatenate(al,1)); nrm(name+'_n.png',np.concatenate(hs,1),2.2)
import math
palmate('yuuna',[('3c762f','5c963a','86aa50'),('2f6427','477f32','6a9440'),('79a842','a4c860','c4d684'),('c29a34','dcbc58','b0692c')],'c2d488',211)
