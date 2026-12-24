import bpy
# Shared by the lane of daily things and the pier: stones, sticks with cut ends, pots, soot. Not an object (a name with _ is skipped by art/make).
from helpers import *
S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
isl=lambda x,y,z:np.array([x,-z,y],float)   # a point of the island in Blender's axes
def ico(sub):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); D=np.array([q.co[:] for q in bm.verts]); F=np.array([[q.index for q in f.verts] for f in bm.faces]); bm.free(); return D,F
def NZ(P,f=1.,o=0.): return np.array([mn.noise(Vector((p*f+o).tolist())) for p in np.asarray(P,float)])
def pebble(seed,size,sub=4,facets=8,soft=.07,lump=.10,fine=.025,pits=.0,cut=(.70,.95),tone=(.98,.93,.84)):
    """a loose stone about the origin, half sizes `size`: broken faces worn round, lumps, a few pits. -> points, faces, colour"""
    D,F=ico(sub); rng=np.random.default_rng(seed); pl=unit(rng.normal(0,1,(facets,3))); of=rng.uniform(*cut,facets); q=pl@D.T; r=np.where(q>.05,of[:,None]/np.maximum(q,.05),9.); r=np.vstack([r,np.ones(len(D))]); m=r.min(0); r=m-soft*np.log(np.exp(-(r-m)/soft).sum(0))+soft*.5
    b,md,fn=NZ(D,1.3,seed*3.1),NZ(D,3.1,seed+7.),NZ(D,8.,seed+3.); r=r+lump*b+lump*.45*md+fine*fn; P=0*r
    if pits:
        v=np.array([mn.voronoi(Vector((p*4.6+seed).tolist()))[0][0] for p in D]); w=np.array([mn.voronoi(Vector((p*10.+seed).tolist()))[0][0] for p in D]); here=S(NZ(D,1.6,seed+20.),-.3,.2); P=pits*(.10*(1-S(v,.05,.42))+.035*(1-S(w,.08,.45)))*(.25+.75*here); r=r-P
    p=D*r[:,None]; p=p/np.abs(p).max(0)*np.asarray(size); c=(1-3.0*P+.16*b+.10*fn+.10*md)*(.86+.14*S(D[:,2],-.8,.3)); grey=S(NZ(D,1.8,seed+31.),-.25,.35)[:,None]*S(D[:,2],-.4,.5)[:,None]
    return p,F,np.clip(c,.3,1.3)[:,None]*(np.array(tone)*(1-grey)+np.array([.80,.82,.82])*grey)
def turn(p,rx=0,ry=0,rz=0): return p@np.array((RZ(rz)@RY(ry)@RX(rx)).to_3x3()).T
def seat(p,F,col,at,rx=0,ry=0,rz=0): return turn(p,rx,ry,rz)+np.asarray(at,float),F,col
def soot(p,c,k): 
    """k 0..1 by point: smoked black, warm brown at its edge"""
    k=np.clip(k,0,1)[:,None]; return c*(1-k)+c*np.array([.085,.078,.078])*k-c*np.array([.02,.07,.13])*(4*k*(1-k))*.5
def open_below(p,F,c,z):
    """take off the faces that lie wholly under z: nobody sees them, and their triangles go where the outline shows"""
    k=(p[F][:,:,2]>z).any(1); F=F[k]; u,ix=np.unique(F,return_inverse=True); return p[u],ix.reshape(F.shape),c[u]
def coarse(p,F,c,sub=0,k=.97,below=None):
    """the same body in 20 (sub 0) or 80 triangles, each corner taken from the outermost point that way: for far and shadow shapes, where thinning leaves slivers"""
    if sub is None:   # ten triangles: four corners below, four above, no floor
        t=np.arange(4)*math.pi/2+math.pi/4; D=unit(np.concatenate([np.stack([np.cos(t),np.sin(t),0*t-.55],1),np.stack([np.cos(t)*.72,np.sin(t)*.72,0*t+.72],1)])); G=np.array([f for j in range(4) for f in ((j,(j+1)%4,4+(j+1)%4),(j,4+(j+1)%4,4+j))]+[(4,5,6),(4,6,7)])
    else: D,G=ico(sub)
    m=(p.min(0)+p.max(0))/2; h=np.ptp(p,axis=0)/2; q=(p-m)/h; i=(q@D.T).argmax(0); w=p[i]; w=w*.5+(m+D*h*np.linalg.norm(q[i],axis=1)[:,None].clip(0,1.05))*.5; w=m+(w-m)*k; return (w,G,c[i]) if below is None else open_below(w,G,c[i],below)
def put(o,name,parts,m,levels,smooth=180,weark=None):
    """parts: [(p,F,c)] shaped fine; levels: {(state,lod): triangles for each part (number or list)}: every part thinned by itself so none is lost"""
    for i,(p,F,c) in enumerate(parts):
        full=add(f'{name}{i}',p,F,m,uv=p[:,:2],col=c,smooth=180)
        if weark: wear(full,**weark)
        for (st,l),n in levels.items(): o.shape(st,l); lighter(full,n[i] if not np.isscalar(n) else n,f'{name}{i}_{l}',smooth=smooth)
        bpy.data.objects.remove(full)
def stick(name,P,r,seed=0,seg=10,n=None,m='bark',end='end',col=(1,1,1),ends=(1,1,1),knots=2,rough=.10,uv=(.30,.62),char=None,slant=.25,tip=None):
    """a branch cut off at both ends, through P: crooked section, knots, ends cut a little aslant. char(points)->0..1: burnt black. m drift/wood run along u, bark along v"""
    P=np.asarray(P,float); L=np.linalg.norm(np.diff(P,axis=0),axis=1).sum(); n=n or max(4,int(L/.05)); C=catmull(P,n); rr=np.interp(np.linspace(0,1,n),np.linspace(0,1,2 if np.isscalar(r) else len(r)),[r,r] if np.isscalar(r) else r); T_,X,Y=frames(C); rng=np.random.default_rng(seed)
    th=np.linspace(0,2*np.pi,seg+1); s=np.linspace(0,L,n); R=np.repeat(rr[:,None],seg+1,1); kn=[(rng.uniform(.12,.88)*L,rng.uniform(0,6.28),rng.uniform(.35,.7)) for _ in range(knots)]; cc=np.ones((n,seg+1))
    for i in range(n):
        for j in range(seg):
            a=th[j]; e=rough*(nz(math.cos(a)*1.3+seed,math.sin(a)*1.3,s[i]/rr[i]*.16)+.5*nz(math.cos(a)*2.9+seed,math.sin(a)*2.9,s[i]/rr[i]*.5)); cc[i,j]=1+2.2*e
            for zz,aa,h in kn: d=((s[i]-zz)/(rr[i]*.9))**2+(np.angle(np.exp(1j*(a-aa)))/.65)**2; e+=h*.42*math.exp(-d); cc[i,j]-=.30*math.exp(-abs(d-1)*2)
            R[i,j]*=1+e
        R[i,seg]=R[i,0]; cc[i,seg]=cc[i,0]
    if tip is not None:   # burnt or broken down to a blunt point: the last part of the length narrows
        t=S(np.linspace(0,1,n),1-tip,1.); R*=(1-.62*t**1.5)[:,None]
    vs=C[:,None]+(np.cos(th)[None,:,None]*X[:,None]+np.sin(th)[None,:,None]*Y[:,None])*R[...,None]
    for q,sg in((0,-1),(n-1,1)):   # cut aslant
        t=rng.uniform(0,6.28); vs[q]+=T_[q]*sg*(np.cos(th-t)*R[q]*slant)[:,None]
    K=lambda p:np.zeros(len(p)) if char is None else np.clip(char(p),0,1); burn=lambda c,k:c*(1-k[:,None])+c*np.array([.10,.095,.10])*k[:,None]
    v=vs.reshape(-1,3); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); f=np.stack([g,g+1,g+seg+2,g+seg+1],1); rep=max(1,round(2*math.pi*rr.mean()/uv[0])); u=np.stack([np.tile(th/(2*np.pi)*rep,n)+rng.random(),np.repeat(s/uv[1],seg+1)+rng.random()],1)
    a=np.arange(1,seg-1); top=(n-1)*(seg+1); f=[tuple(q) for q in f] if False else np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]],np.stack([0*a,a+1,a],1),np.stack([0*a+top,top+a,top+a+1],1)])   # closed behind the cut faces
    o=[add(name,v,f,m,uv=u[:,::-1] if m in('drift','wood') else u,col=burn(cc.reshape(-1,1)*np.asarray(col,float),K(v)),smooth=180)]
    if seg<5: return o
    for q,sg in((0,-1),(n-1,1)):   # bark rim turned over, then the cut face
        ring=vs[q][:seg]; cen=ring.mean(0); lip=cen+(ring-cen)*.88+T_[q]*sg*rr[q]*.05; t=th[:seg]; U=np.stack([np.cos(t),np.sin(t)],1); w=np.vstack([ring,lip,[cen+T_[q]*sg*rr[q]*.08]]); a=np.arange(seg); b=(a+1)%seg; f=np.concatenate([np.stack([a,b,seg+b],1),np.stack([a,seg+b,seg+a],1),np.stack([seg+a,seg+b,np.full(seg,2*seg)],1)]); f=f if sg>0 else f[:,::-1]
        o.append(add(f'{name}_e{q}',w,f,end,uv=np.vstack([U*.49+.5,U*.44+.5,[[.5,.5]]]),col=burn(np.vstack([np.full((seg,3),.45),np.ones((seg+1,3))])*np.asarray(ends,float),K(w)),smooth=60))
    return o
def revolve(name,prof,seg,m,shape=None,colour=None,M=None,smooth=180,close=True,vscale=1.,**kw):
    """a turned body without a seam: prof (n,2) radius, height from the bottom up and over the lip; radius 0 at an end is one point.
    shape(p, t, s) moves the points (p (n,3), t angle, s 0..1 along the profile), colour(p, t, s) gives (n,3). u once round, v along the profile (vscale times)"""
    prof=np.asarray(prof,float); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]); S_=L/L[-1]; t=np.arange(seg)/seg*2*math.pi; V_=[];TT=[];SS=[];ix=[]
    for (r,z),s in zip(prof,S_):
        if r<1e-6: ix.append(np.full(seg,sum(map(len,V_)))); V_.append(np.array([[0,0,z]])); TT.append([0.]); SS.append([s])
        else: ix.append(np.arange(seg)+sum(map(len,V_))); V_.append(np.column_stack([r*np.cos(t),r*np.sin(t),np.full(seg,z)])); TT.append(t); SS.append(np.full(seg,s))
    p=np.concatenate(V_); T_=np.concatenate(TT); s_=np.concatenate(SS); F=[];U=[]; u=np.arange(seg+1)/seg
    for i in range(len(prof)-1):
        a,b=ix[i],ix[i+1]; j=np.arange(seg); k=(j+1)%seg; v0,v1=S_[i]*vscale,S_[i+1]*vscale; pa,pb=prof[i][0]<1e-6,prof[i+1][0]<1e-6
        if not pa: F.append(np.stack([a[j],a[k],b[k]],1)); U.append(np.stack([np.stack([u[:-1],np.full(seg,v0)],1),np.stack([u[1:],np.full(seg,v0)],1),np.stack([u[1:] if not pb else (u[1:]+u[:-1])/2,np.full(seg,v1)],1)],1))
        if not pb: F.append(np.stack([a[j],b[k],b[j]],1)); U.append(np.stack([np.stack([u[:-1] if not pa else (u[1:]+u[:-1])/2,np.full(seg,v0)],1),np.stack([u[1:],np.full(seg,v1)],1),np.stack([u[:-1],np.full(seg,v1)],1)],1))
    if shape is not None: p=shape(p,T_,s_)
    c=np.ones((len(p),3)) if colour is None else colour(p,T_,s_); return add(name,p,np.concatenate(F),m,uv=np.concatenate(U).reshape(-1,2),col=c,M=M,smooth=smooth,**kw)
def along(P,n):
    """a smooth line through the 2d points P, n points spread by length"""
    C=catmull(np.column_stack([P,np.zeros(len(P))]),400)[:,:2]; L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]); w=np.linspace(0,L[-1],n) if np.isscalar(n) else np.asarray(n)*L[-1]; return np.stack([np.interp(w,L,C[:,0]),np.interp(w,L,C[:,1])],1)
def outward(P,F):
    """faces turned so that the closed body's outside is outside"""
    F=np.asarray(F); return F if np.einsum('ij,ij->i',P[F[:,0]],np.cross(P[F[:,1]],P[F[:,2]])).sum()>0 else F[:,::-1]
def at_heights(P,Z,n=600):
    """the smooth line through P cut at these heights (P rising)"""
    C=catmull(np.column_stack([P,np.zeros(len(P))]),n)[:,:2]; return np.stack([np.interp(Z,C[:,1],C[:,0]),Z],1)
def cord(name,P,r,n,seg,m='rope',colour=None,dr=None):
    """a twisted cord whose colour and thickness may change along it"""
    v,f,uv,c=tube(P,[r]*len(P),n,seg); h=np.repeat(np.linspace(0,1,n),seg+1); C=np.repeat(catmull(P,n),seg+1,0)
    v=np.where(((h<1e-6)|(h>1-1e-6))[:,None],C,v)   # both ends drawn to a point, so they are closed
    if dr is not None: v=C+(v-C)*dr(h)[:,None]
    L=np.linalg.norm(np.diff(catmull(P,60),axis=0),axis=1).sum(); uv=np.stack([np.tile(np.linspace(0,1,seg+1),n),h*L/(r*7)],1); b=Bag(); b.add(v,f,uv,c if colour is None else colour(v,h)); return b.out(name,m,smooth=180)
def xlash(name,at,a1,R1,a2,R2,r=.006,turns=2,per=8,seg=5,seed=0,tail=True,**k):
    """helpers.bind with few triangles: an X of rope round two poles that touch at `at`; a1,R1 the pole on the side of cross(a1,a2). 2*turns*per*seg*2 triangles"""
    a1,a2=unit(V(*a1)),unit(V(*a2)); N_=unit(np.cross(a1,a2)); c=V(*at); o=[]; rng=np.random.default_rng(seed); w=np.linspace(0,2*np.pi,48,endpoint=False)
    for q,sg in enumerate((1,-1)):
        D=unit(a1+sg*a2); E=np.cross(N_,D); sl=lambda x: 1/max(.45,abs(x@E)); k1,k2=1/max(.45,np.linalg.norm(np.cross(a1,D))),1/max(.45,np.linalg.norm(np.cross(a2,D)))   # the rope lies as if pulled tight: round the hull of both poles, cut along its own plane
        g=r*(.85+q*1.0); Q=np.vstack([np.column_stack([np.cos(w)*(R1*k1+g),R1+np.sin(w)*(R1+g)]),np.column_stack([np.cos(w)*(R2*k2+g),-R2+np.sin(w)*(R2+g)])]); H=[]
        for t in np.linspace(0,2*np.pi,180,endpoint=False): u=np.array([math.cos(t),math.sin(t)]); H.append(Q[(Q@u).argmax()])
        H=np.array(H+[H[0]]); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(H,axis=0),axis=1)+1e-9)]); n=int(turns*per)+1; t=(np.arange(n)/per+.06); tt=(t%1)*L[-1]; h=(np.arange(n)/per-turns/2)*r*2.05+rng.normal(0,r*.10,n)
        P=c+E*np.interp(tt,L,H[:,0])[:,None]+N_*np.interp(tt,L,H[:,1])[:,None]+D*h[:,None]
        if tail and q: P=np.vstack([P,P[-1]+unit(P[-1]-c)*r*1.5+[0,0,-r*3],P[-1]+unit(P[-1]-c)*r*2+D*r*2+[0,0,-r*9]])
        o.append(cord(f'{name}{q}',P,r,len(P),seg,**k))
    return o
def board(name,L,W,h,seed,nx=12,k=2,m='drift',end='end',col=(1,1,1),ends=(1,1,1),live=.05,r=.010,M=None,taper=0.,bow=.0,s=(.7,1.5),bump=.0010):
    """a split board along x about its middle: live edges that wander, worn corners, a flat upper side within `bump`; two cut ends. nx rings, k rounds of a corner"""
    rng=np.random.default_rng(seed); a,b=rng.uniform(0,50,2); rs=[]; ph=rng.uniform(0,6.28)
    for i in range(nx):
        x=-L/2+L*i/(nx-1); e=min(i,nx-1-i); f=[.965,1,1][min(e,2)] if nx>3 else 1; w=W*(1-taper*i/(nx-1)); q=rrect(w,h,min(r,h*.42),k) if k else np.array([(w/2,h/2),(-w/2,h/2),(-w/2,-h/2),(w/2,-h/2)]); up=q[:,0]>0; q[:,0]+=np.where(up,1,-1)*0+w*live*np.where(up,nz(x*4.3+a,1.)+.5*nz(x*11+a,4.),nz(x*4.1+b,7.)+.5*nz(x*12+b,2.)); q[:,1]+=np.where(q[:,1]>0,-abs(bump*nz(x*7+a,3.)),bump*2.*nz(x*5+b,9.)); q*=[1-(1-f)*.4,f]; q[:,0]+=bow*math.sin(math.pi*i/(nx-1)+ph*0); rs.append(np.column_stack([np.full(len(q),x+(0 if e else 0)),q]))
    v,f=loft(rs,False,False); n=len(rs[0]); n1=NZ(v*[1.,3.,3.],5.,seed*1.7); n2=NZ(v*[1.,6.,6.],9.,seed+5.); edge=S(np.abs(v[:,1])/(W/2),.86,1.0); c=(1+.13*n1+.08*n2+.10*edge*(v[:,2]>0)-.22*(v[:,2]<-h*.2))[:,None]*np.asarray(col,float); u=boxuv(v,f,1.)*list(s)+[a,b]; o=[add(name,v,np.array(f),m,uv=u,col=c,M=M,smooth=50)]
    for i in (0,nx-1): q=rs[i]; o.append(add(f'{name}_e{i}',q,np.array([(0,j,j+1) if i else (0,j+1,j) for j in range(1,n-1)]),end,uv=np.column_stack([q[:,1]*1.7+.5+.2*nz(a,1.),q[:,2]*1.7+.80]),col=np.full((n,3),1.)*np.asarray(ends,float),M=M,smooth=30))
    return o
def bam(name,P,r,seed=0,seg=8,gap=.30,m='bamboo',col=(1,1,1),r1=None,nodes=2,cut='open',wall=.20,uvl=.8,tone=.10):
    """a bamboo pole through P with few triangles: a ring of swelling at each node (nodes 2: ridge and groove, 1: ridge only, 0: none), hollow ends. nodes at least; seg*2 triangles a ring"""
    P=np.asarray(P,float); L=np.linalg.norm(np.diff(catmull(P,40),axis=0),axis=1).sum(); rng=np.random.default_rng(seed); r1=r if r1 is None else r1; at=rng.uniform(.25,.75)*gap; z=[];k=[];sh=[]
    while at<L-.03:
        g=gap*rng.uniform(.88,1.12); w=r*.13
        if nodes==2: z+=[at-w,at,at+w*1.1]; k+=[1.0,1.085,.975]; sh+=[1.04,.56,.92]
        elif nodes==1: z+=[at]; k+=[1.05]; sh+=[.72]
        at+=g
    z=np.array([0]+z+[L]); k=np.array([1.]+k+[1.]); sh=np.array([.9]+sh+[.9]); C=np.stack([np.interp(z,np.linspace(0,L,200),q) for q in catmull(P,200).T],1); T_,X,Y=frames(C); T_[0],T_[-1]=unit(C[1]-C[0]),unit(C[-1]-C[-2]); n=len(z); t=np.linspace(0,2*np.pi,seg+1)+rng.uniform(0,6.28); rr=k*(r+(r1-r)*z/L)
    v=C[:,None]+(np.cos(t)[None,:,None]*X[:,None]+np.sin(t)[None,:,None]*Y[:,None])*rr[:,None,None]; i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); f=np.stack([g,g+1,g+seg+2,g+seg+1],1); u0,u1=rng.random(2)
    uv=np.stack([np.tile(np.arange(seg+1)/seg*max(1,round(r*6.28/.25)),n)+u0,np.repeat(z/uvl+u1,seg+1)],1); base=np.asarray(col,float)*rng.uniform(1-tone,1+tone); mott=1+.24*NZ(v.reshape(-1,3),7.,seed*2.3); mott=mott.reshape(n,seg+1); mott[:,-1]=mott[:,0]; c=(sh[:,None]*mott)[...,None]*base; b=Bag(); b.add(v.reshape(-1,3),f,uv,c.reshape(-1,3))
    for q,sg in((0,-1),(n-1,1)):   # the cut: pale rim, dark inside, the wall across a little way in
        R0=rr[q]; F_=np.stack([X[q],Y[q]]); ring=lambda R,h: C[q]+(np.cos(t)[:,None]*F_[0]+np.sin(t)[:,None]*F_[1])*R+T_[q]*sg*h
        rs=[(R0,0,1.15),(R0*(1-wall),0,1.15),(R0*(1-wall),0,.40),(R0*(1-wall)*.9,-r*1.6,.10)] if cut=='open' else [(R0,0,.9)]
        V_=[ring(R,h) for R,h,_ in rs]+[np.repeat([C[q]-T_[q]*sg*(r*1.6 if cut=='open' else 0)],seg+1,0)]; cs=[s for *_,s in rs]+[.08 if cut=='open' else .9]; w=np.concatenate(V_); G=[(0,1),(2,3)] if cut=='open' else []; j=np.arange(seg); fs=[np.stack([A*(seg+1)+j,A*(seg+1)+j+1,B*(seg+1)+j+1,B*(seg+1)+j],1) for A,B in G]; fl=[np.concatenate([x[:,[0,1,2]],x[:,[0,2,3]]]) for x in fs]; e=len(V_)-1; fl.append(np.stack([(e-1)*(seg+1)+j,(e-1)*(seg+1)+j+1,e*(seg+1)+j],1) if cut=='open' else np.array([(0,q_,q_+1) for q_ in range(1,seg-1)])); ff=np.concatenate(fl); ff=ff if sg>0 else ff[:,::-1]
        b.add(w,ff,np.stack([np.tile(np.arange(seg+1)/seg*.3,len(V_)),np.repeat(np.arange(len(V_))*.01,seg+1)],1)+.1,np.repeat(cs,seg+1)[:,None]*np.array([1.1,1.0,.82])*np.asarray(col)**.5)
    return b.out(name,m,smooth=50)
def tieround(name,C,R,ax0,ax1,at,r=.005,turns=1.6,per=12,seg=4,seed=0,**k):
    """rope pulled tight round a bundle: C (n,2) centres and R radii of the poles in the plane of ax0, ax1 through `at`"""
    ax0,ax1=V(*ax0),V(*ax1); ax=np.cross(ax0,ax1); w=np.linspace(0,2*np.pi,24,endpoint=False); Q=np.vstack([np.column_stack([np.cos(w),np.sin(w)])*(q+r*.8)+c for c,q in zip(np.asarray(C,float),np.broadcast_to(R,len(C)))]); H=[Q[(Q@[math.cos(t),math.sin(t)]).argmax()] for t in np.linspace(0,2*np.pi,200,endpoint=False)]; H=np.array(H+[H[0]]); g=np.linalg.norm(np.diff(H,axis=0),axis=1); L=np.concatenate([[0],np.cumsum(.22*g/g.sum()+.78/200)]); n=int(turns*per)+1; t=np.arange(n)/per+.13*seed; rng=np.random.default_rng(seed); tt=(t%1)*L[-1]
    P=V(*at)+ax0*np.interp(tt,L,H[:,0])[:,None]+ax1*np.interp(tt,L,H[:,1])[:,None]+ax*((np.arange(n)/per-turns/2)*r*2.1+rng.normal(0,r*.12,n))[:,None]; return cord(name,P,r,n,seg,**k)
def boulder(seed,size,facets=11,lump=.05,pits=1.,tone=(1.,1.,1.),off=(.66,.90),stain=.6,sub=5):
    """a broken block of raised coral rock, worn at the edges, with round holes and runnels on its old faces; put it out with blocks()"""
    P0,F=ico(sub)[:2]; D=P0/np.linalg.norm(P0,axis=1)[:,None]; r=np.random.default_rng(seed); i=np.arange(facets)+.5; z=1-2*i/facets; a=i*2.39996+seed; pl=unit(np.column_stack([np.sqrt(1-z*z)*np.cos(a),np.sqrt(1-z*z)*np.sin(a),z])+r.normal(0,.22,(facets,3))); of=r.uniform(*off,facets)
    q=pl@D.T; R=np.where(q>.05,of[:,None]/np.maximum(q,.05),9.); m=np.minimum(R.min(0),1.10); R=np.minimum(R,1.10); R=np.maximum(m-.030*np.log(np.exp(-(R-m)/1.).sum(0)),.45)
    b,n,f=NZ(D,1.5,seed),NZ(D,3.6,seed+3.),NZ(D,9.,seed+5.); old=S(NZ(D,1.1,seed+9.)+.25*n,-.25,.35); R=R+lump*b*.6+.022*n+.012*f; P=np.zeros(len(D))
    for fr,dp,s0 in((3.2,.105,.40),(6.5,.055,.42),(13.,.022,.44)): v=np.array([mn.voronoi(Vector((d*fr+seed).tolist()))[0][0] for d in D]); P+=dp*(1-S(v,.06,s0))*S(NZ(D,2.2,fr+seed),-.35,.45)*(.25+.75*old)
    ridge=np.abs(NZ(D,2.6,seed+31.)); P+=.045*(1-S(ridge,0,.25))*old; P*=pits; p=D*(R-P)[:,None]*np.asarray(size)/.92
    c=np.clip(1.0-6.*P+.10*b+.16*n+.16*f,.22,1.35)[:,None]; g=(old*stain)[:,None]; return p,F,c*((1-g)*np.array([1.,.94,.83])+g*np.array([.42,.45,.46]))*np.asarray(tone)
def blocks(o,s,p,F,c,m='rock',tris=(1180,290,58,38),edge=.45,dirt=.55):
    full=wear(add(s+'_full',p,F,m,uv=p[:,:2],col=c,smooth=180),edge=edge,dirt=dirt,grain=.06,seed=len(s))
    for l,t in zip(('near','mid','far','shadow'),tris):
        if t: o.shape(s,l); lighter(full,t,f'{s}_{l}',smooth=180)
    bpy.data.objects.remove(full)

def fuse(L,voxel=.012,smooth=6,cut=None):
    """many overlapping closed lumps (p,F[,c]) made one skin, creases softened; cut: nothing below that height"""
    P=[];F=[];n=0
    for q in L: P.append(q[0]); F.append(np.asarray(q[1])+n); n+=len(q[0])
    me=bpy.data.meshes.new('fuse'); me.from_pydata(np.vstack(P).tolist(),[],np.vstack(F).tolist()); ob=bpy.data.objects.new('fuse',me); bpy.context.scene.collection.objects.link(ob)
    m=ob.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=voxel
    if smooth: k=ob.modifiers.new('s','SMOOTH'); k.factor=.5; k.iterations=smooth
    t=ob.modifiers.new('t','TRIANGULATE'); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); p=np.array([v.co[:] for v in e.vertices]); f=np.array([q.vertices[:] for q in e.polygons]); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    if cut is not None: f=f[(p[f][:,:,2]>cut).all(1)]; u,i=np.unique(f,return_inverse=True); p=p[u]; f=i.reshape(-1,3)
    return p,f
def around(p,v,r):
    """mean of v over the points of p within r of each"""
    p=np.asarray(p,np.float32); o=np.empty(len(p))
    for i in range(0,len(p),800): d=((p[i:i+800,None]-p[None])**2).sum(-1)<r*r; o[i:i+800]=(d*v[None]).sum(1)/d.sum(1)
    return o
def nearest(a,b):
    """for each point of b the index of the closest of a"""
    a,b=np.asarray(a,np.float32),np.asarray(b,np.float32); return np.concatenate([((b[i:i+800,None]-a[None])**2).sum(-1).argmin(1) for i in range(0,len(b),800)])

def lash(name,at,a1,R1,a2,R2,r=.005,turns=2,seg=4,seed=0,**k):
    """a square lashing: rope behind the pole a1,R1 above and below, over the pole a2,R2 on both sides of it, tight on both. They touch at `at`; a1's pole lies on the side of -out. 12*turns*seg*2 triangles"""
    a1,a2=unit(V(*a1)),unit(V(*a2)); N_=unit(np.cross(a1,a2))*k.pop('side',1); P=[]; rng=np.random.default_rng(seed)
    for t in range(turns):
        g=r*(.9+1.9*t); w,h=R1+g,R2+g; b=r*.9; Rb=2*R1+b; f=2*R2+b
        for x,z,n in((w,h,-R1),(0,h,-Rb),(-w,h,-R1),(-w,h*.98,.75*R2),(-w,0,f),(-w,-h*.98,.75*R2),(-w,-h,-R1),(0,-h,-Rb),(w,-h,-R1),(w,-h*.98,.75*R2),(w,0,f),(w+r*1.9*(t<turns-1),h*.98,.75*R2)): P.append(V(*at)+a2*x+a1*z+N_*n)
    P.append(P[-1]+a1*r*2.5-N_*R2*.7); return cord(name,np.array(P),r,len(P),seg,**k)
