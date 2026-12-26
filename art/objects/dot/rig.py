# The body with its joints -> public/models/dot.glb: nodes JBody.. and at_.. as DESIGN.md 5 names them, one skin, one mesh a material and level.
# Uses the kit's light and its writer; adds what the kit has not: JOINTS_0, WEIGHTS_0, the skin.
import sys,os,json,subprocess,time,math; import bpy,numpy as np
import lib,mats,export as X; from obj import B2G; from paths import *
import shape as D
A3=B2G; r5=lambda v:[round(float(x),6) for x in v]
def quat(R):  # a turn in Blender's axes, as the island's x y z w
    from mathutils import Matrix
    q=Matrix((A3@np.array(R.to_3x3())@A3.T).tolist()).to_quaternion(); return [q.x,q.y,q.z,q.w]
def make(o):
    t0=time.time(); say=lambda *a: print(f'{time.time()-t0:5.1f}s',*a,flush=True); fast='--fast' in sys.argv; S=o.spec; bud=S['triangles']; bad=[]
    J=D.joints(); names=list(J); W=D.world(J); G=X.Glb(S.get('textures')); st='whole'; TR={}; BO={}
    LV=[('near',.77,False)]+[l for l in(('mid',.55,False),('far',.22,True)) if l[0] in S.get('levels',['near'])]
    top=G.node(root=True,name='whole',extras=dict(state='whole')); no={}
    for k,(up,p,R) in J.items():
        M=W[up].inverted()@W[k] if up else W[k]; ex={'joint':k}; b=k[:-1] if k[-1] in 'LR' else k; s=-1 if k[-1]=='R' else 1
        if b in D.LIM: lo,hi=map(list,D.LIM[b]); (lo,hi)=(lo,hi) if s>0 else ([lo[0],-hi[1],-hi[2]],[hi[0],-lo[1],-lo[2]]); ex['limit']=dict(min=lo,max=hi)
        if b in D.POLE: ex['pole']=list(D.POLE[b])
        no[k]=G.node(parent=no[up] if up else top,name=k,translation=r5(A3@np.array(M.translation)),rotation=quat(M),extras=ex,**(dict(scale=[1,.001,1]) if b=='JLid' else {}))   # (a lid at rest is drawn up to nothing: scale y .001; 1 is shut)
    from mathutils import Matrix,Vector
    for k,(b,p,ax,ex) in D.marks().items():
        R=Matrix((tuple(ax[0]),tuple(ax[1]),tuple(ax[2]))).transposed() if ax else None
        if ax: g=np.column_stack([A3@np.array(a) for a in ax]); L=(A3@np.array(W[b].to_3x3())@A3.T).T@g; q=Matrix(L.tolist()).to_quaternion(); q=[q.x,q.y,q.z,q.w]
        else: q=quat(W[b].to_3x3().inverted())
        G.node(parent=no[b],name=k,translation=r5(A3@np.array(W[b].inverted()@Vector(p))),rotation=q,extras=dict(marker=k,**ex))
    ib=[]
    for k in names: M=np.eye(4); R=A3@np.array(W[k].to_3x3())@A3.T; t=A3@np.array(W[k].translation); M[:3,:3]=R.T; M[:3,3]=-R.T@t; ib.append(M.T.ravel())
    v=G.view(np.array(ib,'<f4').tobytes()); G.J['accessors'].append(dict(bufferView=v,componentType=5126,count=len(names),type='MAT4')); G.J['skins']=[dict(joints=[no[k] for k in names],inverseBindMatrices=len(G.J['accessors'])-1,skeleton=no['JBody'],name='dot')]
    grp=lambda b: 'head' if b in('JHead','JEyeL','JEyeR','JMouth','JLidL','JLidR','JAntenna') else 'trunk' if b in('JBody','JChest','JNeck') else b.replace('JTips','JHand').replace('JFingers','JHand').replace('JThumb','JHand').replace('JToe','JFoot')
    for l,q,low in LV:
        o.shape(st,l); D.draw(q,low); bpy.context.view_layer.update(); ms=o.meshes(st,l); n=sum(len(p.vertices)-2 for m in ms for p in m.data.polygons); TR[l]=n; p=o.points(st,l); BO[l]=(p.min(0),p.max(0))
        if n>bud[l]: bad.append(f'{l}: {n} triangles, at most {bud[l]}')
        T={}; [T.setdefault(grp(m['bone']),[]).append(X.tris(m)) for m in ms]; T={k:np.concatenate(v) for k,v in T.items()}; T['trunk']=np.concatenate([T['trunk'],T['head']])   # his big head always shades his chest; arms and legs move, so they shade nobody
        P={}
        for m in ms: mn=X.mname(m); P.setdefault(mn,[]).append(X.pull(m,None if mn in('glass','glow','face') else X.lightdata(m,T[grp(m['bone'])],48 if fast else 160,.002)))
        ln=G.node(parent=top,name=f'whole__{l}',extras=dict(state=st,lod=l))
        for mn,v in P.items():
            r=X.merge(v); j=r.pop('x_J'); w=r.pop('x_W'); G.mesh(f'whole__{l}__{mn}',mn,r,ln); at=G.J['meshes'][-1]['primitives'][0]['attributes']; w8=np.round(w*255).astype('u1'); w8[:,0]=255-w8[:,1:].sum(1)
            at['JOINTS_0']=G.acc(j.astype('u1'),5121,'VEC4'); at['WEIGHTS_0']=G.acc(w8,5121,'VEC4',True); G.J['nodes'][-1]['skin']=0
        if os.environ.get('PIECES'): print(sorted(((sum(len(p.vertices)-2 for p in m.data.polygons),m.name[4:]) for m in ms),reverse=True)[:70])
        say(l,n,'triangles',len(P),'draws',{b:t for b,t in sorted(((k,sum(len(p.vertices)-2 for m in ms if grp(m['bone'])==k for p in m.data.polygons)) for k in T),key=lambda x:-x[1])})
    F=S['states']['whole']['frozen']; lo,hi=BO['near']
    for a in(0,1,2):
        for w,g in((F['min'][a],lo[a]),(F['max'][a],hi[a])):
            if w is not None and abs(w-g)>F['tol']: bad.append(f'near: side {"xyz"[a]} at {g:.4f}, frozen at {w}')
    own=sorted({X.mname(q) for q in bpy.data.objects if q.type=='MESH'}); G.J['scenes'][0]['extras']=dict(id=o.id,states=['whole'],avg={k:[round(float(x),4) for x in mats.avg(k)] for k in own}); os.makedirs(OUT,exist_ok=True); raw=f'{CACHE}{o.id}.raw.glb'; out=f'{OUT}{o.id}.glb'; G.write(raw); subprocess.run(['node',KIT+'pack.mjs',raw,out],check=True); os.remove(raw)
    b=os.path.getsize(out); pics=sum(p['bytes'] for p in G.pic.values()); r3=lambda v:[round(float(x),4) for x in v]
    E=dict(id=o.id,name=S['name'],lane=S['lane'],file=f'models/{o.id}.glb',stateNames=['whole'],bytes=b,pictureBytes=pics,pictures=G.pic,materials=own,states=dict(whole={l:dict(triangles=TR[l],draws=len(own),min=r3(BO[l][0]),max=r3(BO[l][1])) for l in TR}),upto=S['upto'],joints=len(names),anchors={},sway=False,sources=S['sources'],matched={})
    json.dump(E,open(o.dir+'entry.json','w'),indent=1,ensure_ascii=False); open(o.dir+'entry.json','a').write('\n'); say(f'{out[len(REPO):]} {b/1e3:.0f} KB, pictures {pics/1e3:.0f}; box',r3(lo),r3(hi))
    if bad: print('\n'.join('FAIL '+x for x in bad)); raise SystemExit(1)
