# Shapes: rings, lofts, lathes, tubes, welded limbs, leaves. Blender axes (Z up, front = -Y), metres.
import bpy, numpy as np, math
from mathutils import Matrix, Vector, noise as mn
from paths import TEX as T, PH
MATS={}; TRIS={}
NOW={}   # state, lod and part that new meshes belong to (set by obj.Obj.shape)
def V(*a): return np.array(a,float)
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)
def unit(v): v=np.asarray(v,float); return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def material(m):
    """a material is only a name here: how each looks is written once, in mats.py"""
    from mats import MAT
    if m not in MAT: raise SystemExit(f"unknown material '{m}': one of {', '.join(MAT)} (own ones: mats.extra)")
    if m not in MATS: MATS[m]=bpy.data.materials.new(m)
    return MATS[m]
def add(name,vs,fs,m,uv=None,col=None,M=None,smooth=38,normals=None,group=None,sway=None,pbr=None,data=None):
    """uv: per-vertex (n,2) or per-loop; col per-vertex (n,3), linear light, multiplies the texture, 1 = as painted;
    smooth: edges sharper than this many degrees stay hard; sway per-vertex (n,4), see RULES; pbr: (roughness, metal, clear coat, wear) for 'dot' only;
    data: {'_APART': (n,) or (n,k)}: numbers of your own for each vertex, stored as they are (what a shader of the island already reads: RULES)"""
    vs=np.asarray(vs,float); me=bpy.data.meshes.new(name)
    LISTY=False
    if isinstance(fs,np.ndarray): 
        k=fs.shape[1]; me.vertices.add(len(vs)); me.vertices.foreach_set('co',vs.ravel()); me.loops.add(fs.size); me.loops.foreach_set('vertex_index',fs.ravel().astype(np.int32))
        me.polygons.add(len(fs)); me.polygons.foreach_set('loop_start',np.arange(0,fs.size,k,dtype=np.int32)); me.update(calc_edges=True)
    else: me.from_pydata(vs.tolist(),[],[list(map(int,f)) for f in fs]); me.update()
    LISTY=not isinstance(fs,np.ndarray)
    li=np.empty(len(me.loops),np.int32); me.loops.foreach_get('vertex_index',li)
    if uv is not None:
        uv=np.asarray(uv,float); l=me.uv_layers.new(name='UVMap'); d=uv[li] if len(uv)==len(vs) else uv; l.data.foreach_set('uv',d.ravel().astype(np.float32))
    a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); c=np.ones((len(vs),4),np.float32)
    if col is not None: col=np.asarray(col); c[:,:col.shape[1]]=col
    a.data.foreach_set('color',c.ravel())
    if sway is not None:
        sw=me.color_attributes.new('Sway','FLOAT_COLOR','POINT'); sw.data.foreach_set('color',np.asarray(sway,np.float32).ravel())
    for k_,a_ in (data or {}).items():
        a_=np.asarray(a_,np.float32); a_=a_.reshape(len(a_),-1)
        for j_ in range(a_.shape[1]): me.attributes.new(f'{k_}.{j_}','FLOAT','POINT').data.foreach_set('value',a_[:,j_].copy())
    me.materials.append(material(m) if isinstance(m,str) else m)
    if smooth: 
        me.shade_smooth()
        if smooth<180: me.set_sharp_from_angle(angle=math.radians(smooth))
    if LISTY:
        import bmesh; bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if normals is not None: me.normals_split_custom_set_from_vertices(np.asarray(normals).tolist())
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    if M is not None: ob.matrix_world=M
    for k,q in NOW.items(): ob[k]=q
    if pbr is not None: ob['pbr']=[float(x) for x in pbr]
    t=sum(len(p.vertices)-2 for p in me.polygons) if not isinstance(fs,np.ndarray) else len(fs)*(fs.shape[1]-2)
    g=group or name; TRIS[g]=TRIS.get(g,0)+t
    return ob
def boxuv(vs,fs,s):
    """per-loop box projection"""
    out=[]
    for f in fs:
        p=vs[list(f)]; n=np.cross(p[1]-p[0],p[2]-p[0]) if len(f)<5 else np.cross(p[len(f)//3]-p[0],p[2*len(f)//3]-p[0]); a=np.argmax(np.abs(n)); i,j=[(1,2),(0,2),(0,1)][a]
        out.append(p[:,[i,j]]*s)
    return np.concatenate(out)
# --- rings and lofts
def sq(a,b,n,N=48):
    t=np.linspace(0,2*np.pi,N,endpoint=False)+np.pi/N; c,s=np.cos(t),np.sin(t)
    return np.stack([a*np.sign(c)*np.abs(c)**(2/n),b*np.sign(s)*np.abs(s)**(2/n)],1)
def rrect(w,d,r,k=6):
    r=min(r,w/2-1e-5,d/2-1e-5); P=[]
    for cx,cy,a in((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)):
        for i in range(k+1): t=math.radians(a+90*i/k); P.append((cx+r*math.cos(t),cy+r*math.sin(t)))
    return np.array(P)
def loft(rings,cap0=True,cap1=True):
    """rings: list of (n,3) arrays, counter-clockwise seen from the end"""
    n=len(rings[0]); vs=np.concatenate(rings); fs=[]
    for i in range(len(rings)-1):
        a,b=i*n,(i+1)*n
        fs+=[(a+j,a+(j+1)%n,b+(j+1)%n,b+j) for j in range(n)]
    if cap0: fs.append(tuple(range(n-1,-1,-1)))
    if cap1: e=(len(rings)-1)*n; fs.append(tuple(range(e,e+n)))
    return vs,fs
def z3(r2,z): return np.column_stack([r2,np.full(len(r2),z)])
def rbox(w,d,h,r,R=None,k=3,ck=5):
    """box centred at origin, edge bevel r (k segments), vertical corner radius R"""
    R=R or r*1.6; rs=[]
    for i in range(k+1): t=math.pi/2*i/k; ins=r*(1-math.sin(t)); rs.append(z3(rrect(w-2*ins,d-2*ins,max(R-ins,1e-4),ck),-h/2+r*(1-math.cos(t))))
    for i in range(k+1): t=math.pi/2*i/k; ins=r*(1-math.cos(t)); rs.append(z3(rrect(w-2*ins,d-2*ins,max(R-ins,1e-4),ck),h/2-r+r*math.sin(t)))
    return loft(rs)
def lathe(prof,seg=28,M=None):
    """prof: (r,z[,shade]) bottom to top around +Z"""
    t=np.linspace(0,2*np.pi,seg,endpoint=False); rs=[]; cs=[]
    for p in prof: rs.append(np.column_stack([p[0]*np.cos(t),p[0]*np.sin(t),np.full(seg,p[1])])); cs.append(np.full(seg,p[2] if len(p)>2 else 1.))
    v,f=loft(rs); return v,f,np.concatenate(cs)[:,None]*np.ones((1,3))
def frame(o,z,x=(0,0,1)):
    """matrix at o whose +Z is z, X as close to x as possible"""
    z=Vector(z).normalized(); x=Vector(x); x=x-z*x.dot(z)
    if x.length<1e-4: x=Vector((1,0,0))-z*z.x
    x.normalize(); y=z.cross(x); return Matrix(((x.x,y.x,z.x,o[0]),(x.y,y.y,z.y,o[1]),(x.z,y.z,z.z,o[2]),(0,0,0,1)))
# --- curves and skinned tubes
def catmull(P,n):
    P=np.asarray(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); u=np.linspace(0,len(P)-1-1e-9,n); i=u.astype(int); t=(u-i)[:,None]
    a,b,c,d=Q[i],Q[i+1],Q[i+2],Q[i+3]; return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3)
def frames(C):
    T_=unit(np.gradient(C,axis=0)); n=np.cross(T_[0],[0,0,1.]) ; n=n if np.linalg.norm(n)>.05 else np.cross(T_[0],[0,1.,0]); n=unit(n); X=[n]
    for i in range(1,len(C)): n=n-T_[i]*np.dot(n,T_[i]); n=unit(n); X.append(n)
    X=np.array(X); return T_,X,np.cross(T_,X)
def sdf(p,caps,k):
    """smooth union of tapered capsules: p (n,3), caps list (a,b,ra,rb)"""
    a=np.array([c[0] for c in caps]);b=np.array([c[1] for c in caps]);ra=np.array([c[2] for c in caps]);rb=np.array([c[3] for c in caps])
    ba=b-a; pa=p[:,None]-a; h=np.clip((pa*ba).sum(-1)/np.maximum((ba**2).sum(-1),1e-9),0,1); d=np.linalg.norm(pa-ba*h[...,None],axis=-1)-(ra+(rb-ra)*h)
    if len(caps[0])>4:   # hard union inside one limb, smooth between limbs
        g=np.array([c[4] for c in caps]); d=np.stack([d[:,g==q].min(1) for q in np.unique(g)],1)
    m=d.min(1,keepdims=True); return m[:,0]-k*np.log(np.exp(-(d-m)/k).sum(1))
def tube(P,r,n,seg,caps=None,k=.05,disp=None,shrink=1.,uvs=(1,1),dive=0,dive0=0):
    """tube through P with radii r; if caps, each vertex is pushed out to the smooth union so limbs weld into each other"""
    P=np.asarray(P,float); C=catmull(P,n); rr=np.interp(np.linspace(0,len(P)-1,n),np.arange(len(P)),r); T_,X,Y=frames(C)
    th=np.linspace(0,2*np.pi,seg+1); D=(np.cos(th)[None,:,None]*X[:,None]+np.sin(th)[None,:,None]*Y[:,None]); R=np.repeat(rr[:,None],seg+1,1)
    if caps is not None:
        O=np.repeat(C[:,None],seg+1,1).reshape(-1,3); Dd=D.reshape(-1,3); lo=np.zeros(len(O)); hi=np.full(len(O),0.); step=(rr.max()*3.0)/22; alive=np.ones(len(O),bool); q=R.reshape(-1)*.7
        for _ in range(26):
            s=sdf(O+Dd*q[:,None],caps,k); q=q+np.where(alive,np.maximum(-s*.9,0),0); alive&=(-s>5e-4)
        cap=R.reshape(-1)*2.4; R=np.minimum(q,cap).reshape(n,seg+1)
    if dive: t=np.clip((np.linspace(0,1,n)-1+dive)/dive,0,1); R=R*(1-.75*t*t*(3-2*t))[:,None]
    if dive0: t=np.clip((dive0-np.linspace(0,1,n))/dive0,0,1); R=R*(1-.35*t*t*(3-2*t))[:,None]
    L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))])
    col=np.ones((n,seg+1))
    if disp is not None:
        for i in range(n):
            for j in range(seg): dd,cc=disp(th[j],L[i],R[i,j],C[i]+D[i,j]*R[i,j]); R[i,j]+=dd; col[i,j]=cc
            R[i,seg]=R[i,0]; col[i,seg]=col[i,0]
    vs=(C[:,None]+D*(R*shrink)[...,None]).reshape(-1,3)
    c0=2*math.pi*np.mean(rr); reps=max(1,round(c0/uvs[0])); uv=np.stack([np.repeat((th/(2*np.pi)*reps)[None],n,0),np.repeat((L/uvs[1])[:,None],seg+1,1)],-1).reshape(-1,2)
    i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); a=(i*(seg+1)+j).ravel(); f=np.stack([a,a+1,a+seg+2,a+seg+1],1)
    return vs,f,uv,np.repeat(col.reshape(-1,1),3,1)
class Bag:
    """collects pieces into one mesh"""
    def __init__(s): s.v=[];s.f=[];s.uv=[];s.c=[];s.n=0;s.nr=[];s.sw=[]
    def add(s,v,f,uv,c=None,nr=None,sw=None):
        """faces are triangles or quads; quads are split, so both can share a bag"""
        v=np.asarray(v,float); f=np.asarray(f)
        if f.shape[1]==4: f=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]])
        s.v.append(v); s.f.append(f+s.n); s.n+=len(v); s.uv.append(uv); s.c.append(np.ones((len(v),3)) if c is None else np.asarray(c,float)); s.sw.append(np.zeros((len(v),4)) if sw is None else sw)
        if nr is not None: s.nr.append(nr)
    def tris(s): return sum(len(f) for f in s.f)
    def out(s,name,m,**k):
        if not s.v: return None
        sw=np.concatenate(s.sw); return add(name,np.concatenate(s.v),np.concatenate(s.f),m,uv=np.concatenate(s.uv),col=np.concatenate(s.c),normals=np.concatenate(s.nr) if s.nr else None,sway=sw if sw.any() else None,**k)
# --- leaves without alpha: true oval outlines. detail = triangles per leaf: 8 as in the sample, 6 and 4 where nobody stands close, 2 a folded kite
SHAPES=dict(pand=[(.12,.42),(.46,.50),(.80,.34)],calo=[(.17,.37),(.5,.5),(.84,.36)],scae=[(.25,.22),(.60,.44),(.88,.42)],vine=[(.10,.40),(.50,.52),(.92,.36)],helio=[(.22,.26),(.58,.42),(.86,.30)],hau=[(.06,.40),(.36,.54),(.76,.30)],hern=[(.10,.44),(.40,.50),(.78,.30)],fig=[(.20,.32),(.52,.46),(.82,.32)])
LF={8:np.array([[0,3,1],[3,4,1],[4,5,1],[5,2,1],[0,1,6],[6,1,7],[7,1,8],[8,1,2]])[:,::-1],
    6:np.array([[0,3,1],[3,4,1],[4,2,1],[0,1,5],[5,1,6],[6,1,2]])[:,::-1],4:np.array([[0,3,1],[3,2,1],[0,1,4],[4,1,2]])[:,::-1],2:np.array([[0,2,1],[0,3,2]])}
def leaves(bag,P,Dr,Up,L,W,bend,fold,colm,tint,shape='calo',soft=None,rng=None,notch=0,detail=8,rank=None):
    """n leaves at once. P foot, Dr direction, Up upper side (n,3); L,W length and width, bend, fold, colm atlas column (0 fresh 1 dark 2 young 3 old) (n,); tint (n,3);
    soft: (n,3) directions the normals lean to, so foliage shades as a mass; rank 0..1: the order leaves go in as the plant gets far"""
    P,Dr,Up,L,W,bend,fold,colm,tint=[np.asarray(q,float) for q in(P,Dr,Up,L,W,bend,fold,colm,tint)]; n=len(P)
    if n==0: return
    sh=SHAPES[shape]
    if detail==8: us=[s[1] for s in sh]; vs_=[s[0] for s in sh]; rib=[0,.52,1-notch]
    elif detail==6: us=[(sh[0][1]+sh[1][1])/2,sh[2][1]]; vs_=[(sh[0][0]+sh[1][0])/2,sh[2][0]]; rib=[0,.52,1-notch]
    else: k=max(sh,key=lambda s:s[1]); us=[k[1]*(1.08 if detail==4 else 1.12)]; vs_=[k[0]]; rib=[0,.52,1-notch] if detail==4 else [0,1-notch]
    if detail==2: u=np.array([0,-us[0],0,us[0]]); v=np.array([0,vs_[0],1-notch,vs_[0]])
    else: u=np.array([0,0,0]+[-a for a in us]+us); v=np.array(rib+vs_+vs_)
    m=len(u); Dr=unit(Dr); Up=unit(Up-Dr*(Up*Dr).sum(1,keepdims=True)); S=np.cross(Dr,Up)
    hz=-bend[:,None]*v[None]**2+fold[:,None]*np.abs(u)[None]*2*np.where((v>0)&(v<1),1,0)
    vs=P[:,None]+Dr[:,None]*(v[None]*L[:,None])[...,None]+S[:,None]*(u[None]*W[:,None])[...,None]+Up[:,None]*(hz*L[:,None])[...,None]
    dz=-2*bend[:,None]*v[None]; nr=unit(Up[:,None]-Dr[:,None]*dz[...,None]-S[:,None]*(np.sign(u)[None]*fold[:,None]*L[:,None]/np.maximum(W[:,None],1e-6)*1.2)[...,None])
    if soft is not None: nr=unit(nr*.72+unit(soft)[:,None]*.28)
    uv=np.stack([(colm[:,None]+.5+u[None]*.94)/4,np.repeat(v[None],n,0)*.98+.01],-1)
    f=(np.arange(n)[:,None,None]*m+LF[detail][None]).reshape(-1,3); at=(np.arange(n)+bag.n)*.6180339%1
    sw=np.stack([np.repeat(v[None],n,0),np.repeat(at[:,None],m,1),np.zeros((n,m)),np.repeat((at if rank is None else np.asarray(rank,float))[:,None],m,1)],-1)
    bag.add(vs.reshape(-1,3),f,uv.reshape(-1,2),np.repeat(tint,m,0),nr.reshape(-1,3),sw.reshape(-1,4))
