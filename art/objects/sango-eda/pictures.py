"""The reef's own pictures, drawn by formula (own work, CC0). art/.venv/bin/python art/objects/sango-eda/pictures.py [names]
polyp : Acropora skin. Tubular radial corallites, each a pale rim round a dark cup that opens towards the tip (up v), on a finely ribbed skeleton. sango-eda
nubs : a table coral from above. sango-taku
brain, pits : a brain coral's valleys, the fine cups of Porites. sango-katamari
crust : reef rock with what grows on it. umi-iwa, shako
mantle : the lip of a clam. shako
atra, linckia : a black sea cucumber, a blue star. namako-hitode
scute : a giant clam's shell. shako
shell, rubble : worn sea shells, worn coral. umi-kakera
soft, twig : open polyps on flesh, a strand of a sea fan. sango-yawaraka"""
import sys,os,math; import numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/'
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise(n,f0,beta,seed,fmax=1e9):
    r=np.random.default_rng(seed); fy=np.fft.fftfreq(n,1/n)[:,None]; fx=np.fft.rfftfreq(n,1/n)[None]; f=np.hypot(fx,fy); a=np.where((f>=f0)&(f<=fmax),1/np.maximum(f,1)**beta,0); q=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(f.shape)),s=(n,n)); return q/q.std()
def save(fn,a): Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(D+fn)
def normal(fn,h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; v=np.stack([-dx,dy,np.ones_like(h)],-1); v/=np.linalg.norm(v,axis=-1,keepdims=True); save(fn,v*.5+.5)
def scatter(rows,cols,jit,seed):
    """points on a tile in staggered rows (rows even), a little out of place"""
    r=np.random.default_rng(seed); P=[((c+.5*(k%2)+.25)/cols,(k+.5)/rows) for k in range(rows) for c in range(cols)]; return (np.array(P)+r.normal(0,jit,(rows*cols,2))/[cols,rows])%1
def near(n,P):
    """for each texel: vector from its nearest point, distance to the first and the second, which one"""
    y,x=np.mgrid[0:n,0:n]; x=(x+.5)/n; y=1-(y+.5)/n; a=np.full((n,n),9.); b=a.copy(); k=np.zeros((n,n),int); vx=a.copy(); vy=a.copy()
    for i,(px,py) in enumerate(P):
        dx=(x-px+.5)%1-.5; dy=(y-py+.5)%1-.5; d=np.hypot(dx,dy); c=d<a; b=np.where(c,a,np.minimum(b,d)); a=np.where(c,d,a); k=np.where(c,i,k); vx=np.where(c,dx,vx); vy=np.where(c,dy,vy)
    return vx,vy,a,b,k
def polyp(n=512):
    """Acropora skin: each cup a short tube pressed against the branch, its lower lip standing out like a nose and pale, its mouth a small shadow under the tip side; between them the bare skeleton, finely ribbed and spined"""
    P=scatter(13,11,.17,4); vx,vy,d,d2,k=near(n,P); r=np.random.default_rng(8); R=(.040*r.uniform(.72,1.18,len(P)))[k]   # tubes of unlike size
    u=np.hypot(vx,(vy+.10*R)*.84)/R; body=(1-ss(.30,1.08,u))*ss(.0,.22,(d2-d)/R); up_=np.clip(-vy/R,-1,1); lip=np.clip(.72+.55*up_,.2,1.25)*body; hy=vy-.26*R; h=np.hypot(vx,hy*1.15)/R; cup=1-ss(.20,.44,h); edge=np.exp(-((h-.50)/.13)**2)*body
    th=np.arctan2(vy,vx); rib=.5+.5*np.cos(th*9+k); gr=noise(n,14,.8,3,120); lo=noise(n,2,1.4,5); gap=ss(1.15,.75,(d2-d)*12)*(1-body); spin=ss(.6,1.6,noise(n,34,.4,6,120))*(1-body)
    H=lip*1.15+.28*edge-.75*cup+.10*rib*(1-body)+.10*spin+.03*gr
    c=.685+.022*gr+.035*lo+.13*ss(.35,1.0,lip)+.09*edge-.25*cup-.11*(1-body)+.03*rib*(1-body)+.05*spin
    q=np.clip(c,.12,1.05)[...,None]*np.array([1,1,1.]); q=q*(1-cup[...,None]*np.array([.0,.14,.30]))*(1-((1-body)*.5)[...,None]*np.array([0,.03,.10]))   # the mouth and the living skin between: a little browner
    save('polyp_d.png',q); normal('polyp_n.png',blur(H,.8),n/512*5.4)
def cones(n,Q):
    """heights of many small cones on a tile: Q rows of x, y, radius, height, lean x, lean y. Returns the height, how near its own point each texel is (1 at the point), and which cone"""
    y,x=np.mgrid[0:n,0:n]; x=(x+.5)/n; y=1-(y+.5)/n; H=np.zeros((n,n)); T=H.copy(); K=np.zeros((n,n),int)
    for i,(px,py,R,h,lx,ly) in enumerate(Q):
        dx=(x-px+.5)%1-.5; dy=(y-py+.5)%1-.5; u=np.hypot(dx,dy)/R; m=u<1.4; q=np.hypot(dx-lx*R*.5,dy-ly*R*.5)/R; a=np.arctan2(dy,dx); f=np.where(m,h*(1-np.clip(q*(1+.07*np.cos(a*5+i)),0,1.4)**1.5),-9); c=f>H; H=np.where(c,f,H); T=np.where(c,np.clip(1-q,0,1),T); K=np.where(c,i,K)
    return H,T,K
def blur(a,s):
    n=a.shape[0]; f=np.exp(-2*(np.pi*s*np.hypot(np.fft.fftfreq(n)[:,None],np.fft.rfftfreq(n)[None]))**2); return np.fft.irfft2(np.fft.rfft2(a)*f,s=a.shape)
NUBS=scatter(28,28,.24,21)
def nubs(n=512):
    """the turf of a table coral from above: one short branchlet beside the other, each a rosette of small cups round a pale growing end, tan flanks, brown depth between; taller and paler in loose patches"""
    r=np.random.default_rng(3); lo=noise(n,2,1.2,9,12); at=lambda x,y:lo[int((1-y)*n)%n,int(x*n)%n]; Q=[(x,y,.0295*r.uniform(.80,1.16),.80+.13*np.clip(at(x,y),-1.4,1.4)+r.uniform(-.16,.16),r.normal(0,.22),r.normal(0,.22)) for x,y in NUBS]
    for x,y in NUBS:   # the small cups on its flanks
        m=r.integers(4,7); p=r.uniform(0,6.28)
        for j in range(m): a=p+j*6.283/m+r.normal(0,.25); q=r.uniform(.0125,.0185); Q.append(((x+q*math.cos(a))%1,(y+q*math.sin(a))%1,.0088*r.uniform(.8,1.25),r.uniform(.52,.78),0,0))
    H,T,K=cones(n,Q); H=np.maximum(H,.05); gr=noise(n,30,.6,3,160); big=K<len(NUBS); w=r.uniform(.90,1.10,len(Q))[K]; ao=np.clip(.50+(H-blur(H,7))*.95+.35*H,.0,1.15); tip=ss(.60,.90,T)*big
    c=(.33+.33*ao)*w+.13*tip+.05*ss(.4,.8,T)*(1-big)+.02*gr
    low=(1-ss(.08,.62,H))[...,None]; save('nubs_d.png',np.clip(c,.1,1.0)[...,None]*(1-low*np.array([.0,.07,.20]))); normal('nubs_n.png',blur(H+.02*gr,.6),n/512*5.)
def brain(n=512):
    """a brain coral: broad rounded ridges that wander, with narrow deep valleys between; fine septa run down both sides, a thin groove along some crests, the living mouths green at the bottom. The pattern grows out of noise (a band of wavelengths, pushed to black and white again and again), so the tile has no seam"""
    k0=13.5; f=np.hypot(np.fft.fftfreq(n,1/n)[:,None],np.fft.rfftfreq(n,1/n)[None]); band=np.exp(-((f-k0)/3.2)**2); a=noise(n,8,.4,37,24)
    for i in range(16): a=np.fft.irfft2(np.fft.rfft2(np.tanh(a*2.4+.05))*band,s=(n,n)); a/=a.std()
    # wander: the whole pattern is pulled about, so that no two ridges keep the same width
    y,x=np.mgrid[0:n,0:n]; wx,wy=noise(n,3,1.2,5,9)*9,noise(n,3,1.2,6,9)*9; X,Y=x+wx,y+wy; x0,y0=np.floor(X).astype(int),np.floor(Y).astype(int); u,v=X-x0,Y-y0; g=lambda i,j:a[(y0+j)%n,(x0+i)%n]; a=(g(0,0)*(1-u)+g(1,0)*u)*(1-v)+(g(0,1)*(1-u)+g(1,1)*u)*v
    a=blur(a,1.6); a/=np.percentile(np.abs(a),98); gy,gx=np.gradient(a); g=np.hypot(gx,gy)+1e-6; ph=np.zeros((n,n))
    y,x=y/n*2*np.pi,x/n*2*np.pi; w=np.zeros((n,n)); W=0    # septa: short stripes down the slope, drawn for sixteen directions and mixed by the slope's own
    th=np.arctan2(gy,gx)%np.pi; K=84
    for q in range(16):
        t=q*np.pi/16; d=np.abs((th-t+np.pi/2)%np.pi-np.pi/2); m=np.exp(-(d/.13)**2); fx,fy=round(-math.sin(t)*K),round(math.cos(t)*K); w+=m*np.cos(x*fx+y*fy+q); W=W+m
    w=w/np.maximum(W,1e-6)*ss(.004,.02,g); gr=noise(n,24,.7,3,140); lo=noise(n,3,1.2,11,10)
    H=np.sqrt(np.clip((a+.60)/1.45,0,1)); side=ss(.05,.45,H)*(1-ss(.80,.98,H)); groove=np.exp(-((1-H)/.06)**2)*ss(-.2,.6,lo)   # round backs, steep sides
    c=.36+.36*ss(.05,.85,H)+.075*w*side+.08*ss(.8,1.,H)-.07*groove+.022*gr+.030*lo; low=(1-ss(.10,.62,H))[...,None]
    save('brain_d.png',np.clip(c,.08,1)[...,None]*(1-low*np.array([.17,.0,.40]))*np.array([1.03,1.,.93])); normal('brain_n.png',1.25*H+.055*w*side-.10*groove+.012*gr,n/512*11.)
def pits(n=512):
    """Porites: a fine net of thin pale walls round shallow cups, each with the dark star of its polyp, on a skin that swells in small knuckles with a shaded seam between them"""
    P=scatter(40,36,.26,7); vx,vy,d,d2,k=near(n,P); r=np.random.default_rng(5); q=r.uniform(.85,1.12,len(P))[k]; e=(d2-d)*36; wall=1-ss(.05,.60,e); th=np.arctan2(vy,vx); u=d*36; star=np.exp(-(u/.20)**2)*.9+(.5+.5*np.cos(th*6+k))*np.exp(-((u-.27)/.10)**2)*.5
    lo=noise(n,2,1.3,9,14); gr=noise(n,30,.6,3,160); bl=np.abs(noise(n,2,2.2,13,7)); bl/=np.percentile(bl,96); kn=blur(np.clip(bl,0,1)**.6,7); H=wall*.9+.18*np.exp(-(u/.12)**2)+.02*gr+9.*kn
    c=.70+.10*(q-1)+.07*wall-.20*star+.045*gr+.05*lo; c=c*(.82+.23*kn)
    save('pits_d.png',np.clip(c,.1,1)[...,None]*(1-star[...,None]*np.array([.0,.05,.16]))*(1-(1-kn)[...,None]*np.array([.0,.05,.20]))); normal('pits_n.png',H,n/512*1.0)
def hide(n=128):
    """the column of an anemone: smooth wet skin in soft upright folds, crossed by fine wrinkles, with a few pale warts"""
    x=np.arange(n)/n*2*np.pi; X,Y=np.meshgrid(x,x); a=noise(n,3,1.2,71,12); g=noise(n,6,1.,72,60); w=noise(n,2,1.3,73,10)
    fold=.5+.5*np.sin(5*X+.9*a); wr=.5+.5*np.sin(11*Y+1.6*w+1.2*np.sin(2*X)); P=scatter(4,4,.5,74); _,_,_,d2,k=near(n,P); wart=1-ss(.35,1.,d2/.030)
    H=.9*fold+.22*wr*(1-.5*fold)+.10*g+.7*wart; c=np.array([.70,.70,.70])*(.80+.20*fold+.05*g+.04*wr+.16*wart)[...,None]
    save('hide_d.png',c); normal('hide_n.png',blur(H,.8),n/512*3.)
def crust(n=512):
    """reef rock: old pale limestone, bored and pitted, with patches of short olive turf, thin plates of pink coralline crust with a pale growing rim, and a few white worm tubes"""
    r=np.random.default_rng(41); warp=noise(n,3,1.1,51,60); gr=noise(n,40,.35,52,230); mid=noise(n,8,1.0,53,120); lo=noise(n,2,1.2,54,12)
    pk=noise(n,3,1.5,55,40)+.22*mid; tf=noise(n,3,1.35,56,60)+.30*mid; pink=ss(.80,.98,pk); rim=pink*(1-ss(1.0,1.25,pk)); turf=ss(-.35,1.0,tf)*(1-pink)
    P=scatter(6,6,.6,43); vx,vy,d,d2,k=near(n,P); R=(.004+.014*r.random(len(P))**2.2)[k]*(1+.45*mid); hole=(1-ss(.55,1.0,d/R))*(1-.7*turf); lip=np.exp(-((d/R-1.25)/.30)**2)*(1-turf)*.5
    Q=scatter(26,24,.5,47); _,_,e,_,k2=near(n,Q); R2=(.0018+.0045*r.random(len(Q))**2)[k2]; hole=np.maximum(hole,(1-ss(.5,1.1,e/R2))*.8*(1-.6*turf))
    lob=noise(n,12,.9,58,70); crk=noise(n,4,1.25,61,70); crack=np.exp(-(crk/.035)**2)*ss(.1,.9,noise(n,3,1.3,62,14))*(1-.5*turf); hole=np.maximum(hole*.75,crack)   # winding cracks here and there, not rows of holes
    H=blur(.34*mid,1.6)+.02*gr+.55*pink*(1+.25*lob)+.20*rim+turf*(.25+.07*gr)-1.7*hole+.3*lip
    C=lambda *a: np.array(a); m=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
    c=C(.735,.69,.585)+(.035*mid+.03*gr+.04*lo)[...,None]*C(1,1,1.05); c=m(c,C(.44,.45,.24)+(.085*gr+.05*mid)[...,None]*C(1,1,.7),turf*.72); c=m(c,C(.70,.54,.60)+(.055*lob+.02*gr)[...,None],pink*.72); c=m(c,C(.88,.81,.77),rim*.55)
    c=c*(1-hole*.68+.14*lip)[...,None]; tube=np.zeros((n,n))
    for i in range(4):   # worm tubes: small white curls
        x,y=r.random(2)*n; a=r.uniform(0,6.28); q=r.uniform(-.09,.09)
        for j in range(r.integers(22,46)):
            a+=q+r.normal(0,.12); x+=math.cos(a)*1.3; y+=math.sin(a)*1.3
            for dy in range(-3,4):
                for dx in range(-3,4): Y,X=int(y+dy)%n,int(x+dx)%n; tube[Y,X]=max(tube[Y,X],1-math.hypot(x-int(x)-dx,y-int(y)-dy)/2.6)
    t=np.clip(tube,0,1); c=m(c,C(.90,.87,.80),ss(.05,.5,t)*.85); H=H+1.0*t
    save('crust_d.png',c); normal('crust_n.png',blur(H,.7),n/512*2.3)
def mantle(n=256):
    """the lip of a small giant clam: a maze of bright iridescent bands and spots on dark velvet. Neutral, so that the vertex colour gives each clam its own"""
    k0=13.; f=np.hypot(np.fft.fftfreq(n,1/n)[:,None],np.fft.rfftfreq(n,1/n)[None]); band=np.exp(-((f-k0)/3.8)**2); a=noise(n,5,.4,71,18)
    for i in range(3): a=np.fft.irfft2(np.fft.rfft2(np.tanh(a*1.8+.25))*band,s=(n,n)); a/=a.std()
    P=scatter(20,18,.35,73); _,_,d,_,k=near(n,P); r=np.random.default_rng(74); dot=(1-ss(.35,1.0,d/(.006+.011*r.random(len(P)))[k])); gr=noise(n,20,.6,75,110); lo=noise(n,2,1.3,76,9); m=ss(-.35,.75,a)
    c=.36+.36*m+.24*dot*(1-m)+.10*dot*m+.05*gr+.06*lo; q=np.clip(c,.08,1)[...,None]*(1+ (m-.5)[...,None]*np.array([-.10,.10,.02])+dot[...,None]*np.array([.12,.08,-.05])); save('mantle_d.png',q); normal('mantle_n.png',blur(.6*m+.4*dot+.05*gr,1.),n/512*2.)
def atra(n=256):
    """the back of a black sea cucumber: wrinkled soft skin, dusted with coral sand but for round bare patches"""
    r=np.random.default_rng(81); wr=noise(n,9,.8,82,60); gr=noise(n,40,.3,83,125); lo=noise(n,2,1.2,84,14); P=scatter(6,5,.30,85); _,_,d,_,k=near(n,P); bare=1-ss(.75,1.1,d/(.045+.030*r.random(len(P)))[k])
    sand=ss(.25,1.5,lo+.30*wr+.45*gr)*(1-bare); H=.30*blur(wr,1.)+.25*sand*(1+.3*gr)
    c=(.150+.030*wr+.016*gr)[...,None]*np.array([1.,.92,.88]); q=(.62+.09*gr+.03*wr)[...,None]*np.array([1.,.95,.84]); t=(sand*.62)[...,None]; save('atra_d.png',c*(1-t)+q*t); normal('atra_n.png',H,n/512*3.2)
def linckia(n=256):
    """the skin of a blue star: a fine even grain of small plates, a little mottled. Neutral"""
    P=scatter(28,26,.30,91); _,_,d,d2,k=near(n,P); r=np.random.default_rng(92); q=r.uniform(.90,1.08,len(P))[k]; e=ss(.0,.55,(d2-d)*28); lo=noise(n,2,1.2,93,16); gr=noise(n,24,.6,94,110)
    c=(.70+.07*e)*q+.05*lo+.025*gr; save('linckia_d.png',np.clip(c,.1,1)[...,None]*np.array([1,1,1.])); normal('linckia_n.png',blur(e,.7)+.05*lo,n/512*1.6)
def shell(n=128):
    """a sea shell worn by the sand: fine lines of growth (across v), a few brown bands and flecks. Neutral, pale"""
    y,x=np.mgrid[0:n,0:n]/n*2*np.pi; lo=noise(n,2,1.2,101,14); gr=noise(n,14,.6,102,60); li=np.cos(y*17+lo*.9)*.5+.5; band=ss(.3,.9,np.cos(y*3+lo*.45+1)); fl=ss(.7,1.3,noise(n,5,.8,103,30))
    c=(.84+.06*li+.025*gr+.02*lo)[...,None]*np.array([1.,.97,.92]); t=(np.clip(.52*band+.40*fl*band+.22*fl,0,.95))[...,None]; save('shell_d.png',c*(1-t)+np.array([.55,.36,.24])*t); normal('shell_n.png',.5*li+.12*gr,n/128*.9)
def rubble(n=256):
    """dead coral worn by the sand: its cups nearly rubbed away, chalky, with a film of green and a little pink crust in patches"""
    P=scatter(12,10,.32,111); _,_,d,_,k=near(n,P); r=np.random.default_rng(112); R=(.026*r.uniform(.6,1.15,len(P)))[k]; left=(r.random(len(P))**1.5)[k]; lo=noise(n,2,1.3,113,14); md=noise(n,6,1.,114,60); gr=noise(n,26,.4,115,120)
    keep=ss(-.9,1.4,lo+.5*md)*left; mound=(1-ss(.5,1.6,d/R))*keep; cup=(1-ss(.15,.75,d/R))*keep; H=blur(.5*mound-.55*cup+.28*md,.8)+.03*gr
    m=lambda a,b,t:a*(1-t[...,None])+np.array(b)*t[...,None]; c=(.79+.035*md+.022*gr+.09*mound-.36*cup)[...,None]*np.array([1.,.97,.90]); c=m(c,[.56,.57,.42],ss(.2,1.7,noise(n,2,1.3,116,24)+.2*gr)*.55); c=m(c,[.78,.67,.65],ss(1.0,1.5,noise(n,2,1.4,117,20)+.15*gr)*.7)
    save('rubble_d.png',c); normal('rubble_n.png',H,n/512*4.)
def scute(n=256):
    """the outside of a giant clam's shell: broad soft ribs, crossed by worn growth ledges that bow over each rib, ivory where new, stained where old"""
    y,x=np.mgrid[0:n,0:n]/n; lo=noise(n,2,1.2,121,14); md=noise(n,7,.9,122,60); gr=noise(n,28,.5,123,120); rib=.5+.5*np.cos(x*2*np.pi*3); bow=y*5+.22*rib+.05*lo+.03*md; q=bow%1; led=ss(0,.75,q)*(1-ss(.86,1.,q)); lvl=.75+.25*np.sin(np.floor(bow)*2.1)
    H=blur(rib*.9+led*.95*lvl*(.4+.6*rib),.7)+.05*md+.02*gr; c=(.52+.34*led*lvl+.12*rib+.03*md+.02*gr)[...,None]*np.array([1.,.96,.88]); m=lambda a,b,t:a*(1-t[...,None])+np.array(b)*t[...,None]
    c=m(c,[.42,.40,.26],np.clip((1-rib)*.45*(1-led*.5)+.22*ss(.3,1.4,lo+.4*md),0,.75)); c=m(c,[.72,.50,.50],ss(1.2,1.9,noise(n,2,1.2,124,24)+.2*gr)*.4); save('scute_d.png',c); normal('scute_n.png',H,n/512*4.6)
def soft(n=512):
    """the skin of a leather coral: smooth flesh set with open polyps, each a little star of eight feathery arms round a dark mouth"""
    P=scatter(18,16,.20,17); vx,vy,d,d2,k=near(n,P); r=np.random.default_rng(11); q=r.uniform(.7,1.15,len(P))[k]; op=(r.random(len(P))<.86)[k]; R=.0285*q; u=d/R; ph=r.uniform(0,6.28,len(P))[k]; th=np.arctan2(vy,vx)+ph
    arm=(.5+.5*np.cos(th*8))**1.6*(1-ss(.72,1.12,u))*ss(.12,.34,u)*op; disc=(1-ss(.26,.44,u)); mouth=1-ss(.06,.17,u); lo=noise(n,3,1.2,2,20); gr=noise(n,30,.6,4,150)
    H=arm*.9+disc*.5-mouth*.5+.03*gr+.06*lo; sh=np.exp(-np.maximum(u-.9,0)**2/.10)*(1-arm)*.12
    c=.60+.035*lo+.02*gr+.30*arm+.10*disc-.26*mouth-sh
    save('soft_d.png',np.clip(c,.1,1)[...,None]*np.array([1,.985,.95])); normal('soft_n.png',H,n/512*3.4)
def twig(n=256):
    """a strand of a sea fan: u across it (once), v along: rounded, with low polyp mounds down both sides and a groove"""
    y,x=np.mgrid[0:n,0:n]; u=((x+.5)/n)*2-1; v=1-(y+.5)/n; H=np.sqrt(np.clip(1-u*u*.96,0,1))*n*.16/ (n/256); m=np.zeros((n,n)); r=np.random.default_rng(3)
    for s_ in(-1,1):
        for i in range(9): dv=(v-(i+.5*(s_>0)+r.uniform(-.1,.1))/9+.5)%1-.5; q=np.hypot((u-s_*.52)*.5,dv*4.2)/.17; m=np.maximum(m,np.clip(1-q**2,0,1))
    gr=noise(n,10,.8,5,60); c=.66+.34*m-.10*np.exp(-(u/.10)**2)-.26*ss(.70,1.,np.abs(u))+.045*gr; save('twig_d.png',np.clip(c,.1,1)[...,None]*(1-(1-m)[...,None]*np.array([.0,.10,.12])))
    H=H*.55+m*7.; dx=np.gradient(H,axis=1)*.55; dy=np.gradient(H,axis=0)*.55; q=np.stack([-dx,dy,np.ones_like(H)],-1); q/=np.linalg.norm(q,axis=-1,keepdims=True); save('twig_n.png',q*.5+.5)
ALL=dict(hide=hide,scute=scute,rubble=rubble,shell=shell,atra=atra,linckia=linckia,mantle=mantle,crust=crust,polyp=polyp,nubs=nubs,brain=brain,pits=pits,soft=soft,twig=twig)
if __name__=='__main__':
    for k in sys.argv[1:] or ALL: ALL[k](); print(k)
