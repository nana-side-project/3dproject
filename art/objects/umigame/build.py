import sys; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/_animals')
from skin import *
from skin import _h
import os
# Green turtle. Heart-shaped shell: five scutes down the middle, four a side, a ring of eleven pairs with one before and a pair behind, each with flames fanning from
# its hind inner corner; a blunt head with one pair of plates before the eyes and four behind each, dark with cream seams; long fore flippers with one claw, short hind ones.
T2=2*np.pi; W_=.41
OLIVE=hexc('5a5238'); RUST=hexc('64472f'); AMBER=hexc('9d8152'); STRAW=hexc('cbbd90'); DUSK=hexc('2b2118'); SEAM=hexc('b7a67a'); PLATE=hexc('29271f'); CREAM=hexc('d9cda2'); PALE=hexc('e3d9b4')
half=lambda z:W_*np.maximum(0,1-z*z)**.55*(1+.1*z)*(.78+.22*ss(z,-1,-.2)); Zz=lambda z:z*np.where(z>0,.47,.53)
def disc(x,z): return x*np.maximum(0,1-z*z)**.55,z   # the shell's outline as a round plate: 1 at the rim
def vor(X,C):
    """X (...,k) among the points C (n,k): the nearest one, and the way to the seam between it and the next"""
    D=((X[...,None,:]-C)**2).sum(-1); i=D.argmin(-1); d=np.take_along_axis(D,i[...,None],-1); L=np.linalg.norm(C[i][...,None,:]-C,axis=-1); s=np.where(L>1e-9,(D-d)/(2*np.maximum(L,1e-9)),9.).min(-1); return i,s
# ---- shell
SC=np.array([(0,.73),(0,.38),(0,.0),(0,-.37),(0,-.73)]+[(sx*x,z) for sx in(1,-1) for x,z in((.52,.575),(.66,.20),(.64,-.18),(.49,-.56))]); RING=.918
def scutes(xn,zn):
    a,b=disc(xn,zn); rho=np.hypot(a,b); th=np.abs(np.arctan2(a,b))/np.pi*12.5; i,s=vor(np.stack([a,b],-1),SC); ring=rho>RING; r2=np.abs(rho-RING); m=np.clip(np.floor(th+.5),0,12); e=.5-np.abs(th+.5-np.floor(th+.5)-.5); sm=np.where(m==0,.5-th,np.where((m==12)&(th>12),np.minimum(e,12.5-th),e))*np.pi/12.5*rho
    s=np.where(ring,np.minimum(np.abs(sm),r2),np.minimum(s,RING-rho)); return a,b,rho,ring,np.where(ring,20+m+13*(a<0),i).astype(int),np.maximum(s,0)
def shellt(u,v):
    x=np.sin((np.asarray(u,float)-.5)*np.pi); z=(1-1e-6)*np.sin((np.asarray(v,float)-.5)*np.pi*.94)/np.sin(.47*np.pi); y=.255*np.maximum(0,1-x*x)**.62*np.maximum(0,1-z*z)**.36*(1+.1*z); rim=ss(np.abs(x),.72,1.); y=y*(1-rim*.7)+rim*.014
    a,b,rho,ring,i,s=scutes(x,z); hw=half(z)*(1-.022*(1-ss(s,0,.05))*ring*ss(np.abs(x),.93,1.)*ss(z,.3,-.3)); y=y+.0045*ss(s,0,.10)*(1-ring*.6)*ss(rho,1.,.94)-.0022; return np.stack([x*hw,y,Zz(z)],-1)
def shellb(u,v):
    x=np.sin((np.asarray(u,float)-.5)*np.pi); z=(1-1e-6)*np.sin((np.asarray(v,float)-.5)*np.pi*.94)/np.sin(.47*np.pi); k=np.maximum(0,1-x*x)**.7*np.maximum(0,1-z*z)**.55; q=np.abs(x)*.5; keel=.004*bump(np.abs(x),.42,.13)*ss(np.abs(z),.9,.5); return np.stack([x*half(z)*.999,.0118-.085*k-keel*k,Zz(z)],-1)
def un(u,v): return np.sin((u-.5)*np.pi),(1-1e-6)*np.sin((v-.5)*np.pi*.94)/np.sin(.47*np.pi)
def p_top(u,v,P,N):
    x,z=un(u,v); wob=.010*np.stack([fbm(P,14,3,5),fbm(P,14,3,6)],-1); a,b,rho,ring,i,s=scutes(x+wob[...,0],np.clip(z+wob[...,1],-.99999,.99999)); n1=fbm(P,6,4,1); n2=fbm(P,60,3,2); n3=fbm(P,260,2,3)
    G=np.zeros((60,2)); G[:5]=SC[:5]+[0,-.13]; G[5:9]=SC[5:9]+[-.10,-.11]; G[9:13]=SC[9:13]+[.10,-.11]
    for k in range(13):
        for m,sg in((0,1),(13,-1)): t=k/12.5*np.pi+.09; G[20+k+m]=[sg*np.sin(t)*.93,np.cos(t)*.93]
    d=np.stack([a,b],-1)-G[i]; r=np.hypot(d[...,0],d[...,1]); th=np.arctan2(d[...,0],d[...,1]); own=_h(np.stack([i,i*0,i*0],-1),3); ray=lambda f,g,sd:noise(np.stack([np.cos(th)*f,np.sin(th)*f,r*g+own*31],-1),1,sd)
    R1=.6*ray(5,2.2,11)+.45*ray(12,3.5,12); R2=.55*ray(10,3.0,13)+.55*ray(26,6,14); R3=ray(44,7,15); out=ss(r,.03,.30)
    c=mixc(OLIVE,RUST,ss((.9-.45*ring)*bump(r,.05,.20)+.35*n1+.25*R1+.25*(own-.5),.10,.65)*(1-.35*ring)); c=mixc(c,DUSK,.72*ss(R1+.3*n1,.05,.42)*ss(r,.02,.12)); c=mixc(c,AMBER,.70*ss(R2-.10+.25*out,.10,.42)*ss(r,.04,.16)*(.65+.35*own)); c=mixc(c,STRAW,(.30+.50*ss(fbm(P,4,2,51)+.5*(own-.5),-.25,.45))*ss(R2*.6+R3*.45+.22*out-.05,.24,.52)*ss(r,.07,.22)); c=c*(.94+.10*R3+.10*n2+.05*n3)[...,None]
    gr=.5+.5*np.sin(s*300+6*n2); c=c*(1-.05*gr*ss(s,.09,.02))[...,None]   # growth rings
    alg=ss(fbm(P,9,4,21)+.5*ss(z,.1,-1)-.25,.12,.45); c=mixc(c,hexc('5c6238'),.38*alg); c=mixc(c,hexc('8c8466'),.20*ss(fbm(P,30,3,22),.25,.6)*ss(N[...,1],.5,.9))
    edge=ss(s,.016,.005); c=mixc(c,DUSK,.45*edge); w=ss(s,.0062,.0030)*(.55+.45*ss(n2,-.5,.4)); c=mixc(c,SEAM,.72*w); c=mixc(c,hexc('cdb87f'),.55*ss(rho,.978,.996))
    # a few long scratches
    q=P[...,[0,2]]@np.array([[.8,-.6],[.6,.8]]); l=np.abs(((q[...,0]*7+.25*noise(P,5,31))%1)-.5); sc=ss(l,.010,.004)*ss(noise(np.stack([np.floor(q[...,0]*7),q[...,1]*5,q[...,0]*0],-1),1,33),.35,.6); c=mixc(c,hexc('b0a37e'),.35*sc)
    return c,.0034*ss(s,.0,.022)+.00022*gr*ss(s,.09,.02)+.0002*R3*out+.00016*n3-.0005*sc
def p_bot(u,v,P,N):
    x,z=un(u,v); ax=np.abs(x+.012*fbm(P,12,2,3)); n1=fbm(P,7,4,1); n2=fbm(P,50,3,2); zz=z+.07*ax*ax+.012*fbm(P,14,2,4); cut=np.array([.83,.60,.31,.0,-.34,-.70]); s=np.abs(zz[...,None]-cut).min(-1); side=.60+.05*z; inn=ax<side; cen=np.where(zz>.83,.5,ax); infr=np.abs(((z-.62)*3.1)%1-.5); infr=.5-infr
    s=np.where(inn,np.minimum(np.minimum(s,cen),side-ax),np.minimum(ax-side,np.where(np.abs(z)<.68,infr/3.1,.5))); s=np.where(ax>.86,np.minimum(np.abs(ax-.86),(.5-np.abs(((np.arctan2(*disc(x,z))/np.pi*12.5)%1)-.5))*.25),s); s=np.minimum(s,np.abs(ax-.86)+.0)
    c=mixc(hexc('d9c994'),hexc('cdb676'),ss(n1,-.4,.5)); c=mixc(c,hexc('b99f66'),.45*ss(n2+n1,.3,.8)); c=mixc(c,hexc('8d8160'),.30*ss(fbm(P,16,3,8),.25,.6)); w=ss(s,.013+.004*n2,.003); c=mixc(c,hexc('efe3bd'),.45*ss(s,.05,.13)*inn); c=mixc(c,hexc('8f7a4c'),.42*w*(.6+.5*ss(n1,-.4,.4))); c=mixc(c,mixc(OLIVE,AMBER,.4+.4*n2),.75*ss(ax,.88,.95)); return c*(.97+.06*n2)[...,None],.0016*ss(s,0,.016)+.0002*n2
# ---- neck and head in one skin: half width, top, underside at z
HK=[(.36,(.170,.030,-.026)),(.40,(.158,.036,-.041)),(.44,(.125,.046,-.055)),(.48,(.095,.052,-.061)),(.52,(.080,.054,-.062)),(.555,(.081,.062,-.061)),(.60,(.0875,.076,-.061)),(.645,(.0855,.080,-.060)),(.68,(.0765,.074,-.057)),(.71,(.064,.063,-.054)),(.735,(.052,.050,-.050)),(.75,(.045,.040,-.046))]
gapez=lambda z:-.0215+.010*ss(z,.69,.655)-.006*ss(z,.715,.75)   # height of the mouth's line
def headz(v): v=np.asarray(v,float); return .36+.39*(1-(1-np.clip(v,0,1))**1.35)
def head(u,v):
    z=headz(v); k=keys(z,HK); w,t,b=k[...,0],k[...,1],k[...,2]; q=np.clip((z-.688)/.062,0,1); cap=(1-q**2.6)**(1/2.1); m=.006; a=np.asarray(u,float)*T2; c,n=np.cos(a),np.sin(a); hd=ss(z,.55,.60); e=1-.18*hd
    X=np.sign(c)*np.abs(c)**e*w*cap; up=np.abs(n)**(1-.10*hd); y=np.where(n>0,up*(t-m),-np.abs(n)**e*(m-b)); y=m+y*(.25+.75*cap)*np.where(q>=1,0,1)*np.where(cap<1e-6,0,1); y=y-.012*q**2
    # a brow over the eye, a hollow under it, the jaw drawn in beneath the upper beak, folds of the neck
    ax=np.abs(X); br=.006*bump(z,.668,.030)*bump(y,.056,.014)-.004*bump(z,.70,.02)*bump(y,.034,.014); g=gapez(z); jaw=ss(y,g+.002,g-.003)*ss(z,.668,.70); X=X*(1-.085*jaw)+np.sign(X)*br*ss(ax,.02,.05); zz=z-.0055*jaw*q; ch=.004*bump(z,.625,.025)*bump(y,-.022,.02); X=X+np.sign(c)*ch*np.abs(c)
    fo=ss(z,.565,.545)*ss(z,.37,.42)*.0022*np.sin(z*235+1.2*np.sin(a*2)+.8*np.sin(a*3+1)); return np.stack([X*(1+fo*6),y*(1+fo*10),zz],-1)
EP=np.array([.0635,.0315,.671]); 
def mirrored(L): A=np.array(L,float); B=A[A[:,0]>1e-6]*[-1,1,1]; return np.concatenate([A,B])
HC=mirrored([(.013,.058,.722),(0,.076,.690),(.037,.066,.684),(0,.082,.640),(.044,.072,.645),(.026,.078,.602),(.064,.056,.603),(.086,.050,.640),(.090,.031,.632),(.090,.012,.637),(.086,-.004,.648),(.090,.034,.606),(.092,.010,.609),(.090,-.012,.617),(.084,-.032,.622),(.072,-.052,.632),(.080,-.034,.598),(.082,-.010,.588),(.080,.018,.586),(.072,.045,.580),(.046,.062,.578),(.016,.066,.576),(.052,-.060,.600),(.02,-.066,.63),(.03,-.064,.665),(.058,-.046,.665),(.055,.048,.715)])
def p_head(u,v,P,N):
    z=P[...,2]; y=P[...,1]; ax=np.abs(P[...,0]); n1=fbm(P,24,4,1); n2=fbm(P,120,3,2); Q=P+.0022*np.stack([fbm(P,70,2,k) for k in(5,6,7)],-1); i,s=vor(Q,HC); own=_h(np.stack([np.minimum(i,i),i*0,i*0],-1),9); hd=ss(z+.004*n1,.572,.578)
    pl=mixc(PLATE,hexc('7c4a28'),ss(n1+.9*(own-.35)+.6*ss(y,.03,.07),.35,.95)*.85); pl=pl*(.92+.16*n2)[...,None]; c=mixc(pl,hexc('45402f'),.30*ss(n2,.0,.6)); bd=ss(s,.0048,.0020+.0010*n2); c=mixc(c,CREAM,bd*ss(y,-.055,-.03)*.95)
    low=ss(y+.006*n1,-.020,-.036); c=mixc(c,mixc(PALE,hexc('c4b27e'),ss(n1,-.2,.6)),low*.92); h=.0011*ss(s,.001,.0065)*(1-low)+.00012*n2
    # the neck: small pebbled scales in folds, grey above, cream beneath
    f1,f2,o=cells(P*[1,1,1.25],72,4); e=f2-f1; nk=mixc(hexc('4a4536'),hexc('2f2c24'),ss(o,.3,.9)); nk=mixc(nk,hexc('b5a77c'),ss(e,.22,.06)*.75); up=ss(N[...,1]+.25*n1,-.45,.35); nk=mixc(mixc(hexc('cfc095'),hexc('a8976b'),ss(e,.16,.03)*.6+.25*ss(n1,0,.6)),nk,up); fold=np.sin(z*235+1.2*np.sin(u*T2*2)+.8*np.sin(u*T2*3+1)); nk=nk*(.90+.10*fold)[...,None]
    zh=z+.007*n1+.004*np.sin(u*T2*9); hd=ss(zh,.574,.576); c=mixc(nk,c,hd); c=mixc(c,CREAM,.8*ss(np.abs(zh-.5755),.0028,.0012)*(1-low)); h=np.where(hd>.5,h,.0010*ss(e,.0,.3)+.0007*fold)
    # the beak: horn over both jaws
    bk=ss(z+.0025*n1-.25*np.maximum(ax-.03,0)+.10*np.maximum(-y-.01,0),.7285,.7325)*ss(y,.047,.040); g=gapez(z); hu=mixc(hexc('6f5a38'),hexc('a3864f'),ss(n1+.4*n2,-.3,.5)); hu=mixc(hu,hexc('3a3020'),.5*ss(noise(np.stack([ax*240,y*20,z*0],-1),1,41),.0,.7)); hu=mixc(hu,PALE,.55*ss(y,g+.010,g+.002)); hl=mixc(hexc('c9b884'),hexc('8d7a4e'),ss(n2,-.2,.6)); c=mixc(c,np.where((y>g)[...,None],hu,hl),bk*.92)
    ln=np.exp(-((y-g)/.0011)**2)*ss(z,.655,.668); c=mixc(c,hexc('17120c'),.88*ln); h=h-.0016*ln; c=mixc(c,PALE,.35*ss(np.abs(y-g-.0045),.004,.001)*ss(z,.66,.68))
    ns=np.exp(-(((ax-.0095)/.0028)**2+((y-.0345)/.0024)**2)**1.5)*ss(z,.72,.735); c=mixc(c,hexc('0d0a07'),.92*ns); h=h-.0014*ns
    d=np.linalg.norm((np.stack([ax,y,z],-1)-(EP+[.012,0,0]))*[.5,1.15,.9],axis=-1); c=mixc(c,mixc(CREAM,hexc('8d8159'),ss(n2,-.3,.6)),.80*ss(d,.0275,.0225)); return c,h
# ---- the eye and its lids: a leaf-shaped opening in the head's own skin
def near(p):   # the place (u,v) on the head nearest to p
    U,Vv=np.meshgrid(np.linspace(0,.25,101),np.linspace(.4,.98,161),indexing='ij'); k=np.unravel_index(((head(U,Vv)-p)**2).sum(-1).argmin(),U.shape); return U[k],Vv[k]
class Lid:
    def __init__(s,skin):
        s.u0,s.v0=near(EP+[.014,.002,0]); e=1e-3; f=lambda a,b:head(np.array(a),np.array(b)); s.du=np.linalg.norm(f(s.u0+e,s.v0)-f(s.u0-e,s.v0))/2/e; s.dv=np.linalg.norm(f(s.u0,s.v0+e)-f(s.u0,s.v0-e))/2/e; s.h=skin
    def on(s,x,y,h): u=s.u0+y/s.du; v=s.v0+x/s.dv; return head(u,v)+s.h.n(u,v)*np.asarray(h,float)[...,None]   # x towards the snout, y up
    def f(s,u,v):
        a=np.asarray(u,float)*T2; v=np.asarray(v,float); c,n=np.cos(a),np.sin(a); xi=c*.0178; yi=np.where(n>0,.0082,.0092)*n*(1-.35*np.abs(c)**3)-.0030*c-.0004; xo=c*.0290; yo=n*np.where(n>0,.0225,.0185)-.002*c; r=np.clip(1-v/.92,-.03,1); k=r; x=xi+(xo-xi)*k; y=yi+(yo-yi)*k; crest=np.where(n>0,.0042+.0034*n,.0030); h=-.0010+(crest+.0010)*ss(v,.05,.80)*np.where(v<.85,1,np.sqrt(np.clip(1-((v-.85)/.15)**2,0,1)))-.0055*np.clip((v-.9)/.1,0,1); return s.on(x,y,h)
    def eye(s,u,v):
        c0=s.on(np.array(0.),np.array(0.),np.array(-.0150)); n=s.h.n(np.array(s.u0),np.array(s.v0)); X=unit(np.cross([0,1.,0],n)); Yy=np.cross(n,X); a=np.asarray(u,float)*T2; t=(1-np.asarray(v,float))*1.05; R=.0222; q=np.sin(t); return c0+X*(np.cos(a)*q*R)[...,None]+Yy*(np.sin(a)*q*R)[...,None]+n*(np.cos(t)*R*.98)[...,None]
def p_lid(u,v,P,N): n2=fbm(P,160,3,2); f1,f2,o=cells(P,120,6); e=f2-f1; ring=np.sin(v*30+n2); c=mixc(hexc('3a362a'),hexc('716748'),ss(ring+.5*n2,.1,.9)*.7); c=mixc(c,CREAM,.5*ss(e,.14,.03)*ss(v,.72,.5)); c=mixc(c,mixc(CREAM,hexc('9a8d63'),ss(n2,-.3,.5)),.55*ss(v,.30,.0)); return mixc(c,hexc('14110c'),ss(v,.84,.92)),.00035*ss(e,0,.25)*ss(v,.8,.6)+.0003*ring*ss(v,.3,.5)
def p_eye(u,v,P,N): r=(1-v)*1.05; n1=noise(np.stack([np.cos(u*T2)*14,np.sin(u*T2)*14,r*4],-1),1,3); c=mixc(hexc('070606')*np.ones(P.shape),mixc(hexc('2c1d11'),hexc('4e3620'),.5+.5*n1),ss(r,.50,.56)); return mixc(c,hexc('15100b'),ss(r,.74,.86)),0*v
# ---- flippers: along +x from the joint; chord, leading edge, thickness by the way out
FF=dict(span=.56,sweep=.26,pw=1.4,ch=[(0,.050),(.05,.100),(.12,.138),(.24,.150),(.38,.143),(.55,.122),(.72,.094),(.86,.064),(.95,.038),(1,.012)],th=[(0,.010),(.05,.020),(.13,.030),(.30,.025),(.6,.015),(.9,.007),(1,.003)],at=(.24,-.01,.27),lead=.46,drop=.02,arch=.05)
HF=dict(span=.215,sweep=.13,pw=1.25,ch=[(0,.050),(.08,.080),(.2,.100),(.45,.128),(.68,.138),(.85,.116),(.95,.078),(1,.02)],th=[(0,.010),(.08,.020),(.25,.022),(.6,.011),(.9,.006),(1,.003)],at=(.2,-.01,-.36),lead=.50,drop=-.012,arch=0)
def flip(F):
    fore=F is FF
    def g(u,v):
        s=1-(1-np.asarray(v,float))**1.25; a=np.asarray(u,float)*T2; c,n=np.cos(a),np.sin(a); ch=keys(s,F['ch']); th=keys(s,F['th']); cap=np.sqrt(np.clip(1-((s-.955)/.045)**2,0,1))*np.where(s>.955,1,0)+np.where(s<=.955,1,0); ch=ch*cap; le=F['lead']+(.06*bump(s,.36,.10) if fore else 0)
        z=c*ch*np.where(c>0,le,1-le); T=np.abs(n)**np.where(c>0,.80,1.35)*th*np.where(n>0,1.12,.82); sca=(1-.05*np.abs(np.sin(s*np.pi*(9 if fore else 6)))*ss(c,-.6,-1)*ss(s,.12,.3)); z=z*sca
        cx=F['span']*s; cz=-F['sweep']*s**F['pw']; dz=-F['sweep']*F['pw']*np.maximum(s,1e-3)**(F['pw']-1)/F['span']; k=.55*ss(s,.1,.5); m=np.sqrt(1+(dz*k)**2)   # the chord leans over with the sweep
        return np.stack([F['at'][0]+cx-z*dz*k/m*1.,F['at'][1]+F['drop']*s+F['arch']*s*(1-s)+np.sign(n)*T-.010*bump(c,-1,.5)*s*(1-s),F['at'][2]+cz+z/m],-1)
    return g
def p_flip(F):
    fore=F is FF
    def g(u,v,P,N):
        s=1-(1-v)**1.25; a=u*T2; c=np.cos(a); top=ss(N[...,1],-.05,.25); n1=fbm(P,16,4,1); n2=fbm(P,110,3,2); q=np.where(c>0,c**1.0,-np.abs(c)**1.0); L=F['span']/.56
        # plates: big along the front edge, long and leaning towards the tip further out, small in the middle of the arm
        X=np.stack([s*L*(13 if fore else 17)+.5*q,q*(2.7 if fore else 3.0)+.7*s,0*s],-1); f1,f2,o=cells(X,1.,3 if fore else 13,flat=True,jit=.62); e1=(f2-f1); X2=np.stack([s*L*26+.4*q,q*5.2,0*s],-1); g1,g2,o2=cells(X2,1.,5,flat=True,jit=.7); e2=(g2-g1); sm=ss(np.abs(q+.10),.42,.25)*ss(s,.05,.12)*ss(s,.55,.38)*(1 if fore else .8); e=e1*(1-sm)+e2*sm; ow=np.where(sm>.5,o2,o)
        fr=s*L*(11 if fore else 13); fi=np.floor(fr); fe=.5-np.abs(fr-fi-.5); le=ss(c,.80,.86); e=np.where(le>.5,np.minimum(fe*1.5,np.abs(c-.83)*5+.0),e); ow=np.where(le>.5,_h(np.stack([fi,fi*0,fi*0],-1),8),ow)
        pl=mixc(PLATE,hexc('4d4029'),ss(ow+.5*n1,.35,1.)); pl=mixc(pl,hexc('6b4a2a'),.45*ss(n1+.5*ow,.3,.9)); pl=pl*(.92+.18*n2)[...,None]; wd=.13+.05*(1-s); ct=mixc(pl,CREAM,.90*ss(e+.03*n2,wd,wd*.45)); ct=mixc(ct,CREAM,.75*ss(c,-.955,-.99))
        w1,w2,wo=cells(P*[1,1,1.],60,7); we=w2-w1; cb=mixc(PALE,hexc('c3b082'),ss(n1,-.2,.6)); cb=mixc(cb,hexc('9c8a5f'),.45*ss(we,.16,.03)); cb=mixc(cb,hexc('4b4433'),.60*ss(s+.15*n1,.70,.88)*ss(e,.08,.2)); arm=ss(s,.16,.05); wr=np.sin(P[...,0]*150+2*n1)
        ct=mixc(ct,mixc(hexc('5a523d'),hexc('a5976e'),ss(we,.2,.04)),arm*.8); col=mixc(cb,ct,top); h=(.0011*ss(e,.02,.24)*(1-arm)+.0006*wr*arm)*top+(.0005*ss(we,0,.25)+.0005*wr*arm)*(1-top)+.00012*n2; return col,h
    return g
CL=.36   # the claw
def claw(u,v):
    v=np.asarray(v,float); a=np.asarray(u,float)*T2; f=flip(FF); b=f(np.array(0.),np.array(1-(1-CL)**(1/1.25))); d=unit(np.array([.72,-.10,.62])); r=.0062*(1-v)**.7; ax=b-d*.006+d[None]*(v[...,None]*.026)+np.array([1.,0,-.6])*(.006*v*v)[...,None]; X=unit(np.cross([0,1.,0],d)); return ax+X*(np.cos(a)*r)[...,None]+np.array([0,1.,0])*(np.sin(a)*r*.8)[...,None]
def p_claw(u,v,P,N): return mixc(hexc('8d7c55'),hexc('2c2417'),ss(v,.05,.5)),0*v
def tail(u,v):
    v=np.asarray(v,float); a=np.asarray(u,float)*T2; w=keys(v,[(0,(.150,.032)),(.25,(.110,.027)),(.5,(.060,.018)),(.75,(.030,.015)),(.95,(.012,.009)),(1,(0,0))]); z=-.36-.258*v; fo=1+.03*np.sin(v*46)*(1-v); return np.stack([np.cos(a)*w[...,0]*fo,-.014-.026*ss(v,.1,.5)+.018*ss(v,.68,1)+np.sin(a)*w[...,1]*fo,z],-1)
def p_tail(u,v,P,N): f1,f2,o=cells(P,62,4); e=f2-f1; n1=fbm(P,24,3,1); up=ss(N[...,1],-.3,.3); c=mixc(mixc(hexc('cfc095'),hexc('9f8f64'),ss(e,.18,.04)*.6),mixc(hexc('3b372a'),hexc('a5976e'),ss(e,.2,.05)*.8),up); return c*(.95+.1*n1)[...,None],.0009*ss(e,0,.3)
CO=lambda n:np.linspace(0,1,n+1)
def build(o):
    K=Skin('umigame',int(os.environ.get('DRAFT',1792)),rough=.50,nstr=1.,spec=.75); K.patch('top',(0,0,.62,.62),shellt,p_top,flip=None); K.patch('bot',(.62,0,.38,.50),shellb,p_bot,flip=None); H=K.patch('head',(0,.62,.50,.38),head,p_head,wrap=True); K.patch('fore',(.62,.50,.38,.30),flip(FF),p_flip(FF),wrap=True); K.patch('hind',(.50,.80,.25,.20),flip(HF),p_flip(HF),wrap=True); K.patch('tail',(.75,.80,.12,.20),tail,p_tail,wrap=True)
    L=Lid(H); K.patch('eye',(.87,.80,.06,.06),L.eye,p_eye,wrap=True); K.patch('claw',(.94,.80,.06,.06),claw,p_claw,wrap=True); K.patch('lid',(.87,.87,.13,.13),L.f,p_lid,wrap=True); P=K.P; H.sg=-H.sg if H.n(np.array([.25]),np.array([.6]))[0,1]<0 else H.sg
    for k,w in(('top',1),('bot',-1)): p=P[k]; p.sg*=1 if p.n(np.array([.5]),np.array([.5]))[0,1]*w>0 else -1
    for k in('eye','lid'): p=P[k]; p.sg*=1 if p.n(np.array([.02]),np.array([.8 if k=='eye' else .5]))[0,0]>0 else -1
    K.paint(__file__)
    hv=lambda n:np.linspace(0,1,n+1); LV=dict(near=dict(top=(40,44),bot=(24,24),head=(36,hv(38)),fore=(18,26),hind=(16,16),tail=(12,10),eye=(14,4),lid=(20,[0,.3,.6,.8,.92,1]),claw=(6,3)),mid=dict(top=(20,22),bot=(12,10),head=(16,hv(15)),fore=(10,11),hind=(8,7),tail=(6,4),eye=(6,2),lid=(8,[0,.5,1]),claw=None),far=dict(top=(8,8),bot=(4,4),head=(6,[.12,.4,.6,.85,1]),fore=(4,5),hind=(4,3),tail=(4,1),eye=None,lid=None,claw=None),shadow=dict(top=(6,6),bot=(4,4),head=(5,[.12,.5,.8,1]),fore=(4,3),hind=(4,2),tail=(4,1),eye=None,lid=None,claw=None))
    for lod,Q in LV.items():
        sh=lod=='shadow'; o.shape('whole',lod); q=lambda k,f=None:P[k] if not sh else Patch(K,k,P[k].r,f or (lambda u,v,g=P[k].f:g(u,v)),None,wrap=P[k].wrap,flip=P[k].sg)
        for k in('top','bot'): p=q(k,(lambda u,v,g=P[k].f:g(u,v)*[.97,.94,.97]) if sh else None); n,m=Q[k]; p.mesh(CO(n),CO(m))
        n,vs=Q['head']; q('head').mesh(CO(n),vs,poles=(False,True))
        if Q['tail']: P['tail'].mesh(CO(Q['tail'][0]),CO(Q['tail'][1]),poles=(False,True))
        for sg in(1,-1):
            o.shape('whole',lod); m=sg<0
            if Q['eye']: P['eye'].mesh(CO(Q['eye'][0]),CO(Q['eye'][1]),mirror=m,poles=(False,True),name=f'eye{sg}'); P['lid'].mesh(CO(Q['lid'][0]),Q['lid'][1],mirror=m,name=f'lid{sg}')
            o.shape('whole',lod,part='fr' if sg>0 else 'fl'); n,k=Q['fore']; q('fore').mesh(CO(n),CO(k),mirror=m,poles=(False,True),name=f'fore{sg}')
            if Q['claw']: P['claw'].mesh(CO(Q['claw'][0]),CO(Q['claw'][1]),mirror=m,poles=(False,True),name=f'claw{sg}')
            o.shape('whole',lod,part='br' if sg>0 else 'bl'); n,k=Q['hind']; q('hind').mesh(CO(n),CO(k),mirror=m,poles=(False,True),name=f'hind{sg}')
