# Split bamboo, cheap culms and boards for the walls, the floor and the table.
from wood import *
def strip(name,P,n,w,th,m,col,M=None,flat=False,sm=60):
    """a split strip along P: flat underneath, humped outside (n: which way the skin looks). flat: two faces only, for far away"""
    P=np.asarray(P,float); n=unit(np.asarray(n,float)); k=len(P); t=unit(np.gradient(P,axis=0)); s=unit(np.cross(t,n)); nn=np.cross(s,t); w=np.broadcast_to(w,(k,))[:,None]; L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); col=np.broadcast_to(col,(k,3)); u0=(P[0].sum()*3.7)%1
    if flat:
        vs=np.concatenate([P-s*w/2+nn*th/2,P+s*w/2+nn*th/2]); q=np.arange(k-1); f=np.stack([q,q+k,q+k+1,q+1],1); uv=np.concatenate([np.stack([np.full(k,u0+x),L/.6],1) for x in(0,.12)]); c=np.tile(col,(2,1)); vb=vs-np.tile(nn,(2,1))*min(th,.0003)   # nearly touching: a wider gap would be open at the sides
        return add(name,np.concatenate([vs,vb]),np.concatenate([f,f[:,::-1]+2*k]),m,uv=np.concatenate([uv,uv]),col=np.concatenate([c,c*.8]),M=M,smooth=sm)
    A=[P-s*w/2-nn*th*.35,P+nn*th*.65,P+s*w/2-nn*th*.35]; vs=np.concatenate(A+[A[2],A[0]]); q=np.arange(k-1); f=[]
    for a,b in((0,1),(1,2),(3,4)): f.append(np.stack([a*k+q,a*k+q+1,b*k+q+1,b*k+q],1))
    f=np.concatenate(f); fn=np.cross(vs[f[0][1]]-vs[f[0][0]],vs[f[0][2]]-vs[f[0][0]]); f=f if fn@(nn[0]*1-s[0]*.3)>0 else f[:,::-1]; ends=np.array([[0,2*k,k],[k-1,2*k-1,3*k-1]]); ex=np.cross(vs[ends[0][1]]-vs[ends[0][0]],vs[ends[0][2]]-vs[ends[0][0]]); ends=ends if ex@t[0]<0 else ends[:,::-1]
    uv=np.concatenate([np.stack([np.full(k,u0+x),L/.6],1) for x in(0,.07,.14,.3,.44)]); c=np.concatenate([col*.9,col*1.08,col*.9,col*.8,col*.8]); f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]],ends]); return add(name,vs,f,m,uv=uv,col=c,M=M,smooth=sm)
def cane_pole(name,a,b,r,seg,col,seed,nodes=3,hollow=True,taper=.9,m='bamboo',bend=.004,M=None,fine=True,sides=0.):
    """a culm for few triangles: swollen nodes, a dark hollow end"""
    a,b=np.asarray(a,float),np.asarray(b,float); L=np.linalg.norm(b-a); F=np.array(frame(a,b-a))[:3,:3]; rng=np.random.default_rng(seed); z=[0];k=[1.];sh=[.85]
    for i in range(nodes):
        q=L*(i+.5+rng.uniform(-.22,.22))/nodes
        for dz,kk,s in(((-.012,.97,.95),(0,1.06,1.18),(.007,.98,.62)) if fine else ((-.007,1.0,1.0),(.001,1.055,.74),(.012,1.0,.97))): z.append(q+dz);k.append(kk);sh.append(s)
    z.append(L);k.append(1.);sh.append(.85); z,k,sh=map(np.array,(z,k,sh)); n=len(z); t=np.arange(seg+1)/seg*2*np.pi; C=np.stack([np.cos(t),np.sin(t)],1); R=r*k*(1-(1-taper)*z/L); bd=np.stack([np.sin(z/L*np.pi)*bend*rng.uniform(-1,1),np.sin(z/L*np.pi)*bend*rng.uniform(-1,1)],1)
    vs=np.concatenate([np.column_stack([C*q+e,np.full(seg+1,h)]) for q,h,e in zip(R,z,bd)]); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); bg=Bag(); uv=np.stack([np.tile(t/(2*np.pi),n)+rng.random(),np.repeat(z/.8+rng.random(),seg+1)],1); bg.add(vs@F.T+a,np.stack([g,g+1,g+seg+2,g+seg+1],1),uv,np.repeat(sh,seg+1)[:,None]*np.asarray(col)*(1-sides*(1-np.clip(np.tile(C@F[:,:2].T[:,2],n)*1.15,0,1)))[:,None])   # sides: darker where its neighbour lies against it
    for s,h,R0 in((-1,0,R[0]),(1,L,R[-1])):
        rn=[(R0,h),(R0*.72,h)] if hollow else [(R0,h)]; w=np.concatenate([np.column_stack([C[:seg]*q,np.full(seg,hh)]) for q,hh in rn]+[[[0,0,h-s*r*1.2 if hollow else h]]]); f=[]; c0=len(w)-1
        for q in range(len(rn)-1): f+=[(q*seg+x,q*seg+(x+1)%seg,(q+1)*seg+(x+1)%seg,(q+1)*seg+x) for x in range(seg)]
        q=len(rn)-1; tri=[(q*seg+x,q*seg+(x+1)%seg,c0) for x in range(seg)]; f=[y for x in f for y in((x[0],x[1],x[2]),(x[0],x[2],x[3]))]+tri; f=np.array(f); f=f if s>0 else f[:,::-1]
        cc=np.where(np.arange(len(f))<len(f)-seg,1.1,.30 if hollow else 1.); cc=np.repeat(cc,3); cc[-3*seg:]*=np.where(f[-seg:].ravel()==c0,.5,1); w2=w[f].reshape(-1,3); bg.add(w2@F.T+a,np.arange(len(w2)).reshape(-1,3),np.zeros((len(w2),2))+[.13,.1],cc[:,None]*np.asarray(col))
    return bg.out(name,m,M=M,smooth=50)
def plank(name,L,W,h,nx,m,col,M,seed,live=.05,notch=(),ends=True,k=2,uvs=(.62,1.35),r=.010):
    """a riven board along x: live edges, softened corners, worn ends"""
    rng=np.random.default_rng(seed); rs=[]
    XS=[-L/2+L*((.5-.5*math.cos(i/(nx-1)*math.pi))*.6+i/(nx-1)*.4 if nx<9 else i/(nx-1)) for i in range(nx)]+[x+q for x,_ in notch for q in(-.03,-.012,.012,.03)]; XS=sorted(XS); nx=len(XS)
    for i,x in enumerate(XS):
        ww=W*(1-live*(.5+.5*nz(x*3,seed*1.3))-live*.5*(.5+.5*nz(x*9,seed+4.))); hh=h*(1-.10*(.5+.5*nz(x*4,seed+2.))); q=rrect(ww,hh,min(r,hh*.45),k); e=min(i,nx-1-i); q=q*([.965,.90] if e==0 else [1,1]); cut=sum(d for n_,d in notch if abs(x-n_)<.02); q[:,0]=np.clip(q[:,0],-W/2+cut,W/2-cut) if cut else q[:,0]+W*live*.25*nz(x*2.3,seed+8.)*(1 if not notch else .5); q[:,1]+=np.where(q[:,1]>0,-.0025*(.5+.5*np.array([nz(x*5,a*22,seed+3.) for a in q[:,0]])),0)
        rs.append(np.column_stack([np.full(len(q),x),q[:,0],q[:,1]]))
    v,f=loft(rs,False,False); n=len(rs[0]); u=boxuv(v,f,1.)*list(uvs)+rng.random(2)*4; c=np.array([(1+.13*nz(x*2.5,y*14,seed)-.10*nz(x*7,y*4,seed+5.)) for x,y,_ in v])[:,None]*np.asarray(col); o=add(name,v,f,m,uv=u,col=c,M=M,smooth=50)
    if ends:
        for q in(0,nx-1): R=rs[q]; add(f'{name}_e{q}',R,np.array([range(n) if q else range(n-1,-1,-1)]),'end',uv=np.column_stack([R[:,1]*.95+.60+.16*(rng.random()-.5),R[:,2]*.95+.13]),col=np.tile(np.asarray(col)*.92,(n,1)),M=M,smooth=30)
    return o
def coil(name,c,D,poles,M=None,r=.008,turns=2.,n=9,seg=3,seed=0,tail=.05,**k): return loops(name,c,D,poles,M,r=r,turns=turns,n=n,seg=seg,seed=seed,tail=tail,start=seed*1.7,**k)
class Rod(Pole):
    """any straight pole, for tying ropes to"""
    def __init__(s,a,b,ra,rb=None,seed=0,bend=0.):
        s.a,s.b=np.asarray(a,float),np.asarray(b,float); s.ra,s.rb=ra,rb or ra; s.L=np.linalg.norm(s.b-s.a); s.ax=(s.b-s.a)/s.L; s.seed=seed; F=np.array(frame((0,0,0),s.ax))[:3,:3]; s.X,s.Y=F[:,0],F[:,1]; s.w=s.X*bend; s.w2=s.Y*bend*.4
I4=Matrix()
def box(name,a,b,m,col=(1,1,1),M=None,uvs=(1,1)):
    """a plain box from corner to corner, welded: for far away and for shadows. (helpers.tuck turns such thin boxes inside out when ropes lie within them: make it a little small instead)"""
    a,b=np.array(a,float),np.array(b,float); vs=np.array([[(a,b)[i][0],(a,b)[j][1],(a,b)[k][2]] for i in(0,1) for j in(0,1) for k in(0,1)]); F=np.array([(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); v=vs[F].reshape(-1,3); f=np.arange(24).reshape(-1,4); return add(name,v,f,m,uv=boxuv(v,f,1.)*list(uvs),col=np.tile(col,(24,1)),M=M,smooth=20)
