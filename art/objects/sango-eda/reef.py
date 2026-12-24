"""What every coral of the reef shares: a mesh that carries aTip, tubes and tips along a growth line, today's reach. (Blender axes: z up; unit colony, as the island scales it.)"""
import os,sys,json; from helpers import *
import mats
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
SIZES=json.load(open(HERE+'../../model-sizes.json'))
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
mix=lambda a,b,t:np.asarray(a,float)*(1-np.asarray(t,float)[...,None])+np.asarray(b,float)*np.asarray(t,float)[...,None]
NZ=lambda P,f=1.,s=0.:np.array([nz(*(q*f+s)) for q in np.asarray(P,float)])
class Soup:
    """pieces of one mesh, each vertex with uv, colour and aTip (0 where it stands on the rock, 1 where it grows)"""
    def __init__(s): s.v=[];s.f=[];s.u=[];s.c=[];s.t=[];s.n=0
    def add(s,v,f,u,c,t):
        v=np.asarray(v,float); f=np.asarray(f,int); n=len(v)
        if f.shape[1]==4: f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
        s.v.append(v); s.f.append(f+s.n); s.u.append(np.asarray(u,float)); s.c.append(np.broadcast_to(np.asarray(c,float),(n,3))); s.t.append(np.broadcast_to(np.asarray(t,float),(n,)).copy()); s.n+=n
    def all(s): return [np.concatenate(q) for q in(s.v,s.f,s.u,s.c,s.t)]
    def tris(s): return sum(map(len,s.f))
    def out(s,name,m,v=None,smooth=180,**k):
        V_,F,u,c,t=s.all(); return add(name,V_ if v is None else v,F,m,uv=u,col=c,smooth=smooth,data={'_ATIP':np.clip(t,0,1)},**k)
def path_frames(C):
    T_=unit(np.gradient(C,axis=0)) if len(C)>2 else np.tile(unit(C[1]-C[0]),(2,1)); a=np.array([1.,0,0]) if abs(T_[0][0])<.8 else np.array([0,1.,0]); n=unit(np.cross(T_[0],a)); X=[n]
    for i in range(1,len(C)): n=unit(n-T_[i]*np.dot(n,T_[i])); X.append(n)
    X=np.array(X); return T_,X,np.cross(T_,X)
def finger(b,C,r,t,seg,col,tile=.09,round_=2,knob=0.,rng=None,uv0=(0,0),reps=None,spike=False,dimple=False,twist=.5,cap=1.25):
    """a coral finger along the points C, radii r, aTip t (all n). round_: rings of its rounded end (0: one point); spike: no rings, a cone of `seg` triangles; col: (n,3); knob: how far its cups stand out at the outline"""
    C=np.asarray(C,float); n=len(C); r=np.broadcast_to(np.asarray(r,float),(n,)); t=np.broadcast_to(np.asarray(t,float),(n,)); col=np.broadcast_to(np.asarray(col,float),(n,3)); T_,X,Y=path_frames(C); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])
    P=[(C[i],r[i],T_[i],X[i],Y[i],t[i],col[i],L[i]) for i in range(n)]
    if spike: P=P[:-1]; tip=(C[-1],T_[-1],t[-1],col[-1],L[-1])
    else:
        e=P[-1]
        for k in range(1,round_): a=math.pi/2*k/round_; P.append((e[0]+e[2]*e[1]*1.25*math.sin(a),e[1]*math.cos(a),e[2],e[3],e[4],e[5]+(1-e[5])*k/round_,e[6],e[7]+e[1]*a))
        tip=(e[0]+e[2]*e[1]*(cap if not dimple else .95),e[2],1.,e[6]*(1 if not dimple else .62),e[7]+e[1]*1.6)
    m=len(P); reps=reps or max(1,round(2*np.pi*float(np.mean(r))/tile)); th=np.linspace(0,2*np.pi,seg+1); vs=[];us=[];cs=[];ts=[]
    for i,(c,q,T1,x,y,tt,cc,l) in enumerate(P):
        a=th+(np.pi/seg)*(i%2)*2*twist*.5; k=np.ones(seg+1)
        if knob and 0<i<n: k=1+knob*(1 if rng is None else rng.uniform(.4,1.3,seg+1))*np.where((np.arange(seg+1)+i)%2,1,-1.); k[-1]=k[0]
        vs.append(c+np.outer(np.cos(a)*k*q,x)+np.outer(np.sin(a)*k*q,y)); us.append(np.stack([a/(2*np.pi)*reps+uv0[0],np.full(seg+1,l/tile+uv0[1])],1)); cs.append(np.tile(cc,(seg+1,1))); ts.append(np.full(seg+1,tt))
    f=[]
    for i in range(m-1):
        for j in range(seg):
            a,b_=i*(seg+1)+j,(i+1)*(seg+1)+j
            f+=[(a,a+1,b_),(a+1,b_+1,b_)] if i%2==0 else [(a,b_+1,b_),(a,a+1,b_+1)]
    k=m*(seg+1); vs.append(np.tile(tip[0],(seg,1))); us.append(np.stack([(np.arange(seg)+.5)/seg*reps+uv0[0],np.full(seg,tip[4]/tile+uv0[1])],1)); cs.append(np.tile(tip[3],(seg,1))); ts.append(np.full(seg,tip[2])); f+=[((m-1)*(seg+1)+j,(m-1)*(seg+1)+j+1,k+j) for j in range(seg)]
    b.add(np.concatenate(vs),f,np.concatenate(us),np.concatenate(cs),np.concatenate(ts))
# ---- today's shapes: box, and how far each sixth of the height reaches (src/ocean/substrate.ts: profileOf)
def reach(key,up): return np.array([SIZES[f'coral {key} {"close up " if up else ""}reach {i}'] for i in range(6)])
def widest(P,lo,h):
    i=np.clip(((P[:,2]-lo)/h*6).astype(int),0,5); q=np.hypot(P[:,0],P[:,1]); return np.array([q[i==k].max() if (i==k).any() else 0 for k in range(6)])
def room(key):
    """the most any point may stand out at each height: the wider of today's two versions, a sixth of the height at a time, joined smoothly"""
    a=reach(key,False); 
    try: b=reach(key,True)
    except KeyError: b=a
    return np.maximum(a,b)
def inbox(v,F,R=None):
    """onto today's box (given in island axes), and then no wider than today at any height"""
    lo=np.array([F['min'][0],-F['max'][2],F['min'][1]]); hi=np.array([F['max'][0],-F['min'][2],F['max'][1]]); k0=None; h=hi[2]-lo[2]
    for _ in range(12 if R is not None else 1):
        a,b=v.min(0),v.max(0); k=(hi-lo)/(b-a); k0=k if k0 is None else k0*k; v=(v-a)*k+lo
        if R is None: break
        i=np.clip(((v[:,2]-lo[2])/h*6).astype(int),0,5); q=np.hypot(v[:,0],v[:,1]); lim=np.maximum(R[i],.03)*.999; m=np.minimum(1,lim/np.maximum(q,1e-9)); v=v*np.stack([m,m,np.ones_like(m)],1)
    a,b=v.min(0),v.max(0); v=(v-a)*((hi-lo)/(b-a))+lo; return v,k0
def keep(B,n):
    """the n branches that matter most to the outline, none without the one it grows from"""
    L=sorted(range(len(B)),key=lambda i:-B[i]['w']*np.linalg.norm(B[i]['P'][-1]-B[i]['P'][0])); K=set()
    for i in L:
        c=[]; j=i
        while j is not None and j not in K: c.append(j); j=B[j].get('up')
        if len(K)+len(c)<=n: K.update(c)
    return [B[i] for i in sorted(K)]
def report(o,st,key,log=[]):
    F=o.frozen(st); lo,h=F['min'][1],F['max'][1]-F['min'][1]
    for l in('near','mid','far'):
        P=o.points(st,l); P=np.stack([P[:,0],P[:,2],P[:,1]],1); w=widest(P,lo,h); m=np.maximum(reach(key,False),room(key)); print(f'  {st}/{l} reach',' '.join(f'{a:.2f}/{b:.2f}' for a,b in zip(w,m)),'WIDER' if (w>m*(1.01 if l=='near' else 1.05)+.004).any() else 'inside')
def pal(i,k,kind): return [np.array(q) for q in PALETTE[kind][i]][k]
PALETTE=dict(branch=[[[.62,.50,.36],[.88,.82,.72]],[[.44,.47,.40],[.45,.62,.88]],[[.55,.38,.55],[.88,.66,.86]],[[.40,.50,.30],[.72,.88,.55]],[[.74,.70,.58],[.96,.86,.76]]],
 thicket=[[[.86,.56,.22],[.94,.80,.50]],[[.80,.54,.18],[.92,.76,.42]]],table=[[[.40,.33,.22],[.58,.52,.38]]])

def zip_(A,B):
    """triangles between two rings of unlike count, each a list of (index, angle), counter-clockwise from above when A is inside"""
    f=[];i=j=0;n,m=len(A),len(B); a0=lambda i:A[i%n][1]+2*np.pi*(i//n); b0=lambda j:B[j%m][1]+2*np.pi*(j//m)
    while i<n or j<m:
        if j>=m or (i<n and a0(i+1)<=b0(j+1)): f.append((A[i%n][0],B[j%m][0],A[(i+1)%n][0])); i+=1
        else: f.append((A[i%n][0],B[j%m][0],B[(j+1)%m][0])); j+=1
    return f
def dome(counts,end=np.pi/2,first=None):
    """directions over a half ball in rings of the given counts, the pole first: unit vectors, (angle from the pole, angle round), triangles"""
    m=len(counts); T_=[0.]; A=[0.]; I=[]; f=[]; k=1
    for i,c in enumerate(counts):
        a=(np.arange(c)+.5*(i%2))/c*2*np.pi; T_+=[end*(i+1)/m]*c; A+=list(a); I.append([(k+j,x) for j,x in enumerate(a)]); k+=c
    f=[(0,I[0][j][0],I[0][(j+1)%counts[0]][0]) for j in range(counts[0])]
    for a,b in zip(I,I[1:]): f+=zip_(a,b)
    T_=np.array(T_); A=np.array(A); return np.stack([np.sin(T_)*np.cos(A),np.sin(T_)*np.sin(A),np.cos(T_)],1),T_,A,np.array(f)
def three(q,seed,k=.92):
    """the picture laid on from three sides, each face from the side it looks to most"""
    me=q.data; vn=np.array([v.normal[:] for v in me.vertices]); co=np.array([v.co[:] for v in me.vertices]); uv=me.uv_layers[0].data
    for t in me.polygons:
        n=np.abs(vn[list(t.vertices)].mean(0)+np.array(t.normal[:])*.5)*[1,1,1.25]; a=int(n.argmax()); i,j=[(1,2),(0,2),(0,1)][a]
        for l,vi in zip(t.loop_indices,t.vertices): uv[l].uv=(co[vi][i]*k+a*.37+seed*.13,co[vi][j]*k+a*.21)

def welded(V_,F):
    """smooth normals that take points in one place as one, so that no line shows where the picture is sewn together"""
    q=np.round(V_,5); _,i=np.unique(q,axis=0,return_inverse=True); i=i.ravel(); n=np.cross(V_[F[:,1]]-V_[F[:,0]],V_[F[:,2]]-V_[F[:,0]]); N=np.zeros((i.max()+1,3)); [np.add.at(N,i[F[:,k]],n) for k in range(3)]; return unit(N[i]+1e-12)
