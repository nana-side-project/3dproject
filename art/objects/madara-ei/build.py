# Ocellated eagle ray. Outline, sizes and part numbers are today's (src/ocean/eagleray.ts). Back and belly are each one skin from the bill over the head and disc to the root of the tail:
# columns start along the front rim (bill, side of the head, leading edge) and run back to the hind rim.
from helpers import *
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import mats
from fishlib import normals,unit,S,pchip
from rayskin import *
RIM=pchip([0,.055,.11,.155,.20,.25,.31,.345,.375,.42],np.array([[0,.550],[.044,.541],[.080,.510],[.100,.465],[.113,.410],[.121,.350],[.1265,.285],[.133,.250],[.160,float(LEAD(.16))],[.215,float(LEAD(.215))]]))   # t -> x, z : bill, head, neck
NOTCH=.42; X0=.215
def front(t): q=.215+(1-.215)*np.clip((t-NOTCH)/(1-NOTCH),0,1)**1.05; a=RIM(np.minimum(t,NOTCH)); return np.where(t<NOTCH,a[...,0],q),np.where(t<NOTCH,a[...,1],LEAD(q))
def hind(t): x=np.where(t<NOTCH,.0+.235*(t/NOTCH)**1.15,.235+.765*np.clip((t-NOTCH)/(1-NOTCH),0,1)**1.0); return x,TRAIL(np.minimum(x,1))
TOP=pchip([-.50,-.42,-.30,-.10,.08,.18,.27,.34,.40,.435,.47,.52,.55],np.array([.027,.040,.066,.094,.1035,.1035,.101,.090,.066,.034,.018,.013,.009]))
BOT=pchip([-.50,-.42,-.30,-.05,.10,.20,.30,.36,.42,.45,.50,.55],np.array([.018,.026,.040,.0505,.0505,.047,.040,.037,.034,.030,.027,.024]))
WID=pchip([-.50,-.35,-.10,.10,.20,.30,.45,.55],np.array([.034,.095,.150,.160,.165,.185,.24,.30]))
def surf(x,z,t,v,s):
    a=np.abs(x); H=(TOP(z)*.875 if s>0 else BOT(z)*.83); g=np.exp(-(a/WID(z))**(2.6 if s>0 else 2.4)); w=.026*np.clip(1-a,0,1)**1.3*(.66 if s>0 else .34)*1.25; chord=np.maximum(front(t)[1]-hind(t)[1],1e-3); d=v*chord
    ro=np.where(t<.345,.055,.055+(.16-.055)*S(.345,.62,t)); ro=np.minimum(ro,chord*.45); E=np.sqrt(np.clip(1-(1-np.clip(d/ro,0,1))**2,0,1)); rear=(1-v)*chord; tr=np.where(t<.12,1.,1.); E=E*np.clip(rear/(.30*chord*S(.10,.45,t)+.016),0,1)**np.where(t<.2,.5,.8)
    y=(w+H*g)*E
    if s>0:
        y=y+.0050*np.exp(-(x/.020)**2)*S(.24,.1,z)*S(-.46,-.3,z)-.0070*np.exp(-((a-.175-.05*(.2-z))/.035)**2)*S(.20,.05,z)*S(-.40,-.2,z)*E+.0045*np.exp(-((a-.30)/.08)**2)*E*S(-.35,-.1,z)
        y=y+.0055*np.exp(-((a-.088)/.026)**2-((z-.315)/.055)**2)*E-.0060*np.exp(-((a-.108)/.016)**2-((z-.212)/.028)**2)*E+.0018*np.sin(a*36-z*18)*np.exp(-((a-.6)/.25)**2)*E   # brow, spiracle, muscle
    else: y=y+.0032*np.exp(-((a-.085)/.035)**2)*S(-.02,.03,z)*(1-S(.17,.20,z))-.0060*np.exp(-((z-(.436-1.2*a*a))/.011)**2)*(1-S(.08,.1,a))*E-.0055*np.exp(-((z-MZ(x))/.011)**2)*(1-S(.06,.08,a))+.0045*np.exp(-((z-MZ(x)-.028)/.014)**2)*(1-S(.05,.075,a))+.0030*np.exp(-((z-MZ(x)+.022)/.012)**2)*(1-S(.05,.075,a))
    y=y*(1-(.27 if s>0 else .14)*S(-.36,-.50,z)*np.exp(-(a/.075)**2))   # the body thins to the tail's own girth
    mid=-.004*np.exp(-(a/.2)**2)-.010*S(.40,.52,z)
    return mid+s*y
class M:
    def __init__(m): m.K={k:[] for k in 'PUSNF'}; m.n=0
    def add(m,P,UV,F,part,up):
        P=np.asarray(P,float).reshape(-1,3); n=len(P); F=np.asarray(F).reshape(-1,3); a,b,d=P[F[:,0]],P[F[:,1]],P[F[:,2]]; F=F[np.linalg.norm(np.cross(b-a,d-a),axis=1)>2e-8]; q=lambda x:np.broadcast_to(np.asarray(x,float),(n,))
        for k,x in zip('PUSN',(P,np.asarray(UV).reshape(-1,2),q(up),q(part))): m.K[k].append(x)
        m.K['F'].append(F+m.n); m.n+=n
def grid(nu,nv,flip):
    F=[]
    for i in range(nu-1):
        for j in range(nv-1):
            a=i*nv+j; b=a+nv; t=[(a,b,a+1),(a+1,b,b+1)] if (i+j)%2 else [(a,b,b+1),(a,b+1,a+1)]; F+=[q[::-1] for q in t] if flip else t
    return np.array(F)
LV=dict(near=dict(cols=(18,16),rows=25,tail=(23,10),fin=(8,5),eye=1),mid=dict(cols=(8,7),rows=12,tail=(9,5),fin=(3,2),eye=2),far=dict(cols=(3,3),rows=4,tail=(3,3),fin=(0,0),eye=0))
def shape(l):
    C=LV[l]; m=M(); t=np.concatenate([np.linspace(0,.42,C['cols'][0]+1),.42+.58*(np.linspace(0,1,C['cols'][1]+1)[1:]**.92)]); r=C['rows']; v=np.linspace(0,1,r+1); v=1-(1-v**1.6)**1.3 if l!='far' else np.array([0,.10,.36,.70,1.])
    if l=='far': t=np.array([0,.06,.12,.2,.31,.42,.60,.80,1.])
    T,V=np.meshgrid(t,v,indexing='ij'); fx,fz=front(T); hx,hz=hind(T); W=V+.0*T; x=fx*(1-W)+hx*W; z=fz*(1-W)+hz*W; x=x+np.where(T<.42,0,0)
    for s in (1,-1):
        y=surf(x,z,T,V,s)
        for sx in (1,-1):
            push=np.maximum(0,TOP(z)*.875-.002-y)*(1-S(.32,.40,T))*S(.12,.20,z)*.95 if s>0 else 0*y; e_=1e-3; tx=front(T+e_)[0]-front(np.maximum(T-e_,0))[0]; tz=front(T+e_)[1]-front(np.maximum(T-e_,0))[1]; ln=np.hypot(tx,tz)+1e-9; ox,oz=-tz/ln,tx/ln; P=np.stack([sx*x,y,z],-1); m.add(P,flat('back' if s>0 else 'belly',sx*(x+push*ox),z+push*oz),grid(len(t),len(v),(s*sx)<0),np.where((z>.205)&(x<.145),1,0).ravel(),1 if s>0 else 0)
    if C['eye']:   # the eye: a low lidded dome, the globe in it; centre and outward direction are today's
        na,nb=(17,8) if C['eye']==1 else (7,4)
        for sx in (1,-1):
            o_=np.array([sx*.1130,.0475,.3004]); n_=unit(np.array([sx*.93,.36,.10])); e1=unit(np.cross([0,1,0],n_)); e2=np.cross(n_,e1)
            def dome(R,h,sink,na,nb,ch,part,sock=0,fl=False):
                a,b=np.meshgrid(np.linspace(0,2*np.pi,na),np.linspace(0,np.pi/2,nb),indexing='ij'); k=np.sin(b); q=o_+n_*sink+(np.cos(b)*h-sock*np.exp(-(k/.42)**6))[...,None]*n_+(np.cos(a)*k*R*1.15)[...,None]*e1*sx+(np.sin(a)*k*R*.92)[...,None]*e2; m.add(q,uv(ch,.5+.5*np.cos(a)*k,.5+.5*np.sin(a)*k),grid(na,nb,(sx>0)^fl),part,1)
            dome(.041,.0205,.0035,na,nb,'mound',1,.0055 if C['eye']==1 else 0)
            if C['eye']==1: dome(.0160,.0088,.0148,17,5,'eye',3)
    nt,na=C['tail']; u,a=np.meshgrid((np.concatenate([[-.03,-.015],np.linspace(0,1,nt-2)**1.4]) if nt>4 else np.array([-.015,0,1.])),np.linspace(0,2*np.pi,na+1),indexing='ij'); q=np.clip(u,0,1); z=np.where(u<0,-.445-u*2.6,-.445-.015*np.clip(q*20,0,1)-2.2*q**.95); r=.0225*(1-q)**2.6+.0070*(1-q)+.0022; r=np.where(u>.9999,1e-5,np.where(u<-.02,r*.30,np.where(u<0,r*.62,r*(1-.20*np.clip(1-q/.035,0,1))))); P=np.stack([np.cos(a)*r*1.06,(.006+.006*S(.03,.1,q))*(1-q)+np.sin(a)*r*.92-.002,z],-1); m.add(P,uv('tail',q**.7,a/2/np.pi),grid(nt,na+1,False),2,1)
    nf,nr=C['fin']
    if nf:
        for sx in (1,-1):   # dorsal fin on the root of the tail, small and leaning back
            u,h=np.meshgrid(np.linspace(0,1,nf+1),np.linspace(0,1,nr+1),indexing='ij'); z=-.535-.080*u-(.050-.030*u)*h**1.1; y=.020-.003*u+h*(.064*np.sin(np.pi*np.clip(u*.86+.10,0,1))**.8*(1-.30*u)); th=.0036*np.sin(np.pi*np.clip(u*.9+.05,0,1))*(1-h**2); m.add(np.stack([sx*th,y,z],-1),uv('dorsal',u,h),grid(nf+1,nr+1,sx<0),2,1)
            for f in (1,-1):   # pelvic fins: rounded paddles, the front corner buried in the disc
                x=.020+.082*u*(1+.10*h); zz=-.430+.012*u-(.075+.090*np.sin(np.pi*(u*.62+.24))**.9)*h; th=.0045*np.sin(np.pi*np.clip(u*.94+.03,0,1))*(1-h**2); m.add(np.stack([sx*x,.004-.010*h+f*th,zz],-1),uv('pelvic',.015+u*.47+(f<0)*.5,h),grid(nf+1,nr+1,(sx*f)<0),0,1 if f>0 else 0)
        if l=='near':       # two barbed spines lying along the tail behind the fin
            for j,(z0,L_,dx) in enumerate(((-.612,.195,.0035),(-.602,.130,-.0045))):
                u,a=np.meshgrid(np.linspace(0,1,7),np.linspace(0,2*np.pi,5),indexing='ij'); r=.0052*np.clip(1-u,0,1)**.7+.0001; r=r*(1+.0*u); y=.0335+.006*j+.008*np.sin(u*np.pi*.6); m.add(np.stack([dx+np.cos(a)*r*1.25,y+np.sin(a)*r*.6,z0-L_*u],-1),uv('spine',u,a/2/np.pi),grid(7,5,False),2,1)
    return {k:np.concatenate(v) for k,v in m.K.items()}
def build(o):
    paint(o); mats.extra('madara',d='madara-ei/madara_d.png',n='madara-ei/madara_n.png',rough=.44,nstr=1.,spec=.8,px=PX)
    for l in ('near','mid','far'):
        K=shape(l); P,F,part=K['P'],K['F'],K['N']; body=part<2; key=np.unique(np.round(P,5),axis=0,return_inverse=True)[1].ravel(); N=normals(P,F,key*20+np.where(body,0,part).astype(int)); own=normals(P,F,np.arange(len(P))); edge=(own*N).sum(1)<.55; N[edge&body]=unit(N[edge&body]+own[edge&body]*.8)
        o.shape('whole',l); add(f'whole_{l}',P[:,[0,2,1]]*[1,-1,1],F,'madara',uv=K['U'],smooth=180,normals=N[:,[0,2,1]]*[1,-1,1],data={'_APART':part,'_AUP':K['S']})
