# The stage every object is photographed on: the sample's own beach and far islands, and the sample's things to stand beside. -> art/.cache/stage.glb
import sys,os,subprocess; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,numpy as np,lib,export as X,nature as N
from lib import *
from paths import *
bpy.ops.wm.read_factory_settings(use_empty=True); G=X.Glb(dict(bark=1024,sand=2048,rock=1024,husk=1024,scae=1024))
def out(name,obs,light=True):
    bpy.context.view_layer.update(); P={}; occ=np.concatenate([X.tris(o) for o in obs]) if light else None
    for o in obs: P.setdefault(X.mname(o),[]).append(X.pull(o,X.lightdata(o,occ,128,.004) if light else None))
    n=G.node(root=True,name=name); [G.mesh(f'{name}__{m}',m,X.merge(v),n) for m,v in P.items()]
def fresh():
    old=set(bpy.data.objects); return lambda: [o for o in bpy.data.objects if o not in old]
N.FLAT=False; g=fresh(); N.terrain(); N.islets(); t=g(); out('Sand',[o for o in t if X.mname(o)=='sand'],False); out('Islets',[o for o in t if X.mname(o)!='sand'],False); N.FLAT=True
g=fresh(); N.scaevola((0,0,0),R=.56,nros=86); out('Scaevola',g())
g=fresh(); N.rock((0,0),(.27,.21,.20),3,.4); N.rock((.42,-.28),(.145,.12,.105),8,1.2,name='Rock2'); out('Rock',g())
g=fresh(); N.coconut((0,0),rot=(math.radians(62),0,math.radians(48))); out('Coconut',g())
g=fresh(); N.driftwood([([(-.60,.02,.05),(-.585,.018,.052),(-.48,.0,.06),(-.26,.05,.075),(.05,.0,.085),(.36,-.07,.10),(.58,-.03,.16),(.76,-.08,.24)],[.010,.050,.054,.066,.056,.046,.030,.008]),([(.10,-.01,.09),(.22,.10,.15),(.27,.20,.25),(.24,.25,.30)],[.036,.028,.016,.004]),([(-.25,.02,.08),(-.32,-.12,.12),(-.42,-.20,.13)],[.034,.022,.004])],(0,0,-.012),rot=math.radians(16)); out('Driftwood',g())
g=fresh(); N.bench(0,0,math.radians(-7),.405); out('Bench',g())
g=fresh(); N.grass([(0,0,46,.34)]); out('Grass',g())
raw=CACHE+'stage.raw.glb'; G.write(raw); subprocess.run(['node',KIT+'pack.mjs',raw,CACHE+'stage.glb'],check=True); os.remove(raw); print('stage',os.path.getsize(CACHE+'stage.glb')//1000,'KB')
# the ripples of the water, and the colours as the sample shows them (Blender's AgX, medium high contrast, as a table)
from PIL import Image
Image.open(TEX+'water_n.png').convert('RGB').save(CACHE+'ripple.webp',quality=90,method=5)
sc=bpy.context.scene; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.12; sc.view_settings.gamma=1
n=64; v=2**(-10+15*np.arange(n)/(n-1)); a=np.ones((n,n*n,4),np.float32); b,g,r=np.meshgrid(v,v,v,indexing='ij')
for k,q in enumerate((r,g,b)): a[...,k]=q.transpose(1,0,2).reshape(n,n*n)
i=bpy.data.images.new('lut',n*n,n,float_buffer=True,alpha=False); i.colorspace_settings.name='Linear Rec.709'; i.pixels.foreach_set(a.ravel()); i.update()
s=sc.render.image_settings; s.file_format='PNG'; s.color_mode='RGB'; s.color_depth='16'; sc.render.dither_intensity=0; i.save_render(CACHE+'lut.png',scene=sc)
im=bpy.data.images.load(CACHE+'lut.png'); im.colorspace_settings.name='Non-Color'; q=np.empty(n*n*n*4,np.float32); im.pixels.foreach_get(q); q=q.reshape(n,n*n,4)[...,:3].reshape(n,n,n,3).transpose(1,0,2,3); (np.clip(q,0,1)*255+.5).astype(np.uint8).tofile(CACHE+'agx64.bin'); os.remove(CACHE+'lut.png')
