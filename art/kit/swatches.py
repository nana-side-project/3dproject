# every shared material on a ball, a bar and a bevelled plate -> art/.cache/_swatches.glb (looked at with stills.mjs --swatches)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,json,numpy as np,lib,mats,export as X,subprocess
from helpers import *
from paths import *
SHOW='helpers' in sys.argv[1:] or not sys.argv[1:]
names=[a for a in sys.argv[1:] if a in mats.MAT] or ([] if sys.argv[1:] else [m for m in mats.MAT if m not in('sand','far','glass','glow','warm','face','coral')]); COL=dict(bamboo=(1,1,1),petal=(.9,.85,.8),stem=hexv('6f8f3a'),fur=hexv('8a6a4a'),shell=hexv('d9b48c'),dot=hexv('efebe1'))
bpy.ops.wm.read_factory_settings(use_empty=True); G=X.Glb(); info={}
for m in names+(['helpers'] if SHOW else []):
    old=set(bpy.data.objects); c=np.asarray(COL.get(m,(1,1,1)),float); k={'pbr':mats.PAINT['shell'][1]} if m=='dot' else {}
    if m=='helpers':   # one of each joint and edge: poles lashed, rope, thatch, a worn block, clay, soil
        culm('p1',(-.55,.0,0),(-.50,.02,.95),.032,seed=1,seg=16); culm('p2',(-.80,-.045,.62),(.62,-.045,.66),.026,seed=2,seg=16,col=(.55,.85,.40)); bind('l1',(-.517,-.019,.628),(1,0,.03),.026,(.05,.02,.95),.032); culm('p3',(.45,.0,0),(.45,.02,.95),.032,seed=3,seg=16); bind('l3',(.45,-.019,.655),(1,0,.03),.026,(0,.02,.95),.032,seed=4); lash('l4',(.45,.0186,.88),(0,.02,.95),.030,.005,5)
        rng=np.random.default_rng(3); b=Bag()
        for c_ in range(3): thatch(b,(-.75,-.10-.10*(2-c_),.70+.075*c_),(0,-.80,-.60),(1,0,0),.34,1.35,46,rng)
        b.out('th','thatch',smooth=180)
        t=np.linspace(0,6*math.pi,40); rope('coil',np.stack([.10*np.cos(t)-.25,.10*np.sin(t)-.55,.014+.012*t/6.28],1),.012,n=150)
        me=bpy.data.meshes.new('blk'); bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=(.34,.13,.10),verts=bm.verts); bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=6,use_grid_fill=True); bm.verts.index_update(); v=np.array([q.co[:] for q in bm.verts]); f=np.array([[q.index for q in p_.verts] for p_ in bm.faces]); fn=np.array([p_.normal[:] for p_ in bm.faces]); bm.free()
        fv=v[f]; uvs=np.where((np.abs(fn[:,2])>.5)[:,None,None],fv[:,:,[0,1]],np.where((np.abs(fn[:,1])>.5)[:,None,None],fv[:,:,[0,2]],fv[:,:,[1,2]]))*2; o=add('block',v,f,'wood',uv=uvs.reshape(-1,2),M=MT((.05,-.50,.05))@RZ(20),smooth=40); wear(bevel(o,.010,3),edge=.5,dirt=.4)
        blob('clay','clay',(.33,-.50,.03),(.10,.09,.07),3,flat=0); blob('soil','soil',(.60,-.45,.0),(.15,.12,.06),3,rough=.25,flat=0)
        q=blob('lt','rock',(.60,-.20,.05),(.10,.08,.07),4,rough=.2,flat=0); r_=lighter(q,120); r_.location.x+=.24
    elif m in mats.LEAF and mats.MAT[m]['d']:
        b=Bag(); rng=np.random.default_rng(1); n=16; a=np.arange(n)*2.4; el=np.linspace(.0,1.1,n); d=np.stack([np.cos(a)*np.cos(el),np.sin(a)*np.cos(el),np.sin(el)],1); up=np.stack([-np.cos(a)*np.sin(el),-np.sin(a)*np.sin(el),np.cos(el)],1)
        leaves(b,d*.02+[0,0,.05],d,up,np.linspace(.20,.12,n),np.linspace(.20,.12,n)*(.16 if m=='pand' else .55),np.full(n,.15),np.full(n,.07),np.arange(n)%4,np.ones((n,3)),m); b.out(m,m,smooth=180)
    else:
        t=np.linspace(0,math.pi,17); vs=[];uv=[]
        for p in t:
            for q in np.linspace(0,2*math.pi,33): vs.append((-.12+.085*math.sin(p)*math.cos(q),.085*math.sin(p)*math.sin(q),.085-.085*math.cos(p))); uv.append((q/6.283*(1 if m in('pot','rope') else 2),p/math.pi*(1 if m!='rope' else .6)))
        i,j=np.meshgrid(np.arange(16),np.arange(32),indexing='ij'); a=(i*33+j).ravel(); add(m+'_ball',np.array(vs),np.stack([a,a+1,a+34,a+33],1),m,uv=uv,col=np.tile(c,(len(vs),1)),smooth=180,**k)
        for q in pipe(m+'_bar',[(.03,.02,0),(.03,.02,.24)],.028,m,n=5,seg=20,col=c,uvs=(.18,.25),swap=m in('wood','drift'),end='end' if m in('wood','drift','bark','bamboo') else None):
            if k: q['pbr']=list(k['pbr'])
        n=9; g=np.linspace(-.08,.08,n); x,z=np.meshgrid(g,g,indexing='ij'); v=np.stack([x.ravel()+.165,np.full(n*n,-.01)+z.ravel()*.25,z.ravel()+.08],1); i,j=np.meshgrid(np.arange(n-1),np.arange(n-1),indexing='ij'); a=(i*n+j).ravel(); add(m+'_plate',v,np.stack([a,a+n,a+n+1,a+1],1),m,uv=np.stack([x.ravel()*3,z.ravel()*3],1),col=np.tile(c,(n*n,1)),smooth=180,**k)
    bpy.context.view_layer.update(); obs=[o for o in bpy.data.objects if o not in old]; occ=np.concatenate([X.tris(o) for o in obs]); P={}
    for o in obs: P.setdefault(X.mname(o),[]).append(X.pull(o,X.lightdata(o,occ,96,.001)))
    r=G.node(root=True,name=m+'__near',extras=dict(state=m,lod='near')); [G.mesh(f'{m}__near__{q}',q,X.merge(v),r) for q,v in P.items()]
G.J['scenes'][0]['extras']=dict(avg={k:mats.avg(k).tolist() for k in mats.MAT if k not in('dot','face')}); raw=CACHE+'sw.raw.glb'; G.write(raw); subprocess.run(['node',KIT+'pack.mjs',raw,CACHE+'_swatches.glb'],check=True); os.remove(raw); json.dump(names+(['helpers'] if SHOW else []),open(CACHE+'_swatches.json','w')); print(len(names),'materials')
