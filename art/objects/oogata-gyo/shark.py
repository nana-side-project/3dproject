# Blacktip reef shark, lofted from today's own sections (sharkGeometry('reef')): underslung crescent mouth cut where the island's shader opens it, five gill slits, fins with a round leading and a thin trailing edge.
from bigkinds import *
SEC=[[0,.006,.007,-.004],[.006,.0135,.017,-.0045],[.025,.0225,.028,-.006],[.07,.035,.0405,-.004],[.13,.0505,.0535,0],[.22,.061,.0615,.002],[.32,.0635,.0595,.003],[.45,.054,.046,.003],[.55,.042,.033,.003],[.64,.028,.021,.003],[.7,.018,.0135,.004],[.745,.0125,.009,.006],[.762,.0115,.004,.007]]
KS=dict(end=.762,full=1.,wide=.82/1.82,body=[[s,yc+h,yc-.82*h,w] for s,h,w,yc in SEC],mouth=dict(s=.02,y=-.2),gill=.20,gillbow=.03,
 eye=dict(s=.1016,y=.0205,r=.0074,iris=(.27,.27,.19),pupil=.46,slit=2.1,rim=(.05,.05,.05),bulge=.50),
 tail=dict(keys=[[-1,.898,-.0695],[-.86,.8945,-.062],[-.55,.876,-.028],[-.15,.862,.004],[.12,.880,.026],[.45,.912,.062],[.66,.940,.092],[.76,.948,.103],[.88,.971,.121],[1,.985,.1395]],n=25,rays=20,thick=.0062,sink=.020))
KS['tail']['curve']=0.
K['blacktip']=KS
SC=lambda x:.0609+5.47*np.minimum(np.abs(x),.058)**2      # the gape's crescent (x as the island measures it): where today's shader lets the jaw hang
def sbody(f,m,uvb,C):
    R,Kc=C['rings'],C['cols']; e=f.end; q=np.linspace(0,1,R+1); s=e*q**1.40; T=np.linspace(-np.pi/2,np.pi/2,Kc+1); s2=np.repeat(s[:,None],Kc+1,1); ts=np.repeat(T[None],R+1,0)
    if C['cav']:
        a=int(np.argmin(abs(s-.066))); s[a]=.066; b=a+1; x=f.sect(np.full(Kc+1,.070),T)[1]*fl.L; un=S(-.05,-.35,np.sin(T)); sa=SC(x); 
        for k in range(Kc+1): ta=s[a]*(1-un[k])+sa[k]*un[k]; tb=s[b]*(1-un[k])+(sa[k]+.0050)*un[k]; s2[:,k]=np.interp(s,[0,s[a],s[b],.20,e],[0,ta,tb,.20,e])
    y,x=f.sect(s2,ts); u,v=f.aru(s2,ts)
    if C['cav']: # brow, gill flaps, the lip behind the gape
        x=x*(1+.05*np.exp(-((s2-.098)/.022)**2-((ts-.95)/.22)**2)); y=y-.0025*un[None]*np.exp(-((s2-sa[None]-.012)/.008)**2)
    n=len(s2); w=2*Kc; P=[];UV=[]
    for i in range(n): row=[(x[i,k],y[i,k],s2[i,k],u[i,k],v[i,k]) for k in range(Kc+1)]; P+=row+[(-r[0],)+r[1:] for r in row[Kc-1:0:-1]]
    P=np.array(P); F=[]
    for i in range(n-1):
        for k in range(w): p,q_=i*w+k,i*w+(k+1)%w; F+=[(p,p+w,q_),(q_,p+w,q_+w)] if (i+k)%2 else [(p,p+w,q_+w),(p,q_+w,q_)]
    X=np.vstack([P[:,:3],[[0,P[:w,1].mean(),-.0035+.0035],[0,P[-w:,1].mean(),e+.002]]]); UV=np.vstack([P[:,3:],[[0,0]],[P[-1,3:]]]); X[len(P),2]=0; F+=[((k+1)%w,len(P),k) for k in range(w)]+[(len(P)-w+k,len(P)+1,len(P)-w+(k+1)%w) for k in range(w)]
    F=np.array(F); W=isl(X); nr=normals(W,F)
    if (nr*(W-W.mean(0))).sum()<0: F=F[:,::-1]; nr=-nr
    m.add(W,nr,uvb('body',UV),F,0,np.zeros((len(X),2)))
def foil(m,uvb,name,LE,TE,lay,side,nc,ns,thick,fin=2,under=None):
    """a fin with a section like a wing's: rounded in front, thin behind. LE, TE: [t, a, b] outlines from root to tip in the fin's own plane; lay: plane -> x, y, s"""
    LE,TE=np.array(LE,float),np.array(TE,float); g,h=pchip(LE[:,0],LE[:,1:]),pchip(TE[:,0],TE[:,1:]); t=np.linspace(0,1,ns+1)**.92; c=(1-np.cos(np.linspace(0,1,nc+1)*np.pi*.92))/(1-np.cos(np.pi*.92)); a,b=g(t)[:,None],h(t)[:,None]; Q=a*(1-c[None,:,None])+b*c[None,:,None]
    th=thick*np.sqrt(np.clip(c*2.6,0,1))*np.clip((1-c)*1.35,0,1)**.8; th=th[None]*(1-.72*t[:,None])*(1-t[:,None]**8); P0=lay(Q.reshape(-1,2)); F=[]
    for i in range(ns):
        for j in range(nc): p=i*(nc+1)+j; F+=[(p,p+1,p+nc+2),(p,p+nc+2,p+nc+1)]
    F=np.array(F); W=isl(P0); nr=normals(W,F); sd=np.asarray(side,float)*[1,1,-1]
    if (nr@sd).sum()<0: nr=-nr; F=F[:,::-1]
    B=np.stack([np.repeat(c[None],ns+1,0),np.repeat(t[:,None],nc+1,1)],-1).reshape(-1,2)
    if hasattr(uvb,'tri'): uvb.tri(name,Q.reshape(-1,2),F,B)
    uv=uvb(name,Q.reshape(-1,2)); uv2=uv
    if under:
        if hasattr(uvb,'tri'): uvb.tri(under,Q.reshape(-1,2),F,B)
        uv2=uvb(under,Q.reshape(-1,2))
    ld=unit(lay(a[:,0])-lay(b[:,0]))[:,None]*[1,1,-1]; ed=(np.exp(-c/.10)[None,:,None]*ld*1.1).reshape(-1,3)
    for sg in (1,-1): m.add(W+nr*sg*(th.ravel()*fl.L)[:,None],unit(nr*sg+ed),uv if sg>0 else uv2,F if sg>0 else F[:,::-1],fin,np.zeros((len(W),2)))
def growshark(f,uvb,lv,C=None):
    C=C or BIG[lv]; m=Mesh(); sbody(f,m,uvb,C); eye(f,m,uvb,C); hi=C['fc']==1; q=(9,9) if hi else (4,4) if C['fc']>.4 else (1,2)
    tp=lambda s:f.at(np.clip(s,0,f.end))[0]; bt=lambda s:f.at(np.clip(s,0,f.end))[1]; up=lambda Q:np.column_stack([Q[:,0]*0,tp(Q[:,0])*0+np.interp(Q[:,0],[.28,.36,.45,.60,.72],[float(tp(z)) for z in (.28,.36,.45,.60,.72)])+Q[:,1]-.004,Q[:,0]]); dn=lambda Q:np.column_stack([Q[:,0]*0,np.interp(Q[:,0],[.45,.55,.63,.70],[float(bt(z)) for z in (.45,.55,.63,.70)])-Q[:,1]+.003,Q[:,0]])
    foil(m,uvb,'dorsal0',[[0,.298,-.004],[.3,.326,.031],[.62,.366,.066],[.88,.415,.0885],[1,.444,.0915]],[[0,.428,-.004],[.10,.449,.0035],[.22,.437,.014],[.45,.4315,.038],[.75,.436,.069],[1,.4465,.0905]],up,(1,0,0),*q,.0068)
    foil(m,uvb,'dorsal1',[[0,.636,-.004],[.6,.660,.019],[1,.680,.0235]],[[0,.688,-.003],[.18,.7035,.003],[.45,.690,.008],[1,.6825,.0225]],up,(1,0,0),*((5,4) if hi else (2,2) if C['fc']>.4 else (1,1)),.0034)
    foil(m,uvb,'anal0',[[0,.628,-.004],[.6,.652,.018],[1,.675,.0235]],[[0,.680,-.003],[.18,.696,.003],[.45,.683,.008],[1,.677,.0225]],dn,(1,0,0),*((5,4) if hi else (2,2) if C['fc']>.4 else (1,1)),.0034)
    tail(f,m,uvb,f.k['tail'],dict(C,rows=C['rows']))
    h,w,yc=.0585,.0605,.0015; sp=.17
    for sx in (1,-1):
        lay=lambda Q,sx=sx:np.column_stack([sx*(w*.80+Q[:,1]),yc-h*.45-Q[:,1]*.34-.010*np.sin(np.clip(Q[:,1]/sp,0,1)*np.pi)*-1,Q[:,0]]); LE=[[0,.180,-.012],[.25,.206,.036],[.55,.250,.092],[.82,.312,.146],[1,.356,.1703]]; TE=[[0,.262,-.012],[.10,.281,.012],[.24,.283,.034],[.50,.300,.076],[.78,.332,.126],[1,.360,.1700]]
        foil(m,uvb,'pect',LE,TE,lay,(0,1,0),*((10,11) if hi else (4,5) if C['fc']>.4 else (1,2)),.0085,3,'pectB')
        h2,w2=.0445,.036; lp=lambda Q,sx=sx:np.column_stack([sx*(w2*.45+Q[:,1]),.003-h2*.74-Q[:,1]*.55,Q[:,0]]); foil(m,uvb,'pelvic',[[0,.498,-.010],[.6,.538,.026],[1,.566,.0355]],[[0,.560,-.010],[.2,.583,.004],[.5,.577,.018],[1,.571,.0345]],lp,(0,1,0),*((5,4) if hi else (2,2) if C['fc']>.4 else (1,1)),.0040)
    r=m.out(); r[0]=r[0]-[0,0,.03]; return r   # (today's shark lies .03 further back than the bony fish)
def blacktip(p):
    s,y=p['s'],p['y']; part=p['part']; G=A3(.455,.435,.395); W=A3(.90,.90,.875); D=A3(.045,.045,.050); n=fbm(s*9+3,y*12,4); m=fbm(s*46,y*60,3)
    if part!='body':
        r,o=(p['ray'],out_(p)) if part!='tail' else (p['ray']/20,out_(p)); wb=.03*(n-.5); c=flat(p,G)*(.90+.18*n)[...,None]; g=.0007*(fbm(s*200,y*90,2)-.5)+.00012*np.sin((r*46+o*5)*2)*S(.55,.95,r)*S(.1,.4,o)
        if part=='tail':
            k=np.maximum(np.maximum(S(.0,.012,-(y+.034)+wb*.3),S(.938,.950,s+.35*(y-.12)+wb*.3)),S(.86,.975,o)*S(-.02,.02,.10-abs(r-.55)*.16)); lo=S(.010,-.03,y)*S(.80,.84,s); c=mix(c,W*.92,lo*.35); c=mix(c,D,np.clip(k,0,1)*.96); c=mix(c,D,S(.94,.99,r)*.55*S(.4,.9,o)); return c,g
        a={'dorsal0':.62,'dorsal1':.55,'anal0':.52,'pect':.80,'pectB':.80,'pelvic':.62}[part]; e=o+.10*(r-.5)*(part=='dorsal0')+wb
        if part=='dorsal0': c=mix(c,W*.93,S(a-.24,a-.05,e)*.80)
        elif part!='dorsal1': c=mix(c,W*.97,.18*S(.3,.8,o) if part=='pect' else .85*S(.0,.3,o))
        c=mix(c,D,S(a,a+.035,e)); 
        if part in('dorsal0','pect','pectB'): c=mix(c,D*2.2,S(.955,.99,r)*S(.25,.5,o)*.5)
        return c,g
    top,bot,_=p['f'].at(s); up=(y-bot)/(top-bot); xi=np.abs(p['x'])*fl.L; c=flat(p,G)*(.88+.16*n+.10*(m-.5))[...,None]; c=mix(c,G*.72,S(.74,1.,up)*.75)
    ln=np.interp(s,[0,.05,.10,.17,.24,.32,.42,.50,.56,.64,.76],[.36,.38,.42,.40,.36,.47,.53,.50,.42,.40,.42])+.05*(n-.5); c=mix(c,W,S(ln+.045,ln-.045,up))
    fb=np.exp(-((up-np.interp(s,[.28,.55],[.56,.64]))/.050)**2)*S(.30,.40,s)*(1-S(.52,.60,s)); c=mix(c,W*.93,fb*.55)                                                                     # the pale band that runs into the flank
    h=.0008*(fbm(s*260,y*120,2)-.5)+.0006*(fbm(s*60,y*60,2)-.5); un=S(.40,.30,up)
    for i in range(5):
        a=.1490+.0125*i; q=(s-a+.10*(y+.004)**2/.03-.010*S(.0,.03,y))/.0014; sp=S(-.030,-.022,y)*(1-S(.012+.001*i,.019+.001*i,y)); g=np.exp(-q**2)*sp; c=mix(c,(.17,.15,.14),g*.88); h-=.0042*g; h+=.0024*np.exp(-((q+3.2)/2.4)**2)*sp; c=c*(1+.05*np.exp(-((q+3.4)/2.0)**2)*sp)[...,None]
    d=s-SC(xi); inm=(1-S(.0575,.0600,xi))*un; te=abs(((np.abs(p['x'])*fl.L*150)%1)-.5)*2
    c=mix(c,(.72,.62,.58),np.exp(-((d-.0025)/.0060)**2)*inm*.5); c=mix(c,(.085,.035,.038),S(-.0006,.0004,d)*(1-S(.0046,.0056,d))*inm); c=mix(c,(.90,.88,.82),S(-.0004,.0002,d)*(1-S(.0010+.0018*te,.0014+.0022*te,d))*inm*(1-S(.050,.054,xi))*.9); h-=.004*np.exp(-((d-.0025)/.0035)**2)*inm
    nx=np.hypot((xi-.031)/.0075,(s-.030-.12*(xi-.031))/.0026); c=mix(c,(.10,.07,.07),np.exp(-nx**2*1.2)*un*.9); h-=.004*np.exp(-nx**2)*un                                              # nostrils under the snout
    er=np.hypot(s-.1016,y-.0205)/.0074; c=c*(1-.32*np.exp(-((er-1.12)/.16)**2))[...,None]; h+=.0016*np.exp(-((er-1.25)/.16)**2); e_,_=eyepaint(dict(ex=(s-.1016)/.0074,ey=(y-.0205)/.0074,r=er),KS['eye']); c=np.where((er<1)[...,None],e_,c)
    ll=np.exp(-((up-np.interp(s,[.2,.76],[.70,.60]))/.008)**2)*S(.2,.24,s); c=c*(1-.07*ll)[...,None]; return np.clip(c,0,1),h
P['blacktip']=blacktip
