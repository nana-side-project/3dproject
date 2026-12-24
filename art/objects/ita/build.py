from helpers import *
# A board fresh from the bench, and one curl of what came off it.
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
    for i,s in((0,-1),(m-1,1)): e=R[i]; cen=e.mean(0)-[0,0,0]; k=len(e); add(f'{name}_end{i}',np.vstack([e,cen]),[(j,(j+1)%k,k)[::s] for j in range(k)],'end',uv=np.column_stack([np.append(e[:,1],cen[1])*1.6+.5,np.append(e[:,2],cen[2])*1.6+.74+s*.06]),col=np.vstack([np.tile(np.asarray(col)*.86,(k,1)),np.asarray(col)[None]*.95]),smooth=30)
    return ob
def curl(n,across):
    t=np.linspace(0,1,n); a=.6+t*2*math.pi*1.45; r=.0046+.0052*t**1.4; x=r*np.cos(a)*1.75+.006*S01(t,.72,1.); z=r*np.sin(a)*.76; P=[];C=[]; tint=np.array(lin('f0cf9a'))
    for j in range(across):
        q=-1+2*j/(across-1); w=.0088*(1-.35*S01(t,.75,1.)-.25*(1-S01(t,0,.12))); P.append(np.stack([x+.0010*q*np.sin(a*1.3),q*w+.0011*np.sin(t*9),z*(1+.10*q)],1)); C.append((.82+.30*t+.10*np.sin(t*31+q*2)-.10*abs(q))[:,None]*tint)
    v=np.concatenate(P); f=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(across-1) for i in range(n-1)]; add('curl',v,np.array(f),'petal',uv=v[:,:2]*20,col=np.concatenate(C),smooth=180)
def plain():
    v,f=loft([z3(np.array([[.07,.03],[-.07,.03],[-.07,-.03],[.07,-.03]]),z) for z in(-.45,.45)]); add('Board_low',v,f,'wood',uv=boxuv(v,f,1.)[:,::-1]*[.62,1.35],col=np.full((8,3),1.),M=Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1))),smooth=30)
def build(o):
    KN=((-.20,.022,.017,0),(.27,-.030,.013,0),(.05,.02,.018,2)); K=dict(live=.012,bow=.0012,r=.0045,seed=2.3,su=.85,sv=1.7,col=(1.06,1.03,1.0))
    o.shape('board','near'); plank('Board',.9,.138,.058,26,6,2,knots=KN,**K)
    o.shape('board','mid'); plank('Board',.9,.138,.058,7,3,2,knots=KN[:1],**K)
    o.shape('board','far'); plain(); o.shape('board','shadow'); plain()
    for l,n,a in(('near',25,3),('mid',13,2),('far',7,2),('shadow',7,2)): o.shape('chip',l); curl(n,a)
    o.fit('board'); o.fit('chip'); tuck(o,'board')
