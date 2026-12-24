from helpers import *
# The sample's bench at the island's size: a stump with its bark and roots, a thick plank worn pale where the work lies.
S01=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def plank(name,L,W,h,nx,top,side,seed=0.,live=.045,bow=0.,knots=(),r=.006,su=.62,sv=1.35,col=(1,1,1),worn=.0,split=0.):
    """a sawn board along x, centred: edges softened, a little uneven, the grain parting round its knots. top: points across a broad face, side: up an edge"""
    X=np.linspace(-1,1,nx); d=np.gradient(X)
    for k in knots: d=d*(1-.62*np.exp(-((X-k[0]/L*2)/.09)**2))
    X=np.concatenate([[0],np.cumsum(d[1:])]); X=X/X[-1]*2-1; X=np.concatenate([[-1,-1+.010/L],X[1:-1]*(1-.03/L),[1-.010/L,1]]); R=[];C=[];U=[]; a,b=W/2,h/2
    t=np.linspace(-1,1,top); q=np.concatenate([np.stack([t*(a-r),np.full(top,b)],1),np.stack([np.full(side,a),np.linspace(1,-1,side)*(b-r)],1),np.stack([-t*(a-r),np.full(top,-b)],1),np.stack([np.full(side,-a),np.linspace(-1,1,side)*(b-r)],1)])
    face=np.repeat([0,1,2,3],[top,side,top,side]); n=len(q)
    for i,x in enumerate(X):
        e=1 if i in(0,len(X)-1) else 0; w=1+live*nz(x*L*3.2+seed,1.)+live*.6*nz(x*L*9,4.+seed); p=q*[w,1]; p[:,0]+=live*.35*nz(x*L*2.3,8.+seed)*W; p=p*(1-e*np.array([r*.8/a,r*.8/b])); xx=x*L/2; p[:,1]+=bow*(x*x-.4)
        rip=np.array([nz(xx*4+seed,y*16,z*20) for y,z in p]); p[:,1]+=.0011*rip*np.where(face%2==0,1,0); p[:,0]+=.0016*rip*np.where(face%2==1,1,0)
        V=np.where(face%2==0,q[:,0],q[:,1]+(face==1)*.31+(face==3)*.67)+(face==2)*.43; tone=1+.09*rip+.10*np.array([nz(xx*2.2+3,y*5+seed,1.) for y in p[:,0]]); dark=np.zeros(n)
        for kx,ky,kr,f in knots:
            on=(face==f); dx,dy=xx-kx,q[:,0]-ky; g=np.exp(-((dx/2.1)**2+dy**2)/kr**2)*on; V=V-dy*.62*g; dark=np.maximum(dark,S01(np.exp(-((dx/1.25)**2+dy**2)/(kr*.42)**2),.25,.9)*on)
        ends=S01(abs(xx),L/2-.05,L/2); tone*=1-.13*ends; wn=worn*math.exp(-(xx/(L*.33))**2)*(face==0)*np.exp(-(q[:,0]/(a*.75))**2); tone=tone*(1+wn)
        c=tone[:,None]*np.asarray(col); c=c*(1-dark[:,None])+np.array([.30,.19,.13])*dark[:,None]; edge=(np.abs(np.abs(q[:,0])-(a-r))<1e-6)|(np.abs(np.abs(q[:,1])-(b-r))<1e-6); c=c*(1+.12*edge)[:,None]
        R.append(np.column_stack([np.full(n,xx),p])); C.append(c); U.append(np.stack([np.full(n,xx*su+.37+seed),V*sv+seed*.7],1))
    v=np.concatenate(R); m=len(R); f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)]; uv=np.concatenate(U); lo=[]
    for z in f:   # where a face turns the corner its picture may not jump
        w=uv[list(z)].copy()
        if np.ptp(w[:,1])>.2*sv: j=z[0]%n; k=j if face[j]%2==0 else (j+1)%n; w[:,1]=np.where(np.array([y%n==k for y in z]),w[:,1],w[[y%n==k for y in z],1].mean()+(1 if j==k else -1)*r*sv)
        lo.append(w)
    ob=add(name,v,f[::1],'wood',uv=np.concatenate(lo),col=np.concatenate(C),smooth=50)
    for i,s in((0,-1),(m-1,1)): e=R[i]; cen=e.mean(0)-[0,0,0]; k=len(e); add(f'{name}_end{i}',np.vstack([e,cen]),[(j,(j+1)%k,k)[::s] for j in range(k)],'end',uv=np.column_stack([np.append(e[:,1],cen[1])*2.2+.5,np.append(e[:,2],cen[2])*2.2+.94]),col=np.vstack([np.tile(np.asarray(col)*.86,(k,1)),np.asarray(col)[None]*.95]),smooth=30)
    return ob
def stump(n,seg,fine=True):
    H=.444; P=[(0,0,-.005),(0,0,H*.33),(.003,0,H*.68),(.004,0,H)]; caps=[(V(0,0,-.1),V(0,0,H+.3),.212,.200)]
    for i,a in enumerate(np.linspace(0,2*math.pi,7)[:-1]+[.35,.55,.2,.5,.3,.6]): w=(1.,.8,1.1,.75,1.,.9)[i]; caps.append((V(math.cos(a)*.10,math.sin(a)*.10,.17*w),V(math.cos(a)*.215,math.sin(a)*.215,-.03),.078,.052*w))
    v,f,uv,c=tube(P,[.23,.21,.204,.196],n,seg,caps,.035,bark_disp(.020 if fine else .012,2.6),uvs=(.55*2,.55)); v=v.reshape(n,seg+1,3); v[...,2]=np.minimum(v[...,2],H-.003*(n-1-np.arange(n))[:,None]); v[-1,:,2]=H; v[0,:,2]=-.005; v=v.reshape(-1,3); b=Bag(); b.add(v,f,uv,c); b.out('Stump','bark',smooth=180)
    foot=v.reshape(n,seg+1,3)[0][:seg]; add('Stump_foot',np.vstack([foot,foot.mean(0)]),[((i+1)%seg,i,seg) for i in range(seg)],'bark',uv=np.vstack([foot[:,:2],[0,0]])*1.5,col=np.full((seg+1,3),.5),smooth=60)   # closed below
    ring=v.reshape(n,seg+1,3)[-1][:seg]; cen=ring.mean(0); add('Stump_top',np.vstack([ring,cen]),[(i,(i+1)%seg,seg) for i in range(seg)],'end',uv=np.vstack([(ring-cen)[:,:2]/.42+.5,[.5,.5]]),smooth=60)
def low(seg):
    v,f,c=lathe([(.262,-.005,.36),(.232,.10,.56),(.212,.446,.62)],seg); t=np.arctan2(v[:,1],v[:,0]); add('Stump_low',v,f,'bark',uv=np.stack([t/6.283*2,v[:,2]*1.6],1),col=c,smooth=180); v,f=loft([z3(np.array([[.15,.025],[-.15,.025],[-.15,-.025],[.15,-.025]]),z) for z in(-.55,.55)]); add('Plank_low',v,f,'wood',uv=boxuv(v,f,1.)[:,::-1]*[.62,1.35],M=MT((0,0,.47))@Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1))),smooth=30)
def build(o):
    KN=((-.31,.055,.026,0),(.17,-.075,.020,0),(.36,.04,.022,2))
    o.shape('whole','near'); stump(26,58); near=[plank('Plank',1.1,.29,.05,34,8,3,live=.05,knots=KN,worn=.22)]
    o.shape('whole','mid'); stump(10,24,False); plank('Plank',1.1,.29,.05,14,4,2,live=.05,knots=KN[:2],worn=.22)
    o.shape('whole','far'); low(9); o.shape('whole','shadow'); low(8)
    for ob in bpy.data.objects:
        if ob.name.startswith('Plank') and 'low' not in ob.name: ob.matrix_world=MT((0,0,.47))
    o.fit('whole'); tuck(o,'whole')
