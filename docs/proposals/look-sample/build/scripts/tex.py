import numpy as np
from PIL import Image, ImageFilter
R=np.random.default_rng(7); T='/tmp/claude-0/s/752797339573/scratchpad/style-B/tex/'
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
