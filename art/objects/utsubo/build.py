# Moray, two sea kraits, and the hole in the reef. Bodies lie along -z, snout at 0, one length long, as src/eco/critters.ts has them: _as is 0 at the snout and 1 at the tail's tip, _aa the angle round (7 the ribbon fin of the back, 8 of the belly).
# The moray's jaws are two shells that meet at the line where the island's shader parts them, with a palate, a floor and teeth inside.
from helpers import *
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sakana'))
import mats
from fishlib import normals,unit,S
from eelskin import *
class M:
    def __init__(m): m.K={k:[] for k in 'PUSANFG'}; m.n=0
    def add(m,P,UV,F,s,a,g=0):
        P=np.asarray(P,float).reshape(-1,3); n=len(P); F=np.asarray(F).reshape(-1,3); x,y,z=P[F[:,0]],P[F[:,1]],P[F[:,2]]; F=F[np.linalg.norm(np.cross(y-x,z-x),axis=1)>1e-10]; q=lambda v:np.broadcast_to(np.asarray(v,float).ravel() if np.ndim(v) else float(v),(n,))
        for k,v in zip('PUSAG',(P,np.asarray(UV).reshape(-1,2),q(s),q(a),q(g))): m.K[k].append(v)
        m.K['F'].append(F+m.n); m.n+=n
def grid(nu,nv,flip,wrap=0):
    F=[]
    for i in range(nu-1):
        for j in range(nv-1):
            a=i*nv+j; b=a+nv; t=[(a,b,a+1),(a+1,b,b+1)] if (i+j)%2 else [(a,b,b+1),(a,b+1,a+1)]; F+=[q[::-1] for q in t] if flip else t
    return np.array(F)
ang=lambda t:np.mod(t,2*np.pi)
def rows(head,n,e=1.12,b=.0): q=np.linspace(0,1,n+1)[1:]**e; return np.concatenate([head,head[-1]+(1-head[-1])*q])
def tube(m,p0,p1,r,seg,s,a):   # an open little tube: its wall, and the dark inside of its mouth
    ax=unit(np.array(p1)-p0); e=unit(np.cross(ax,[1,.2,.1])); f=np.cross(ax,e); w=np.arange(seg+1)/seg*2*np.pi; d=np.cos(w)[:,None]*e+np.sin(w)[:,None]*f; P=np.stack([np.array(p0)+d*r*1.25,np.array(p1)+d*r*.92,np.array(p1)-ax*r*.9+d*r*.5]); V=np.repeat([[.1],[.86],[1.]],seg+1,1); m.add(P,uv('tube',np.repeat((w/2/np.pi)[None],3,0),V),grid(3,seg+1,True),s,a,7)
def cone(m,p0,p1,r,seg,ch,s,a,g):
    ax=unit(np.array(p1)-p0); e=unit(np.cross(ax,[1,.2,.1])); f=np.cross(ax,e); P=[np.array(p0)+(e*np.cos(w)+f*np.sin(w))*r for w in np.arange(seg)/seg*2*np.pi]+[np.array(p1)]; F=[(i,(i+1)%seg,seg) for i in range(seg)]; m.add(P,uv(ch,np.array([.2+.6*(i%2) for i in range(seg)]+[.5]),np.array([.1]*seg+[.95])),F,s,a,g)
def dome(m,c,n_,R,h,na,nb,ch,s,a,g,oval=1.):
    n_=unit(np.array(n_,float)); e1=unit(np.cross([0,1,0],n_)); e2=np.cross(n_,e1); p,b=np.meshgrid(np.linspace(0,2*np.pi,na),np.linspace(0,np.pi/2,nb),indexing='ij'); k=np.sin(b); P=np.array(c)+(np.cos(b)*h)[...,None]*n_+(np.cos(p)*k*R*oval)[...,None]*e1+(np.sin(p)*k*R)[...,None]*e2; m.add(P,uv(ch,.5+.5*np.cos(p)*k,.5+.5*np.sin(p)*k),grid(na,nb,True),s,a,g)
def moray(l):
    near=l=='near'; m=M(); hs=np.array([0,.002,.006,.013,.022,.033,.045,.057,.069,.079,.0856]) if near else np.array([0,.006,.024,.052,.0856]); H=len(hs)-1; R=rows(np.concatenate([hs,[.100,.116,.136,.165]]) if near else np.concatenate([hs,[.115,.17]]),22 if near else 9,1.0); kl,ku=(4,10) if near else (2,4); hp=np.pi/2; T=np.zeros((len(R),2*kl+ku+3)); 
    for i,s in enumerate(R):
        r=PR['moray'](np.sqrt(min(s,.0856))); tg=np.arcsin(np.clip((LINE(min(s,.0856))-(r[0]+r[1])/2)/((r[0]-r[1])/2),-.85,.85)); w=1-S(.0856,.24,s); tu=-hp+np.pi*2*kl/(2*kl+ku)*1.0; tg=tg*w+min(tu,0)*(1-w); T[i]=np.concatenate([np.linspace(-hp,tg,kl+1),np.linspace(tg,np.pi-tg,ku+1),np.linspace(np.pi-tg,1.5*np.pi,kl+1)])
    s=np.repeat(R[:,None],T.shape[1],1); x,y=sect('moray',s,T); low=np.zeros(T.shape[1],bool); low[:kl+1]=1; low[-kl-1:]=1; lip=[kl,kl+1,kl+ku+1,kl+ku+2]; hd=(R<=.0850)[:,None]
    y=np.where(hd&low,np.minimum(y,LINE(s)-.0004),y); y=np.where(hd&~low,np.maximum(y,LINE(s)+.0004),y); y[H][lip]=LINE(.0856); xl=x.copy(); xl[:H+1,lip]*=.90; nb=[kl-1,kl+2,kl+ku,kl+ku+3]; xl[1:H,nb]*=1.035; x=xl
    # jaw muscle, the hollow in front of the eye
    x=x*(1+.07*np.exp(-((s-.105)/.022)**2-((np.abs(np.abs(T-hp)-1.0))/.5)**2)); P=np.stack([x,y,-s],-1); n=T.shape[1]; F=grid(len(R),n,False); keep=[]
    for f in F:   # leave the gape open: no skin between the lips
        c=np.sort(f%n); 
        if not (set(f%n)<=set(lip[:2]) or set(f%n)<=set(lip[2:])): keep.append(f)
    m.add(P,uv('moray',LONG(s),(T+hp)/2/np.pi),np.array(keep),s,ang(T),0)
    e=n*(len(R)-1); 
    # mouth: palate and floor, joined at the throat
    nm=5 if near else 3; hh=R[:H+1]; c=np.linspace(0,1,nm)
    for up in (1,-1):
        jr,jl=(kl+1,kl+ku+1) if up>0 else (kl,kl+ku+2); a,b=P[:H+1,jr],P[:H+1,jl]; r=PR['moray'](np.sqrt(hh)); room=(r[:,0]-LINE(hh)) if up>0 else (LINE(hh)-r[:,1]); A=np.minimum(.0085,room*.55)*(1-S(.066,.0856,hh)); G=a[:,None]*(1-c[None,:,None])+b[:,None]*c[None,:,None]; G[...,1]+=up*A[:,None]*(1-(2*c[None]-1)**2)**.6
        m.add(G,uv('mouth',np.repeat(c[None],H+1,0),np.repeat(hh[:,None]/.0856,nm,1)),grid(H+1,nm,up>0),np.repeat(hh[:,None],nm,1),np.repeat(np.where(c<.5,0.,np.pi)[None],H+1,0),2+up)
        # front of each jaw closed
        for col,vc in (((list(range(kl+1,kl+ku+2)),.5),) if up>0 else ((list(range(kl+ku+2,n)),1.),(list(range(0,kl+1)),0.))):   # (the belly's seam runs through the chin)
            q=np.vstack([P[0,col],[[0,P[0,kl+1 if up>0 else 0,1]*.5+LINE(0)*.5,.0022 if up>0 else .0016]]]); k=len(col); m.add(q,uv('moray',np.zeros(k+1),np.concatenate([(T[0,col]+hp)/2/np.pi,[vc]])),[(i,i+1,k) for i in range(k-1)]+([(k-1,0,k)] if up>0 else [(k-1,(0 if vc==1. else 0),k)] if 0 else []),0,ang(np.concatenate([T[0,col],[hp if up>0 else 1.5*np.pi]])),0)
        if up<0: q=np.array([P[0,kl],P[0,kl+ku+2],[0,P[0,0,1]*.5+LINE(0)*.5,.0016]]); m.add(q,uv('moray',np.zeros(3),np.array([(T[0,kl]+hp)/2/np.pi*.60]*3)),[(0,1,2)],0,np.array([0,np.pi,1.5*np.pi]),0)
        if near:
            for sg in (1,-1):
                for j,ss in enumerate((.005,.010,.016,.023,.031,.040,.050,.060)):
                    xe=np.interp(ss,hh,P[:H+1,jr,0]); a_=np.interp(ss,hh,A); L_=a_*(.92 if j<5 else .72); m_=sg*xe*(.78 if j<4 else .86); y0=LINE(ss)+up*(a_*.80+.0002); cone(m,[m_,y0,-ss],[m_*.95,LINE(ss)+up*(.0006+a_*.95-L_),-ss-.0016],(.0019 if j<4 else .0012),4,'tooth',ss,0. if sg>0 else np.pi,5)
    for sg in (1,-1):
        es=.044; xe=float(sect('moray',np.array(es),np.arcsin((.0145+.0008)/.028))[0]); dome(m,[sg*(xe-.0030),.0145,-es],[sg*1.,.18,.16],.0060,.0044,19 if near else 7,5 if near else 3,'eyeM',es,0. if sg>0 else np.pi,6)
        if near:
            for s1,t1,ln,wd in ((.0045,.72,.0055,.0013),(.0335,1.12,.0026,.0012)):   # nostrils: a tube each side of the snout, a short one above the eye
                q=np.array([float(v) for v in sect('moray',np.array(s1),np.array(t1))]); o_=unit(np.array([np.cos(t1),np.sin(t1),1.1 if s1<.01 else .3])); p0=np.array([q[0],q[1],-s1])-o_*.0012; p1=p0+o_*ln; tube(m,p0*[sg,1,1],p1*[sg,1,1],wd,6,s1,t1 if sg>0 else np.pi-t1)
    for s0,up,a in ((.112,1,7),(.47,-1,8)):   # ribbon fins, joined round the tail's tip; two skins that meet at the rim
        n1=(46 if up>0 else 28) if near else (13 if up>0 else 8); q=np.linspace(s0,1,n1+1); r=PR['moray'](np.sqrt(q)); base=r[:,0] if up>0 else r[:,1]; hgt=.0150*S(s0,s0+.07,q)*(1-.30*S(.62,1,q))*np.sqrt(np.clip((1.0005-q)/.055,0,1))*(1+.07*np.sin(q*95)*near); rake=.004*S(s0,s0+.05,q); wv=.0022*np.sin(q*58+up)*S(s0,.3 if up>0 else .6,q)*near
        th=.0022*(1-.5*S(.6,1,q)); 
        for sg in (1,-1): h=np.array([0,1.]); G=np.stack([sg*th[:,None]*(1-h)+wv[:,None]*h,base[:,None]-up*.0020*(1-h)+up*hgt[:,None]*h,-(np.minimum(q[:,None]+rake[:,None]*h,1.0))],-1); m.add(G,uv('fin',np.repeat(q[:,None],2,1),np.repeat(h[None],n1+1,0)),grid(n1+1,2,(sg*up)>0),np.repeat(q[:,None],2,1),a,8)
    return m
def krait(k,l):
    near=l=='near'; m=M(); R=rows(np.array([0,.0012,.0035,.007,.011,.0155,.021,.028,.037,.05,.07]) if near else np.array([0,.0035,.012,.028,.06]),46 if near else 18,1.0); R=np.unique(np.concatenate([R,[.885,.93,.965,.988]] if near else [R,[.93,.975]])); n=17 if near else 9; T=np.linspace(-np.pi/2,1.5*np.pi,n); s,t=np.meshgrid(R,T,indexing='ij'); x,y=sect(k,s,t); x=x*(1+.05*np.exp(-((s-.013)/.004)**2-((np.abs(t-np.pi/2)-1.0)/.4)**2)); P=np.stack([x,y,-s],-1); m.add(P,uv(k,LONG(s),(t+np.pi/2)/2/np.pi),grid(len(R),n,False),s,ang(t),0)
    q=np.vstack([P[0],[[0,P[0,:,1].mean(),.0020]]]); m.add(q,uv(k,np.zeros(n+1),np.concatenate([(T+np.pi/2)/2/np.pi,[.5]])),[(i,i+1,n) for i in range(n-1)],0,ang(np.concatenate([T,[np.pi/2]])),0)
    for sg in (1,-1):
        es=.0128; xe=float(sect(k,np.array(es),np.arcsin(.0030/.0085))[0]); dome(m,[sg*(xe-.0012),.0030,-es],[sg*1.,.22,.12],.0021,.0021,10 if near else 6,3,'eyeK',es,0. if sg>0 else np.pi,6)
    return m
def hole(l):
    near=l=='near'; m=M(); na=48 if near else 16; rr=[.0,.55,.80,.87,.96,1.08,1.28,1.5] if near else [0,.80,.96,1.22,1.5]; a=np.arange(na+1)/na*2*np.pi; r,a2=np.meshgrid(rr,a,indexing='ij'); w=.95+.07*np.sin(a2*3+1.7)+.05*np.sin(a2*7+.4); x=r*np.cos(a2)*w*1.2; y=r*np.sin(a2)*w; lump=fbm(x*1.7+3,y*1.7,4)
    z=np.interp(r,[0,.55,.80,.87,.96,1.08,1.28,1.5],[-.002,-.002,0,.026,.038,.034,.017,-.014])*(np.where(r>.85,.50+1.0*lump,1)); z=np.where(r>1.49,-.014,z); ro=S(.75,.95,r)*(1-S(1.3,1.5,r)); x=x*(1+.06*(fbm(np.cos(a2)*3+5,np.sin(a2)*3,3)-.5)*ro); y=y*(1+.06*(fbm(np.cos(a2)*3+25,np.sin(a2)*3,3)-.5)*ro)
    k_=np.interp(r,[0,.55,.80,.87,.96,1.08,1.28,1.5],[0,.26,.36,.56,.76,.95,1.22,1.5])/np.maximum(r,1e-6)   # the picture given out by the way along the lip, not by the view
    m.add(np.stack([x,y,z],-1),uv('hole',.5+x*k_/3.84,.5+y*k_/3.24),grid(len(rr),na+1,False),r,0,0); return m
def build(o):
    paint(o); mats.extra('utsubo',d='utsubo/utsubo_d.png',n='utsubo/utsubo_n.png',rough=.34,nstr=1.,spec=.85,px=PX)
    for st,fn in (('moray',moray),('krait',lambda l:krait('krait',l)),('krait2',lambda l:krait('krait2',l)),('hole',hole)):
        for l in ('near','mid'):
            K={k:np.concatenate(v) for k,v in fn(l).K.items() if v}; P,F=K['P'],K['F']; key=np.unique(np.round(P,5),axis=0,return_inverse=True)[1].ravel(); N=normals(P,F,key*20+K['G'].astype(int))
            o.shape(st,l); add(f'{st}_{l}',P[:,[0,2,1]]*[1,-1,1],F,'utsubo',uv=K['U'],smooth=180,normals=N[:,[0,2,1]]*[1,-1,1],data={'_AR':K['S']} if st=='hole' else {'_AS':K['S'],'_AA':K['A']})
