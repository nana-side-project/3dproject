# Kamemaru: the painted pieces (paint.py) into one skinned mesh with the joints and markers of rig.py -> public/models/kamemaru.glb, entry.json
import sys,os,io,json,struct,math,subprocess,time,pickle; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from shape import *; import rig; from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ART=HERE+'../../'; CACHE=os.environ.get('ART_CACHE',ART+'.cache/'); TMP=CACHE+'kamemaru/'; N=A2; t0=time.time(); u8=lambda a:(np.clip(a,0,1)*255+.5).astype('u1')
K_=pickle.load(open(TMP+'painted.pkl','rb')); G,ROOT,ims=K_['G'],K_['ROOT'],K_['ims']
# ---------- everything into one mesh in the body's space, skinned, standing (the lids take their light half as the face there would: a soft rise in it, no ball)
P=[];Nr=[];UV=[];AO=[];W=[];nm_=[]; hard=0
for k,g in G.items():
    p=g['T'].reshape(-1,3)*([1,EYES_Y,1] if k[:3] in('Eye','Lid') else 1)+ROOT[k]; n=g['N'].reshape(-1,3); ch=g['CH'].reshape(-1,4); n=unit(n+.9*ch[:,:3]) if k[:3]=='Lid' else n; w=np.zeros((len(p),len(rig.NAMES))); K=np.repeat(g['K'],3)
    for nm in np.unique(K): s=K==nm; w[s]=rig.skin(k,nm,p[s],ch[s])
    P.append(p);Nr.append(n);UV.append(g['UV'].reshape(-1,2)/N);AO.append(g['AO'].reshape(-1,4));W.append(w);nm_+=[k+'/'+x for x in K]
P,Nr,UV,AO,W=map(np.concatenate,(P,Nr,UV,AO,W)); nm_=np.array(nm_); us=nm_=='Body/undersheet'; AO[us]=np.column_stack([Nr[us]*.5+.5,np.full(us.sum(),.62)])   # (seen only where the flank has been pulled aside)
def near_tri(q,T):
    """distance from points q to triangles T, and which"""
    a,b,c=T[:,0],T[:,1],T[:,2]; ab,ac=b-a,c-a; n=unit(np.cross(ab,ac)); D=np.full(len(q),9.); I=np.zeros(len(q),int)
    for s in range(0,len(q),400):
        x=q[s:s+400,None]-a; h=(x*n).sum(-1); d00=(ab*ab).sum(-1);d01=(ab*ac).sum(-1);d11=(ac*ac).sum(-1);d20=(x*ab).sum(-1);d21=(x*ac).sum(-1); de=np.maximum(d00*d11-d01*d01,1e-18); v=(d11*d20-d01*d21)/de;w=(d00*d21-d01*d20)/de; ok=(v>=0)&(w>=0)&(v+w<=1); e=np.where(ok,np.abs(h),9.)
        for o,r in((a,b),(b,c),(c,a)): r=r-o; y=q[s:s+400,None]-o; t=np.clip((y*r).sum(-1)/np.maximum((r*r).sum(-1),1e-18),0,1); e=np.minimum(e,np.linalg.norm(y-t[...,None]*r,axis=-1))
        I[s:s+400]=e.argmin(1); D[s:s+400]=e.min(1)
    return D,I
# where a limb, the tail or the neck comes out of the flank, the two skins share their light over a finger's breadth: no hard line
fl=nm_=='Body/flank'; soft=Nr.copy()
for lim in('FrontL/FrontL','FrontR/FrontR','BackL/BackL','BackR/BackR','Body/tail','Neck/neck'):
    li=nm_==lim; assert li.any(),(lim,np.unique(nm_)); lo,hi=P[li].min(0)-.02,P[li].max(0)+.02
    for A,B in((li,fl),(fl,li)):
        i=np.where(A)[0]; i=i[((P[i]>lo)&(P[i]<hi)).all(1)]; j=np.where(B)[0].reshape(-1,3); c=P[j].mean(1); fi=P[i]; j=j[((c>fi.min(0)-.04)&(c<fi.max(0)+.04)).all(1)]; d,t=near_tri(fi,P[j]); wd=.022 if lim[:4] in('Fron','Neck') else .015; b=.5*(1-sm(0,wd,d)); o=unit(Nr[j[t]].mean(1)); soft[i]=unit(soft[i]*(1-b)[:,None]+o*b[:,None])
Nr=soft
ky=np.column_stack([np.round(P*2e5),np.round(Nr*100),np.round(UV*16384)]).astype(int); _,ix,inv=np.unique(ky,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); t=inv.reshape(-1,3); t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]; P,Nr,UV,AO,W=P[ix],Nr[ix],UV[ix],AO[ix],W[ix]; nm_=nm_[ix]
D,AT=rig.world(rig.STAND); bn=unit(AO[:,:3]*2-1); P1,N1=rig.carry(P,Nr,W,D); _,bn=rig.carry(P,bn,W,D); AO=np.column_stack([bn*.5+.5,AO[:,3]])
P,Nr=P1+[0,rig.LIFT,0],N1
print('skinned',round(time.time()-t0,1),'v',len(P),'t',len(t),'lowest',P[:,1].min().round(4),{q:P[np.char.startswith(nm_,q)][:,1].min().round(4) for q in('Front','Back','Body/tail','Body/plastron')})
# ---------- glb
J=dict(asset=dict(version='2.0',generator='art kit, kamemaru',copyright='Modelled and painted for this project; no outside assets'),scene=0,scenes=[dict(nodes=[0],extras=dict(id='kamemaru',states=['whole']))],nodes=[],meshes=[],skins=[],materials=[],textures=[],images=[],samplers=[dict(wrapS=33071,wrapT=33071,magFilter=9729,minFilter=9987)],accessors=[],bufferViews=[],buffers=[{}],extensionsUsed=['EXT_texture_webp','KHR_materials_clearcoat'],extensionsRequired=['EXT_texture_webp']); buf=bytearray()
def view(b,**k):
    while len(buf)%4: buf.append(0)
    J['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**k)); buf.extend(b); return len(J['bufferViews'])-1
def acc(a,ct,ty,norm=False,target=34962,mm=False):
    a=np.ascontiguousarray(a); d=dict(bufferView=view(a.tobytes(),**({} if target is None else dict(target=target)),**({'byteStride':a.itemsize*a.shape[1]} if a.ndim>1 and target else {})),componentType=ct,count=len(a),type=ty)
    if norm: d['normalized']=True
    if mm: d['min']=a.min(0).tolist(); d['max']=a.max(0).tolist()
    J['accessors'].append(d); return len(J['accessors'])-1
PB=0
for i,(k,a) in enumerate(ims.items()):
    b=io.BytesIO(); Image.fromarray(a).save(b,'WEBP',quality=90 if i else 88,method=4); PB+=len(b.getvalue()); J['images'].append(dict(bufferView=view(b.getvalue()),mimeType='image/webp',name=k)); J['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=i)))); print(k,len(b.getvalue())//1024,'KB')
J['materials'].append(dict(name='kame',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=2),metallicFactor=0,roughnessFactor=1),normalTexture=dict(index=1),extensions=dict(KHR_materials_clearcoat=dict(clearcoatFactor=1,clearcoatRoughnessFactor=.14,clearcoatTexture=dict(index=2)))))
def node(name,parent=None,**k):
    J['nodes'].append(dict(name=name,**k)); i=len(J['nodes'])-1
    if parent is not None: J['nodes'][parent].setdefault('children',[]).append(i)
    return i
def quat(M):
    w=math.sqrt(max(0,1+M[0,0]+M[1,1]+M[2,2]))/2; return [float(x) for x in((M[2,1]-M[1,2])/(4*w),(M[0,2]-M[2,0])/(4*w),(M[1,0]-M[0,1])/(4*w),w)]
top_=node('Kamemaru',extras=dict(front='+z',left='+x',stands='belly on the ground, y 0')); ID={}; WM={}; fl_=lambda v:[round(float(x),6) for x in v]
for n,j in rig.J.items():
    p=j['parent']; here=np.eye(4); at=AT[n]+[0,rig.LIFT,0]; k=dict(translation=fl_(at-(AT[p]+[0,rig.LIFT,0] if p else 0))); here[:3,3]=at
    if n[:4]=='JEye': k['scale']=[1,EYES_Y,1]; here[:3,:3]=np.diag([1,EYES_Y,1])
    if n[:4]=='JRim': k=dict(translation=[0,0,0]); here[:3,:3]=np.diag([1,EYES_Y,1])
    if n[:4] in('JLid','JLow'): R=rig.eye_frame(n[4]); k=dict(translation=[0,0,0],rotation=quat(R)); here[:3,:3]=np.diag([1,EYES_Y,1])@R@rig.rot(x=rig.SHUT[n[:4]]); here[:3,3]+=SUNK[n[4]]-EYES[n[4]]   # (the file's pose is open; the lids are drawn, and bound, shut, with the eye gone in a little)
    ID[n]=node(n,ID[p] if p else top_,**k,extras=dict(limit=j['lim'],**j['x'])); WM[n]=here
# ---------- markers: places on the body, y along a bar held there, z out of the surface
MK={}
def mark(n,parent,at,**x): MK[n]=1; node(n,ID[parent],translation=fl_(np.array(at,float)-WM[parent][:3,3]),extras=dict(marker=1,**x))
low=lambda s:P[s][:,1].min(); H_=HEAD_=rig.HEAD+[0,rig.LIFT,0]; hd=lambda d:on_head(np.array([d],float))[0]+H_
mark('at_look','JHead',(on_head(unit(np.array([[EYE[0],EYE[1],EYE[2]]])))[0]*[0,1,1])+H_); mark('JEye','JHead',(on_head(unit(np.array([[EYE[0],EYE[1],EYE[2]]])))[0]*[0,1,1])+H_)
mark('at_nose','JHead',hd((0,-.18,1))); mark('at_chin','JHead',hd((0,-1,.25))); mark('at_crown','JHead',hd((0,1,-.1)))
tl=shell(np.array([0.]),np.array([.80]))[0]+[0,rig.LIFT,0]; mark('at_nape','JBody',tl); mark('at_belly','JBody',(0,0,.03)); mark('at_chest','JBody',(0,.030,.36)); mark('at_pack','JBody',(0,.30+rig.LIFT,.02)); mark('at_stow','JBody',(0,.30+rig.LIFT,.02)); mark('at_carry','JBody',tl); mark('at_light','JBody',(0,.45,0))
BL_={}
for s,q in((1,'l'),(-1,'r')):
    t_=q.upper(); g=np.char.startswith(nm_,'Front'+t_); w=W[g][:,rig.IX['JWrist'+t_]]+W[g][:,rig.IX['JTip'+t_]]; b=P[g][w>.6]; c=b.mean(0); b0=b[np.hypot(b[:,0]-c[0],b[:,2]-c[2])<.03]; mark('at_flip_'+q,'JWrist'+t_,(c[0],b0[:,1].min(),c[2])); mark('at_sole_f'+q,'JWrist'+t_,(c[0],b0[:,1].min(),c[2]),len=round(float(np.ptp(b[:,0])),3),wid=round(float(np.ptp(b[:,2])*.6),3))
    g=np.char.startswith(nm_,'Back'+t_); w=W[g][:,rig.IX['JTipBack'+t_]]; b=P[g][w>.5]; c=b.mean(0); b0=b[np.hypot(b[:,0]-c[0],b[:,2]-c[2])<.025]; mark('at_sole_h'+q,'JBack'+t_,(c[0],b0[:,1].min(),c[2]),len=round(float(np.ptp(b[:,2])),3),wid=round(float(np.ptp(b[:,0])*.7),3)); BL_[q]=(b0[:,1].min(),)
    # (the wrist goes ahead of the arm and a little up when it bends: under a body on the sand there is no room below)
    J['nodes'][ID['JFront'+t_]]['extras']['pole']=fl_(unit(np.array([0,.22,1.])))
# ---------- the mesh and its skin
wi=np.argsort(-W,1,kind='stable')[:,:4]; ww=np.take_along_axis(W,wi,1); q=np.floor(ww*255).astype(int); q[:,0]+=255-q.sum(1); wi=np.where(q>0,wi,0)
n4=np.zeros((len(P),4),'<i2'); n4[:,:3]=np.round(Nr*32767); assert len(P)<65536
at=dict(POSITION=acc(P.astype('<f4'),5126,'VEC3',mm=True),NORMAL=acc(n4,5122,'VEC3',True),TEXCOORD_0=acc(UV.astype('<f4'),5126,'VEC2'),_AO=acc(u8(AO),5121,'VEC4',True),JOINTS_0=acc(wi.astype('u1'),5121,'VEC4'),WEIGHTS_0=acc(q.astype('u1'),5121,'VEC4',True))
J['meshes'].append(dict(name='whole__near',primitives=[dict(attributes=at,indices=acc(t.ravel().astype('<u2'),5123,'SCALAR',target=34963),material=0)]))
ib=np.stack([np.linalg.inv(WM[n]).T for n in rig.NAMES]).reshape(-1,16).astype('<f4'); J['skins'].append(dict(name='kamemaru',joints=[ID[n] for n in rig.NAMES],skeleton=ID['JBody'],inverseBindMatrices=acc(ib,5126,'MAT4',target=None)))
node('whole__near',top_,mesh=0,skin=0,extras=dict(state='whole',lod='near',material='kame'))
while len(buf)%4: buf.append(0)
J['buffers'][0]['byteLength']=len(buf); js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); raw=TMP+'raw.glb'; out=os.path.abspath(ART+'../public/models/kamemaru.glb'); os.makedirs(os.path.dirname(out),exist_ok=True)
open(raw,'wb').write(struct.pack('<III',0x46546C67,2,28+len(js)+len(buf))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(buf),0x004E4942)+bytes(buf)); subprocess.run(['node',ART+'kit/pack.mjs',raw,out],check=True); by=os.path.getsize(out)
r4=lambda v:[round(float(x),4) for x in v]
json.dump(dict(id='kamemaru',name='カメマル',lane='F',file='models/kamemaru.glb',stateNames=['whole'],bytes=by,pictureBytes=PB,pictures={k:dict(px=N) for k in ims},materials=['kame'],states=dict(whole=dict(near=dict(triangles=len(t),draws=1,min=r4(P.min(0)),max=r4(P.max(0))))),joints=rig.NAMES,anchors=sorted(MK),sway=False,sources=['own']),open(HERE+'entry.json','w'),indent=1,ensure_ascii=False)
print('triangles',len(t),'vertices',len(P),'joints',len(rig.NAMES),'glb MB',round(by/1e6,2),'size',P.min(0).round(3),P.max(0).round(3),round(time.time()-t0,1),'s')
