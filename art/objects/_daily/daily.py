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
def revolve(name,prof,seg,m,shape=None,colour=None,M=None,smooth=180,close=True,vscale=1.,poles=(True,True)):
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
    c=np.ones((len(p),3)) if colour is None else colour(p,T_,s_); return add(name,p,np.concatenate(F),m,uv=np.concatenate(U).reshape(-1,2),col=c,M=M,smooth=smooth)
def along(P,n):
    """a smooth line through the 2d points P, n points spread by length"""
    C=catmull(np.column_stack([P,np.zeros(len(P))]),400)[:,:2]; L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]); w=np.linspace(0,L[-1],n) if np.isscalar(n) else np.asarray(n)*L[-1]; return np.stack([np.interp(w,L,C[:,0]),np.interp(w,L,C[:,1])],1)
def outward(P,F):
    """faces turned so that the closed body's outside is outside"""
    F=np.asarray(F); return F if np.einsum('ij,ij->i',P[F[:,0]],np.cross(P[F[:,1]],P[F[:,2]])).sum()>0 else F[:,::-1]
def at_heights(P,Z,n=600):
    """the smooth line through P cut at these heights (P rising)"""
    C=catmull(np.column_stack([P,np.zeros(len(P))]),n)[:,:2]; return np.stack([np.interp(Z,C[:,1],C[:,0]),Z],1)
