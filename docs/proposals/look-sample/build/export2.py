# opens the .blend, traces the sun-independent light data (trace.cpp), splits Dot into rigid parts with joints, writes raw.glb
import bpy,numpy as np,sys,json,struct,io,math,time,os,re,subprocess
from mathutils import Matrix,Vector
from PIL import Image
R0='/tmp/claude-0/s/752797339573/scratchpad/'; HERE=R0+'sunB/build/'; TMP=R0+'sunB/tmp/'; TEX=R0+'style-B/tex/'
RAYS=int(sys.argv[1]) if len(sys.argv)>1 else 256; WEBP=int(sys.argv[2]) if len(sys.argv)>2 else 88
bpy.ops.wm.open_mainfile(filepath=TMP+'sunB.blend')
def lin(h): c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return np.array([((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c])
AX=np.array([[1,0,0],[0,0,1],[0,-1,0]],float); T=Matrix.Translation
tex=dict(bark=('japanese_camphor_bark_diff.jpg','japanese_camphor_bark_nor_gl.jpg'),calo=('calo_d.png','calo_n.png'),scae=('scae_d.png','scae_n.png'),vine=('vine_d.png','vine_n.png'),sand=('sand_d.png','sand_n.png'),rock=('rock_d.png','rock_n.png'),wood=('wood_d.png','wood_n.png'),end=('end_d.png','end_n.png'),drift=('drift_d.png','drift_n.png'),husk=('husk_d.png','husk_n.png'),dot=('dot_d.png',None),solar=('solar_d.png',None),face=('face_d.png',None))
texp=lambda fn: TEX+('ph/' if fn.startswith('jap') else '')+fn
avg={}
for m,(d,_) in tex.items():
    x=np.asarray(Image.open(texp(d)).convert('RGB').resize((64,64),Image.BOX))/255.; avg[m]=np.where(x>.04045,((x+.055)/1.055)**2.4,x/12.92).reshape(-1,3).mean(0)
for m in('calo','scae','vine'): avg[m]=avg[m]*np.array([1.15,1.1,.9])   # what leaves let through counts too
barkmul=np.array([.98,1.02,1.10]); MUL=dict(bark=barkmul,rock=(1.25,1.2,1.12))
inst={}
for o in bpy.data.objects:
    if o.type=='MESH': inst.setdefault(o.data.name,[]).append(o)
W=lambda o:o.matrix_world
def arr(o):
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); nv=len(me.vertices); q=lambda n,t=np.float32: np.empty(n,t)
    co=q(nv*3); me.vertices.foreach_get('co',co); li=q(nl,np.int32); me.loops.foreach_get('vertex_index',li); nr=q(nl*3); me.corner_normals.foreach_get('vector',nr)
    uv=np.zeros((nl,2),np.float32)
    if me.uv_layers: u=q(nl*2); me.uv_layers[0].data.foreach_get('uv',u); uv=u.reshape(-1,2)
    c=q(nv*4); me.attributes['Col'].data.foreach_get('color',c); lt=q(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',lt)
    return co.reshape(-1,3),li,nr.reshape(-1,3),uv,c.reshape(-1,4),lt
# ---- Dot: which rigid part owns each piece, and where the joints are
def part(s):
    if s.startswith(('head','bezel','display','eye','mouth','glass','hatch','sensor','ear_','ant_')): return 'Head'
    if s.startswith('ham_'): return 'ForeR'
    m=re.match(r'(shcol|sh|pauldring|pauld|upsh|up)(-?1)$',s)
    if m: return 'Arm'+m[2]
    m=re.match(r'(foin|fo|cuff|wr|palm|back)(-?1)$',s) or re.match(r'(el)(-?1)(b-?1)?$',s) or re.match(r'(f)(-?1)[01]j?\d$',s) or re.match(r'(th)(-?1)j?\d$',s)
    if m: return 'Fore'+m[2]
    m=re.match(r'(hipb)(-?1)(b-?1)?$',s) or re.match(r'(hip|th)(-?1)$',s)
    if m: return 'Thigh'+m[2]
    m=re.match(r'(kn)(-?1)(b-?1)?$',s) or re.match(r'(shin_in|shin)(-?1)$',s)
    if m: return 'Shin'+m[2]
    m=re.match(r'(footb)(-?1)-?1$',s) or re.match(r'(sole|foot|ank)(-?1)$',s)
    if m: return 'Foot'+m[2]
    return 'Body'
fix=lambda k: k.replace('-1','R').replace('1','L')
RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z'); RX=lambda a:Matrix.Rotation(math.radians(a),4,'X')
root=T((.38,.05,0))@RZ(-40); B=root@T((0,0,.292))@RX(7)@T((0,0,-.300)); YAW=RZ(-40)
loc=lambda n: bpy.data.objects['Dot_'+n].matrix_world.translation.copy()
JO={'Body':B@Vector((0,0,.300)),'Head':(B@T((0,-.006,.842))).translation}
for s,a in((1,'L'),(-1,'R')): JO['Arm'+a]=loc(f'sh{s}'); JO['Fore'+a]=loc(f'el{s}'); JO['Thigh'+a]=loc(f'hip{s}'); JO['Shin'+a]=loc(f'kn{s}'); JO['Foot'+a]=loc(f'ank{s}')
PF={k:T(v)@YAW for k,v in JO.items()}
WR={a:loc(f'wr{s}') for s,a in((1,'L'),(-1,'R'))}
# ---- light data
def tris(o,M,col=None):
    co,li,nr,uv,c,lt=arr(o); A=np.array(M,float); p=co@A[:3,:3].T+A[:3,3]; m=o.data.materials[0].name; v=li[lt].reshape(-1,3); a=c[v].mean(1)[:,:3]*np.asarray(MUL.get(m,(1,1,1)))
    if m in avg and m not in('dot','face'): a=a*avg[m]
    cls=(1 if m=='sand' else 0)+(2 if m in('sand','bark','rock','wood','drift','husk') else 0)
    if np.linalg.det(A[:3,:3])<0: v=v[:,::-1]
    return np.concatenate([p[v[:,0]],p[v[:,1]],p[v[:,2]],np.clip(a,0,1),np.full((len(v),1),cls)],1).astype('<f4')
def trace(occ,q,rays=RAYS):
    np.concatenate(occ).tofile(TMP+'occ.bin'); q.astype('<f4').tofile(TMP+'q.bin'); subprocess.run([HERE+'trace',TMP+'occ.bin',TMP+'q.bin',TMP+'o.bin',str(rays),'4'],check=True); return np.fromfile(TMP+'o.bin','<f4').reshape(-1,10)
skip=lambda n: n=='Lagoon' or n.startswith(('Foam','Islet'))
static=[(n,v) for n,v in inst.items() if not n.startswith('Dot_') and not skip(n)]
OCC={n:np.concatenate([tris(o,W(o)) for o in v]) for n,v in static}
fam=lambda n:n.split('_')[0]
LEAF=('calo','scae','vine','petal','grass')
def lightdata(o,M,occ):
    """per loop: rgba = sky direction + sky share, rgba = ground share + colour of the neighbours that fill the rest"""
    co,li,nr,uv,c,lt=arr(o); A=np.array(M,float); m=o.data.materials[0].name; leaf=m in LEAF
    key=np.column_stack([li,np.round(nr*(0 if leaf else 60)).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    p=(co@A[:3,:3].T+A[:3,3])[li][ix]; n=(nr@np.linalg.inv(A[:3,:3]))[ix]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    r=trace(occ,np.column_stack([p,n,np.full(len(p),float(leaf))])); D=r[:,:8].copy()
    if not leaf and m in('sand','bark','rock','drift','wood','husk'):   # vertices buried in a neighbour: take the light of the nearest open ones, then smooth ray noise
        ok=r[:,8]<.30; vi=li[ix]; nv=len(co); L=np.stack([np.bincount(vi,D[:,k]*ok,nv) for k in range(8)],1); w=np.bincount(vi,ok.astype(float),nv); good=w>0; L[good]/=w[good][:,None]
        me=o.data; e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); e=np.concatenate([e,e[:,::-1]])
        def nb(w_): return np.stack([np.bincount(e[:,0],L[e[:,1],k]*w_[e[:,1]],nv) for k in range(8)],1),np.bincount(e[:,0],w_[e[:,1]].astype(float),nv)
        for _ in range(14): s,k=nb(good); f=(~good)&(k>0); L[f]=s[f]/k[f][:,None]; good=good|f
        D[~ok]=L[vi[~ok]]
        s,k=nb(np.ones(nv)); S_=s/np.maximum(k,1)[:,None]
        if m=='sand': D=.5*D+.5*S_[vi]
    if leaf: D[:,:3]=D[:,:3]+.5
    else: b=D[:,:3]; D[:,:3]=b/np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-6)@AX.T*.5+.5
    if leaf: D[:,:3]=(D[:,:3]-.5)@AX.T+.5
    return D[inv]
t0=time.time()
# ---- geometry
def pull(o,M,L,mul=(1,1,1),pbr=None):
    co,li,nr,uv,c,lt=arr(o); nl=len(li); col=c[li].copy(); col[:,:3]*=np.asarray(mul); nm=o.data.name
    A=np.array(M,float); R=A[:3,:3]; p=(co@R.T+A[:3,3])@AX.T; n=nr@np.linalg.inv(R)@AX.T; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    if L is None: L=np.tile([.5,1,.5,1,0,0,0,0],(nl,1)).astype(float)
    sw=np.zeros((nl,4))
    if 'leaves' in nm and nm!='Litter': V=np.array([0,.52,1,.17,.5,.84,.17,.5,.84]); sw[:,0]=V[li%9]; sw[:,1]=((li//9)*.6180339)%1
    if nm=='Grass': sw[:,0]=((li%5)/4)**1.6; sw[:,1]=((li//10)*.6180339)%1
    pb=np.zeros((nl,4)) if pbr is None else np.tile(np.array(pbr,float),(nl,1))
    key=np.column_stack([li,np.round(nr*200).astype(int),np.round(uv*8192).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    t=inv[lt].reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    if np.linalg.det(R)<0: t=t[:,::-1]
    return dict(p=p[li][ix],n=n[ix],uv=uv[ix],c=col[ix],L=L[ix],sw=sw[ix],pb=pb[ix],i=t.ravel())
def merge(L):
    n=0; I=[]
    for g in L: I.append(g['i']+n); n+=len(g['p'])
    r={k:np.concatenate([g[k] for g in L]) for k in L[0] if k!='i'}; r['i']=np.concatenate(I); return r
G={}
def put(k,m,g,parent=None): e=G.setdefault(k,dict(m=m,g=[],pa=parent)); e['g'].append(g); return e
sand=OCC['Sand']
# What an object knows is only what it does to itself, standing on open ground. Shade between objects is worked out live in the page (src/open.js),
# so anything can be felled, grown or built. The bench and what lies on it count as one built thing.
def group(n):
    if n.split('.')[0].rstrip('0123456789') in('block','slat','Peg','Plank','Plank_end','Stump','Stump_top','Shavings'): return 'bench'
    return fam(n)
flat=lambda n:n in('Rubble',) # tiny things take the open value of the sand they lie on
for n,v in static:
    o=v[0]; m=o.data.materials[0].name
    if n=='Sand': put('sand','sand',pull(o,W(o),None)); continue
    occ=[sand]+[OCC[k] for k,_ in static if len(v)==1 and group(k)==group(n)]
    if len(v)>1: occ=[sand]+[tris(x,W(inst[k][0])) for k,x in((k,inst[k][0]) for k in inst if fam(k)==fam(n))]   # copies share one set of numbers: what the plant does to itself, over open ground
    L=lightdata(o,W(o),occ); print(n,round(time.time()-t0,1),'sky share',L[:,3].mean().round(3),flush=True)
    if len(v)>1: inv=W(o).inverted(); put(n,m,pull(o,W(o),L,MUL.get(m,(1,1,1))))['inst']=[(x.matrix_world@inv) for x in v]; continue
    k={'Tree_wood':'TreeBark','Tree_leaves':'TreeLeaves','Stump_top':'StumpTop'}.get(n) or {'bark':'Bark','calo':'Leaves','stem':'Flat','coral':'Flat','grass':'Thin','petal':'Thin','rock':'Rocks','sand':'sand','drift':'drift','vine':'vine'}.get(m,m.capitalize())
    put(k,{'coral':'stem','grass':'petal'}.get(m,m),pull(o,W(o),L,MUL.get(m,(1,1,1))))
for n,v in inst.items():
    if n.startswith('Islet'): put('Islets','far',pull(v[0],W(v[0]),None))
DM=dict(shell=('efebe1',.95,0,.35,1),orange=('ee8a2a',1,0,.3,1),teal=('35a89c',1,0,.3,1),joint=('23282c',1.15,0,0,1),rubber=('1b1d1f',.8,0,0,0),steel=('a9adb0',.8,1,0,1),bezel=('0a0c0e',.22,0,.6,0),finger=('6d777c',1,0,0,1))
groups={}
for n,v in inst.items():
    if n.startswith('Dot_'): s=n[4:]; groups.setdefault(fix(part(s)) if s[:4]!='ham_' else 'ForeR',[]).append(v[0])
EX=[]
for P,obs in groups.items():
    occ=[tris(o,W(o)) for o in obs if o.data.materials[0].name not in('glass','glow')]   # each part shades only itself, so any pose stays right
    F=PF[P].inverted(); pts=[]
    for o in obs:
        s=o.data.name[4:]; m=o.data.materials[0].name; M=F@W(o); mul=(1,1,1)
        L=None if m in('glass','glow','face') else lightdata(o,W(o),occ)
        if L is not None:   # sky direction in the part's own frame
            L[:,3]=np.clip(L[:,3]+L[:,4],0,1); L[:,4]=0
        co=arr(o)[0]; A=np.array(M); q=co@A[:3,:3].T+A[:3,3]
        if not re.match(r'(ant_|ham_|f-?1[01]|th-?1j?\d)',s): pts.append(q)
        if m in DM: h,r,mt,ct,tw=DM[m]; put('Dot'+P,'dot',pull(o,M,L,lin(h),(r/1.25,mt,ct,tw)),P)
        elif m=='warm': put('DotTip','warm',pull(o,M,L,lin('ffb648')),P); tip=q.mean(0)
        elif m=='solar': put('DotSolar','solar',pull(o,M,L),P)
        elif m=='woodh': put('DotHandle','wood',pull(o,M,L,lin('e8c79a')),P)
        elif s=='display': put('DotFace','face',pull(o,M,L),P)
        elif s=='glass': put('DotGlass','glass',pull(o,M,L),P)
        elif s=='mouth': put('DotMouth','glow',pull(o,M,L),P)
        elif s.startswith('eye'): k='DotEyeL' if s.endswith('-1') else 'DotEyeR'; put(k,'glow',pull(o,Matrix(AX.T.tolist()).to_4x4(),L),P)['M']=M
        else: print('??',n,m)
    q=np.concatenate(pts); lo,hi=q.min(0),q.max(0); c=(lo+hi)/2; h=(hi-lo)/2; EX.append(dict(part=P,c=(AX@c).tolist(),r=np.abs(AX@h).tolist()))
print('traced',round(time.time()-t0,1))
meta=dict(ell=EX,tip=(AX@tip).tolist(),avg={k:list(map(float,v)) for k,v in avg.items()},wrist={a:(AX@(np.array(PF['Fore'+a].inverted()@WR[a]))).tolist() for a in WR})
# ---- GLB
rough=dict(bark=.88,calo=.40,scae=.36,vine=.40,stem=.7,petal=.55,sand=.93,rock=.88,wood=.62,end=.7,drift=.85,husk=.75,dot=1,solar=.22,face=.4,glass=.04,glow=1,warm=.3,far=1)
nstr=dict(bark=1.5,calo=.45,scae=.5,vine=.5,sand=.95,rock=.8,wood=.8,end=.7,drift=.9,husk=.9); spec=dict(bark=.6,calo=.56,sand=.5,rock=.6,wood=.7,end=.6,drift=.5); trans=dict(calo=.30,scae=.32,vine=.30,petal=.33)
J=dict(asset=dict(version='2.0',generator='sunB export2.py'),scene=0,scenes=[dict(nodes=[],extras=meta)],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp','EXT_mesh_gpu_instancing'],extensionsRequired=['EXT_texture_webp'])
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
    b=io.BytesIO(); Image.open(texp(fn)).convert('RGB').save(b,'WEBP',quality=min(q,WEBP+4),method=5); v=view(b.getvalue()); timg+=len(b.getvalue())
    J['images'].append(dict(bufferView=v,mimeType='image/webp',name=fn)); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); TX[fn]=len(J['textures'])-1; return TX[fn]
MI={}
def material(m):
    if m in MI: return MI[m]
    d,n=tex.get(m,(None,None)); pb=dict(metallicFactor=0,roughnessFactor=rough[m]); x=dict(name=m,pbrMetallicRoughness=pb,extras=dict(spec=spec.get(m,1),trans=trans.get(m,0)))
    if d and m!='face': pb['baseColorTexture']=dict(index=texture(d,88))
    if m=='face': x['emissiveTexture']=dict(index=texture(d,92)); x['emissiveFactor']=[1,1,1]
    if m=='dot': pb['metallicRoughnessTexture']=dict(index=texture('dot_r.png',88))
    if n: x['normalTexture']=dict(index=texture(n,90),scale=nstr[m])
    if m in trans: x['doubleSided']=True
    if m=='glass': x['alphaMode']='BLEND'
    J['materials'].append(x); MI[m]=len(J['materials'])-1; return MI[m]
def node(**k): J['nodes'].append(k); return len(J['nodes'])-1
tot=0
PARENT=dict(Body=None,Head='Body',ArmL='Body',ArmR='Body',ForeL='ArmL',ForeR='ArmR',ThighL='Body',ThighR='Body',ShinL='ThighL',ShinR='ThighR',FootL='ShinL',FootR='ShinR')
rn=node(name='Dot',translation=(AX@np.array(root.translation)).tolist(),rotation=[0,math.sin(math.radians(-20)),0,math.cos(math.radians(-20))],children=[]); J['scenes'][0]['nodes'].append(rn); PN={}
for k in PARENT:
    p=PARENT[k]; ref=PF[p] if p else root; PN[k]=node(name='J'+k,translation=(AX@np.array((ref.inverted()@PF[k]).translation)).tolist(),children=[]); J['nodes'][PN[p] if p else rn]['children'].append(PN[k])
u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1')
for k,g in G.items():
    r=merge(g['g']); m=g['m']; cs=max(1,float(r['c'][:,:3].max())); c=r['c'].copy(); c[:,:3]/=cs
    n4=np.zeros((len(r['n']),4),'<i2'); n4[:,:3]=np.round(r['n']*32767); uv=r['uv'].astype('<f4').copy(); uv[:,1]=1-uv[:,1]
    at=dict(POSITION=acc(r['p'].astype('<f4'),5126,'VEC3',mm=True),NORMAL=acc(n4,5122,'VEC3',True),COLOR_0=acc((np.clip(c,0,1)*65535+.5).astype('<u2'),5123,'VEC4',True))
    if m in tex: at['TEXCOORD_0']=acc(uv,5126,'VEC2')
    if m not in('glow','face','glass','far','sand'):
        at['_AO']=acc(u8(r['L'][:,:4]),5121,'VEC4',True)
        if not k.startswith('Dot'): at['_NB']=acc(u8(np.column_stack([r['L'][:,4],np.sqrt(np.clip(r['L'][:,5:8],0,1))])),5121,'VEC4',True)
    if r['sw'].any(): at['_SWAY']=acc(u8(r['sw']),5121,'VEC4',True)
    if m=='dot': at['_PBR']=acc(u8(r['pb']),5121,'VEC4',True)
    i=r['i']; big=len(r['p'])>65535; ia=acc(i.astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR',target=34963)
    J['meshes'].append(dict(name=k,primitives=[dict(attributes=at,indices=ia,material=material(m))],extras=dict(colorScale=cs))); nd=dict(name=k,mesh=len(J['meshes'])-1); ni=1
    A4=np.block([[AX,np.zeros((3,1))],[np.zeros((1,3)),1]])
    if 'M' in g: nd['matrix']=(A4@np.array(g['M'])).T.ravel().tolist()
    if 'inst' in g:
        t=[];q=[];s=[]; ni=len(g['inst'])
        for X in g['inst']: a,b_,c_=Matrix((A4@np.array(X)@A4.T).tolist()).decompose(); t.append(a[:]); q.append((b_.x,b_.y,b_.z,b_.w)); s.append(c_[:])
        nd['extensions']=dict(EXT_mesh_gpu_instancing=dict(attributes=dict(TRANSLATION=acc(np.array(t,'<f4'),5126,'VEC3',target=None),ROTATION=acc(np.array(q,'<f4'),5126,'VEC4',target=None),SCALE=acc(np.array(s,'<f4'),5126,'VEC3',target=None))))
    id_=node(**nd); (J['nodes'][PN[g['pa']]]['children'] if g['pa'] else J['scenes'][0]['nodes']).append(id_); tot+=len(i)//3*ni; print(k,m,'v',len(r['p']),'t',len(i)//3,'x',ni)
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
open(HERE+'raw.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
print('tris',tot,'raw MB',round(len(buf)/1e6,2),'textures MB',round(timg/1e6,2)); print(json.dumps(EX))
