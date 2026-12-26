# Bony fish from real proportions: a lofted body with lips, a gape and a throat, domed eyes, and fins built ray by ray (thin closed blades, not cards).
# Frame as today's fish (src/ocean/bony.ts): s = 0 at the lips, 1 one length back; y up from the axis; x out; all as parts of the length L. Island: x*L, y*L, z = .5 - L*s.
# Every vertex carries today's numbers at every level: _AFIN (0 body, 1 tail, 2 dorsal, anal and pelvic, 3 pectoral, 7 eye) and _AB
#   body: (s, once round from the right flank upward 0..1, how far behind the gill cover's edge +-.3, lower jaw 0..1); fins: (one unit a ray, out along it 0..1, pectoral: root z and |x|); eye: its disc -1..1
import numpy as np
L=1.28
def pchip(X,Y):
    """smooth curve through keys that never overshoots; Y (n,) or (n,k)"""
    X=np.asarray(X,float); Y=np.asarray(Y,float); one=Y.ndim==1; Y=Y[:,None] if one else Y; h=np.diff(X)[:,None]; d=np.diff(Y,axis=0)/h; m=np.zeros_like(Y)
    if len(X)>2:
        a,b=d[:-1],d[1:]; w1,w2=2*h[1:]+h[:-1],h[1:]+2*h[:-1]; ok=a*b>0
        with np.errstate(all='ignore'): m[1:-1]=np.where(ok,(w1+w2)/(w1/np.where(ok,a,1)+w2/np.where(ok,b,1)),0)
    m[0],m[-1]=d[0],d[-1]
    def f(x):
        x=np.asarray(x,float); q=np.clip(x,X[0],X[-1]); i=np.clip(np.searchsorted(X,q,'right')-1,0,len(X)-2); H=h[i,0]; t=(q-X[i])/H; t=t[...,None]; H=H[...,None]
        r=(2*t**3-3*t*t+1)*Y[i]+(t**3-2*t*t+t)*H*m[i]+(-2*t**3+3*t*t)*Y[i+1]+(t**3-t*t)*H*m[i+1]; return r[...,0] if one else r
    return f
def S(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def unit(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
class Fish:
    """one kind. spec: body [[s, top, belly, half width]..], end (s where the tail stock ends), wide, full (cross-section: 1 oval, less = boxier), mouth, eye, gill, dorsal [fins], anal [fins], tail, pect, pelvic, extras"""
    def __init__(f,k):
        f.k=k; b=np.array(k['body'],float); q=np.sqrt(np.maximum(b[:,0],0))   # keys laid out by sqrt(s): round snouts stay round
        f._b=pchip(q,b[:,1:]); f.end=k.get('end',b[-1,0]); f.M=k['mouth']; f.gill=k['gill']; f.wide=k.get('wide',.47); f.full=k.get('full',.92)
        ss=np.linspace(0,f.end,600); t,bo,h=f.at(ss); A=[]
        d=np.sqrt(np.gradient(ss)**2+np.gradient(h)**2+.35*np.gradient(t)**2); u=np.concatenate([[0],np.cumsum((d[1:]+d[:-1])/2)]); f._s=ss; f._u=u; f.ulen=u[-1]
        f.T=np.linspace(-np.pi/2,np.pi/2,181); y,x=f.sect(ss[:,None],f.T[None]); a=np.concatenate([np.zeros((600,1)),np.cumsum(np.hypot(np.diff(y,axis=1),np.diff(x,axis=1)),1)],1); f.arc=a-a[:,[90]]   # girth measured from the middle of the flank
        f.alo,f.ahi=f.arc[:,0].min(),f.arc[:,-1].max()
    def at(f,s): r=f._b(np.sqrt(np.clip(s,0,None))); return r[...,0],r[...,1],r[...,2]
    def sect(f,s,t):
        """a point of the smooth skin: t -90 deg belly, 0 flank, 90 deg back"""
        top,bot,h=f.at(s); m=bot+(top-bot)*f.wide; st=np.sin(t); return m+np.where(st>0,(top-m),(m-bot))*st,h*np.cos(t).clip(0)**f.full
    def tof(f,s,y): top,bot,h=f.at(s); m=bot+(top-bot)*f.wide; q=(y-m)/np.where(y>m,top-m,m-bot); return np.arcsin(np.clip(q,-1,1))
    def xof(f,s,y): return f.sect(s,f.tof(s,y))[1]
    def gape(f,s): return f.M['y']+f.M.get('slope',0)*s
    def edge(f,s,y):
        """how far behind the gill cover's edge"""
        top,bot,_=f.at(np.full_like(np.asarray(s,float),f.gill)); m=(top+bot)/2+f.k.get('gilly',0); return s-(f.gill-f.k.get('gillbow',.115)*np.clip((y-m)/((top-bot)*.5),-1.2,1.2)**2)
    def aru(f,s,t):
        """where a point of the skin lies in the picture: along u and round v, both in lengths"""
        i=np.interp(s,f._s,np.arange(600)); j=(t+np.pi/2)/np.pi*180; i0=np.clip(i.astype(int),0,598); j0=np.clip(j.astype(int),0,179); a=i-i0; b=j-j0; A=f.arc
        return np.interp(s,f._s,f._u),(A[i0,j0]*(1-a)+A[i0+1,j0]*a)*(1-b)+(A[i0,j0+1]*(1-a)+A[i0+1,j0+1]*a)*b
    def skin(f,u,v):
        """the picture's way back: a column of u, a row of v -> s (columns), t (rows, columns)"""
        s=np.interp(u,f._u,f._s); i=np.interp(s,f._s,np.arange(600)); i0=np.clip(i.astype(int),0,598); a=(i-i0)[:,None]; A=f.arc[i0]*(1-a)+f.arc[i0+1]*a
        return s,np.stack([np.interp(v,A[c],f.T) for c in range(len(u))],1),A[:,0],A[:,-1]
class Mesh:
    def __init__(m): m.P=[];m.N=[];m.UV=[];m.F=[];m.A=[];m.B=[];m.n=0
    def add(m,P,N,uv,F,fin,B): 
        P=np.asarray(P,float); m.P.append(P); m.N.append(np.asarray(N,float)); m.UV.append(uv); m.F.append(np.asarray(F)+m.n); m.A.append(np.full(len(P),float(fin))); B=np.asarray(B,float); m.B.append(np.pad(B,((0,0),(0,4-B.shape[1])))); m.n+=len(P)
    def out(m): return [np.concatenate(x) for x in (m.P,m.N,m.UV,m.F,m.A,m.B)]
def normals(P,F,key=None):
    """area-weighted normals; points at one place count as one"""
    key=np.unique(np.round(P,6),axis=0,return_inverse=True)[1].ravel() if key is None else key; n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); a=np.zeros((key.max()+1,3))
    for j in range(3): np.add.at(a,key[F[:,j]],n)
    return unit(a)[key]
# what each level spends: rings and columns of the body, eye rings and spokes, fin columns (a part of the spec's), rows out along the rays
LEVEL=dict(near=dict(rings=26,cols=11,eye=(3,14),fc=1.,rows=3,cav=1,lips=1),mid=dict(rings=9,cols=5,eye=None,fc=.34,rows=1,cav=0),far=dict(rings=5,cols=4,eye=None,fc=.16,rows=1,cav=0))
def body(f,m,uvb,lv,C):
    Mo=f.M; R,K=C['rings'],C['cols']; e=f.end; q=np.linspace(0,1,R+1); near=C['cav']; a=(min(.013,Mo['s']*.36) if C.get('lips') else .0045) if near else 0; s=a+(e-a)*q**(1.32 if near else 1.45)
    if near:   # a ring at the corner of the mouth and two at the gill cover
        for c in (Mo['s'],Mo['s']*1.25,f.gill-.012,f.gill+.006): i=1+np.argmin(abs(s[1:-1]-c)); s[i]=c
        s=np.sort(s)
    else: E_=f.k['eye']; i=1+int(np.argmin(abs(s[1:-1]-E_['s']-1.7*E_['r']))); s[i]=E_['s']+1.7*E_['r']; s=np.sort(s)   # no edge of the coarse body through the eye
    T=np.linspace(-np.pi/2,np.pi/2,K+1); T=T+.10*np.sin(2*T)*-1; km=max(1,round(K*.42)); ts=np.repeat(T[None],len(s),0)
    if near:
        for i,si in enumerate(s):   # columns drawn to the lips
            w=1-S(Mo['s']*1.0,Mo['s']*3.2,si)
            if w>0:
                gy=f.gape(min(si,Mo['s'])); tm=float(f.tof(si,gy)); d=.30*min(1.,.35+si/Mo['s']); lo=np.concatenate([np.linspace(-np.pi/2,max(tm-d,-1.5),km),[tm],np.linspace(min(tm+d,1.5),np.pi/2,K-km)]); ts[i]=T*(1-w)+lo*w
    if not near and K>4:   # nor through it from belly to back
        te=float(f.tof(E_['s'],E_['y'])); hh=(lambda q:(q[0]-q[1])/2)(f.at(E_['s'])); dt=1.7*E_['r']/float(hh)/max(np.cos(te),.35); lo=te-dt; k=1+int(np.argmin(abs(T[1:-1]-lo))); ie=int(np.argmin(abs(s-E_['s']-1.7*E_['r']))); ts[max(ie-1,0):ie+1,k]=lo
        if k+1<K: ts[max(ie-1,0):ie+1,k+1]=max(min(te+dt,1.45),ts[ie,k+1]) if te+dt<T[k+1]+.5 else ts[ie,k+1]
    y,x=f.sect(s[:,None],ts); s2=np.repeat(s[:,None],K+1,1); u,v=f.aru(s2,ts); gy=f.gape(s2)
    if near:
        w=1-S(Mo['s']*.55,Mo['s']*1.18,s2); lip=Mo.get('lip',.006); g=np.zeros(K+1); g[km]=-1; g[km-1]=g[km+1]=.75; op=Mo.get('open',.004); gv=lambda q:Mo.get('groove',lip*.55)   # (how deep the mouth's line lies)
        x=x-np.minimum(w*np.where(g<0,gv(0),0),x*.7)+w*np.where(g>0,g*lip*.5,0)*(x>1e-6); up=np.arange(K+1)>km; dn=np.arange(K+1)<km; y=y+w*(up*op*.35-dn*op)*(1-.0*x); x=np.maximum(x,0)
        ge=f.edge(s2,y); cov=S(f.gill-.13,f.gill-.05,s2)*(1-S(-.003,.004,ge))*np.cos(ts)**.5; x=x*(1+.055*cov)
    ed=np.clip(f.edge(s2,y),-.3,.3); jaw=(1-S(Mo['s']*.8,Mo['s']*1.4,s2))*S(gy+.002,gy-.008,y)
    r=lambda t:t/(2*np.pi); n=len(s); P=[];UV=[];B=[]; ix=np.zeros((n,2*K+1),int); c=0
    for i in range(n):   # right flank belly to back (its middle point twice: round = 0 and 1), then the left one down again
        row=[]
        for k in range(K+1): row.append((x[i,k],y[i,k],s2[i,k],u[i,k],v[i,k],r(ts[i,k])+(1 if k<=km else 0),ed[i,k],jaw[i,k]))
        row.insert(km+1,row[km][:5]+(r(ts[i,km]),)+row[km][6:])
        for k in range(K-1,0,-1): row.append((-x[i,k],)+row[k if k<=km else k+1][1:5]+(.5-r(ts[i,k]),ed[i,k],jaw[i,k]))
        P+=row
    P=np.array(P); w=2*K+1; F=[]
    ring=list(range(w))+[0]
    for i in range(n-1):
        for a in range(w):
            if a==km: continue   # (the doubled point)
            p,q_=i*w+ring[a],i*w+ring[a+1]; F+=[(p,p+w,q_),(q_,p+w,q_+w)] if (i+a)%2 else [(p,p+w,q_+w),(p,q_+w,q_)]
    X=np.column_stack([P[:,0],P[:,1],P[:,2]]); UV=P[:,3:5]; B=np.column_stack([P[:,2],P[:,5:8]]); N0=len(X)
    # the ends: a throat behind the lips, the stock closed
    b0=X[:w]; ctr=b0[[km]]*[0,1,1]; add=[]; 
    if near:
        # the front: rings that close over the lips as a dome, the mouth's line running round it as a groove
        cy=np.array([0,f.gape(0),0]); j=[i for i in range(km+1,w) if X[i,0]<0 and abs(X[i,1]-X[km,1])<1e-9][0]; kj=[km,km+1,j]; nb=[km-1,km+2,j-1,j+1]; lp=b0*[1,1,0]-cy; lp[kj]=(b0[kj]+[[np.sign(x)*gv(0) ,0,0] for x in b0[kj,0]])*[1,1,0]-cy; uvk=UV[km,1]; dv=UV[:w,1]-uvk; u0=float(UV[km,0]); a=float(s[0]); dep=a*.96; base=0; lz=Mo.get('lip',.006)*.30
        for r_ in ((.965,.86,.68,.42) if C.get('lips') else (.72,)):
            c_=np.sqrt(1-r_*r_); q=cy+lp*r_; q[:,1]+=np.where(lp[:,1]>0,-op*.35,op)*c_*r_*(np.abs(lp[:,1])>op*1.2); q[:,2]=a-dep*c_; q[kj,0]-=np.sign(q[kj,0])*gv(0)*r_; q[kj,2]+=gv(0)*c_*(1-(1-Mo.get('front',.25))*c_); q[nb,2]-=lz*c_*r_; o=len(X); X=np.vstack([X,q]); UV=np.vstack([UV,np.column_stack([np.full(w,u0*r_**1.5),uvk+dv*r_])]); B=np.vstack([B,B[:w]])
            pr=lambda i:base+i
            for a_ in range(w):
                if a_!=km: p,q_=ring[a_],ring[a_+1]; F+=[(pr(q_),o+p,pr(p)),(pr(q_),o+q_,o+p)]
            base=o
        X=np.vstack([X,cy+[0,0,a-dep+gv(0)*max(.2,Mo.get('front',0))]]); UV=np.vstack([UV,[[0,uvk]]]); B=np.vstack([B,B[[km]]]); c1=len(X)-1
        for a_ in range(w):
            if a_!=km: F.append((base+ring[a_+1],c1,base+ring[a_]))
    else:
        X=np.vstack([X,ctr-[0,0,.002]]); UV=np.vstack([UV,[[0,UV[km,1]]]]); B=np.vstack([B,B[[km]]]); c1=len(X)-1
        for a in range(w):
            if a!=km: F.append((ring[a+1],c1,ring[a]))
    z=(n-1)*w; X=np.vstack([X,X[[z+km]]*[0,1,1]+[0,0,.001]]); UV=np.vstack([UV,UV[[z+km]]]); B=np.vstack([B,B[[z+km]]]); c2=len(X)-1
    for a in range(w):
        if a!=km: F.append((z+ring[a],c2,z+ring[a+1]))
    F=np.array(F)[:,[0,1,2]]; W=isl(X); nr=normals(W,F)
    if (nr*(W-W.mean(0)))[:N0].sum()<0: F=F[:,::-1]; nr=-nr
    m.add(W,nr,uvb('body',UV),F,0,B)
def isl(X): return np.column_stack([X[:,0]*L,X[:,1]*L,.5-L*X[:,2]])
def blade(m,uvb,name,P0,P1,flat0,flat1,ray,side,fin,rows,thick=.004,bend=None,rowed=None,taper=1.,shut=0,ribs=None,ends=1,lift=None):
    """a fin: rays from roots P0 (n,3: x, y, s) to tips P1, as two skins that meet at the rim. flat0/1: the same laid flat for its picture; side: the way one skin faces; bend: (n,3) sag at mid ray; ribs: thickness by ray"""
    n=len(P0); o=np.linspace(0,1,rows+1)**.9; a=o[None,:,None]; P=P0[:,None]*(1-a)+P1[:,None]*a; Q=flat0[:,None]*(1-a)+flat1[:,None]*a
    if bend is not None: P=P+bend[:,None]*4*a*(1-a)
    fr=np.arange(n)/(n-1); th=thick*(1-o[None]**1.5*.999)*np.sqrt(np.clip(1-np.abs(2*fr-1)**6,0,1))[:,None]**(ends)*(1 if ribs is None else ribs[:,None]); th[:,-1]=0
    if shut: th[:,0]=0
    side=np.broadcast_to(np.asarray(side,float),(n,3))[:,None]; W=isl(P.reshape(-1,3)); idx=np.arange(n*(rows+1)).reshape(n,rows+1); F=[]
    for i in range(n-1):
        for k in range(rows): p,q,r,t=idx[i,k],idx[i+1,k],idx[i,k+1],idx[i+1,k+1]; F+=[(p,q,t),(p,t,r)]
    F=np.array(F); nr=normals(W,F); sd=(side*[1,1,-1]*np.ones((n,rows+1,1))).reshape(-1,3)
    if (nr*sd).sum()<0: nr=-nr; F=F[:,::-1]
    outw=unit((P1-P0)*[1,1,-1]); k=(o[None]**4*.35)[...,None]
    if ribs is not None: pass
    B=[np.repeat(np.asarray(ray,float)[:,None],rows+1,1),np.repeat(o[None],n,0)]+([] if rowed is None else [np.full((n,rows+1),rowed[0]),np.full((n,rows+1),rowed[1])]); B=np.stack([b.ravel() for b in B],1); uv=uvb(name,Q.reshape(-1,2))
    if hasattr(uvb,'tri'): uvb.tri(name,Q.reshape(-1,2),F,B)
    for sg in (1,-1):
        V=W+nr*sg*(th.ravel()*L)[:,None]; nn=unit(nr*sg+(np.repeat(outw[:,None],rows+1,1)*k).reshape(-1,3)); m.add(V,nn,uv,F if sg>0 else F[:,::-1],fin,B)
def median(f,m,uvb,name,d,sg,C):
    """a fin of the back (sg 1) or the belly (-1). d: spines (n), s [from,to], h keys over 0..1, rake (tip back per height), dip (how deep the skin falls between spines); soft: n, s, h, rake; long: {ray: (back, up)} threads"""
    full=C['fc']==1; R=[];H=[];K=[];D=[]; ray=[]; far=C['fc']<.2
    def part(d_,n,s,h,rk,spiny,dip,r0):
        hf=pchip(*zip(*h)); rf=pchip(*zip(*rk)) if isinstance(rk,list) else (lambda t:np.full_like(t,rk)); N=d_['cols'] if full and 'cols' in d_ else n if full else max(2,round(n*C['fc'])); t=np.linspace(0,1,N)
        if not full and spiny and N<4: pk=(next((q['ray'] for q in d.get('stream',[]) if q['ray']<n),None)); pk=pk/(n-1) if pk is not None else max(h,key=lambda z:z[1])[0]; t=np.array([0,pk,1.]) if .02<pk<.98 else np.array([0,1.])   # the tallest spine stays at every distance
        if spiny and full:
            for i,ti in enumerate(t):
                R.append(s[0]+(s[1]-s[0])*ti); H.append(float(hf(ti))); K.append(float(rf(np.array(ti)))); D.append(1); ray.append(r0+i)
                if i<N-1: g=ti+.62*(t[1]-t[0]); R.append(s[0]+(s[1]-s[0])*g); H.append(float(hf(g))*(1-dip)); K.append(float(rf(np.array(g)))); D.append(.6); ray.append(r0+i+.5)
        else:
            for i,ti in enumerate(t): R.append(s[0]+(s[1]-s[0])*ti); H.append(float(hf(ti))*(1-dip*.45 if spiny else 1)); K.append(float(rf(np.array(ti)))); D.append(1); ray.append(r0+ti*(n-1))
        return r0+n
    r=0
    if 'n' in d: r=part({},d['n'],d['s'],d['h'],d.get('rake',.4),True,d.get('dip',.3),0)
    if 'soft' in d:
        q=d['soft']; r=part(q,q['n'],q['s'],q['h'],q.get('rake',.8),False,0,r)
    R,H,K,D,ray=map(np.array,(R,H,K,D,ray)); dx=K*H
    if far and 'n' in d and 'soft' in d and len(R)>4: j=[0,1,len(R)-2,len(R)-1]; R,H,K,D,ray,dx=[q[j] for q in (R,H,K,D,ray,dx)]
    top,bot,_=f.at(np.clip(R,0,f.end)); yb=(top if sg>0 else bot); sink=d.get('sink',.012); Hh=H.copy(); bend=np.zeros((len(R),3)); 
    for i_,(back,up,sag) in d.get('long',{}).items():
        j=int(np.argmin(abs(ray-i_))); 
        if far: continue
        dx[j]=back; Hh[j]=up; bend[j]=(0,sag*sg,0)
    P0=np.column_stack([R*0,yb-sg*sink,R]); P1=np.column_stack([R*0,yb+sg*Hh,R+dx]); nr=C['rows']+(d.get('more',0) if full else 0)
    blade(m,uvb,name,P0,P1,P0[:,[2,1]],P1[:,[2,1]],ray,(1,0,0),2,nr,thick=d.get('thick',.0042),ribs=.55+.45*D,bend=bend)
    for q in d.get('stream',[]):   # a thread that trails on from the tip of a ray
        j=int(np.argmin(abs(ray-q['ray']))); a=P1[j]; n=q.get('n',11) if full else 3 if far else 4; e=np.array(q['to'])[::-1]; dr=unit((P1-P0)[j][1:]); l=np.linalg.norm(e-a[1:]); u=np.linspace(0,1,n)[:,None]; p0=a[1:]-dr*q.get('back',.10); p1=a[1:]+dr*l*q.get('stiff',.42); p2=e-np.array([q.get('end',.0),1.])*l*.30; c=(1-u)**3*p0+3*u*(1-u)**2*p1+3*u*u*(1-u)*p2+u**3*e; t=u[:,0]; T=unit(np.gradient(c,axis=0)); w=(q['w']*(1-.80*S(0,1,t))*np.minimum(1,.5+6*t)*np.minimum(1,(1-t)*5+.25)*(1 if full else 1.7 if not far else 2.2))[:,None]; w0=w/(1 if full else 3.); nn=np.column_stack([-T[:,1],T[:,0]]); a,b=c+nn*w,c-nn*w; Qs=np.stack([c+nn*w0,c,c-nn*w0],1)[...,::1].reshape(-1,2)
        o=np.column_stack([t*0,a]),np.column_stack([t*0,b]); o=[z[:,[0,1,2]] for z in o]; ribbon(m,uvb,name+'s',o[0],o[1],q['ray'],q.get('thick',.0030),None if full else Qs)
def ribbon(m,uvb,name,A,B_,ray,thick,Q=None):
    n=len(A); mid=(A+B_)/2; P=np.stack([A,mid,B_],1).reshape(-1,3); th=np.tile([0,1,0],n)*thick*np.repeat(1-.7*np.arange(n)/(n-1),3); th[:3]=0; th[-3:]=0; F=[]
    for i in range(n-1):
        for k in (0,1): p,q=i*3+k,(i+1)*3+k; F+=[(p,q,q+1),(p,q+1,p+1)]
    F=np.array(F); W=isl(P); nr=normals(W,F); 
    if nr[:,0].sum()<0: nr=-nr; F=F[:,::-1]
    uv=uvb(name,P[:,[2,1]] if Q is None else Q[:,::-1]); B=np.column_stack([np.full(len(P),float(ray)),np.ones(len(P))]); lean=(isl(P)-isl(np.repeat(mid,3,0))); lean=unit(lean)*.7
    if hasattr(uvb,'tri'): uvb.tri(name,P[:,[2,1]],F,np.column_stack([np.tile([0,.5,1],n),np.repeat(np.arange(n)/(n-1),3)]))
    for sg in (1,-1): m.add(W+nr*sg*(th*L)[:,None],unit(nr*sg+lean),uv,F if sg>0 else F[:,::-1],2,B)
def tail(f,m,uvb,d,C):
    """keys: [across -1 lower..1 upper, s of the tip, y of the tip]"""
    k=np.array(d['keys'],float); g=pchip(k[:,0],k[:,1:]); n=d.get('n',19); tip=abs(k[np.argmax(k[:,1]),0]); t=np.linspace(-1,1,n); i=np.argmin(abs(t[n//2+1:n-1]-tip))+n//2+1
    if .1<tip<1: t[i]=tip; t[n-1-i]=-tip
    if C['fc']<1: a=[tip if tip>.1 else .9,.30] if C['fc']<.2 else [1.,tip if .1<tip<1 else .8,.62,.30]; t=np.array([-q for q in a]+[0]+a[::-1]); n=len(t)
    e=g(t); top,bot,_=f.at(f.end); mid=(top+bot)/2; h=(top-bot)/2; s0=f.end-d.get('sink',.022); P0=np.column_stack([t*0,mid+t*h*.97,np.full(n,s0)-.006*(1-t*t)]); P1=np.column_stack([t*0,e[:,1],e[:,0]]); bend=np.column_stack([t*0,(e[:,1]-mid)*-d.get('curve',.05),t*0])
    P1[:,1]+=0; ray=(t+1)/2*d.get('rays',17); blade(m,uvb,'tail',P0,P1,P0[:,[2,1]],P1[:,[2,1]],ray,(1,0,0),1,C['rows']+(1 if C['fc']==1 else 0),thick=d.get('thick',.006),bend=bend)
def paired(f,m,uvb,name,d,C,fin):
    """pectorals and pelvics: a fan from a short root. fan: [[angle from straight back, up +; deg], length]; open: swing out from the flank, deg; root: its length"""
    k=np.array(d['fan'],float); g=pchip(k[:,0],k[:,1]) if fin==3 else (lambda q:np.interp(q,k[:,0],k[:,1])); n=d.get('n',(16 if C.get('lips') and 'eye' in C and C['rows']==3 else 11) if fin==3 else 8); n=n if C['fc']==1 else ((4 if fin==3 else 3) if C['fc']>.2 else 2); a=np.linspace(k[0,0],k[-1,0],n); tp=k[np.argmax(k[:,1]),0]; a[1+np.argmin(abs(a[1:-1]-tp)) if n>2 else 0]=tp; ln=g(a); a=np.radians(a); t=np.linspace(-1,1,n)
    s0,y0=d['s'],d['y'] if 'y' in d else float(f.at(d['s'])[1])+d.get('up',.012); rt=d.get('root',.012); op=np.radians(d['open']); tw=np.radians(d.get('tilt',12)); x0=float(f.xof(s0,y0))*(.90 if fin==3 else .55)
    ex=np.array([np.sin(op),0,np.cos(op)]); up=np.array([-np.sin(tw)*np.cos(op)*(1 if fin==3 else -1),np.cos(tw),np.sin(tw)*.3])   # (x out, y up, s back)
    rootdir=np.radians(d.get('rootang',90)); r0=np.stack([np.cos(rootdir)*t*rt,np.sin(rootdir)*t*rt],1); b=r0+np.stack([np.cos(a)*ln,np.sin(a)*ln],1)
    lay=lambda q:np.array([x0,y0,s0])+q[:,[0]]*ex+q[:,[1]]*up; p0,p1=lay(r0),lay(b); 
    sag=np.zeros((n,3)); sag[:,0]=d.get('cup',.019)*(1-.35*t*t)
    rw=(.5-L*s0,x0*L) if fin==3 else (0,0); ray=np.degrees(a)/d.get('step',9.2)
    for sg in (1,-1): blade(m,uvb,name,p0*[sg,1,1],p1*[sg,1,1],r0,b,ray,np.cross(ex,up)*[sg,1,1],fin,(2 if C['rows']==3 else C['rows']) if fin==3 or C['fc']<1 else 2,thick=d.get('thick',.0035),bend=sag*[sg,1,1],rowed=rw if fin==3 else None,shut=1)
def eye(f,m,uvb,C):
    if not C['eye']: return
    E=f.k['eye']; RG,SG=C['eye']; s,y,r=E['s'],E['y'],E['r']; t=float(f.tof(s,y)); pt=lambda s,t:(lambda q:np.array([q[1],q[0],s]))([float(z) for z in f.sect(s,t)]); c=pt(s,t); ds=unit(pt(s+.004,t)-pt(s-.004,t)); dt=unit(pt(s,t+.02)-pt(s,t-.02)); n=unit(np.cross(dt,ds)); n=n*np.sign(n[0]); n=unit(n*[1,.6,.6]); ds=unit(ds-n*(ds@n)); dt=np.cross(n,ds); dt*=np.sign(dt[1]); bul=E.get('bulge',.50)*.86; c0=c; c=c-n*r*E.get('sink',.16)
    P=[c+n*r*bul]; D=[(0,0)]
    for i in range(1,RG+1):
        th=i/RG*np.pi/2
        for k in range(SG): ph=k/SG*2*np.pi; a,b=np.cos(ph)*np.sin(th),np.sin(ph)*np.sin(th); q=c+(ds*a+dt*b)*r*1.04+n*r*bul*np.cos(th); g=c0+(ds*a+dt*b)*r*1.04; z=f.sect(g[2],f.tof(g[2],g[1])); g=np.array([float(z[1]),float(z[0]),g[2]])-n*r*.05; w=np.sin(th)**6*.95; P.append(q*(1-w)+g*w); D.append((a,b))   # the rim sinks into the cheek
    F=[(0,1+(k+1)%SG,1+k) for k in range(SG)]
    for i in range(RG-1):
        for k in range(SG): a,b=1+i*SG+k,1+i*SG+(k+1)%SG; F+=[(a,b,b+SG),(a,b+SG,a+SG)]
    P,D,F=np.array(P),np.array(D,float),np.array(F)
    for sg in (1,-1):
        W=isl(P*[sg,1,1]); nr=normals(W,F); G=F
        if (nr*(W-isl(c[None]*[sg,1,1])+[sg*1e-4,0,0])).sum()<0: G=F[:,::-1]; nr=-nr
        d=D*[1,1]; m.add(W,nr,uvb('eye',D*.98),G,7,np.column_stack([d[:,0]*sg,d[:,1]]))
def cone(m,uvb,f,name,pts,r,fin,uv,seg=5,ab=None):
    """a barbel or a spine through pts (x, y, s), thinning to its tip"""
    pts=np.asarray(pts,float); n=len(pts); T=unit(np.gradient(pts,axis=0)); a=unit(np.cross(T,[0.3,1,.2])); b=np.cross(T,a); P=[];F=[]
    for i in range(n): rr=r*(1-i/(n-1)*.8); P+=[pts[i]+(a[i]*np.cos(q)+b[i]*np.sin(q))*rr for q in np.arange(seg)*2*np.pi/seg]
    P.append(pts[-1]+T[-1]*r); e=len(P)-1
    for i in range(n-1):
        for k in range(seg): p,q=i*seg+k,i*seg+(k+1)%seg; F+=[(p,q,q+seg),(p,q+seg,p+seg)]
    F+=[((n-1)*seg+k,(n-1)*seg+(k+1)%seg,e) for k in range(seg)]+[(k+1,k,0) for k in range(1,seg-1)]; F=np.array(F); W=isl(np.array(P)); nr=normals(W,F)
    if (nr[:seg]*(W[:seg]-W[:seg].mean(0))).sum()<0: F=F[:,::-1]; nr=-nr
    m.add(W,nr,uvb(name,np.repeat(np.asarray(uv,float)[None],len(W),0)),F,fin,np.repeat(np.asarray(ab or (0,0,0,0),float)[None],len(W),0))
def grow(f,uvb,lv,C=None):
    """the whole fish at a level -> P, N, uv, F, afin, ab (island axes)"""
    C=C or LEVEL[lv]; m=Mesh(); k=f.k; body(f,m,uvb,lv,C); eye(f,m,uvb,C)
    for i,d in enumerate(k.get('dorsal',[])): median(f,m,uvb,f'dorsal{i}',d,1,C)
    for i,d in enumerate(k.get('anal',[])): median(f,m,uvb,f'anal{i}',d,-1,C)
    tail(f,m,uvb,k['tail'],C)
    if C['fc']>.2:
        if 'pect' in k: paired(f,m,uvb,'pect',k['pect'],C,3)
        if 'pelvic' in k: paired(f,m,uvb,'pelvic',k['pelvic'],C,2)
    if C['fc']==1:
        for q in k.get('extras',[]): q(f,m,uvb)
    return m.out()
