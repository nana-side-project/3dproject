# bakes sky light and sun bounce per vertex in Cycles, merges by material, writes one GLB
import bpy,numpy as np,sys,json,struct,io,math,time,os
from mathutils import Matrix,Vector
from PIL import Image
S='/tmp/claude-0/s/752797339573/scratchpad/style-B/'; HERE=S+'live/build/'; sys.path.insert(0,S+'scripts')
SPP=int(sys.argv[1]) if len(sys.argv)>1 else 32
bpy.ops.wm.open_mainfile(filepath=S+'style-B.blend'); sc=bpy.context.scene
def lin(h): c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return np.array([((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c])
first={}; inst={}
for o in bpy.data.objects:
    if o.type=='MESH': inst.setdefault(o.data.name,[]).append(o)
objs=[v[0] for v in inst.values()]
# ---- bake
def bake(cache,SPP,only):
    if os.path.exists(cache): return dict(np.load(cache))
    c=sc.cycles; sc.render.engine='CYCLES'; c.samples=SPP; c.use_adaptive_sampling=False; c.max_bounces=5; c.diffuse_bounces=4; sc.render.threads_mode='FIXED'; sc.render.threads=4
    w=bpy.data.materials['water']; 
    for l in list(w.node_tree.links):
        if l.to_socket.name=='Alpha': w.node_tree.links.remove(l)
    st=bpy.data.materials['steel'].node_tree.nodes['Principled BSDF'].inputs['Metallic']; st.default_value=0   # metal has no diffuse to bake
    b=sc.render.bake; b.target='VERTEX_COLORS'; b.use_pass_color=False; b.margin=0
    sun=bpy.data.objects['Sun']; world=sc.world; dark=bpy.data.worlds.new('dark'); 
    try: dark.use_nodes=True
    except Exception: pass
    for n in dark.node_tree.nodes:
        if n.type=='BACKGROUND': n.inputs[1].default_value=0
    B={}; t0=time.time(); todo=[o for o in objs if o.name.startswith(only) and not o.name.startswith(('Foam','Dot_glass','Dot_eye','Dot_mouth','Dot_display'))]
    for o in todo: a=o.data.attributes.new('bk','FLOAT_COLOR','CORNER'); o.data.attributes.active_color=a
    for tag in('sky','bounce'):
        sun.hide_render=tag=='sky'; sc.world=world if tag=='sky' else dark; b.use_pass_direct=tag=='sky'; b.use_pass_indirect=True
        for k,o in enumerate(todo):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
            bpy.ops.object.bake(type='DIFFUSE')
            q=np.empty(len(o.data.loops)*4,np.float32); o.data.attributes['bk'].data.foreach_get('color',q); B[tag+'|'+o.data.name]=q.reshape(-1,4)[:,:3].copy()
        print(tag,round(time.time()-t0,1),flush=True)
    np.savez(cache,**B); return B
B=bake(HERE+f'bake{SPP}.npz',SPP,'')
B.update(bake(HERE+'bake_dot.npz',900,'Dot'))   # smooth white shells show noise that sand hides
for t in('sky','bounce'): q=np.concatenate([v for k,v in B.items() if k.startswith(t)]); print(t,'mean',q.mean(0),'p99',np.percentile(q,99),'max',q.max())
# ---- geometry
AX=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)   # Blender to glTF
SC=1.6 # range of the baked light, stored as a square root
def heal(me,li,sky,bou):
    # vertices buried in a neighbouring limb or the sand baked black: take the light of the nearest open vertices, then one light smoothing pass against bake noise
    nv=len(me.vertices); c=np.maximum(np.bincount(li,minlength=nv),1); L=np.stack([np.bincount(li,np.concatenate([sky,bou],1)[:,k],nv)/c for k in range(6)],1)
    e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); e=np.concatenate([e,e[:,::-1]]); lum=L.sum(1); ok=lum>.10*np.median(lum[lum>1e-3])
    def nb(w): return np.stack([np.bincount(e[:,0],L[e[:,1],k]*w[e[:,1]],nv) for k in range(6)],1),np.bincount(e[:,0],w[e[:,1]].astype(float),nv)
    for _ in range(12):
        s,n=nb(ok); f=(~ok)&(n>0); L[f]=s[f]/n[f][:,None]; ok=ok|f
    for _ in range(2 if me.name=='Sand' else 1): s,n=nb(np.ones(nv)); L=.45*L+.55*s/np.maximum(n,1)[:,None]
    return L[li,:3],L[li,3:]
def pull(o,M,mul=(1,1,1),pbr=None,tri_out=None):
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); nv=len(me.vertices)
    co=np.empty(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); li=np.empty(nl,np.int32); me.loops.foreach_get('vertex_index',li)
    nr=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3)
    uv=np.zeros((nl,2),np.float32)
    if me.uv_layers: q=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',q); uv=q.reshape(-1,2)
    q=np.empty(nv*4,np.float32); me.attributes['Col'].data.foreach_get('color',q); col=q.reshape(-1,4)[li].copy(); col[:,:3]*=np.asarray(mul)
    A=np.array(M,float); R=A[:3,:3]; p=(co@R.T+A[:3,3])@AX.T; n=nr@np.linalg.inv(R)@AX.T; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    sky=B.get('sky|'+me.name,np.full((nl,3),.5)); bou=B.get('bounce|'+me.name,np.zeros((nl,3)))
    if o.data.materials[0].name in('bark','sand','rock','drift','wood','husk') and 'sky|'+me.name in B: sky,bou=heal(me,li,sky,bou)
    sw=np.zeros((nl,4)); nm=me.name
    if 'leaves' in nm or nm=='Litter':
        if nm!='Litter': V=np.array([0,.52,1,.17,.5,.84,.17,.5,.84]); leaf=li//9; sw[:,0]=V[li%9]; sw[:,1]=(leaf*.6180339)%1
    if nm=='Grass': bl=li//10; sw[:,0]=((li%5)/4)**1.6; sw[:,1]=(bl*.6180339)%1
    pb=np.zeros((nl,4)) if pbr is None else np.tile(np.array(pbr,float),(nl,1))
    # weld loops that share vertex, normal and uv; average their baked light
    key=np.column_stack([li,np.round(nr*200).astype(int),np.round(uv*8192).astype(int)]); _,ix,inv,ct=np.unique(key,axis=0,return_index=True,return_inverse=True,return_counts=True); inv=inv.ravel()
    av=lambda x: np.stack([np.bincount(inv,x[:,k])/ct for k in range(3)],1)
    lt=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',lt); idx=inv[lt]
    t=idx.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    if np.linalg.det(R)<0: t=t[:,::-1]   # some of Dot's hand plates sit in mirrored frames
    return dict(p=p[li][ix],n=n[ix],uv=uv[ix],c=col[ix],sky=av(sky),bou=av(bou),sw=sw[ix],pb=pb[ix],i=t.ravel())
def merge(L):
    n=0; I=[]
    for g in L: I.append(g['i']+n); n+=len(g['p'])
    r={k:np.concatenate([g[k] for g in L]) for k in L[0] if k!='i'}; r['i']=np.concatenate(I); return r
G={}   # name -> (parts, material, node matrix, parent)
def put(k,m,g): G.setdefault(k,dict(m=m,g=[]))['g'].append(g)
W=lambda o:o.matrix_world
RX,RY,RZ=[lambda a,ax=ax:Matrix.Rotation(math.radians(a),4,ax) for ax in 'XYZ']; T=Matrix.Translation
root=T((.38,.05,0))@RZ(-40); H=root@T((0,0,.292))@RX(7)@T((0,0,-.3))@T((0,-.006,.842)); pivot=np.array(H.translation)
# Dot's painted parts share two textures, so colour, roughness, metal and coat go per vertex: (rough/1.25, metal, coat, texture weight)
DM=dict(shell=('f7f4ec',.95,0,.35,1),orange=('ee8a2a',1,0,.3,1),teal=('35a89c',1,0,.3,1),joint=('23282c',1.15,0,0,1),rubber=('1b1d1f',.8,0,0,0),steel=('a9adb0',.8,1,0,1),bezel=('0a0c0e',.22,0,.6,0),finger=('6d777c',1,0,0,1))
HEAD=('head','bezel','ear_','ant_','hatch','sensor'); bark=np.array([.86,.86,.85])
for nm,v in inst.items():
    o=v[0]; m=o.data.materials[0].name
    if nm.startswith('Dot_'):
        s=nm[4:]; hd=s.startswith(HEAD); M=T(-Vector(pivot))@W(o) if hd else W(o); k='DotHead' if hd else 'DotBody'
        if m in DM: h,r,mt,ct,tw=DM[m]; put(k,'dot',pull(o,M,lin(h),(r/1.25,mt,ct,tw)))
        elif m=='warm': put('DotTip','warm',pull(o,M,lin('ffb648')))
        elif m=='solar': put('DotSolar','solar',pull(o,M))
        elif m=='woodh': put('Wood','wood',pull(o,M,lin('e8c79a')))
        elif s=='display': put('DotFace','face',pull(o,T(-Vector(pivot))@W(o)))
        elif s=='glass': put('DotGlass','glass',pull(o,T(-Vector(pivot))@W(o)))
        elif s=='mouth': put('DotMouth','glow',pull(o,T(-Vector(pivot))@W(o)))
        elif s.startswith('eye'): put('DotEyeL' if s.endswith('-1') else 'DotEyeR','glow',pull(o,Matrix(AX.T.tolist()).to_4x4())); G['DotEyeL' if s.endswith('-1') else 'DotEyeR']['M']=T(-Vector(pivot))@W(o)
        else: print('??',nm,m)
        continue
    if len(v)>1:
        k=nm; inv=W(o).inverted(); put(k,m,pull(o,W(o),bark if m=='bark' else (1,1,1))); G[k]['inst']=[(x.matrix_world@inv) for x in v]; continue
    if m=='bark': put('Bark','bark',pull(o,W(o),bark))
    elif m=='calo': put('Leaves','calo',pull(o,W(o)))
    elif m in('stem','coral'): put('Flat','stem',pull(o,W(o)))
    elif m in('grass','petal'): put('Thin','petal',pull(o,W(o)))
    elif m=='rock': put('Rocks','rock',pull(o,W(o),(1.25,1.2,1.12)))
    elif nm.startswith('Foam'): put('Foam','foam',pull(o,W(o)))
    else: put(nm if m in('sand','water','drift','vine') else m.capitalize(),m,pull(o,W(o)))
# ---- GLB
tex=dict(bark=('japanese_camphor_bark_diff.jpg','japanese_camphor_bark_nor_gl.jpg'),calo=('calo_d.png','calo_n.png'),scae=('scae_d.png','scae_n.png'),vine=('vine_d.png','vine_n.png'),sand=('sand_d.png','sand_n.png'),rock=('rock_d.png','rock_n.png'),wood=('wood_d.png','wood_n.png'),end=('end_d.png','end_n.png'),drift=('drift_d.png','drift_n.png'),husk=('husk_d.png','husk_n.png'),water=(None,'water_n.png'),dot=('dot_d.png',None),solar=('solar_d.png',None),face=('face_d.png',None))
rough=dict(bark=.86,calo=.40,scae=.36,vine=.40,stem=.7,petal=.55,sand=.93,rock=.88,wood=.62,end=.7,drift=.85,husk=.75,water=.09,foam=.8,dot=1,solar=.22,face=.4,glass=.04,glow=1,warm=.3)
nstr=dict(bark=1,calo=.45,scae=.5,vine=.5,sand=.95,rock=.8,wood=.8,end=.7,drift=.9,husk=.9,water=.30); spec=dict(bark=.6,calo=.56,sand=.5,rock=.6,wood=.7,end=.6,drift=.5,water=.4)
trans=dict(calo=.26,scae=.30,vine=.28,petal=.33); coat=dict(solar=1.)
J=dict(asset=dict(version='2.0',generator='style-B export.py'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp','EXT_mesh_gpu_instancing'],extensionsRequired=['EXT_texture_webp'])
buf=bytearray()
def view(b,**k):
    while len(buf)%4: buf.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**k)); buf.extend(b); return len(J['bufferViews'])-1
def acc(a,ct,ty,norm=False,target=34962,mm=False):
    v=view(a.tobytes(),**({'target':target} if target else {}),**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 and target==34962 else {})); d=dict(bufferView=v,componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
TX={}; timg=0
def texture(fn,q):
    global timg
    if fn in TX: return TX[fn]
    p=S+'tex/'+('ph/' if fn.startswith('jap') else '')+fn; im=Image.open(p).convert('RGB'); b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=5); v=view(b.getvalue()); timg+=len(b.getvalue()); print('  tex',fn,im.size,len(b.getvalue())//1024,'KB')
    J['images'].append(dict(bufferView=v,mimeType='image/webp',name=fn)); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); TX[fn]=len(J['textures'])-1; return TX[fn]
MI={}
def material(m):
    if m in MI: return MI[m]
    d,n=tex.get(m,(None,None)); pb=dict(metallicFactor=0,roughnessFactor=rough[m]); x=dict(name=m,pbrMetallicRoughness=pb,extras=dict(spec=spec.get(m,1),trans=trans.get(m,0),coat=coat.get(m,0)))
    if d and m!='face': pb['baseColorTexture']=dict(index=texture(d,88))
    if m=='face': x['emissiveTexture']=dict(index=texture(d,92)); x['emissiveFactor']=[1,1,1]; pb['baseColorFactor']=[.004,.007,.009,1]
    if m=='dot': pb['metallicRoughnessTexture']=dict(index=texture('dot_r.png',88))
    if n: x['normalTexture']=dict(index=texture(n,90),scale=nstr[m])
    if m in trans: x['doubleSided']=True
    if m in('water','foam','glass'): x['alphaMode']='BLEND'
    J['materials'].append(x); MI[m]=len(J['materials'])-1; return MI[m]
tot=0; stat=[]; head=None
def node(**k): J['nodes'].append(k); return len(J['nodes'])-1
headn=node(name='DotHeadPivot',translation=(AX@pivot).tolist(),children=[]); J['scenes'][0]['nodes'].append(headn)
for k,g in G.items():
    r=merge(g['g']); m=g['m']; cs=max(1,float(r['c'][:,:3].max())); c=r['c'].copy(); c[:,:3]/=cs
    u16=lambda a:(np.clip(a,0,1)*65535+.5).astype('<u2'); n4=np.zeros((len(r['n']),4),'<i2'); n4[:,:3]=np.round(r['n']*32767)
    uv=r['uv'].astype('<f4').copy(); uv[:,1]=1-uv[:,1]
    pad=lambda a:np.column_stack([a,np.ones(len(a))])
    at=dict(POSITION=acc(r['p'].astype('<f4'),5126,'VEC3',mm=True),NORMAL=acc(n4,5122,'VEC3',True),COLOR_0=acc(u16(c),5123,'VEC4',True))
    if m not in('stem','petal','foam','glow','warm','glass'): at['TEXCOORD_0']=acc(uv,5126,'VEC2')
    if m not in('foam','glow','face','glass'): at['_SKY']=acc(u16(np.sqrt(np.clip(pad(r['sky']/SC),0,1))),5123,'VEC4',True); at['_BOUNCE']=acc(u16(np.sqrt(np.clip(pad(r['bou']/SC),0,1))),5123,'VEC4',True)
    if r['sw'].any(): at['_SWAY']=acc((np.clip(r['sw'],0,1)*255+.5).astype('u1'),5121,'VEC4',True)
    if m=='dot': at['_PBR']=acc((np.clip(r['pb'],0,1)*255+.5).astype('u1'),5121,'VEC4',True)
    i=r['i']; J['nodes']; big=len(r['p'])>65535; ia=acc(i.astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR',target=34963)
    J['meshes'].append(dict(name=k,primitives=[dict(attributes=at,indices=ia,material=material(m))],extras=dict(colorScale=cs,bakeScale=SC))); nd=dict(name=k,mesh=len(J['meshes'])-1); ni=1
    if 'M' in g: nd['matrix']=(np.block([[AX,np.zeros((3,1))],[np.zeros((1,3)),1]])@np.array(g['M'])).T.ravel().tolist()
    if 'inst' in g:
        A4=np.block([[AX,np.zeros((3,1))],[np.zeros((1,3)),1]]); t=[];q=[];s=[]; ni=len(g['inst'])
        for X in g['inst']: Y=Matrix((A4@np.array(X)@A4.T).tolist()); a,b_,c_=Y.decompose(); t.append(a[:]); q.append((b_.x,b_.y,b_.z,b_.w)); s.append(c_[:])
        nd['extensions']=dict(EXT_mesh_gpu_instancing=dict(attributes=dict(TRANSLATION=acc(np.array(t,'<f4'),5126,'VEC3',target=None),ROTATION=acc(np.array(q,'<f4'),5126,'VEC4',target=None),SCALE=acc(np.array(s,'<f4'),5126,'VEC3',target=None))))
    id_=node(**nd); hd=k.startswith('Dot') and k not in('DotBody','DotSolar'); (J['nodes'][headn]['children'] if hd else J['scenes'][0]['nodes']).append(id_)
    tot+=len(i)//3*ni; print(k,m,'v',len(r['p']),'t',len(i)//3,'x',ni,'cs',round(cs,2))
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(HERE+'raw.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
print('tris with instances',tot,'raw MB',round(len(buf)/1e6,2),'textures MB',round(timg/1e6,2))
