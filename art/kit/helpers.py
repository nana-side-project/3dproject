# Edges, wear, joints, bamboo, rope, thatch, leaf rosettes, lighter copies. Blender axes: Z up, front = -Y, metres.
from lib import *
from nature import nz, boxpiece, bark_disp
import bmesh
RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z'); RX=lambda a:Matrix.Rotation(math.radians(a),4,'X'); RY=lambda a:Matrix.Rotation(math.radians(a),4,'Y'); MT=Matrix.Translation
hexv=lambda h:np.array(lin(h))
def bevel(ob,w=.006,k=2,angle=35):
    """round the hard edges of any mesh (every made thing needs this: no edge in the sample is knife-sharp)"""
    m=ob.modifiers.new('b','BEVEL'); m.width=w; m.segments=k; m.limit_method='ANGLE'; m.angle_limit=math.radians(angle); m.harden_normals=False; return apply(ob)
def apply(ob):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); ob.modifiers.clear(); ob.data=me; return ob
def lighter(ob,tris,name=None,smooth=60):
    """a copy with about `tris` triangles (edges collapsed, colours and uv kept). Good for solid things; foliage is thinned by building it with fewer leaves.
    smooth: folds sharper than this many degrees stay hard; 180 for stone, clay, skin and all that has no made edge, or thinning leaves razor folds"""
    c=ob.copy(); c.data=ob.data.copy(); bpy.context.collection.objects.link(c); c.name=name or ob.name+'_lt'
    for k,q in NOW.items(): c[k]=q
    n=sum(len(p.vertices)-2 for p in c.data.polygons)
    if n>tris:
        if c.data.has_custom_normals: c.data.normals_split_custom_set([(0,0,0)]*len(c.data.loops))
        b=bmesh.new(); b.from_mesh(c.data); bmesh.ops.triangulate(b,faces=b.faces); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); b.to_mesh(c.data); b.free()   # (the uv seam is kept: uv live on corners)
        m=c.modifiers.new('d','DECIMATE'); m.ratio=tris/max(1,len(c.data.polygons)); m.use_collapse_triangulate=True; m.delimit={'UV'} if False else set(); apply(c); c.data.shade_smooth()
        if smooth<180: c.data.set_sharp_from_angle(angle=math.radians(smooth))
        elif c.data.attributes.get('sharp_edge'): c.data.attributes.remove(c.data.attributes['sharp_edge'])
    return c
def tuck(o,state,near='near',lod='shadow',most=.05,rounds=14):
    """draw the shadow shape in under the near shape, after o.fit: where it stands proud of it, it throws dark patches on the thing itself. most: how far a point may go, as a part of the longest side"""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); W=lambda q:[q.matrix_world@v.co for v in q.data.vertices]; P=[];N=[]
    for q in o.meshes(state,near):
        n3=q.matrix_world.to_3x3().inverted().transposed()
        for v in q.data.vertices: P.append(q.matrix_world@v.co); N.append((n3@v.normal).normalized())
        for t in q.data.polygons: P.append(q.matrix_world@t.center); N.append((n3@t.normal).normalized())
    a,b=o.bounds(state,near); cap=most*float(max(b-a)); eps=cap*.04
    for q in o.meshes(state,lod):
        F=[tuple(t.vertices) for t in q.data.polygons]; X0=np.array([list(c) for c in W(q)]); X=X0.copy()
        for _ in range(rounds):
            T=BVHTree.FromPolygons([Vector(c) for c in X],F); push=np.zeros(len(X)); way=np.zeros_like(X)
            for p,n in zip(P,N):
                _,fn,i,d=T.ray_cast(p-n*eps,n,cap*1.5)
                if i is None or fn.dot(n)<=0: continue
                for v in F[i]: way[v]-=np.array(fn)*d; push[v]=max(push[v],d)
            if push.max()<=0: break
            X+=unit(way)*(push*.6)[:,None]; m=X-X0; l=np.linalg.norm(m,axis=1,keepdims=True); X=X0+m*np.minimum(1,cap/np.maximum(l,1e-9))
        I=q.matrix_world.inverted()
        for v,c in zip(q.data.vertices,X): v.co=I@Vector(c)
        q.data.update()
def wear(ob,edge=.35,dirt=.35,grain=.10,scale=9.,foot=None,seed=0):
    """vertex colour from the shape itself: outer edges rubbed light, hollows dark, slow blotches; foot=(z0,z1): darker and damp towards the ground. Needs vertices to live on: bevel first"""
    me=ob.data; n=len(me.vertices); co=np.empty(n*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); nr=np.empty(n*3,np.float32); me.vertices.foreach_get('normal',nr); nr=nr.reshape(-1,3)
    e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); a,b=np.concatenate([e,e[:,::-1]]).T; d=co[b]-co[a]; l=np.linalg.norm(d,axis=1)+1e-9
    k=np.bincount(a,-(d*nr[a]).sum(1)/l,n)/np.maximum(np.bincount(a,minlength=n),1); blot=np.array([nz(*(p*scale+seed)) for p in co])   # k>0 ridge, <0 hollow
    f=1+edge*np.clip(k*2.2,0,1)*(.7+.6*blot)-dirt*np.clip(-k*2.2,0,1)+grain*blot
    if foot: f*=1-.35*np.clip((foot[1]-co[:,2])/(foot[1]-foot[0]),0,1)
    q=me.attributes['Col']; c=np.empty(n*4,np.float32); q.data.foreach_get('color',c); c=c.reshape(-1,4); c[:,:3]*=np.clip(f,.15,1.8)[:,None]; q.data.foreach_set('color',c.ravel()); return ob
def pipe(name,P,r,m,n=None,seg=12,caps=True,col=(1,1,1),uvs=(.5,.9),swap=False,M=None,smooth=60,disp=None,end=None):
    """a round bar through the points P, ends closed (end: another material for the cut faces, e.g. 'end')"""
    P=np.asarray(P,float); r=[r]*len(P) if np.isscalar(r) else r; n=n or max(2,len(P)*3); v,f,uv,c=tube(P,r,n,seg,uvs=uvs,disp=disp); b=Bag(); b.add(v,f,uv[:,::-1] if swap else uv,c*np.asarray(col)); o=[b.out(name,m,M=M,smooth=180)]
    if caps:
        R=v.reshape(n,seg+1,3)
        for q,s in((0,-1),(n-1,1)):
            ring=R[q][:seg]; cen=ring.mean(0); ax=unit(cen-R[1 if q==0 else n-2][:seg].mean(0)); ro=max(np.linalg.norm(ring-cen,axis=1).max(),1e-6); lip=cen+(ring-cen)*.90+ax*ro*.06
            t=np.linspace(0,2*np.pi,seg,endpoint=False); u=np.stack([np.cos(t),np.sin(t)],1); vs=np.vstack([ring,lip,cen+ax*ro*.07]); uvv=np.vstack([u*.47+.5,u*.42+.5,[.5,.5]]); i=np.arange(seg); j=(i+1)%seg
            fs=np.concatenate([np.stack([i,j,seg+j],1),np.stack([i,seg+j,seg+i],1),np.stack([seg+i,seg+j,np.full(seg,2*seg)],1)]); fs=fs if s>0 else fs[:,::-1]
            o.append(add(f'{name}_end{0 if s<0 else 1}',vs,fs,end or m,uv=uvv,col=np.vstack([np.tile(np.asarray(col)*.8,(seg,1)),np.tile(np.asarray(col),(seg+1,1))]),M=M,smooth=50))
    return o
def culm(name,a,b,r,m='bamboo',seg=12,gap=.28,col=(1,1,1),taper=.88,M=None,seed=0,wall=.18):
    """a bamboo pole from a to b with swollen nodes and open, hollow ends"""
    a,b=V(*a),V(*b); L=np.linalg.norm(b-a); F=np.array(frame(a,b-a))[:3,:3]; rng=np.random.default_rng(seed); z=[];k=[];sh=[]; at=rng.uniform(.2,.8)*gap; nd=[]
    while at<L-.02: nd.append(at); at+=gap*rng.uniform(.88,1.1)
    for q in [0,*nd,L]:
        if q in(0,L): z.append(q);k.append(1);sh.append(.8); continue
        for dz,kk,ss_ in((-.016,1.0,1.),(-.005,1.035,.9),(-.001,1.10,1.12),(.003,1.03,.55),(.010,1.01,.85),(.035,.985,1.)): z.append(q+dz);k.append(kk);sh.append(ss_)
    z,k,sh=map(np.array,(z,k,sh)); o=np.argsort(z); z,k,sh=z[o],k[o],sh[o]; rr=r*k*(1-(1-taper)*z/L); t=np.linspace(0,2*np.pi,seg+1); C=np.stack([np.cos(t),np.sin(t)],1)
    vs=np.concatenate([np.column_stack([C*q,np.full(seg+1,h)]) for q,h in zip(rr,z)]); n=len(z); i,j=np.meshgrid(np.arange(n-1),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); fs=np.stack([g,g+1,g+seg+2,g+seg+1],1)
    uv=np.stack([np.tile(t/(2*np.pi)*max(1,round(r*6.28/.25)),n)+rng.random(),np.repeat(z/.8+rng.random(),seg+1)],1); cc=np.repeat(sh,seg+1)[:,None]*np.asarray(col)*rng.uniform(.92,1.08); bg=Bag(); bg.add(vs@F.T+a,fs,uv,cc)
    for s,h,R0 in((-1,0,rr[0]),(1,L,rr[-1])):   # rim, inside wall, membrane a little way in
        rn=[(R0,h),(R0*(1-wall),h),(R0*(1-wall),h-s*r*1.2),(1e-5,h-s*r*1.2)]; w=np.concatenate([np.column_stack([C*q,np.full(seg+1,hh)]) for q,hh in rn]); i,j=np.meshgrid(np.arange(3),np.arange(seg),indexing='ij'); g=(i*(seg+1)+j).ravel(); ff=np.stack([g,g+1,g+seg+2,g+seg+1],1); ff=ff if s>0 else ff[:,::-1]
        # corners split per face so the rim stays crisp
        w2=w[ff].reshape(-1,3); f2=np.arange(len(w2)).reshape(-1,4); shd=np.array([1.25,1.25,.5,.35])[ff//(seg+1)].reshape(-1,1); bg.add(w2@F.T+a,f2,np.zeros((len(w2),2))+[.1,.1],shd*np.asarray(col))
    return bg.out(name,m,M=M,smooth=50)
def rope(name,P,r,n=None,seg=8,m='rope',col=(1,1,1),M=None):
    """laid rope through P; the twist is in the picture and in a shallow three-lobed section"""
    P=np.asarray(P,float); L=np.linalg.norm(np.diff(catmull(P,60),axis=0),axis=1).sum(); n=n or max(4,int(L/(r*2.2))); v,f,uv,c=tube(P,[r]*len(P),n,seg); uv=np.stack([np.tile(np.linspace(0,1,seg+1),n),np.repeat(np.linspace(0,L/(r*7),n),seg+1)],1); b=Bag(); b.add(v,f,uv,c*np.asarray(col)); return b.out(name,m,M=M,smooth=180)
def lash(name,at,axis,R,r=.006,turns=4,seed=0,**k):
    """rope wound round one pole at `at` (radius R, axis), a little uneven, with a loose tail"""
    F=np.array(frame(at,axis))[:3,:3]; rng=np.random.default_rng(seed); n=turns*12; t=np.linspace(0,turns*2*np.pi,n); h=(t/(2*np.pi)-turns/2)*r*2.05+rng.normal(0,r*.10,n); q=R+r*.85
    P=np.stack([np.cos(t)*q,np.sin(t)*q,h],1); e=P[-1]; P=np.vstack([P,[e+[r*3,r*4,-r*2],e+[r*7,r*6,-r*8],e+[r*8,r*7,-r*14]]]); return rope(name,P@F.T+np.asarray(at),r,n=n*2,seg=6,**k)
def bind(name,at,a1,R1,a2,R2,r=.006,turns=3,seed=0,**k):
    """two poles tied where they cross and touch: at = the point where they touch, a1,R1 the pole on the side of cross(a1,a2), a2,R2 the other. An X of rope on both faces"""
    a1,a2=unit(V(*a1)),unit(V(*a2)); N_=unit(np.cross(a1,a2)); c=V(*at)+N_*(R1-R2); H=R1+R2+r*.75; o=[]; rng=np.random.default_rng(seed)
    for q,sg in enumerate((1,-1)):
        D=unit(a1+sg*a2); E=np.cross(N_,D); W=1.42*max(R1,R2)+r*(1+q); n=turns*20; t=np.linspace(0,turns*2*np.pi,n)+.8; f=lambda x: np.sign(x)*np.abs(x)**.72; h=((t-t[0])/(2*np.pi)-turns/2)*r*2.05+rng.normal(0,r*.06,n)
        P=c+N_*(f(np.cos(t))*(H+q*r*1.1))[:,None]+E*(f(np.sin(t))*W)[:,None]+D*h[:,None]; o.append(rope(f'{name}{q}',P,r,n=n*2,seg=6,**k))
    return o
def thatch(bag,o,down,across,L,W,n,rng,thick=.03,lift=.0,shag=.06,col=(1,1,1)):
    """a course of thatch: n bundles laid down the slope from o; ragged ends. bag goes out as 'thatch' (double-sided in the page)"""
    d,a=unit(V(*down)),unit(V(*across)); nn=np.cross(a,d); nn=nn if nn[2]>0 else -nn
    for i in range(n):
        w=W/n*rng.uniform(1.2,1.7); x=(i+.5)/n*W+rng.normal(0,W/n*.2); l=L*(1+rng.normal(0,shag)); s=np.linspace(0,1,4); C=V(*o)+a*x+d*(s*l)[:,None]+nn*(thick*(.6+.6*np.sin(s*2.4))+lift*s+rng.normal(0,thick*.15))[:,None]
        ww=w*np.array([.42,.5,.47,.30]); vs=np.concatenate([C-a*ww[:,None],C+nn*thick*.45,C+a*ww[:,None]]); i_=np.arange(3); f=np.concatenate([np.stack([i_,i_+4,i_+5,i_+1],1),np.stack([i_+4,i_+8,i_+9,i_+5],1)])[:,::-1]
        u=rng.random(); uv=np.stack([u+np.repeat([0,w/2,w],4)*1.4,np.tile(s*l,3)*1.4+rng.random()],1); t=rng.uniform(.80,1.12)*np.array([.62,.85,1.,1.12]); bag.add(vs,f,uv,np.tile(t,3)[:,None]*np.asarray(col))
def rosettes(bag,pos,axis,out,leaf,per,rng,shape='scae',width=.5,detail=(8,6,4),el=(-.25,1.3),lum=None,dark=(.70,.32),young=.68,old=.10,tint=(1,1,.94),bend=(.10,.26),notch=0,whorl=None,rank=None,yaw=.12,size=(1.02,-.55)):
    """leaves in spirals at shoot tips. pos, axis, out (n,3): tip, shoot direction, direction away from the plant's heart; per: leaves a tip;
    detail: triangles for outer, middle, inner leaves; lum (n,): size and brightness by tip; whorl: leaves in opposite pairs if 2"""
    detail=(tuple(detail)*3)[:3] if len(detail)<3 else detail; n=len(pos); pos,axis,out=[np.asarray(q,float) for q in(pos,axis,out)]; lum=np.ones(n) if lum is None else lum; t1=unit(np.cross(axis,rng.normal(0,1,(n,3)))); t2=np.cross(axis,t1)
    for j in range(per):
        f=j/max(1,per-1); a=(j*2.39996 if whorl!=2 else j%2*math.pi+(j//2)*math.pi/2)+rng.normal(0,yaw,n); e=el[0]+(el[1]-el[0]+.25)*f**1.3+rng.normal(0,.10,n); s=(size[0]+size[1]*f**2)*rng.uniform(.88,1.1,n)*(.8+.2*lum)
        side=t1*np.cos(a)[:,None]+t2*np.sin(a)[:,None]; dd=side*np.cos(e)[:,None]+axis*np.sin(e)[:,None]; q=(dark[0]+dark[1]*np.clip(out[:,2],0,1))*lum*rng.uniform(.9,1.1,n)
        col=np.where(rng.random(n)<.6,0,1); col=np.where(f>young,2,col); col=np.where((f<.12)&(rng.random(n)<old),3,col); D=detail[0] if f<.5 else detail[1] if f<.78 else detail[-1]
        leaves(bag,pos+axis*(.15*leaf*f)+side*.05*leaf,dd,axis*np.cos(e)[:,None]-side*np.sin(e)[:,None],leaf*s,leaf*width*s,rng.uniform(*bend,n)*(1-.5*f),rng.uniform(.05,.10,n),col,np.stack([q*tint[0],q*tint[1],q*tint[2]],1),shape,out,notch=notch,detail=D,rank=None if rank is None else (rank+j*.0137)%1)
def mound(n,rng,low=.02,wob=.09):
    """n directions spread evenly over a dome (golden spiral), z from 1 down to low"""
    g=np.arange(n)+.5; z=1-(1-low)*g/n; p=g*2.39996; h=np.sqrt(np.maximum(0,1-z*z)); return unit(np.stack([np.cos(p)*h,np.sin(p)*h,z],1)+rng.normal(0,wob,(n,3)))
def blob(name,m,c,rad,sub=2,seed=1,rough=.12,col=(1,1,1),flat=None,shade=(.6,1.)):
    """a lumpy closed body: hearts of far shrubs, clay lumps, soil heaps. flat: cut level at this height"""
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); v=np.array([q.co[:] for q in bm.verts]); f=np.array([[q.index for q in p.verts] for p in bm.faces]); bm.free(); k=1+rough*np.array([nz(*(q*1.7+seed))+.5*nz(*(q*4+seed)) for q in v])*1.6
    p=v*k[:,None]*np.asarray(rad)+np.asarray(c); 
    if flat is not None: p[:,2]=np.maximum(p[:,2],flat)
    s=shade[0]+(shade[1]-shade[0])*np.clip(v[:,2]*.5+.5,0,1); return add(name,p,f,m,uv=np.stack([np.arctan2(v[:,1],v[:,0])/6.283*3,v[:,2]*.5+.5],1),col=s[:,None]*np.asarray(col),smooth=180)
