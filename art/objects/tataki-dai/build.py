# The beating board: a thick weathered plank, its middle worn pale and bruised, split at one end, wisps of fibre left on it. The rack: a pole laid in two forked sticks and tied down with coir cord.
from helpers import *
GREY=np.array([.66,.59,.50]); STICK=np.array([.74,.66,.55]); BARK=np.array([.36,.27,.20])
def board(lod):
    near=lod=='near'
    if lod in('far','shadow'):
        z0,z1=-.0075,.064; k=.985; v=np.array([[sx*.3*k,sy*.14*k,z] for z in(z0,z1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]); F=[[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]; b=Bag()
        for f in F: p=v[f]; n=np.cross(p[1]-p[0],p[3]-p[0]); b.add(p,[[0,1,2,3]],np.column_stack([p[:,0]*1.2,p[:,1]*1.2+p[:,2]]),np.tile(GREY*(1. if n[2]>1e-6 else .7),(4,1)),np.tile(unit(n),(4,1)))
        b.out('board_'+lod,'drift',smooth=180); return
    nx=25 if near else 5; q=rrect(.28,.0745,.013,2 if near else 1); 
    # more points across the top, where the wear is
    if near:
        top=q[:,1]>.0372; lo=q[~top]; ys=np.linspace(-.118,.118,9); q=np.vstack([q[(q[:,1]>-.030)&(q[:,0]>0)&(q[:,1]<.0372)],np.column_stack([np.interp([0,1,2],[0,2],[0,0])*0+[.140,.136,.127],[.0243,.0335,.0372]]),np.column_stack([ys[::-1],np.full(9,.03725)]),np.column_stack([[-.127,-.136,-.140],[.0372,.0335,.0243]]),np.column_stack([[-.140,-.136,-.127],[-.0243,-.0335,-.0372]]),np.column_stack([[.127,.136,.140],[-.0372,-.0335,-.0243]])]); a=np.unique(q.round(6),axis=0,return_index=True)[1]; q=q[np.sort(a)]
        t=np.arctan2(q[:,1]/.0372,q[:,0]/.14); q=q[np.argsort(t)]
    X=np.linspace(-.3,.3,nx); 
    if near: X=np.sort(np.concatenate([X[1:-1],[-.3,-.294,.294,.3]]))
    P=[];C=[]
    for i,x in enumerate(X):
        e=.300-abs(x); s=1-(.030 if e<.001 else 0); r=q*[s,1-(.10 if e<.001 else 0)]; wy=1+.018*nz(x*5,1.)+.010*nz(x*17,4.); y=r[:,0]*np.where(np.abs(r[:,0])>.1,wy,1); z=r[:,1]+.0297; T=r[:,1]>.030
        z=z-np.where(T,.0080*(np.abs(y)/.14)**3+.0035*(abs(x)/.3)**4,0)
        w=np.exp(-((x-.02)/.15)**2-(y/.075)**2)*T   # where the husks are beaten
        if near: d=np.array([mn.cell(Vector((x*30,b*34,1))) if False else nz(x*42,b*46,2) for b in y]); z=z-w*(.0024+.0030*np.clip(d,0,1))-T*.0007*(1+np.array([nz(x*9,b*60,5) for b in y]))
        st_=np.exp(-((x-.02)/.24)**2-(y/.12)**2)*T*np.clip(.55+1.1*np.array([nz(x*11,b*16,6) for b in y]),0,1)
        P.append(np.column_stack([np.full(len(q),x+(.004*nz(3.,1.) if e<.001 else 0)*0),y,z])); g=np.array([nz(x*4,b*22,3)+.6*nz(x*13,b*60,8) for b in y]); base=(1+.24*g)*np.interp(z,[-.0075,.010,.045],[.42,.62,1.])
        dents=1-.62*w*np.clip(np.array([nz(x*42,b*46,2) for b in y])*2.2-.2,0,1) if near else 1; C.append((base*dents)[:,None]*((GREY*(1-w[:,None])+w[:,None]*np.array([1.10,.93,.74]))*(1-st_[:,None]*np.array([.40,.45,.48])))*(1.12 if e<.001 else 1))
    P,C=np.array(P),np.array(C); r_,n=P.shape[:2]; v=P.reshape(-1,3); i,j=np.meshgrid(np.arange(r_-1),np.arange(n),indexing='ij'); f=np.stack([i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n],-1).reshape(-1,4); m=v[f[(r_//2)*n+n//4]].mean(0)-[0,0,.03]; w=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,3]]-v[f[:,0]]); o=v[f].mean(1)-[0,0,.03]; o[:,0]=0; f=f if (w*o).sum()>0 else f[:,::-1]
    # the picture goes round the edge without a break: along x, and by the way round the section
    per=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P[r_//2],axis=0),axis=1))]); b=Bag(); V2=[];U2=[];C2=[]
    vv=np.concatenate([P,P[:,:1]],1); cc=np.concatenate([C,C[:,:1]],1); pr=np.append(per,per[-1]+np.linalg.norm(P[r_//2][0]-P[r_//2][-1])); n1=n+1; g=(i*n1+j).ravel(); f2=np.stack([g,g+n1,g+n1+1,g+1],1); w=np.cross(vv.reshape(-1,3)[f2[:,1]]-vv.reshape(-1,3)[f2[:,0]],vv.reshape(-1,3)[f2[:,3]]-vv.reshape(-1,3)[f2[:,0]]); o=vv.reshape(-1,3)[f2].mean(1)-[0,0,.03]; o[:,0]=0; f2=f2 if (w*o).sum()>0 else f2[:,::-1]
    uv=np.stack([vv[...,0]*1.1+.3,np.tile(pr*1.5,(r_,1))],-1); add('board_'+lod,vv.reshape(-1,3),f2,'drift',uv=uv.reshape(-1,2),col=cc.reshape(-1,3),smooth=48 if near else 50)
    eb=Bag()
    for k,s in((0,-1),(r_-1,1)):
        R=P[k]; cen=np.array([[R[0,0],0,.028]]); V_=np.vstack([R,cen]); F=np.array([[a,(a+1)%n,n] for a in range(n)]); w=np.cross(V_[F[:,1]]-V_[F[:,0]],V_[F[:,2]]-V_[F[:,0]]).sum(0); eb.add(V_,F if w[0]*s>0 else F[:,::-1],np.column_stack([V_[:,1]*1.7+.52,V_[:,2]*1.7+.93]),np.tile([.36,.50,.74],(n+1,1))*np.interp(V_[:,2],[-.007,.03],[.5,1])[:,None],np.tile([float(s),0,0],(n+1,1)))
    if near: # splits run in from the ends, following the grain
        for x0,y0,l,w0 in((.3,.031,.17,.0034),(.3,-.062,.085,.0022),(-.3,-.022,.10,.0026)):
            s=1 if x0>0 else -1; u=np.linspace(0,1,7); x=x0-s*l*u; y=y0+.006*np.sin(u*4+y0*50); k=w0*(1-u)**.7*.5+.00005; top_=lambda x,y: np.array([.0671-.0080*(abs(b)/.14)**3-.0035*(abs(a)/.3)**4+.0004 for a,b in zip(x,y)]); V_=np.concatenate([np.column_stack([x,y-k,top_(x,y)]),np.column_stack([x,y+k,top_(x,y)])]); V_[0,2]-=.0012; V_[7,2]-=.0012; a=np.arange(6); F=np.stack([a,a+7,a+8,a+1],1); w=np.cross(V_[F[0,1]]-V_[F[0,0]],V_[F[0,3]]-V_[F[0,0]]); eb.add(V_,F if w[2]>0 else F[:,::-1],np.full((14,2),.5),np.tile([.10,.085,.07],(14,1)),np.tile([0,0,1.],(14,1)))
            V_=np.array([[x0+s*.0006,y0-w0*.5,.0655],[x0+s*.0006,y0+w0*.5,.0655],[x0+s*.0006,y0+.002,.014]]); w=np.cross(V_[1]-V_[0],V_[2]-V_[0]); eb.add(V_,[[0,1,2]] if w[0]*s>0 else [[0,2,1]],np.full((3,2),.5),np.tile([.12,.10,.08],(3,1)),np.tile([float(s),0,0],(3,1)))
    eb.out('board_end_'+lod,'end',smooth=180)
    if near:
        rng=np.random.default_rng(4); h=Bag()
        for k in range(26):
            a=rng.normal(0,.5); L=rng.uniform(.02,.07); c=np.array([rng.normal(.02,.10),rng.normal(0,.055)]); d=np.array([math.cos(a),math.sin(a)]); u=np.linspace(-.5,.5,4); p=c+d*u[:,None]*L+np.array([-d[1],d[0]])*(np.sin(u*5+k)*.006)[:,None]; p=np.clip(p,[-.28,-.125],[.28,.125]); z=.0672-.0080*(np.abs(p[:,1])/.14)**3-.0035*(np.abs(p[:,0])/.3)**4+.0004+.0035*np.abs(u)*rng.random(); sd=np.array([-d[1],d[0],0])*rng.uniform(.0005,.0010); C_=np.column_stack([p,z]); V_=np.concatenate([C_-sd,C_+sd]); q_=np.arange(3); F=np.stack([q_,q_+4,q_+5,q_+1],1); w=np.cross(V_[F[0,1]]-V_[F[0,0]],V_[F[0,3]]-V_[F[0,0]]); h.add(V_,F if w[2]>0 else F[:,::-1],np.column_stack([np.repeat([.1,.13],4),np.tile(u,2)]),np.tile(np.array([1.04,1.32,1.78])*rng.uniform(.6,1.2),(8,1)),np.tile([0,0,1.],(8,1)))
        h.out('board_fibre','husk',smooth=180)
def stick(b,eb,P,r,n,seg,seed,lod,cap0=True,cap1=True,knots=()):
    """a branch with its bark off: swellings, knots, a cut face at an end"""
    P=np.asarray(P,float); r=[r]*len(P) if np.isscalar(r) else r; near=lod=='near'

    def dsp2(th,s,R,p):
        k,d=.07*nz(math.cos(th)*1.3+seed,math.sin(th)*1.3,s*9)+.035*nz(math.cos(th)*3,math.sin(th)*3+seed,s*24),1+.30*nz(math.cos(th)*2,math.sin(th)*2+seed,s*4)
        for s0,a0 in knots: g=math.exp(-((s-s0)/.016)**2-((math.cos(th)-math.cos(a0))**2+(math.sin(th)-math.sin(a0))**2)/.5); k+=.30*g; d*=1-.45*g
        return k*R,d
    v,f,uv,c=tube(P,r,n,seg,uvs=(.10,.5),disp=dsp2 if near else None); g=np.interp(v[:,2],[-.02,.05,.20],[.50,.74,1.])[:,None]; b.add(v,f,uv[:,::-1]*[1,.6],c*g*(STICK+(BARK-STICK)*BK(v,seed)[:,None]))
    R=v.reshape(n,seg+1,3)
    for q,on in((0,cap0),(n-1,cap1)):
        if not on: continue
        ring=R[q][:seg]; cen=ring.mean(0); ax=unit(cen-R[1 if q==0 else n-2][:seg].mean(0)); V_=np.vstack([ring,cen+ax*.001]); F=np.array([[a,(a+1)%seg,seg] for a in range(seg)]); w=np.cross(V_[1]-V_[0],V_[seg]-V_[0]); t=np.linspace(0,2*np.pi,seg,endpoint=False); eb.add(V_,F if np.dot(w,ax)>0 else F[:,::-1],np.vstack([np.stack([np.cos(t),np.sin(t)],1)*.16+.5,[.5,.5]]),np.tile([.44,.60,.86],(seg+1,1)),np.tile(ax,(seg+1,1)))
def BK(v,seed):
    """where the bark is still on, 0 to 1"""
    return np.clip(np.array([nz(p[0]*26+seed,p[1]*26,p[2]*7+p[0]*3) for p in v])*3.2-.25,0,1)*.85
def rack(lod):
    near=lod=='near'; b,eb,ro=Bag(),Bag(),Bag()
    N=dict(near=(12,8,4,6,16,8),mid=(5,5,3,4,5,6),far=(2,3,2,3,2,4),shadow=(2,3,2,3,2,3))[lod]
    for k,sx in enumerate((-1,1)):
        x=sx*.52; w=lambda z: .007*math.sin(z*7+k*2)+.004*math.sin(z*17+k)
        post=[(x+sx*.012+w(-.08),.004,-.080),(x+sx*.008+w(0),.002,0),(x+w(.22)*1.2,-.005*(1-2*k),.22),(x-sx*.004+w(.46),.004*(1-2*k),.46),(x+w(.66)*.6,0,.66),(x,0,.788)] if lod in('near','mid') else [(x+sx*.010,0,-.08),(x,0,.80)]
        stick(b,eb,post,[.010,.0245,.0225,.0215,.0205,.0125] if len(post)>2 else [.024,.020],N[0],N[1],k*3+1,lod,cap0=False,cap1=False,knots=((.34,.8+k),(.60,3.5-k)))
        for s in(-1,1):
            T=[(x,s*.0035,.735),(x,s*.0170,.806),(x+s*.004,s*.0290,.848),(x+s*.007,s*.0300,.905-(.012 if s>0 else 0))]
            if lod=='shadow': d=.010; V_=np.array([(x-d,0,.79),(x+d,0,.79),(x,s*.030,.90)]); b.add(V_,[[0,1,2] if s>0 else [0,2,1]],np.zeros((3,2)),np.ones((3,3))); continue
            stick(b,eb,T if lod!='far' else [T[0],T[3]],[.0158,.0142,.0114,.0098] if lod!='far' else [.015,.010],N[2],N[3],k*3+1,lod,cap0=False,cap1=lod in('near','mid'))
        if near: # tied down: over the pole on one side of the fork, round the stick below on the other, and back
            r=.0034; t=np.linspace(0,4*math.pi,15); m=1 if k else -1; X_=[(-.0245*math.cos(q),-.0240*math.sin(q),.744+.0068*q/math.pi/2) for q in t]
            X_+=[(-.013,-.0260,.768),(.004,-.0365,.806),(.021,-.0300,.836),(.0280,-.0185,.861),(.0280,0,.8712),(.0280,.0185,.861),(.021,.0300,.836),(.004,.0365,.806),(-.013,.0265,.772),(-.0245,0,.765),(-.010,-.0245,.764),(.010,-.0290,.777),(-.004,-.0395,.812),(-.022,-.0300,.838),(-.0285,-.0185,.862),(-.0285,0,.8722),(-.0285,.0185,.862),(-.022,.0300,.838),(-.004,.0395,.812),(.013,.0270,.774),(.0245,0,.762),(.013,-.0250,.752),(.006,-.0285,.735),(.009,-.0275,.708),(.006,-.0270,.684)]
            L=[(x+m*q[0],q[1],q[2]) for q in X_]; n=56; v,f,uv,c=tube(L,[r]*len(L),n,3); s=np.linspace(0,.95/(r*7),n); ro.add(v,f,np.stack([np.tile(np.linspace(0,1,4),n),np.repeat(s,4)],1),c*np.array([.60,.68,.82]))
        elif lod=='mid':
            v,f,uv,c=tube([(x,0,.752),(x,0,.786)],[.0265,.0265],2,6); ro.add(v,f,uv,c*np.array([.60,.68,.82]))
            for a in(-.030,.030): v,f,uv,c=tube([(x+a-.006,0,.85),(x+a+.006,0,.85)],[.0225,.0225],2,6); ro.add(v,f,uv,c*np.array([.60,.68,.82]))
    # the pole: its middle line stays at .85
    pole=[(-.6,0,.8525),(-.3,.003,.8495),(0,-.002,.8500),(.3,.002,.8492),(.6,-.001,.8515)] if near or lod=='mid' else [(-.6,0,.85),(.6,0,.85)]
    stick(b,eb,pole,[.0180,.0178,.0172,.0165,.0158] if len(pole)>2 else [.018,.016],N[4],N[5],9,lod,cap0=lod!='shadow',cap1=lod!='shadow',knots=((.37,1.2),(.86,2.4)))
    b.out('rack_'+lod,'drift',smooth=180); eb.out('rack_end_'+lod,'end',smooth=180); ro.out('rack_cord_'+lod,'rope',smooth=180)
def build(o):
    for lod in('near','mid','far','shadow'): o.shape('board',lod); board(lod); o.shape('rack',lod); rack(lod)
