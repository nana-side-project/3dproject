# Reef manta. The disc, mouth, throat and cephalic fins are today's own surface (src/ocean/manta.ts), sampled finer where it bends, because the island's
# shader works every one of those points out again from _AU _AV _ASIDE _ACEPH: the numbers mean exactly what they mean there, at every level.
# On top of that the resting shape carries small extra relief (ridge, shoulders, gill flaps, hooked wing tips): position minus today's disc(aU, aV, aSide).
from helpers import *
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import mats
from fishlib import normals,unit,S,pchip
from mantaskin import *
def disc(x,v,s):
    a=np.abs(x); h=np.maximum(0,np.sin(np.pi*v))**.7; core=np.exp(-(x/.21)**2); foil=np.maximum(0,1-a)**1.2*h
    y=(.005*(1-S(.14,.24,a))+s*.004*gape(x))*(1-S(0,.32,v))+(.087*core*h+.025*foil if s>0 else -.044*core*h-.015*foil); return np.stack([x,y,FRONT(x)*(1-v)+BACK(x)*v],-1)
def extra(x,v,s):
    """what the resting shape has more than today's formula; nothing at the mouth, the same on both faces along the rim"""
    a=np.abs(x); p=disc(x,v,s); z=p[...,2]; d=np.zeros_like(p); w=S(.55,1,a); inn=np.sin(np.pi*np.clip(v,0,1))
    d[...,2]=-.050*np.maximum(0,(a-.55)/.45)**2.6 + v**2*(.030*np.sin(np.pi*S(.30,1.0,a))) - .012*(1-v)*np.sin(np.pi*S(.30,.9,a))*-1   # hooked tips, hollow hind edge, fuller front edge
    if s>0:
        y=-.0045*np.exp(-(x/.16)**2)*inn+.0045*np.exp(-(x/.022)**2)*S(.30,.42,v)*(1-S(.80,.97,v))            # the back's keel
        y+=-.0075*np.exp(-((a-.150-.10*(.25-z))/.030)**2)*S(.12,.24,v)*(1-S(.50,.80,v))                      # the furrow where wing meets back
        y+=.0060*np.exp(-((a-.27)/.075)**2)*inn**1.5+.0040*np.exp(-((a-.115)/.05)**2)*S(.03,.12,v)*(1-S(.25,.45,v))  # shoulders, brow
        y+=.0022*np.sin(a*34-z*20)*np.exp(-((a-.62)/.25)**2)*inn**2                                         # muscle of the wing
    else:
        y=.0060*np.exp(-((z+.30)/.05)**2)*np.exp(-((a-.07)/.05)**2)*inn - .0*x
        y+=.0040*(np.exp(-((a-.045)/.022)**2)-.10*np.exp(-(x/.02)**2))*S(.25,.4,v)*(1-S(.75,.9,v)); y+=-.0050*np.exp(-((a-.27)/.09)**2)*inn**1.5
    d[...,1]=y; return d
class M:
    def __init__(m): m.K={k:[] for k in 'PUSABCFN'}; m.n=0
    def add(m,P,UV,F,part,side=0,u=0,v=0,c=(0,0,0),flip=None):
        P=np.asarray(P,float).reshape(-1,3); n=len(P); F=np.asarray(F).reshape(-1,3); q=lambda x:np.broadcast_to(np.asarray(x,float),(n,)); a,b,d=P[F[:,0]],P[F[:,1]],P[F[:,2]]; F=F[np.linalg.norm(np.cross(b-a,d-a),axis=1)>2e-8]
        for k,x in zip('PUSABC',(P,np.asarray(UV).reshape(-1,2),q(side),q(u),q(v),np.broadcast_to(np.asarray(c,float),(n,3)))): m.K[k].append(x)
        m.K['N'].append(q(part)); m.K['F'].append(F+m.n); m.n+=n
def grid(nu,nv,flip,wrap=False):
    F=[]
    for i in range(nu-1):
        for j in range(nv-1):
            a=i*nv+j; b=a+nv; t=[(a,b,a+1),(a+1,b,b+1)] if (i+j)%2 else [(a,b,b+1),(a,b+1,a+1)]; F+=[q[::-1] for q in t] if flip else t
    return np.array(F)
LV=dict(near=dict(head=10,side=21,ch=24,ceph=(17,11),oral=7,lip=6,eye=1,tail=(16,7),fin=(10,5)),mid=dict(head=4,side=9,ch=9,ceph=(6,5),oral=2,lip=0,eye=2,tail=(6,4),fin=(3,2)),far=dict(head=2,side=3,ch=3,ceph=(3,3),oral=1,lip=0,eye=0,tail=(2,3),fin=(0,0)))
def shape(l):
    C=LV[l]; m=M(); H=np.linspace(-.14,.14,C['head']+1); q=np.linspace(0,1,C['side']+1)[1:]; side=.14+.86*(q**1.12*.82+.18*(1-(1-q)**1.8)) ; side[-1]=1.; X=np.concatenate([-side[::-1],H,side]); V=(1-np.cos(np.linspace(0,1,C['ch']+1)*np.pi))/2
    if l=='far': X=np.array([-1,-.84,-.64,-.42,-.24,-.14,0,.14,.24,.42,.64,.84,1]); V=np.array([0,.10,.36,.68,1.])
    x,v=np.meshgrid(X,V,indexing='ij'); fine=1. if l!='far' else 1.
    for s in (1,-1): P=disc(x,v,s)+extra(x,v,s)*fine; m.add(P,flat('back' if s>0 else 'belly',P[...,0],P[...,2]),grid(len(X),len(V),s<0),0,s,x.ravel(),v.ravel())
    if l=='far': H=np.array([-.14,0,.14])
    # throat
    D=np.linspace(0,1,C['oral']+1)**(1.3 if l=='near' else 1); hx,d=np.meshgrid(H,D,indexing='ij')
    for s in (1,-1):
        p=disc(hx,0*hx,s); P=np.stack([hx*(1-d*.4),.005+(p[...,1]-.005)*(1-d*.65),FRONT(hx)-.205*d],-1); m.add(P,uv('oral',hx/.28+.5,.5+s*.5*(1-d)*.98),grid(len(H),len(D),s>0),3,-s,hx.ravel(),d.ravel(),np.stack([hx/.14,d,0*d+s],-1).reshape(-1,3))
    hx,t=np.meshgrid(H,np.array([0,1.]),indexing='ij'); P=np.stack([hx*.6,.005+(t*2-1)*.004*gape(hx)*.35,FRONT(hx)-.205],-1); m.add(P,uv('oral',hx/.28+.5,.5+0*t),grid(len(H),2,False),9,1,hx.ravel(),t.ravel(),np.stack([hx/.14,t,0*t],-1).reshape(-1,3))
    if C['lip']:
        for s in (1,-1):
            hx,t=np.meshgrid(H,np.linspace(0,1,C['lip']+1),indexing='ij'); p=disc(hx,0*hx,s); r=.0011*(.45+.55*gape(hx)); a=t*2*np.pi; P=np.stack([hx,p[...,1]+np.cos(a)*r,p[...,2]+np.sin(a)*r],-1); m.add(P,uv('rim',hx/.28+.5,.25+.5*(s>0)+0*t),grid(len(H),C['lip']+1,True),4,1,hx.ravel(),t.ravel(),np.stack([hx/.14,t,0*t+s],-1).reshape(-1,3))
    # cephalic fins: the ribbon of today's formula, its outline rounded by which (l, c) are taken: broad root, narrowing to a blunt round tip
    def ceph(L,c,sx,sh): w=(.052+.075*np.sin(np.pi*L*.72))*(1-.12*L); cu=.55+4.7*S(0,.55,L); a=(c-.5)*cu; r=w/cu; return np.stack([sx*(.145+np.sin(a)*(r-sh*.0013)),.011+(1-np.cos(a))*r-L*L*.011+sh*.0013*np.cos(a),.272+.195*L],-1)
    nl,nc=C['ceph']; T=np.linspace(0,1,nl); g=np.linspace(-1,1,nc); t,g=np.meshgrid(T,g,indexing='ij'); cc=.5+.5*g*(1-.52*S(.5,1.,t)**1.5); LL=t*(1-.15*S(.5,1,t)*np.abs(g)**2.)
    for sx in (-1,1):
        for sh in (1,-1): m.add(ceph(LL,cc,sx,sh),uv('cephA' if sh>0 else 'cephB',cc,LL),grid(nl,nc,(sx*sh)>0),2,sh,LL.ravel(),cc.ravel(),np.stack([LL,cc,0*t+sx],-1).reshape(-1,3))
        if l!='far':
            R=np.concatenate([np.arange(nl)*nc,(nl-1)*nc+np.arange(1,nc),(np.arange(nl-1)[::-1])*nc+nc-1]); L1,c1=LL.ravel()[R],cc.ravel()[R]; L2,s2=np.repeat(L1[:,None],2,1),np.repeat([[1,-1]],len(R),0); c2=np.repeat(c1[:,None],2,1)
            P=np.stack([ceph(L1,c1,sx,1),ceph(L1,c1,sx,-1)],1); m.add(P,uv('cephA',c2,L2),grid(len(R),2,sx<0),8,1,L2.ravel(),c2.ravel(),np.stack([L2,c2,sx*np.where(s2>0,1,2)],-1).reshape(-1,3))
    # eyes: a lidded mound at the side of the head, the globe looking out of it
    if C['eye']:
        for sx in (-1,1):
            na,nb=(15,9) if C['eye']==1 else (7,4); a,b=np.meshgrid(np.linspace(0,2*np.pi,na),np.linspace(0,np.pi/2 if C['eye']==1 else np.pi/2,nb),indexing='ij'); k=np.sin(b)   # a: round, b: from the pupil's axis outward
            ax=unit(np.array([.80,.40,.44])); e2=unit(np.array([0,1.,0])-ax*ax[1]); e1=np.cross(ax,e2)*-1; c0=np.array([.1865,.0085,.2560])   # it looks out, a little up and forward, clear of the wing's front edge
            at=lambda g,k,ra,rb,h,fl:(lambda w:(c0+(np.cos(g)*k*ra)[...,None]*e1+(np.sin(g)*np.where(np.sin(g)<0,.74,1)*k*rb)[...,None]*e2+h[...,None]*ax)*[sx,1,1])(0)
            h=.0215*np.cos(b)**.8-.004*k; h=h-(.0060*np.exp(-(k/.42)**6) if C['eye']==1 else 0)   # the socket
            m.add(at(a,k,.034,.0190,h,0),uv('mound',.5+.5*np.cos(a)*k,.5+.5*np.sin(a)*k),grid(na,nb,sx>0),6,sx)
            if C['eye']==1: ga,gb=np.meshgrid(np.linspace(0,2*np.pi,13),np.linspace(0,np.pi/2,5),indexing='ij'); k=np.sin(gb); m.add(at(ga,k,.0104,.0086,.0140+.0072*np.cos(gb),0),uv('eye',.5+.5*np.cos(ga)*k,.5+.5*np.sin(ga)*k),grid(13,5,sx>0),5,sx)
    # tail: a whip, a little flattened, rooted in the back of the body
    nt,na=C['tail']; t,a=np.meshgrid(np.linspace(-.10,1,nt)**1.0,np.linspace(0,2*np.pi,na+1),indexing='ij'); tt=np.clip(t,0,1); r=.0125*(1-tt)**1.25+.0013+.011*S(.03,-.10,t); r=np.where(t>.999,.00001,r); P=np.stack([np.cos(a)*r*1.12,.003+np.sin(a)*r*.92+.004*S(.05,-.1,t),-.38-.77*t],-1); m.add(P,uv('tail',tt,a/2/np.pi),grid(nt,na+1,False),1)
    nf,nr=C['fin']
    if nf:
        # dorsal fin: small, its tip rounded and leaning back; pelvic fins either side of it, their rims rounded
        u,h=np.meshgrid(np.linspace(0,1,nf+1),np.linspace(0,1,nr+1),indexing='ij'); top=lambda q:.066*np.sin(np.pi*np.clip(q,0,1)**1.6)**.8; z=-.290-.120*u-(.062-.052*u)*h**1.2; y0=np.interp(-.290-.120*u[:,0],[-.42,-.40,-.36,-.30],[.004,.012,.030,.045])[:,None]; y=y0-.004+h*(top(u*.94+.03)); y=np.minimum(y,.100); th=.0042*np.sin(np.pi*np.clip(u*.9+.05,0,1))*(1-h**2)
        for sx in (1,-1): tq=th.copy(); m.add(np.stack([sx*tq,y,z],-1),uv('dorsal',u,h),grid(nf+1,nr+1,sx<0),1)
        for sx in (1,-1):
            x=.052+.098*u; zz=-.315-(.040+.098*np.sin(np.pi*(u*.86+.10))**.8)*h+.03*u*h; th=.0050*np.sin(np.pi*np.clip(u,0,1))*(1-h**2)*1.0+.0
            for f in (1,-1): m.add(np.stack([sx*x,-.012-.012*np.sin(np.pi*u)*h+f*th,zz],-1),uv('pelvic',.012+u*.476+(f<0)*.5,h*.98+.01),grid(nf+1,nr+1,(sx*f)<0),7,f)
    K={k:np.concatenate(v) for k,v in m.K.items()}; return K
def build(o):
    paint(o); mats.extra('manta',d='manta/manta_d.png',n='manta/manta_n.png',rough=.48,nstr=1.,spec=.8,px=PX)
    for l in ('near','mid','far'):
        K=shape(l); P,F=K['P'],K['F']; key=np.unique(np.round(P,5),axis=0,return_inverse=True)[1].ravel(); part=K['N']
        N=normals(P,F,key*20+np.where(np.isin(part,(2,8)),2,np.where(np.isin(part,(0,)),0,part)).astype(int)); e=(part==0)&((K['B']<1e-6)|(K['B']>1-1e-6)|(abs(K['A'])>.9999)); N[e]=unit(N[e]+normals(P,F,np.arange(len(P)))[e]*.8)
        o.shape('whole',l); add(f'whole_{l}',P[:,[0,2,1]]*[1,-1,1],F,'manta',uv=K['U'],smooth=180,normals=N[:,[0,2,1]]*[1,-1,1],data={'_ASIDE':K['S'],'_AU':K['A'],'_AV':K['B'],'_APART':part,'_ACEPH':K['C']})
