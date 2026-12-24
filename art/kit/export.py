# Meshes -> .glb: the light each surface can see (traced once, no sun in it), then positions, normals, colour, uv, sway, one primitive per material.
import bpy,numpy as np,json,struct,io,math,os,subprocess
from PIL import Image
from mats import MAT,LEAF,SOFT,PAINT,avg,path
from paths import CACHE
AX=np.array([[1,0,0],[0,0,1],[0,-1,0]],float)
def arr(o):
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); nv=len(me.vertices); q=lambda n,t=np.float32: np.empty(n,t)
    co=q(nv*3); me.vertices.foreach_get('co',co); li=q(nl,np.int32); me.loops.foreach_get('vertex_index',li); nr=q(nl*3); me.corner_normals.foreach_get('vector',nr)
    uv=np.zeros((nl,2),np.float32)
    if me.uv_layers: u=q(nl*2); me.uv_layers[0].data.foreach_get('uv',u); uv=u.reshape(-1,2)
    c=q(nv*4); me.attributes['Col'].data.foreach_get('color',c); lt=q(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('loops',lt)
    s=np.zeros((nv,4),np.float32)
    if 'Sway' in me.attributes: z=q(nv*4); me.attributes['Sway'].data.foreach_get('color',z); s=z.reshape(-1,4)
    return co.reshape(-1,3),li,nr.reshape(-1,3),uv,c.reshape(-1,4),lt,s
mname=lambda o:o.data.materials[0].name.split('.')[0]
mw=lambda o:np.array(o.matrix_world)
def tris(o):
    co,li,nr,uv,c,lt,_=arr(o); A=mw(o); p=co@A[:3,:3].T+A[:3,3]; m=mname(o); v=li[lt].reshape(-1,3); a=c[v].mean(1)[:,:3]*np.asarray(MAT[m]['mul'])*avg(m)
    cls=(1 if m=='sand' else 0)+(2 if m not in LEAF+SOFT and m not in('stem','coral','thatch') else 0)
    if np.linalg.det(A[:3,:3])<0: v=v[:,::-1]
    return np.concatenate([p[v[:,0]],p[v[:,1]],p[v[:,2]],np.clip(a,0,1),np.full((len(v),1),cls)],1).astype('<f4')
def trace(occ,q,rays,eps):
    t=f'{CACHE}{os.getpid()}'; occ.tofile(t+'a.bin'); q.astype('<f4').tofile(t+'b.bin'); subprocess.run([CACHE+'trace',t+'a.bin',t+'b.bin',t+'c.bin',str(rays),os.environ.get('ART_THREADS','3'),str(eps)],check=True,stderr=subprocess.DEVNULL); r=np.fromfile(t+'c.bin','<f4').reshape(-1,10)
    for k in 'abc': os.remove(f'{t}{k}.bin')
    return r
def lightdata(o,occ,rays,eps):
    """per corner: direction of the open sky + its share, share of the ground + colour of the neighbours that fill the rest"""
    co,li,nr,uv,c,lt,_=arr(o); A=mw(o); m=mname(o); leaf=m in LEAF
    key=np.column_stack([li,np.round(nr*(0 if leaf else 60)).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    p=(co@A[:3,:3].T+A[:3,3])[li][ix]; n=(nr@np.linalg.inv(A[:3,:3]))[ix]; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    r=trace(occ,np.column_stack([p,n,np.full(len(p),float(leaf))]),rays,eps); D=r[:,:8].copy()
    if not leaf:   # corners buried in a neighbour take the light of the nearest open ones
        ok=r[:,8]<.30; vi=li[ix]; nv=len(co); L=np.stack([np.bincount(vi,D[:,k]*ok,nv) for k in range(8)],1); w=np.bincount(vi,ok.astype(float),nv); good=w>0; L[good]/=w[good][:,None]
        me=o.data; e=np.empty(len(me.edges)*2,np.int32); me.edges.foreach_get('vertices',e); e=e.reshape(-1,2); e=np.concatenate([e,e[:,::-1]])
        def nb(w_): return np.stack([np.bincount(e[:,0],L[e[:,1],k]*w_[e[:,1]],nv) for k in range(8)],1),np.bincount(e[:,0],w_[e[:,1]].astype(float),nv)
        for _ in range(14): s,k=nb(good); f=(~good)&(k>0); L[f]=s[f]/k[f][:,None]; good=good|f
        D[~ok]=L[vi[~ok]]
        b=D[:,:3]; D[:,:3]=b/np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-6)@AX.T*.5+.5
    else: D[:,:3]=D[:,:3]@AX.T+.5
    return D[inv]
def pull(o,L,sway=None):
    """corners welded back to vertices, island axes. sway: height over which the whole plant bends"""
    co,li,nr,uv,c,lt,sw=arr(o); nl=len(li); m=mname(o); col=c[li].copy(); col[:,:3]*=np.asarray(MAT[m]['mul']); A=mw(o); R=A[:3,:3]; p=(co@R.T+A[:3,3])@AX.T; n=nr@np.linalg.inv(R)@AX.T; n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    if L is None: L=np.tile([.5,1,.5,1,0,0,0,0],(nl,1)).astype(float)
    s=sw[li].copy()
    if sway: s[:,2]=np.clip(p[li][:,1]/sway,0,1)**1.5
    pb=np.tile(np.array(o.get('pbr',(0,0,0,0)),float),(nl,1)); key=np.column_stack([li,np.round(nr*200).astype(int),np.round(uv*8192).astype(int)]); _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    t=inv[lt].reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    if np.linalg.det(R)<0: t=t[:,::-1]
    X={}
    for a in o.data.attributes:
        if a.name[0]=='_' and a.name[-2:-1]=='.': b=np.empty(len(co),np.float32); a.data.foreach_get('value',b); X.setdefault('x'+a.name[:-2],{})[int(a.name[-1])]=b[li][ix]
    X={k:np.stack([v[j] for j in sorted(v)],1) for k,v in X.items()}
    return dict(X,p=p[li][ix],n=n[ix],uv=uv[ix],c=col[ix],L=L[ix],sw=s[ix],pb=pb[ix],i=t.ravel())
def merge(L):
    for k in {k for g in L for k in g if k[:2]=='x_'}:   # own numbers: nought where a piece has none
        w=max(g[k].shape[1] for g in L if k in g); [g.__setitem__(k,np.zeros((len(g['p']),w),np.float32)) for g in L if k not in g]
    n=0; I=[]
    for g in L: I.append(g['i']+n); n+=len(g['p'])
    r={k:np.concatenate([g[k] for g in L]) for k in L[0] if k!='i'}; r['i']=np.concatenate(I); return r
def looks(G):
    """mean colour a shape shows under an even sky and what stands open counting most: levels of one thing are matched on it. G: {material: merged}"""
    s=np.zeros(3); w=0
    for m,g in G.items():
        t=g['i'].reshape(-1,3); a=np.linalg.norm(np.cross(g['p'][t[:,1]]-g['p'][t[:,0]],g['p'][t[:,2]]-g['p'][t[:,0]]),axis=1); L=g['L'][t].mean(1); e=(L[:,3]+.35*L[:,4])[:,None]+.3*L[:,5:8]; k=(a*(L[:,3]+.05))[:,None]; s+=(g['c'][t].mean(1)[:,:3]*avg(m)*e*k).sum(0); w+=k.sum()
    return s/max(w,1e-9)
class Glb:
    def __init__(s,px=None,webp=88): s.px=px or {}; s.webp=webp; s.J=dict(asset=dict(version='2.0',generator='art kit'),scene=0,scenes=[dict(nodes=[],extras={})],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=10497,wrapT=10497)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=[],extensionsRequired=[]); s.buf=bytearray(); s.T={}; s.M={}; s.pic={}
    def view(s,b,**k):
        while len(s.buf)%4: s.buf.append(0)
        s.J['bufferViews'].append(dict(buffer=0,byteOffset=len(s.buf),byteLength=len(b),**k)); s.buf.extend(b); return len(s.J['bufferViews'])-1
    def acc(s,a,ct,ty,norm=False,target=34962,mm=False):
        v=s.view(a.tobytes(),target=target,**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 else {})); d=dict(bufferView=v,componentType=ct,count=len(a),type=ty)
        if norm: d['normalized']=True
        if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
        s.J['accessors'].append(d); return len(s.J['accessors'])-1
    def texture(s,fn,px,q):
        if fn not in s.T:
            im=Image.open(path(fn)).convert('RGB'); k=min(1,px/max(im.size)); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS) if k<1 else im
            b=io.BytesIO(); im.save(b,'WEBP',quality=q,method=5); b=b.getvalue(); s.pic[fn]=dict(px=max(im.size),bytes=len(b)); J=s.J
            for k_ in('extensionsUsed','extensionsRequired'):
                if 'EXT_texture_webp' not in J[k_]: J[k_].append('EXT_texture_webp')
            J['images'].append(dict(bufferView=s.view(b),mimeType='image/webp',name=f'{fn}@{max(im.size)}')); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(J['images'])-1)))); s.T[fn]=len(J['textures'])-1
        return dict(index=s.T[fn])
    def material(s,m):
        if m in s.M: return s.M[m]
        a=MAT[m]; px=s.px.get(m,a['px']); pb=dict(metallicFactor=0,roughnessFactor=a['rough']); ex=dict(spec=a['spec'],trans=a['trans']); x=dict(name=m,pbrMetallicRoughness=pb,extras=ex)
        if 'tri' in a: ex['tri']=a['tri']
        if a.get('emit'): x['emissiveTexture']=s.texture(a['d'],px,92); x['emissiveFactor']=[1,1,1]
        elif a['d']: pb['baseColorTexture']=s.texture(a['d'],px,s.webp)
        if 'extra' in a: pb['metallicRoughnessTexture']=s.texture(a['extra'],px,s.webp)
        if a['n']: x['normalTexture']=dict(**s.texture(a['n'],px,s.webp+2),scale=a['nstr'])
        if a['trans'] or m=='thatch': x['doubleSided']=True
        if m=='glass': x['alphaMode']='BLEND'
        s.J['materials'].append(x); s.M[m]=len(s.J['materials'])-1; return s.M[m]
    def node(s,root=False,parent=None,**k):
        s.J['nodes'].append(k); i=len(s.J['nodes'])-1
        if parent is not None: s.J['nodes'][parent].setdefault('children',[]).append(i)
        elif root: s.J['scenes'][0]['nodes'].append(i)
        return i
    def mesh(s,name,m,r,parent=None,bare=False,extras={},pivot=None):
        u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1'); P_=r['p'] if pivot is None else r['p']-np.asarray(pivot); at=dict(POSITION=s.acc(P_.astype('<f4'),5126,'VEC3',mm=True)); cs=1.
        if bare and r['sw'].any(): at['_SWAY']=s.acc(u8(r['sw']),5121,'VEC4',True)
        if not bare:
            cs=max(1,float(r['c'][:,:3].max())); c=r['c'].copy(); c[:,:3]/=cs; n4=np.zeros((len(r['n']),4),'<i2'); n4[:,:3]=np.round(r['n']*32767); uv=r['uv'].astype('<f4').copy(); uv[:,1]=1-uv[:,1]
            at.update(NORMAL=s.acc(n4,5122,'VEC3',True),COLOR_0=s.acc((np.clip(c,0,1)*65535+.5).astype('<u2'),5123,'VEC4',True))
            if MAT[m]['d'] and 'tri' not in MAT[m]: at['TEXCOORD_0']=s.acc(uv,5126,'VEC2')
            if m not in('glow','face','glass','far','sand'): at['_AO']=s.acc(u8(r['L'][:,:4]),5121,'VEC4',True); at['_NB']=s.acc(u8(np.column_stack([r['L'][:,4],np.sqrt(np.clip(r['L'][:,5:8],0,1))])),5121,'VEC4',True)
            if r['sw'].any(): at['_SWAY']=s.acc(u8(r['sw']),5121,'VEC4',True)
            if m=='dot': at['_PBR']=s.acc(u8(r['pb']),5121,'VEC4',True)
        for k in r:
            if k[:2]=='x_': a=r[k].astype('<f4'); w=a.shape[1]; at[k[1:]]=s.acc(a,5126,('','SCALAR','VEC2','VEC3','VEC4')[w])
        i=r['i']; big=len(r['p'])>65535; pr=dict(attributes=at,indices=s.acc(i.astype('<u4' if big else '<u2'),5125 if big else 5123,'SCALAR',target=34963))
        if not bare: pr['material']=s.material(m)
        s.J['meshes'].append(dict(name=name,primitives=[pr],extras=dict(colorScale=cs))); s.node(root=parent is None,parent=parent,name=name,mesh=len(s.J['meshes'])-1,extras=dict(material=m,**extras),**({} if pivot is None else dict(translation=[float(x) for x in pivot]))); return len(i)//3
    def write(s,fn):
        while len(s.buf)%4: s.buf.append(0)
        J={k:v for k,v in s.J.items() if v!=[]}; J['buffers'][0]['byteLength']=len(s.buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4)
        open(fn,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(s.buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(s.buf),0x004E4942)+bytes(s.buf))
